import { createSavedAnalysis } from '../repositories/analysis.repository.js'
import { analyzeMessage } from '../services/analysis/analysis.service.js'
import { aiService } from '../services/ai/ai.service.js'
import { createRedactedPreview } from '../services/analysis/redaction.service.js'
import { ragService, ragFailureStatus } from '../services/rag/index.js'
import { RagProviderError } from '../services/rag/rag.errors.js'

export async function analyzeText(req, res) {
  const rulesResult = analyzeMessage(req.body.text, {
    language: req.body.language,
  })
  let knowledgeBase
  try {
    knowledgeBase = await ragService.retrieve({
      consent: req.body.aiConsent,
      text: req.body.text,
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
    analysisType: req.body.inputType,
    consent: req.body.aiConsent,
    text: req.body.text,
    language: req.body.language,
    indicators: rulesResult.indicators,
    knowledgeBaseStatus: knowledgeBase.status,
    retrievedEvidence: knowledgeBase.evidence,
  })
  const result = {
    analysisType: req.body.inputType,
    ...rulesResult,
    aiInterpretation,
    knowledgeBase: {
      status: knowledgeBase.status,
      sources: knowledgeBase.sources,
    },
    combinedExplanation: {
      ruleBased: rulesResult.summary,
      aiGenerated: aiInterpretation.explanation,
      officialGuidance: knowledgeBase.sources.map(
        ({ documentId, title, publisher }) => ({
          documentId,
          title,
          publisher,
        }),
      ),
      note: 'AI interpretation is separate and does not change the rule-based score, indicators, or evidence.',
    },
  }

  if (req.body.saveConsent) {
    const savedAnalysis = await createSavedAnalysis(req.user._id, {
      inputType: req.body.inputType,
      redactedInputPreview: createRedactedPreview(req.body.text),
      saveConsent: true,
      category: rulesResult.category,
      categories: rulesResult.categories,
      riskLevel: rulesResult.riskLevel,
      riskScore: rulesResult.riskScore,
      assessment: rulesResult.assessment,
      indicators: rulesResult.indicators,
      evidence: rulesResult.evidence,
      explanation: rulesResult.summary,
      uncertainty: rulesResult.uncertainty,
      recommendedActions: rulesResult.safeNextSteps,
      rulesVersion: rulesResult.rulesVersion,
      language: rulesResult.language,
      sourceIds: knowledgeBase.sources.map(({ documentId }) => documentId),
    })
    result.analysisId = savedAnalysis._id.toString()
    result.saved = true
  } else {
    result.saved = false
  }

  res.status(200).json(result)
}
