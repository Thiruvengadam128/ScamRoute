import { createSavedAnalysis } from '../repositories/analysis.repository.js'
import { aiService } from '../services/ai/ai.service.js'
import { ragFailureStatus, ragService } from '../services/rag/index.js'
import { RagProviderError } from '../services/rag/rag.errors.js'
import {
  addReputationAssessment,
  analyzeUrlStructure,
  buildUrlRecommendations,
  urlAnalysisLimitations,
  urlReputationService,
  URL_RULES_VERSION,
} from '../services/url-analysis/index.js'

function summaryFor(verdict, language) {
  const summaries = {
    en: {
      known_malicious_match:
        'An enabled reputation provider reported a malicious match. Do not open the link; confirm through an official channel.',
      suspicious_reputation_match:
        'A reputation provider reported suspicious activity. Avoid opening the link while you verify independently.',
      suspicious_indicators_detected:
        'One or more URL patterns deserve caution. These indicators are not proof that the website is fraudulent.',
      no_known_threats_found:
        'The enabled reputation check found no known threat for the submitted domain. This is not proof that the site is safe.',
      unable_to_verify:
        'This limited check could not verify the website. No detected indicator does not mean the site is safe.',
    },
    ta: {
      known_malicious_match:
        'இயக்கப்பட்ட புகழ் சேவை தீங்கிழைக்கும் பொருத்தத்தை அறிக்கை செய்துள்ளது. இணைப்பைத் திறக்காமல் அதிகாரப்பூர்வ வழியில் சரிபார்க்கவும்.',
      suspicious_reputation_match:
        'புகழ் சேவை சந்தேகமான செயல்பாட்டை அறிக்கை செய்துள்ளது. தனியாகச் சரிபார்க்கும் வரை இணைப்பைத் திறக்க வேண்டாம்.',
      suspicious_indicators_detected:
        'ஒன்று அல்லது அதற்கு மேற்பட்ட URL குறியீடுகள் எச்சரிக்கையைத் தேவைப்படுத்துகின்றன. இவை மட்டும் மோசடியை நிரூபிக்காது.',
      no_known_threats_found:
        'இயக்கப்பட்ட புகழ் சரிபார்ப்பில் அறியப்பட்ட அச்சுறுத்தல் கிடைக்கவில்லை. இது தளம் பாதுகாப்பானது என்பதற்கான சான்றல்ல.',
      unable_to_verify:
        'இந்த வரையறுக்கப்பட்ட ஆய்வால் இணையதளத்தைச் சரிபார்க்க முடியவில்லை. குறியீடுகள் இல்லாதது பாதுகாப்பைக் குறிக்காது.',
    },
  }
  return summaries[language][verdict]
}

export async function analyzeUrl(req, res) {
  const language = req.body.language
  const ruleResult = analyzeUrlStructure(req.body.url, { language })
  const reputation = await urlReputationService.lookup({
    consent: req.body.reputationConsent,
    url: ruleResult.reputationUrl,
    language,
  })
  const assessed = addReputationAssessment(ruleResult, reputation)
  const assessment =
    assessed.riskScore >= 60
      ? 'high_risk'
      : assessed.indicators.length
        ? 'suspicious'
        : 'inconclusive'

  let knowledgeBase
  try {
    knowledgeBase = await ragService.retrieve({
      consent: req.body.aiConsent,
      text: ruleResult.analysisText,
    })
  } catch (error) {
    if (!(error instanceof RagProviderError)) throw error
    knowledgeBase = {
      status: ragFailureStatus(error),
      sources: [],
      evidence: [],
    }
    console.warn(
      `ScamRoute knowledge retrieval returned ${knowledgeBase.status}; no source evidence will be used.`,
    )
  }

  const aiInterpretation = await aiService.interpret({
    analysisType: 'url',
    consent: req.body.aiConsent,
    text: ruleResult.analysisText,
    language,
    indicators: assessed.indicators,
    knowledgeBaseStatus: knowledgeBase.status,
    retrievedEvidence: knowledgeBase.evidence,
  })

  const summary = summaryFor(assessed.verdict, language)
  const safeNextSteps = buildUrlRecommendations(language, assessed.verdict)
  const limitations = urlAnalysisLimitations(language, reputation.status)
  const result = {
    analysisType: 'url',
    category: language === 'ta' ? 'URL பாதுகாப்பு மதிப்பீடு' : 'URL risk assessment',
    url: assessed.url,
    domain: assessed.domain,
    scheme: assessed.scheme,
    topLevelDomain: assessed.topLevelDomain,
    riskScore: assessed.riskScore,
    ruleBasedRiskScore: ruleResult.riskScore,
    riskLevel: assessed.riskLevel,
    assessment,
    verdict: assessed.verdict,
    summary,
    indicators: assessed.indicators,
    ruleBasedIndicators: ruleResult.indicators,
    evidence: assessed.evidence,
    reputation: {
      status: reputation.status,
      providers: reputation.providers,
      submittedScope:
        req.body.reputationConsent && reputation.providers.length > 0
          ? 'domain_only'
          : null,
    },
    aiInterpretation,
    knowledgeBase: {
      status: knowledgeBase.status,
      sources: knowledgeBase.sources,
    },
    safeNextSteps,
    limitations,
    uncertainty: limitations,
    rulesVersion: URL_RULES_VERSION,
    language,
    saved: false,
  }

  if (req.body.saveConsent) {
    const storedUrl = new URL(assessed.url)
    storedUrl.search = ''
    storedUrl.hash = ''
    const savedAnalysis = await createSavedAnalysis(req.user._id, {
      inputType: 'url',
      redactedInputPreview: storedUrl.href,
      saveConsent: true,
      category: 'URL analysis',
      riskLevel: assessed.riskLevel,
      riskScore: assessed.riskScore,
      assessment,
      indicators: assessed.indicators,
      evidence: assessed.evidence,
      explanation: summary,
      uncertainty: limitations,
      recommendedActions: safeNextSteps,
      rulesVersion: URL_RULES_VERSION,
      language,
      sourceIds: knowledgeBase.sources.map(({ documentId }) => documentId),
    })
    result.analysisId = savedAnalysis._id.toString()
    result.saved = true
  }

  res.status(200).json(result)
}
