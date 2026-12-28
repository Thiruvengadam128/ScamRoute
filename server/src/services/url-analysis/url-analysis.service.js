import { isIP } from 'node:net'
import { ApiError } from '../../utils/ApiError.js'

export const URL_RULES_VERSION = '1.0.0'

const riskLevels = [
  { maximum: 14, value: 'low' },
  { maximum: 34, value: 'medium' },
  { maximum: 59, value: 'high' },
  { maximum: 100, value: 'critical' },
]

const shortenerDomains = new Set([
  'bit.ly',
  'cutt.ly',
  'is.gd',
  'ow.ly',
  'rb.gy',
  'rebrand.ly',
  'tiny.cc',
  'tinyurl.com',
  't.co',
])

const unusualTlds = new Set([
  'click',
  'country',
  'gq',
  'loan',
  'men',
  'ml',
  'monster',
  'rest',
  'tk',
  'top',
  'work',
  'xyz',
])

const brands = [
  {
    name: 'SBI',
    domains: ['sbi.co.in', 'onlinesbi.sbi', 'statebankofindia.com'],
  },
  { name: 'HDFC', domains: ['hdfcbank.com'] },
  { name: 'ICICI', domains: ['icicibank.com'] },
  { name: 'Axis Bank', domains: ['axisbank.com'] },
  { name: 'RBI', domains: ['rbi.org.in'] },
  { name: 'Paytm', domains: ['paytm.com'] },
  { name: 'Google', domains: ['google.com'] },
  { name: 'Amazon', domains: ['amazon.com', 'amazon.in'] },
  { name: 'Microsoft', domains: ['microsoft.com'] },
]

const suspiciousTerms = [
  'account',
  'claim',
  'kyc',
  'login',
  'prize',
  'reward',
  'secure',
  'update',
  'verify',
]

const suspiciousQueryKeys = new Set([
  'callback',
  'continue',
  'next',
  'password',
  'pin',
  'redirect',
  'return',
  'session',
  'token',
  'url',
])

const copy = {
  en: {
    http: ['Unencrypted HTTP connection', 'The address uses HTTP rather than HTTPS. This does not prove fraud, but the connection does not provide the same transport encryption as HTTPS.'],
    ip: ['IP address used as the host', 'The URL uses a numeric IP address instead of a named domain, which is uncommon for public services and makes organisation identity harder to assess.'],
    shortener: ['URL shortener hides the destination', 'The hostname is a known link-shortening service. The final destination was not opened or checked.'],
    lookalike: ['Possible brand-name impersonation', 'A known organisation name appears in a different or slightly altered domain. This is a warning to verify the domain independently, not proof of impersonation.'],
    subdomains: ['Many subdomain levels', 'The hostname has multiple subdomain levels, which can make the actual registered domain harder to notice.'],
    terms: ['Multiple action-oriented URL terms', 'The address combines terms commonly used in account, KYC, reward, or verification lures. URL wording alone does not establish intent.'],
    query: ['Sensitive or redirect-style query parameter', 'The URL contains a parameter name often used for credentials, sessions, or redirects. Parameter values are hidden and were not submitted to reputation providers.'],
    tld: ['Unusual top-level domain pattern', 'The domain ends in a top-level domain sometimes seen in low-cost or abusive registrations. This alone is not evidence that the site is malicious.'],
    encoded: ['Percent-encoded path characters', 'The path contains encoded characters. Encoding is common on legitimate sites too, but can make a destination harder to read.'],
    long: ['Unusually long URL', 'The complete address is long enough to make its destination and parameters harder to inspect.'],
    path: ['Unusually long URL path', 'The path is unusually long and may obscure the meaningful part of the address.'],
    special: ['Many special characters in the address', 'The address contains an unusual number of punctuation characters, which can reduce readability.'],
    unusualPort: ['Unusual network port', 'The URL specifies a port other than the standard HTTP/HTTPS ports. This is not proof of malicious activity, but it is less common for public websites.'],
    credentials: ['Credentials embedded in the URL', 'The address contains user-info before the hostname. Do not reuse or share credentials embedded in links.'],
    punycode: ['Internationalized domain uses punycode', 'The hostname contains an encoded internationalized label. Similar-looking characters can be difficult to distinguish; this is not by itself proof of abuse.'],
    knownMalicious: ['Known malicious reputation match', 'An enabled reputation provider reported this URL as malicious. Provider reports can be incomplete or stale; avoid visiting it and verify through an independent official channel.'],
    reputationSuspicious: ['Suspicious reputation report', 'An enabled reputation provider reported suspicious activity for this URL. This is a signal to avoid visiting it while you verify independently.'],
  },
  ta: {
    http: ['குறியாக்கமற்ற HTTP இணைப்பு', 'இந்த முகவரி HTTPS-க்கு பதிலாக HTTP பயன்படுத்துகிறது. இது மோசடியை நிரூபிக்காது; ஆனால் இணைப்பு HTTPS அளவிலான பாதுகாப்பை வழங்காது.'],
    ip: ['IP முகவரி இணையதளப் பெயராக உள்ளது', 'பெயரிடப்பட்ட டொமைனுக்கு பதிலாக எண் IP முகவரி பயன்படுத்தப்பட்டுள்ளது; இதனால் அமைப்பின் அடையாளத்தை மதிப்பிடுவது கடினமாகலாம்.'],
    shortener: ['இணைப்பு சுருக்கி இலக்கை மறைக்கிறது', 'இந்த ஹோஸ்ட் அறியப்பட்ட URL சுருக்கி சேவையாகும். இறுதி இலக்கு திறக்கப்படவோ சரிபார்க்கப்படவோ இல்லை.'],
    lookalike: ['பிராண்ட் பெயர் போலியான பயன்பாடாக இருக்கலாம்', 'அறியப்பட்ட அமைப்பின் பெயர் வேறுபட்ட அல்லது சற்றே மாற்றப்பட்ட டொமைனில் உள்ளது. இது தனியாக மோசடியை நிரூபிக்காது; அதிகாரப்பூர்வ வழியில் சரிபார்க்கவும்.'],
    subdomains: ['பல துணை-டொமைன் நிலைகள்', 'பல துணை-டொமைன்கள் இருப்பதால் உண்மையான டொமைனை அடையாளம் காண்பது கடினமாகலாம்.'],
    terms: ['செயல்பாட்டைத் தூண்டும் பல சொற்கள்', 'கணக்கு, KYC, பரிசு அல்லது சரிபார்ப்பு மோசடிகளில் காணப்படும் சொற்கள் முகவரியில் இணைந்துள்ளன. சொற்கள் மட்டும் நோக்கத்தை நிரூபிக்காது.'],
    query: ['உணர்திறன் அல்லது வழிமாற்று அளவுரு', 'கடவுச்சொல், அமர்வு அல்லது வழிமாற்றுடன் தொடர்புடைய அளவுருப் பெயர் உள்ளது. அதன் மதிப்பு மறைக்கப்பட்டுள்ளது; புகழ் சேவைகளுக்கு அனுப்பப்படவில்லை.'],
    tld: ['வழக்கத்திற்கு மாறான மேல்-நிலை டொமைன்', 'இந்த டொமைன் சில நேரங்களில் குறைந்த செலவு அல்லது தவறான பதிவுகளில் காணப்படும் மேல்-நிலை டொமைனைப் பயன்படுத்துகிறது. இதுவே தீங்கிழைப்பை நிரூபிக்காது.'],
    encoded: ['URL பாதையில் குறியீட்டாக்கப்பட்ட எழுத்துகள்', 'பாதையில் குறியீட்டாக்கப்பட்ட எழுத்துகள் உள்ளன. இது சட்டபூர்வ தளங்களிலும் பொதுவானது; இருப்பினும் முகவரியைப் படிப்பது கடினமாகலாம்.'],
    long: ['வழக்கத்திற்கு மாறாக நீளமான URL', 'முகவரி நீளமாக இருப்பதால் அதன் இலக்கு மற்றும் அளவுருக்களை கவனிப்பது கடினமாகலாம்.'],
    path: ['வழக்கத்திற்கு மாறாக நீளமான URL பாதை', 'பாதை நீளமாக இருப்பதால் முகவரியின் முக்கிய பகுதி மறையலாம்.'],
    special: ['முகவரியில் பல சிறப்பு எழுத்துகள்', 'அதிக நிறுத்தற்குறிகள் முகவரியைப் படிப்பதை கடினமாக்கலாம்.'],
    unusualPort: ['வழக்கத்திற்கு மாறான இணைய துறை', 'URL வழக்கமான HTTP/HTTPS துறைக்கு மாறான துறையைப் பயன்படுத்துகிறது. இது தீங்கிழைப்பை நிரூபிக்காது; ஆனால் பொதுவான தளங்களில் அரிது.'],
    credentials: ['URL-இல் உள்நுழைவு விவரங்கள் உள்ளன', 'ஹோஸ்ட் பெயருக்கு முன் URL-இல் user-info உள்ளது. இணைப்புகளில் உள்ள உள்நுழைவு விவரங்களைப் பயன்படுத்தவோ பகிரவோ வேண்டாம்.'],
    punycode: ['சர்வதேச டொமைன் punycode-ஆக உள்ளது', 'ஹோஸ்ட் பெயரில் குறியீட்டாக்கப்பட்ட சர்வதேச எழுத்துகள் உள்ளன. ஒத்த எழுத்துகளை வேறுபடுத்துவது கடினமாகலாம்; இது மட்டும் தவறான பயன்பாட்டை நிரூபிக்காது.'],
    knownMalicious: ['தீங்கிழைக்கும் URL என புகழ் அறிக்கை', 'இயக்கப்பட்ட புகழ் சேவை இந்த URL-ஐ தீங்கிழைப்பதாக அறிக்கை செய்துள்ளது. அறிக்கைகள் முழுமையற்றதாகவோ பழையதாகவோ இருக்கலாம்; திறக்காமல் அதிகாரப்பூர்வ வழியில் சரிபார்க்கவும்.'],
    reputationSuspicious: ['சந்தேகத்திற்குரிய புகழ் அறிக்கை', 'இயக்கப்பட்ட புகழ் சேவை சந்தேகமான செயல்பாட்டை அறிக்கை செய்துள்ளது. தனியாகச் சரிபார்க்கும் வரை இதைத் திறக்க வேண்டாம்.'],
  },
}

function isPrivateIpv4(hostname) {
  const octets = hostname.split('.').map(Number)
  if (octets.length !== 4 || octets.some((part) => part < 0 || part > 255)) {
    return false
  }
  const [first, second] = octets

  return (
    first === 0 ||
    first === 10 ||
    first === 127 ||
    first >= 224 ||
    (first === 100 && second >= 64 && second <= 127) ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 &&
      (second === 0 ||
        second === 168 ||
        (second === 88 && octets[2] === 99))) ||
    (first === 198 && (second === 18 || second === 19 || second === 51)) ||
    (first === 203 && second === 0)
  )
}

function isNonPublicHost(hostname) {
  const host = hostname
    .toLowerCase()
    .replace(/^\[|\]$/gu, '')
    .replace(/\.$/u, '')
  const ipVersion = isIP(host)
  if (ipVersion === 4) return isPrivateIpv4(host)
  if (ipVersion === 6) {
    const normalized = host.toLowerCase()
    const firstHextet = Number.parseInt(normalized.split(':')[0], 16)
    const secondHextet = Number.parseInt(normalized.split(':')[1], 16)
    return Boolean(
      normalized === '::' ||
        normalized === '::1' ||
        normalized.startsWith('fc') ||
        normalized.startsWith('fd') ||
        normalized.startsWith('::ffff:') ||
        /^fe[89ab]/u.test(normalized) ||
        normalized.startsWith('ff') ||
        (firstHextet & 0xe000) !== 0x2000 ||
        firstHextet === 0x2002 ||
        (firstHextet === 0x2001 &&
          (secondHextet <= 0x01ff || secondHextet === 0x0db8)),
    )
  }
  return (
    host === 'localhost' ||
    ['.localhost', '.local', '.internal', '.test', '.invalid', '.arpa'].some((suffix) =>
      host.endsWith(suffix),
    )
  )
}

function safeQueryKeys(url) {
  return [
    ...new Set(
      [...url.searchParams.keys()]
        .map((key) => key.toLowerCase())
        .filter((key) => /^[a-z0-9_-]{1,40}$/u.test(key)),
    ),
  ].slice(0, 20)
}

function sanitizedUrl(url) {
  const safe = new URL(url)
  safe.username = ''
  safe.password = ''
  safe.hash = ''
  let redactFollowingSegment = false
  safe.pathname = safe.pathname
    .split('/')
    .map((segment) => {
      let decoded = segment
      try {
        decoded = decodeURIComponent(segment)
      } catch {
        decoded = segment
      }
      const lower = decoded.toLowerCase()
      if (redactFollowingSegment) {
        redactFollowingSegment = false
        return '[REDACTED]'
      }
      if (/^(?:token|session|secret|password|passcode|otp|pin|key|code)$/iu.test(lower)) {
        redactFollowingSegment = true
        return segment
      }
      if (
        decoded.length > 24 ||
        /\d{5,}/u.test(decoded) ||
        decoded.includes('@') ||
        /^[a-z0-9_-]{16,}$/iu.test(decoded)
      ) {
        return '[REDACTED]'
      }
      return segment
    })
    .join('/')
  const query = [...safeQueryKeys(url)].map(
    (key) => `${encodeURIComponent(key)}=[REDACTED]`,
  )
  safe.search = query.length ? `?${query.join('&')}` : ''
  return safe.href
}

function addIndicator(indicators, language, code, points, severity, evidence) {
  const text = copy[language][code]
  indicators.push({
    code: code.toUpperCase(),
    category: code.includes('Reputation') || code.includes('Malicious')
      ? 'reputation'
      : 'url_structure',
    label: text[0],
    reason: text[1],
    points,
    severity,
    matchedEvidence: [evidence.slice(0, 180)],
  })
}

function editDistanceAtMostOne(left, right) {
  if (Math.abs(left.length - right.length) > 1) return false
  let leftIndex = 0
  let rightIndex = 0
  let differences = 0
  while (leftIndex < left.length && rightIndex < right.length) {
    if (left[leftIndex] === right[rightIndex]) {
      leftIndex += 1
      rightIndex += 1
      continue
    }
    differences += 1
    if (differences > 1) return false
    if (left.length > right.length) leftIndex += 1
    else if (right.length > left.length) rightIndex += 1
    else {
      leftIndex += 1
      rightIndex += 1
    }
  }
  if (leftIndex < left.length || rightIndex < right.length) differences += 1
  return differences <= 1
}

function brandMismatch(hostname) {
  const host = hostname.toLowerCase()
  for (const brand of brands) {
    const token = brand.name.toLowerCase().replace(/[^a-z]/gu, '')
    if (brand.domains.some((domain) => host === domain || host.endsWith(`.${domain}`))) {
      continue
    }
    const labels = host.split('.')
    if (host.includes(token)) return brand.name
    if (
      labels.some(
        (label) =>
          label.length >= 4 &&
          token.length >= 4 &&
          editDistanceAtMostOne(label, token) &&
          label !== token,
      )
    ) {
      return brand.name
    }
  }
  return null
}

function safeAnalysisText(url, queryKeys) {
  const path = url.pathname.toLowerCase()
  const terms = suspiciousTerms.filter((term) => path.includes(term))
  const sensitiveKeys = queryKeys.filter((key) => suspiciousQueryKeys.has(key))
  const hostname = url.hostname.replace(/^\[|\]$/gu, '')
  return `URL structure: ${url.protocol.slice(0, -1)} connection; ${isIP(hostname) ? 'IP literal host' : 'named host'}; recognized path terms: ${terms.join(', ') || 'none'}; sensitive or redirect-style query names: ${sensitiveKeys.join(', ') || 'none'}`
}

export function analyzeUrlStructure(rawUrl, { language = 'en' } = {}) {
  let parsed
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new ApiError(400, 'INVALID_URL', 'Enter a valid complete HTTP or HTTPS URL.')
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) {
    throw new ApiError(400, 'INVALID_URL', 'Only complete HTTP or HTTPS URLs can be analyzed.')
  }
  if (isNonPublicHost(parsed.hostname)) {
    throw new ApiError(
      400,
      'NON_PUBLIC_URL',
      'Local, private, and reserved destination hosts cannot be analyzed.',
    )
  }

  const indicators = []
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/gu, '')
  const hostnameIsIp = isIP(hostname) !== 0
  const queryKeys = safeQueryKeys(parsed)
  const pathname = parsed.pathname
  const addressLength = rawUrl.length
  const labels = hostname.split('.')

  if (parsed.protocol === 'http:') {
    addIndicator(indicators, language, 'http', 5, 'low', 'Scheme is HTTP')
  }
  if (hostnameIsIp) {
    addIndicator(indicators, language, 'ip', 20, 'medium', `Host is a public ${isIP(hostname) === 4 ? 'IPv4' : 'IPv6'} address`)
  }
  if ([...shortenerDomains].some((domain) => hostname === domain || hostname.endsWith(`.${domain}`))) {
    addIndicator(indicators, language, 'shortener', 15, 'medium', 'Host matches a known URL-shortening domain')
  }
  const brand = brandMismatch(hostname)
  if (brand) {
    addIndicator(indicators, language, 'lookalike', 25, 'high', `Host contains a brand-like label for ${brand} outside its listed known domains`)
  }
  if (labels.length > 4) {
    addIndicator(indicators, language, 'subdomains', 15, 'medium', `Host has ${labels.length - 2} subdomain levels`)
  }

  const terms = `${hostname} ${pathname}`.toLowerCase()
  const termMatches = suspiciousTerms.filter((term) => terms.includes(term))
  if (termMatches.length >= 2) {
    addIndicator(indicators, language, 'terms', 12, 'medium', `URL terms: ${termMatches.slice(0, 5).join(', ')}`)
  }
  const matchedQueryKeys = queryKeys.filter((key) => suspiciousQueryKeys.has(key))
  if (matchedQueryKeys.length) {
    addIndicator(indicators, language, 'query', 15, 'medium', `Parameter names: ${matchedQueryKeys.slice(0, 5).join(', ')}`)
  }

  const tld = labels.at(-1) ?? ''
  if (unusualTlds.has(tld)) {
    addIndicator(indicators, language, 'tld', 10, 'low', `Top-level domain: .${tld}`)
  }
  if (/%[0-9a-f]{2}/iu.test(pathname) || /%[0-9a-f]{2}/iu.test(parsed.search)) {
    addIndicator(indicators, language, 'encoded', 5, 'low', 'Percent-encoded characters are present')
  }
  if (addressLength > 150) {
    addIndicator(indicators, language, 'long', 8, 'low', `URL length: ${addressLength} characters`)
  }
  if (pathname.length > 80) {
    addIndicator(indicators, language, 'path', 5, 'low', `Path length: ${pathname.length} characters`)
  }
  if ((rawUrl.match(/[!$&'()*+,;=:@%]/gu) ?? []).length >= 8) {
    addIndicator(indicators, language, 'special', 5, 'low', 'Many punctuation characters are present')
  }
  if (parsed.username || parsed.password) {
    addIndicator(indicators, language, 'credentials', 20, 'high', 'User-info is embedded before the hostname')
  }
  if (hostname.includes('xn--')) {
    addIndicator(indicators, language, 'punycode', 10, 'medium', 'Hostname uses punycode encoding')
  }
  if (parsed.port && !['80', '443'].includes(parsed.port)) {
    addIndicator(indicators, language, 'unusualPort', 5, 'low', 'A non-standard HTTP/HTTPS port is specified')
  }

  const riskScore = Math.min(100, indicators.reduce((total, item) => total + item.points, 0))
  const riskLevel = riskLevels.find(({ maximum }) => riskScore <= maximum)?.value ?? 'critical'
  const registeredHost = parsed.hostname.toLowerCase()
  const urlForDisplay = sanitizedUrl(parsed)
  const reputationUrl = `${parsed.protocol}//${registeredHost}${parsed.port ? `:${parsed.port}` : ''}/`
  const analysisText = safeAnalysisText(parsed, queryKeys)

  return {
    url: urlForDisplay,
    domain: registeredHost,
    scheme: parsed.protocol.slice(0, -1),
    topLevelDomain: tld,
    subdomainCount: Math.max(0, labels.length - 2),
    riskScore,
    riskLevel,
    indicators,
    evidence: indicators.flatMap((indicator) =>
      indicator.matchedEvidence.map((description) => ({
        type: indicator.code,
        description,
      })),
    ),
    analysisText,
    reputationUrl,
    queryKeys,
  }
}

export function addReputationAssessment(result, reputation) {
  const indicators = [...result.indicators]
  const malicious = reputation.providers.some(
    (provider) => provider.status === 'match' && provider.verdict === 'malicious',
  )
  const suspicious = reputation.providers.some(
    (provider) => provider.status === 'match' && provider.verdict === 'suspicious',
  )
  if (malicious) {
    addIndicator(indicators, reputation.language, 'knownMalicious', 70, 'critical', 'A configured reputation provider reported a malicious match')
  } else if (suspicious) {
    addIndicator(indicators, reputation.language, 'reputationSuspicious', 35, 'high', 'A configured reputation provider reported suspicious activity')
  }

  const riskScore = Math.min(100, indicators.reduce((total, item) => total + item.points, 0))
  const riskLevel = riskLevels.find(({ maximum }) => riskScore <= maximum)?.value ?? 'critical'
  const allProvidersChecked =
    reputation.providers.length > 0 &&
    reputation.providers.every((provider) => provider.status === 'no_match')
  const verdict = malicious
    ? 'known_malicious_match'
    : suspicious
      ? 'suspicious_reputation_match'
      : indicators.length
        ? 'suspicious_indicators_detected'
        : allProvidersChecked
          ? 'no_known_threats_found'
          : 'unable_to_verify'

  return {
    ...result,
    riskScore,
    riskLevel,
    indicators,
    evidence: indicators.flatMap((indicator) =>
      indicator.matchedEvidence.map((description) => ({
        type: indicator.code,
        description,
      })),
    ),
    verdict,
  }
}

export function buildUrlRecommendations(language, verdict) {
  if (language === 'ta') {
    return [
      'இந்த இணைப்பைத் திறக்காமல், அமைப்பின் அதிகாரப்பூர்வ செயலி அல்லது நீங்கள் தனியாகத் தேடும் இணையதளம் மூலம் சரிபார்க்கவும்.',
      'சந்தேகமான பக்கத்தில் OTP, PIN, கடவுச்சொல் அல்லது வங்கி விவரங்களை உள்ளிட வேண்டாம்.',
      ...(verdict === 'known_malicious_match' || verdict === 'suspicious_reputation_match'
        ? ['இந்த இணைப்பைத் திறக்கவோ மற்றவர்களுக்கு அனுப்பவோ வேண்டாம்.']
        : []),
    ]
  }
  return [
    'Do not open the link to test it. Verify the organisation through its official app or a website address you find independently.',
    'Never enter an OTP, PIN, password, or banking details on a page reached through an unsolicited link.',
    ...(verdict === 'known_malicious_match' || verdict === 'suspicious_reputation_match'
      ? ['Avoid opening or forwarding this link.']
      : []),
  ]
}

export function urlAnalysisLimitations(language, reputationStatus) {
  if (language === 'ta') {
    return [
      'இந்த ஆய்வு URL உரையை மட்டும் பார்க்கிறது; இணையதளத்தைத் திறக்கவோ அதன் உள்ளடக்கம், DNS, SSL அல்லது பதிவு வயதைச் சரிபார்க்கவோ இல்லை.',
      reputationStatus === 'not_requested'
        ? 'வெளிப்புற புகழ் சரிபார்ப்பு கோரப்படவில்லை.'
        : reputationStatus === 'available'
          ? 'புகழ் முடிவு சில சேவைகளின் தரவையே சார்ந்தது; புதிய அல்லது பதிவு செய்யப்படாத அச்சுறுத்தல்கள் இருக்கலாம்.'
          : 'வெளிப்புற புகழ் சேவை கிடைக்கவில்லை; இதனால் URL பாதுகாப்பானது என அர்த்தமில்லை.',
      'சந்தேகக் குறியீடுகள் இல்லாதது இணையதளம் பாதுகாப்பானது என்பதற்கான சான்றல்ல.',
    ]
  }
  return [
    'This check inspects the URL string only. It does not open the site or verify page content, DNS, TLS certificates, or registration age.',
    reputationStatus === 'not_requested'
      ? 'External reputation checks were not requested.'
      : reputationStatus === 'available'
        ? 'Reputation results cover only the enabled providers and may miss new or unreported threats.'
        : 'No external reputation result was available; this does not mean the URL is safe.',
    'The absence of detected indicators is not proof that the website is safe.',
  ]
}
