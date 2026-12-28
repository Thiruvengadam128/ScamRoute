const GOOGLE_SAFE_BROWSING_ENDPOINT =
  'https://safebrowsing.googleapis.com/v4/threatMatches:find'
const VIRUSTOTAL_ENDPOINT = 'https://www.virustotal.com/api/v3/urls'
const MAX_RESPONSE_BYTES = 64 * 1024

async function readJsonResponse(response) {
  const declaredLength = Number(response.headers?.get?.('content-length'))
  if (Number.isFinite(declaredLength) && declaredLength > MAX_RESPONSE_BYTES) {
    await response.body?.cancel?.()
    return null
  }
  if (!response.body?.getReader) {
    let text
    try {
      text = await response.text()
    } catch {
      return null
    }
    if (Buffer.byteLength(text, 'utf8') > MAX_RESPONSE_BYTES) return null
    try {
      return JSON.parse(text)
    } catch {
      return null
    }
  }

  const reader = response.body.getReader()
  const chunks = []
  let totalBytes = 0
  let decoder = new TextDecoder()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      totalBytes += value.byteLength
      if (totalBytes > MAX_RESPONSE_BYTES) {
        await reader.cancel()
        return null
      }
      chunks.push(decoder.decode(value, { stream: true }))
    }
    chunks.push(decoder.decode())
  } catch {
    await reader.cancel()
    return null
  }

  try {
    return JSON.parse(chunks.join(''))
  } catch {
    return null
  }
}

function providerFailure(name, status) {
  return { name, status }
}

export function createGoogleSafeBrowsingProvider({
  apiKey,
  timeoutMs,
  fetchImpl = fetch,
}) {
  return Object.freeze({
    name: 'Google Safe Browsing',
    async lookup(url) {
      const endpoint = new URL(GOOGLE_SAFE_BROWSING_ENDPOINT)
      endpoint.searchParams.set('key', apiKey)
      let response
      try {
        response = await fetchImpl(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'error',
          body: JSON.stringify({
            client: { clientId: 'scamroute', clientVersion: '1.0' },
            threatInfo: {
              threatTypes: [
                'MALWARE',
                'SOCIAL_ENGINEERING',
                'UNWANTED_SOFTWARE',
                'POTENTIALLY_HARMFUL_APPLICATION',
              ],
              platformTypes: ['ANY_PLATFORM'],
              threatEntryTypes: ['URL'],
              threatEntries: [{ url }],
            },
          }),
          signal: AbortSignal.timeout(timeoutMs),
        })
      } catch (error) {
        return providerFailure(
          this.name,
          error?.name === 'AbortError' || error?.name === 'TimeoutError'
            ? 'timeout'
            : 'unavailable',
        )
      }

      if (response.status === 429) return providerFailure(this.name, 'rate_limited')
      if (!response.ok) return providerFailure(this.name, 'unavailable')
      const body = await readJsonResponse(response)
      if (!body || (body.matches !== undefined && !Array.isArray(body.matches))) {
        return providerFailure(this.name, 'invalid_response')
      }
      if (!body.matches?.length) {
        return { name: this.name, status: 'no_match', verdict: 'no_match' }
      }
      const threats = [
        ...new Set(
          body.matches
            .map((match) => match?.threatType)
            .filter((threatType) => typeof threatType === 'string'),
        ),
      ]
      return {
        name: this.name,
        status: 'match',
        verdict: 'malicious',
        threats,
      }
    },
  })
}

export function createVirusTotalProvider({
  apiKey,
  timeoutMs,
  fetchImpl = fetch,
}) {
  return Object.freeze({
    name: 'VirusTotal',
    async lookup(url) {
      const urlId = Buffer.from(url).toString('base64url')
      let response
      try {
        response = await fetchImpl(`${VIRUSTOTAL_ENDPOINT}/${urlId}`, {
          headers: { 'x-apikey': apiKey, Accept: 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(timeoutMs),
        })
      } catch (error) {
        return providerFailure(
          this.name,
          error?.name === 'AbortError' || error?.name === 'TimeoutError'
            ? 'timeout'
            : 'unavailable',
        )
      }

      if (response.status === 404) return providerFailure(this.name, 'not_found')
      if (response.status === 429) return providerFailure(this.name, 'rate_limited')
      if (!response.ok) return providerFailure(this.name, 'unavailable')

      const body = await readJsonResponse(response)
      const stats = body?.data?.attributes?.last_analysis_stats
      if (
        !stats ||
        !Number.isInteger(stats.malicious) ||
        !Number.isInteger(stats.suspicious)
      ) {
        return providerFailure(this.name, 'invalid_response')
      }
      if (stats.malicious > 0) {
        return {
          name: this.name,
          status: 'match',
          verdict: 'malicious',
          maliciousCount: stats.malicious,
          suspiciousCount: stats.suspicious,
        }
      }
      if (stats.suspicious > 0) {
        return {
          name: this.name,
          status: 'match',
          verdict: 'suspicious',
          maliciousCount: 0,
          suspiciousCount: stats.suspicious,
        }
      }
      return {
        name: this.name,
        status: 'no_match',
        verdict: 'no_match',
        maliciousCount: 0,
        suspiciousCount: 0,
      }
    },
  })
}

export function createUrlReputationService({ enabled, providers }) {
  return Object.freeze({
    async lookup({ consent, url, language }) {
      if (!consent) {
        return { status: 'not_requested', providers: [], language }
      }
      if (!enabled) {
        return { status: 'disabled', providers: [], language }
      }
      if (providers.length === 0) {
        return { status: 'unavailable', providers: [], language }
      }

      const results = await Promise.all(
        providers.map(async (provider) => {
          try {
            return await provider.lookup(url)
          } catch {
            return providerFailure(provider.name, 'unavailable')
          }
        }),
      )
      const completed = results.some(
        (provider) => provider.status === 'match' || provider.status === 'no_match',
      )
      const rateLimited = results.some(
        (provider) => provider.status === 'rate_limited',
      )
      return {
        status: completed ? 'available' : rateLimited ? 'rate_limited' : 'unavailable',
        providers: results,
        language,
      }
    },
  })
}
