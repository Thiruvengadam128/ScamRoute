import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  ExternalLink,
  FileText,
  ShieldAlert,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import CreateIncidentCard from '../components/CreateIncidentCard.jsx'
import Notice from '../components/Notice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { getSavedAnalysis } from '../services/analysisService.js'

function riskLabel(riskLevel) {
  return {
    low: 'Low risk',
    medium: 'Medium risk',
    high: 'High risk',
    critical: 'Critical risk',
    high_concern: 'High concern',
    no_strong_warning_signs: 'No strong warning signs found',
    needs_verification: 'Needs verification',
  }[riskLevel] ?? 'Not classified'
}

function riskClass(riskLevel) {
  if (riskLevel === 'critical' || riskLevel === 'high_concern') {
    return 'risk-high'
  }
  if (riskLevel === 'high' || riskLevel === 'medium' || riskLevel === 'needs_verification') {
    return 'risk-medium'
  }
  return 'risk-low'
}

function assessmentLabel(assessment) {
  return {
    inconclusive: 'Inconclusive',
    suspicious: 'Suspicious — verify independently',
    high_risk: 'Take extra care',
  }[assessment]
}

function techniqueLabel(type) {
  return type?.replaceAll('_', ' ') ?? 'Possible technique'
}

function isTrustedKnowledgeUrl(value) {
  try {
    const parsed = new URL(value)
    return (
      parsed.protocol === 'https:' &&
      [
        'i4c.mha.gov.in',
        'cybercrime.gov.in',
        'www.cybercrime.gov.in',
        'cert-in.org.in',
        'www.cert-in.org.in',
        'rbi.org.in',
        'www.rbi.org.in',
      ].includes(parsed.hostname.toLowerCase())
    )
  } catch {
    return false
  }
}

function formatKnowledgeDate(value) {
  if (!value) return 'not recorded'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'not recorded'
    : date.toLocaleDateString()
}

function urlVerdictLabel(verdict) {
  return {
    known_malicious_match: 'Known malicious reputation match',
    suspicious_reputation_match: 'Suspicious reputation report',
    suspicious_indicators_detected: 'Suspicious URL indicators detected',
    no_known_threats_found: 'No known threats reported by checked providers',
    unable_to_verify: 'Unable to verify',
  }[verdict] ?? 'Unable to verify'
}

function providerStatusLabel(status) {
  return {
    match: 'reported a match',
    no_match: 'no known match found',
    not_found: 'has no report for this domain',
    unavailable: 'unavailable',
    rate_limited: 'rate limited',
    timeout: 'timed out',
    invalid_response: 'returned an unusable response',
  }[status] ?? 'not checked'
}

export default function AnalysisResultPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigationResult = location.state?.result
  const [savedRecord, setSavedRecord] = useState(null)
  usePageTitle('Analysis details')

  useEffect(() => {
    let active = true
    if (navigationResult || id === 'latest') {
      return () => {
        active = false
      }
    }

    getSavedAnalysis(id)
      .then(({ analysis }) => {
        if (!active) return
        setSavedRecord({
          id,
          result: {
            ...analysis,
            analysisType: analysis.inputType,
            analysisId: analysis.id,
          },
        })
      })
      .catch((requestError) => {
        if (active) setSavedRecord({ id, error: requestError.message })
      })
    return () => {
      active = false
    }
  }, [id, navigationResult])

  const currentRecord = savedRecord?.id === id ? savedRecord : null
  const result = navigationResult ?? currentRecord?.result ?? null
  const isPersisted = Boolean(currentRecord?.result && !navigationResult)
  const loading = !navigationResult && id !== 'latest' && !currentRecord
  const loadError =
    id === 'latest'
      ? 'This unsaved result is no longer available. Submit the analysis again to view it.'
      : currentRecord?.error

  if (!result) {
    return (
      <>
        <PageHeader eyebrow="SAVED ANALYSIS" title="Analysis details" />
        {loading
          ? <p aria-live="polite" role="status">Loading analysis…</p>
          : (
            <Notice kind="warning" title="Analysis unavailable">
              {loadError || 'No result is available at this address.'} <Link to="/login">Sign in</Link> or <Link to="/analyze">run a new analysis</Link>.
            </Notice>
          )}
      </>
    )
  }

  return (
    <>
      <Link className="back-link" to="/analyze"><ArrowLeft size={16} /> Back to analysis</Link>
      <PageHeader
        description="Review the evidence and limits before deciding what to do."
        eyebrow="ANALYSIS RESPONSE"
        title="Analysis details"
      />
      <Notice kind="warning" title="Rules-based check — not a verdict">
        {result.analysisType === 'url'
          ? 'The score reflects URL characteristics, not the probability that a website is malicious. A low or inconclusive result does not prove that the site is safe.'
          : 'The score reflects matched wording patterns, not a probability that a message is fraudulent. A low or inconclusive result does not prove that a message is genuine or safe.'}
      </Notice>
      {isPersisted && (
        <Notice kind="warning" title="Saved rule analysis">
          Only the redacted analysis fields are stored. AI interpretation and retrieved guidance are not retained; run a new analysis to review those results.
        </Notice>
      )}
      {result.analysisType === 'url' && (
        <Notice kind="warning" title="URL text check — the website was not opened">
          Do not visit suspicious links to test them. This result cannot verify
          the live page or guarantee that the domain is safe.
        </Notice>
      )}
      <section className="result-summary panel">
        <div className={`result-risk-icon ${result.riskLevel === 'critical' || result.riskLevel === 'high' || result.riskLevel === 'high_concern' ? 'result-risk-high' : ''}`}>
          <ShieldAlert aria-hidden="true" size={25} />
        </div>
        <div className="result-summary-copy">
          <div
            aria-label="Risk classification"
            className="result-status"
            role="group"
          >
            <span className={`risk-pill ${riskClass(result.riskLevel)}`}>
              <span />{riskLabel(result.riskLevel)}
            </span>
            {result.assessment && (
              <span className={`assessment-label assessment-${result.assessment}`}>
                {assessmentLabel(result.assessment)}
              </span>
            )}
          </div>
          <h2>{result.category ?? 'Category not available'}</h2>
          {result.categories?.length > 1 && (
            <div className="category-chips" aria-label="Detected categories">
              {result.categories.map(({ code, label }) => (
                <span key={code}>{label}</span>
              ))}
            </div>
          )}
          <p>{result.summary ?? 'No summary was returned by the analysis service.'}</p>
          {Number.isInteger(result.riskScore) && (
            <div className="risk-score">
              <div className="risk-score-label">
                <span>
                  {result.analysisType === 'url' ? 'URL heuristic score' : 'Rule score'}
                  {' '}<small>(not a probability)</small>
                </span>
                <strong>{result.riskScore}/100</strong>
              </div>
              <div
                aria-label={`${result.analysisType === 'url' ? 'URL heuristic score' : 'Rule score'} ${result.riskScore} out of 100`}
                aria-valuemax="100"
                aria-valuemin="0"
                aria-valuenow={result.riskScore}
                className="risk-score-track"
                role="progressbar"
              >
                <span style={{ width: `${result.riskScore}%` }} />
              </div>
            </div>
          )}
        </div>
        <span className="result-id">
          {result.analysisId ? `Saved analysis · ${result.analysisId}` : 'Not saved'}
        </span>
      </section>

      <div className="result-columns">
        <div className="result-main-column">
          {result.analysisType === 'url' && (
            <section aria-labelledby="url-result-title" className="panel result-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">URL ANALYSIS</p>
                  <h2 id="url-result-title">Address and reputation status</h2>
                </div>
                <span className={`risk-pill ${riskClass(result.riskLevel)}`}>
                  <span />{urlVerdictLabel(result.verdict)}
                </span>
              </div>
              <p className="url-result-address">{result.url}</p>
              {Number.isInteger(result.ruleBasedRiskScore) && (
                <p className="small-muted">
                  URL pattern points: {result.ruleBasedRiskScore}/100. The
                  overall score may also include reputation indicators.
                </p>
              )}
              <div className="url-provider-results">
                <h3>External reputation checks</h3>
                {result.reputation?.providers?.length ? (
                  <ul>
                    {result.reputation.providers.map((provider) => (
                      <li key={provider.name}>
                        <strong>{provider.name}</strong>: {providerStatusLabel(provider.status)}
                        {provider.threats?.length
                          ? ` · ${provider.threats.join(', ')}`
                          : ''}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    {result.reputation?.status === 'not_requested'
                      ? 'Not requested. No external service received the domain.'
                      : result.reputation?.status === 'disabled'
                        ? 'Disabled by server configuration.'
                        : 'No configured provider was available.'}
                  </p>
                )}
                {result.reputation?.submittedScope === 'domain_only' && (
                  <p className="small-muted">
                    The domain only was shared with configured providers; the
                    URL path, query, fragment, and credentials were omitted.
                  </p>
                )}
                <p className="small-muted">
                  A provider reporting no known match is not proof of safety.
                </p>
              </div>
            </section>
          )}
          {!isPersisted && (
            <section
              aria-labelledby="ai-interpretation-title"
              className="panel result-panel ai-interpretation-panel"
            >
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">AI-GENERATED · NOT A VERDICT</p>
                  <h2 id="ai-interpretation-title">AI interpretation</h2>
                </div>
              </div>
              {result.aiInterpretation?.status === 'available' ? (
                <>
                  <p className="body-copy">
                    {result.aiInterpretation.explanation}
                  </p>
                  <p className="ai-confidence">
                    AI-reported confidence: {result.aiInterpretation.confidence}
                    {' '}(not calibrated)
                  </p>
                  {result.aiInterpretation.techniques?.length > 0 && (
                    <div className="ai-techniques">
                      <h3>Possible manipulation techniques</h3>
                      {result.aiInterpretation.techniques.map((technique, index) => (
                        <article
                          className="ai-technique"
                          key={`${technique.type}-${index}`}
                        >
                          <strong>{techniqueLabel(technique.type)}</strong>
                          <p>{technique.explanation}</p>
                        </article>
                      ))}
                    </div>
                  )}
                  {result.aiInterpretation.safeNextSteps?.length > 0 && (
                    <div className="recommended-actions">
                      <h3>AI-suggested next steps</h3>
                      <ul className="check-list">
                        {result.aiInterpretation.safeNextSteps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p className="ai-uncertainty">
                    <strong>AI uncertainty:</strong>{' '}
                    {result.aiInterpretation.uncertainty}
                  </p>
                  <p className="small-muted">
                    AI interpretation is separate and does not change the
                    rule-based score, indicators, or evidence.
                  </p>
                </>
              ) : (
                <Notice kind="warning" title="Rules-only result">
                  {result.aiInterpretation?.uncertainty ??
                    'No AI interpretation was requested. The deterministic rule result remains available.'}
                </Notice>
              )}
            </section>
          )}

          <section aria-labelledby="indicators-title" className="panel result-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">WHAT STOOD OUT</p>
                <h2 id="indicators-title">Indicators to review</h2>
              </div>
              <span className="count-badge">{result.indicators?.length ?? 0}</span>
            </div>
            {result.indicators?.length ? (
              <div className="indicator-list">
                {result.indicators.map((indicator, index) => (
                  <article className="indicator-card" key={indicator.code ?? indicator.label}>
                    <span className={`indicator-number ${index === 0 ? 'indicator-number-warn' : ''}`}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <div className="indicator-card-heading">
                        <h3>{indicator.label}</h3>
                        <span className="indicator-meta">
                          {Number.isInteger(indicator.points) && (
                            <span>{indicator.points} pts</span>
                          )}
                          {indicator.severity && (
                            <span>{indicator.severity} severity</span>
                          )}
                          <span className="indicator-code">{indicator.code}</span>
                        </span>
                      </div>
                      <p>{indicator.reason}</p>
                      {indicator.matchedEvidence?.length > 0 && (
                        <ul className="matched-evidence">
                          {indicator.matchedEvidence.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <CircleHelp size={22} />
                <strong>No indicator details were returned.</strong>
                <span>This does not mean a message is safe or genuine.</span>
              </div>
            )}
          </section>

          <section aria-labelledby="evidence-title" className="panel result-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">WHAT IS KNOWN</p>
                <h2 id="evidence-title">Evidence and explanation</h2>
              </div>
              <FileText aria-hidden="true" className="heading-icon" size={19} />
            </div>
            {result.evidence?.length ? (
              <div className="evidence-list">
                {result.evidence.map((item, index) => (
                  <div className="evidence-item" key={`${item.type ?? 'evidence'}-${index}`}>
                    <span>{item.type ?? 'Evidence'}</span>
                    <p>{item.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="body-copy">
                No specific matched text was returned. The absence of an
                evidence excerpt is not proof that the message is genuine.
              </p>
            )}
            {result.safeNextSteps?.length > 0 && (
              <div className="recommended-actions">
                <h3>Recommended actions</h3>
                <ul className="check-list">
                  {result.safeNextSteps.map((step) => <li key={step}>{step}</li>)}
                </ul>
              </div>
            )}
          </section>

          {!isPersisted && (
            <section
              aria-labelledby="knowledge-evidence-title"
              className="panel result-panel knowledge-evidence-panel"
            >
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">CURATED OFFICIAL SOURCES</p>
                  <h2 id="knowledge-evidence-title">Knowledge-backed guidance</h2>
                </div>
                <FileText aria-hidden="true" className="heading-icon" size={19} />
              </div>
              {result.knowledgeBase?.status === 'available' &&
              result.knowledgeBase.sources?.length ? (
                <>
                  <p className="panel-subtitle">
                    These verified excerpts provide context, not proof about
                    the sender or this specific message.
                  </p>
                  <div className="knowledge-evidence-list">
                    {result.knowledgeBase.sources.map((source) => (
                      <article
                        className="knowledge-evidence-card"
                        key={source.chunkId}
                      >
                        <div className="knowledge-evidence-heading">
                          <div>
                            {isTrustedKnowledgeUrl(source.sourceUrl) ? (
                              <a
                                className="knowledge-evidence-title"
                                href={source.sourceUrl}
                                rel="noreferrer"
                                target="_blank"
                              >
                                {source.title} <ExternalLink size={14} />
                              </a>
                            ) : (
                              <strong className="knowledge-evidence-title">
                                {source.title}
                              </strong>
                            )}
                            <span>
                              {source.publisher}
                              {source.pageOrSection
                                ? ` · ${source.pageOrSection}`
                                : ''}
                            </span>
                          </div>
                          <span className="knowledge-relevance">
                            {Math.round(source.relevance * 100)}% relevance
                          </span>
                        </div>
                        <p>{source.excerpt}</p>
                        <span className="knowledge-source-date">
                          Retrieved {formatKnowledgeDate(source.retrievedAt)}
                          {source.lastVerifiedAt
                            ? ` · reviewed ${formatKnowledgeDate(source.lastVerifiedAt)}`
                            : ''}
                        </span>
                      </article>
                    ))}
                  </div>
                </>
              ) : (
                <Notice kind="warning" title={
                  result.knowledgeBase?.status === 'not_requested'
                    ? 'Knowledge retrieval was not requested'
                    : result.knowledgeBase?.status === 'disabled'
                      ? 'Knowledge retrieval is disabled'
                      : result.knowledgeBase?.status === 'unavailable' ||
                          result.knowledgeBase?.status === 'timeout' ||
                          result.knowledgeBase?.status === 'model_unavailable' ||
                          result.knowledgeBase?.status === 'invalid_response'
                        ? 'Local knowledge retrieval is unavailable'
                        : 'No reliable source evidence was found'
                }>
                  {result.knowledgeBase?.status === 'not_requested'
                    ? 'Opt in to local AI and knowledge retrieval before analysis to request curated guidance.'
                    : result.knowledgeBase?.status === 'disabled'
                      ? 'The server has not enabled local knowledge retrieval. Rule-based results remain available.'
                      : result.knowledgeBase?.status === 'unavailable' ||
                          result.knowledgeBase?.status === 'timeout' ||
                          result.knowledgeBase?.status === 'model_unavailable' ||
                          result.knowledgeBase?.status === 'invalid_response'
                        ? 'A local embedding service error prevented retrieval. No source-backed guidance is claimed.'
                        : 'No verified knowledge-base excerpt met the relevance threshold. This is not evidence that the message is safe or genuine.'}
                </Notice>
              )}
            </section>
          )}

          <section aria-labelledby="uncertainty-title" className="panel result-panel uncertainty-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">WHAT IS NOT KNOWN</p>
                <h2 id="uncertainty-title">Limits and uncertainty</h2>
              </div>
              <CircleHelp aria-hidden="true" className="heading-icon" size={19} />
            </div>
            <ul className="uncertainty-list">
              {(result.uncertainty ?? ['The submitted content could not be independently verified.']).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="small-muted">
              {result.analysisType === 'url'
                ? 'No strong URL indicators in this limited check do not prove that the website is safe.'
                : 'No strong indicators in a limited check would not prove that a message is genuine.'}
            </p>
          </section>
        </div>

        <aside className="result-side-column">
          <CreateIncidentCard
            analysisId={result.analysisId}
            language={result.language}
          />
          <section className="panel result-panel resource-panel">
            <p className="eyebrow">OFFICIAL RESOURCES</p>
            <h2>Verify through trusted channels</h2>
            <p className="panel-subtitle">
              {result.sources?.length
                ? 'These sources were returned with the analysis. Verify current guidance through the official site.'
                : isPersisted
                  ? 'No message-specific source is stored with this saved analysis. Verify current guidance through the official sites.'
                  : 'General official resource entry points are shown; this analysis did not retrieve message-specific sources.'}
            </p>
            {result.sources?.length ? result.sources.map((source) => {
              let safeUrl = null
              try {
                const parsed = new URL(source.url)
                if (['http:', 'https:'].includes(parsed.protocol)) safeUrl = parsed.href
              } catch {
                safeUrl = null
              }
              return safeUrl ? (
                <a href={safeUrl} key={`${source.title}-${safeUrl}`} rel="noreferrer" target="_blank">
                  {source.title ?? source.publisher ?? 'Official resource'} <ExternalLink size={14} />
                </a>
              ) : null
            }) : (
              <>
                <a href="https://www.rbi.org.in/" rel="noreferrer" target="_blank">
                  Reserve Bank of India <ExternalLink size={14} />
                </a>
                <a href="https://www.cybercrime.gov.in/" rel="noreferrer" target="_blank">
                  National Cyber Crime Reporting Portal <ExternalLink size={14} />
                </a>
              </>
            )}
            <div className="resource-verified">
              <Check size={14} /> Open official sites independently
            </div>
          </section>
          <Link className="text-link result-reanalyze" to="/analyze">
            Review another message <ArrowRight size={15} />
          </Link>
        </aside>
      </div>
    </>
  )
}
