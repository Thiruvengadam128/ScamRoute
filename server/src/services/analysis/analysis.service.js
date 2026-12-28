import { categoryLabels, scamRules } from './scamRules.js'
import { redactCredentials, sanitizeEvidence } from './redaction.service.js'

export const RULES_VERSION = '1.0.0'

const riskLevels = [
  { maximum: 14, value: 'low' },
  { maximum: 34, value: 'medium' },
  { maximum: 59, value: 'high' },
  { maximum: 100, value: 'critical' },
]

function isNegated(text, start, end) {
  const before = text.slice(Math.max(0, start - 48), start)
  const after = text.slice(end, Math.min(text.length, end + 28))

  return (
    /\b(?:never|do not|don't|dont|should not|shouldn't|avoid|not to)\b[^.!?\n]{0,35}$/iu.test(
      before,
    ) ||
    /^\s*(?:not\b|never\b|வேண்டாம்|கூடாது|செய்யாதீர்கள்|பகிராதீர்கள்|அனுப்பாதீர்கள்)/iu.test(
      after,
    )
  )
}

function findEvidence(text, patterns) {
  const evidence = new Set()

  for (const pattern of patterns) {
    const matcher = new RegExp(
      pattern.source,
      pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`,
    )

    for (const match of text.matchAll(matcher)) {
      if (isNegated(text, match.index, match.index + match[0].length)) {
        continue
      }

      const sanitized = sanitizeEvidence(match[0]).trim()
      if (sanitized) {
        evidence.add(sanitized)
      }
    }
  }

  return [...evidence].slice(0, 3)
}

export function analyzeMessage(input, { language = 'en' } = {}) {
  const normalizedText = redactCredentials(input.normalize('NFC'))
  const indicators = scamRules.flatMap((rule) => {
    const matchedEvidence = findEvidence(normalizedText, rule.patterns)
    if (matchedEvidence.length === 0) {
      return []
    }

    return [{
      code: rule.id,
      category: rule.category,
      label: rule.label,
      reason: rule.reason,
      points: rule.points,
      matchedEvidence,
    }]
  })
  indicators.sort(
    (left, right) =>
      right.points - left.points || left.code.localeCompare(right.code),
  )

  const riskScore = Math.min(
    100,
    indicators.reduce((total, indicator) => total + indicator.points, 0),
  )
  const riskLevel =
    riskLevels.find(({ maximum }) => riskScore <= maximum)?.value ?? 'critical'
  const assessment =
    riskScore >= 60
      ? 'high_risk'
      : indicators.length > 0
        ? 'suspicious'
        : 'inconclusive'
  const categories = [
    ...new Set(indicators.map(({ category }) => category)),
  ].map((code) => ({ code, label: categoryLabels[code] }))
  const category = categories[0]?.label ?? 'No specific category identified'

  const summary = {
    high_risk:
      'Several high-concern patterns were found. Treat the message cautiously and verify through a channel you find independently.',
    suspicious:
      'One or more patterns deserve a closer look. This is not proof of who sent the message or whether its claims are true.',
    inconclusive:
      'No matching warning patterns were found in this limited check. That is inconclusive and does not mean the message is genuine or safe.',
  }[assessment]

  const evidence = indicators.flatMap((indicator) =>
    indicator.matchedEvidence.map((description) => ({
      type: indicator.code,
      description,
    })),
  )

  return {
    category,
    categories,
    riskScore,
    riskLevel,
    assessment,
    summary,
    indicators,
    evidence,
    uncertainty: [
      'This rules-only check can miss new scam wording and can flag legitimate messages with similar language.',
      'The sender, claims, and any link destination were not independently verified; no website was opened.',
    ],
    safeNextSteps: [
      'Verify the request using the organisation’s official app or contact details you find independently.',
      'Do not share an OTP, PIN, password, or payment details in response to an unsolicited message.',
      'If you already sent money or shared account details, contact your bank or service provider through an official channel promptly.',
    ],
    language,
    rulesVersion: RULES_VERSION,
  }
}
