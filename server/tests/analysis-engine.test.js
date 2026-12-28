import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analyzeMessage } from '../src/services/analysis/analysis.service.js'
import {
  createRedactedPreview,
  redactCredentials,
} from '../src/services/analysis/redaction.service.js'

const englishCases = [
  {
    category: 'phishing_link',
    text: 'Click this link to verify your account https://example.invalid/check',
  },
  {
    category: 'credential_request',
    text: 'Send your OTP 123456 to verify the transaction.',
  },
  {
    category: 'bank_kyc_impersonation',
    text: 'Your bank account will be blocked unless KYC is updated today.',
  },
  {
    category: 'urgent_payment',
    text: 'Transfer the fee immediately to release your package.',
  },
  {
    category: 'prize_scam',
    text: 'You won a lottery prize; pay a processing fee to claim it.',
  },
  {
    category: 'fake_job',
    text: 'Work from home job offer: pay a registration fee to start.',
  },
  {
    category: 'government_impersonation',
    text: 'The tax department says pay now or your Aadhaar service will be suspended.',
  },
  {
    category: 'threatening_language',
    text: 'Act now or face arrest and legal action.',
  },
  {
    category: 'remote_access_request',
    text: 'Install AnyDesk and grant remote access to receive support.',
  },
]

test('English examples trigger each requested detection category with evidence', () => {
  for (const { category, text } of englishCases) {
    const result = analyzeMessage(text)
    assert.ok(
      result.indicators.some((indicator) => indicator.category === category),
      `Expected category ${category} for: ${text}`,
    )
    assert.ok(
      result.indicators.every(
        (indicator) =>
          indicator.reason.length > 0 &&
          indicator.points > 0 &&
          indicator.matchedEvidence.length > 0,
      ),
    )
  }
})

test('Tamil and code-switched examples match supported patterns', () => {
  const tamilCases = [
    ['credential_request', 'உங்கள் OTP-ஐ பகிரவும்.'],
    ['bank_kyc_impersonation', 'KYC புதுப்பிக்காவிட்டால் வங்கி கணக்கு முடக்கப்படும்.'],
    ['urgent_payment', 'இன்று உடனே பணம் செலுத்துங்கள்.'],
    ['prize_scam', 'பரிசை பெற கட்டணம் அனுப்பவும்.'],
    ['fake_job', 'வேலை பெற பதிவு கட்டணம் செலுத்தவும்.'],
    ['government_impersonation', 'அரசு சேவை முடக்கப்படும், உடனே செலுத்துங்கள்.'],
    ['threatening_language', 'இன்று கடைசி எச்சரிக்கை, இல்லையெனில் கைது.'],
    ['remote_access_request', 'AnyDesk செயலியை நிறுவி அணுகல் அனுமதி கொடுங்கள்.'],
  ]

  for (const [category, text] of tamilCases) {
    const result = analyzeMessage(text, { language: 'ta' })
    assert.ok(
      result.indicators.some((indicator) => indicator.category === category),
      `Expected Tamil category ${category} for: ${text}`,
    )
  }

  const shortenedLink = analyzeMessage(
    'இந்த link-ஐ கிளிக் செய்து விவரங்களை புதுப்பிக்கவும் https://bit.ly/fake',
    { language: 'ta' },
  )
  assert.ok(
    shortenedLink.indicators.some(
      (indicator) => indicator.category === 'phishing_link',
    ),
  )
})

test('ordinary and explicitly cautionary messages remain inconclusive', () => {
  const harmlessMessages = [
    'Your bank statement is available in the official mobile app.',
    'Our recruiting team will schedule a free interview next week.',
    'The government published a public holiday calendar.',
    'I won a board-game prize last weekend.',
    'Never share your OTP 123456 or password with anyone.',
  ]

  for (const text of harmlessMessages) {
    const result = analyzeMessage(text)
    assert.equal(result.assessment, 'inconclusive', text)
    assert.equal(result.riskScore, 0, text)
    assert.match(result.summary, /does not mean the message is genuine or safe/i)
  }
})

test('risk scores are bounded and high-risk results remain cautious', () => {
  const result = analyzeMessage(
    'Your bank account will be blocked today. Send your OTP 123456 and install AnyDesk immediately.',
  )

  assert.ok(result.riskScore >= 60)
  assert.ok(result.riskScore <= 100)
  assert.equal(result.riskLevel, 'critical')
  assert.equal(result.assessment, 'high_risk')
  assert.match(result.summary, /verify through a channel you find independently/i)
  assert.ok(result.uncertainty.length > 0)
})

test('credential values are masked before detection and storage previews', () => {
  const text = 'Send OTP 123456 and password: fictional-secret-value.'
  const redacted = redactCredentials(text)
  const result = analyzeMessage(text)
  const preview = createRedactedPreview(text)

  for (const value of [redacted, preview, JSON.stringify(result)]) {
    assert.equal(value.includes('123456'), false)
    assert.equal(value.includes('fictional-secret-value'), false)
  }
  assert.ok(result.indicators.some((indicator) => indicator.code === 'CREDENTIAL_REQUEST'))
  assert.equal('originalText' in result, false)

  const tamilSecret = redactCredentials('உங்கள் கடவுச்சொல்: tamil-secret-value')
  assert.equal(tamilSecret.includes('tamil-secret-value'), false)
})
