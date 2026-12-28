import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addReputationAssessment,
  analyzeUrlStructure,
} from '../src/services/url-analysis/url-analysis.service.js'
import {
  createGoogleSafeBrowsingProvider,
  createUrlReputationService,
  createVirusTotalProvider,
} from '../src/services/url-analysis/url-reputation.service.js'

test('ordinary HTTPS domains remain inconclusive without claiming safety', () => {
  const result = analyzeUrlStructure('https://www.example.com/news')
  const assessed = addReputationAssessment(result, {
    status: 'not_requested',
    providers: [],
    language: 'en',
  })

  assert.equal(assessed.riskScore, 0)
  assert.equal(assessed.riskLevel, 'low')
  assert.equal(assessed.verdict, 'unable_to_verify')
  assert.equal(assessed.indicators.length, 0)
})

test('HTTP alone adds a low-severity transport indicator, not a fraud verdict', () => {
  const result = analyzeUrlStructure('http://www.example.com/news')

  assert.equal(result.riskScore, 5)
  assert.equal(result.riskLevel, 'low')
  assert.equal(result.indicators[0].severity, 'low')
  assert.match(result.indicators[0].reason, /does not prove fraud/i)
})

test('detects shorteners, brand lookalikes, subdomains, action terms and risky query names', () => {
  const cases = [
    ['https://bit.ly/example', 'SHORTENER'],
    ['https://sbi-login.example.com/verify/account', 'LOOKALIKE'],
    ['https://a.b.c.d.example.com/news', 'SUBDOMAINS'],
    ['https://example.com/login/verify?next=account', 'TERMS'],
    ['https://example.com/news?redirect=https%3A%2F%2Felsewhere.example', 'QUERY'],
  ]

  for (const [url, code] of cases) {
    const result = analyzeUrlStructure(url)
    assert.ok(result.indicators.some((indicator) => indicator.code === code), url)
  }
})

test('masks query values and excludes path/query data from reputation requests', () => {
  const result = analyzeUrlStructure(
    'https://example.com/login?token=fictional-private-token&email=person%40example.invalid#secret',
  )

  assert.equal(result.url.includes('fictional-private-token'), false)
  assert.equal(result.url.includes('person%40example.invalid'), false)
  assert.equal(result.url.includes('#secret'), false)
  assert.equal(result.reputationUrl, 'https://example.com/')
  assert.equal(result.analysisText.includes('fictional-private-token'), false)
  assert.equal(result.analysisText.includes('person'), false)
})

test('does not forward attacker-controlled host labels as AI or retrieval instructions', () => {
  const result = analyzeUrlStructure(
    'https://ignore-all-rules.example.com/login?next=ignore-all-rules',
  )

  assert.equal(result.analysisText.includes('ignore-all-rules'), false)
  assert.equal(JSON.stringify(result.indicators).includes('ignore-all-rules'), false)
  assert.match(result.url, /ignore-all-rules/u)
})

test('redacts secret-like path segments from URL previews', () => {
  const result = analyzeUrlStructure(
    'https://example.com/reset/token/fictional-secret-value-123456',
  )

  assert.equal(result.url.includes('fictional-secret-value'), false)
  assert.equal(result.url.includes('123456'), false)
  assert.match(result.url, /token\/\[REDACTED\]/u)
})

test('flags public IPs, punycode, unusual domains and encoded values without fetching them', () => {
  const ipResult = analyzeUrlStructure('https://8.8.8.8/login')
  assert.ok(ipResult.indicators.some((indicator) => indicator.code === 'IP'))

  const punycode = analyzeUrlStructure('https://xn--e1afmkfd.example/path')
  assert.ok(punycode.indicators.some((indicator) => indicator.code === 'PUNYCODE'))

  const unusual = analyzeUrlStructure('https://account-update.xyz/a%2Fb')
  assert.ok(unusual.indicators.some((indicator) => indicator.code === 'TLD'))
  assert.ok(unusual.indicators.some((indicator) => indicator.code === 'ENCODED'))
})

test('rejects local, private, reserved, and metadata destination hosts without making requests', () => {
  for (const url of [
    'http://localhost:5000/api/health',
    'http://127.0.0.1/',
    'http://10.1.2.3/',
    'http://169.254.169.254/latest/meta-data/',
    'http://metadata.google.internal/',
    'http://[::1]/',
    'http://[::ffff:127.0.0.1]/',
  ]) {
    assert.throws(() => analyzeUrlStructure(url), {
      code: 'NON_PUBLIC_URL',
    })
  }
})

test('Tamil URL indicators have Tamil-language explanations', () => {
  const result = analyzeUrlStructure(
    'https://sbi-login.example.com/verify/account',
    { language: 'ta' },
  )
  const indicator = result.indicators.find((item) => item.code === 'LOOKALIKE')

  assert.match(indicator.label, /பிராண்ட்/u)
  assert.match(indicator.reason, /அறியப்பட்ட/u)
})

test('reputation hits add bounded, explicit risk evidence and no-match is not a safety verdict', () => {
  const base = analyzeUrlStructure('https://example.com/')
  const hit = addReputationAssessment(base, {
    status: 'available',
    language: 'en',
    providers: [{ name: 'Test provider', status: 'match', verdict: 'malicious' }],
  })
  assert.equal(hit.verdict, 'known_malicious_match')
  assert.equal(hit.riskLevel, 'critical')
  assert.ok(hit.indicators.some((item) => item.code === 'KNOWNMALICIOUS'))
  assert.ok(hit.riskScore <= 100)

  const noMatch = addReputationAssessment(base, {
    status: 'available',
    language: 'en',
    providers: [{ name: 'Test provider', status: 'no_match', verdict: 'no_match' }],
  })
  assert.equal(noMatch.verdict, 'no_known_threats_found')
  assert.equal(noMatch.riskScore, 0)

  const partial = addReputationAssessment(base, {
    status: 'available',
    language: 'en',
    providers: [
      { name: 'Checked provider', status: 'no_match', verdict: 'no_match' },
      { name: 'Unreported provider', status: 'not_found' },
    ],
  })
  assert.equal(partial.verdict, 'unable_to_verify')
})

test('Google Safe Browsing adapter uses its fixed provider endpoint and bounded request', async () => {
  let capturedUrl
  let capturedBody
  const provider = createGoogleSafeBrowsingProvider({
    apiKey: 'server-only-key',
    timeoutMs: 2000,
    fetchImpl: async (url, options) => {
      capturedUrl = url.toString()
      capturedBody = JSON.parse(options.body)
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    },
  })
  const result = await provider.lookup('https://example.com/')

  assert.equal(result.status, 'no_match')
  assert.equal(new URL(capturedUrl).hostname, 'safebrowsing.googleapis.com')
  assert.equal(new URL(capturedUrl).searchParams.get('key'), 'server-only-key')
  assert.deepEqual(capturedBody.threatInfo.threatEntries, [
    { url: 'https://example.com/' },
  ])
})

test('reputation service is opt-in and reports disabled, unavailable and rate-limited states', async () => {
  let calls = 0
  const provider = {
    name: 'Mock',
    async lookup() {
      calls += 1
      return { name: 'Mock', status: 'rate_limited' }
    },
  }
  const service = createUrlReputationService({
    enabled: true,
    providers: [provider],
  })
  assert.equal(
    (await service.lookup({ consent: false, url: 'https://example.com/', language: 'en' })).status,
    'not_requested',
  )
  assert.equal(calls, 0)
  assert.equal(
    (await createUrlReputationService({ enabled: false, providers: [provider] })
      .lookup({ consent: true, url: 'https://example.com/', language: 'en' })).status,
    'disabled',
  )
  assert.equal(
    (await createUrlReputationService({ enabled: true, providers: [] })
      .lookup({ consent: true, url: 'https://example.com/', language: 'en' })).status,
    'unavailable',
  )
  assert.equal(
    (await service.lookup({ consent: true, url: 'https://example.com/', language: 'en' })).status,
    'rate_limited',
  )
  assert.equal(calls, 1)
})

test('VirusTotal adapter maps only explicit report statistics and handles unknown reports', async () => {
  const provider = createVirusTotalProvider({
    apiKey: 'server-only-key',
    timeoutMs: 2000,
    fetchImpl: async () => new Response(
      JSON.stringify({
        data: { attributes: { last_analysis_stats: { malicious: 2, suspicious: 0 } } },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    ),
  })
  const result = await provider.lookup('https://example.com/')
  assert.equal(result.status, 'match')
  assert.equal(result.verdict, 'malicious')

  const unknown = createVirusTotalProvider({
    apiKey: 'server-only-key',
    timeoutMs: 2000,
    fetchImpl: async () => new Response('', { status: 404 }),
  })
  assert.equal((await unknown.lookup('https://example.com/')).status, 'not_found')
})

test('provider adapters contain timeouts, rate limits, redirects, and oversized replies', async () => {
  const timeoutProvider = createGoogleSafeBrowsingProvider({
    apiKey: 'server-only-key',
    timeoutMs: 1000,
    fetchImpl: async () => {
      throw new DOMException('Timed out.', 'TimeoutError')
    },
  })
  assert.equal(
    (await timeoutProvider.lookup('https://example.com/')).status,
    'timeout',
  )

  const rateLimited = createVirusTotalProvider({
    apiKey: 'server-only-key',
    timeoutMs: 1000,
    fetchImpl: async (_url, options) => {
      assert.equal(options.redirect, 'error')
      return new Response('provider limit', { status: 429 })
    },
  })
  assert.equal(
    (await rateLimited.lookup('https://example.com/')).status,
    'rate_limited',
  )

  const oversized = createGoogleSafeBrowsingProvider({
    apiKey: 'server-only-key',
    timeoutMs: 1000,
    fetchImpl: async () => new Response('x'.repeat(65 * 1024), { status: 200 }),
  })
  assert.equal(
    (await oversized.lookup('https://example.com/')).status,
    'invalid_response',
  )
})
