import { ApiError } from '../../utils/ApiError.js'

const officialSources = new Map([
  ['i4c.mha.gov.in', 'Indian Cyber Crime Coordination Centre'],
  ['cybercrime.gov.in', 'National Cyber Crime Reporting Portal'],
  ['www.cybercrime.gov.in', 'National Cyber Crime Reporting Portal'],
  ['cert-in.org.in', 'CERT-In'],
  ['www.cert-in.org.in', 'CERT-In'],
  ['rbi.org.in', 'Reserve Bank of India'],
  ['www.rbi.org.in', 'Reserve Bank of India'],
])

export function getOfficialSource(value) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new ApiError(
      400,
      'UNTRUSTED_SOURCE_URL',
      'Use an HTTPS source URL on an approved official domain.',
    )
  }

  const publisher = officialSources.get(url.hostname.toLowerCase())
  if (
    url.protocol !== 'https:' ||
    !publisher ||
    url.username ||
    url.password ||
    url.port ||
    url.search
  ) {
    throw new ApiError(
      400,
      'UNTRUSTED_SOURCE_URL',
      'Use an HTTPS source URL on an approved official domain.',
    )
  }

  return { publisher, sourceUrl: url.href, hostname: url.hostname.toLowerCase() }
}

export function isApprovedOfficialSourceUrl(value) {
  try {
    getOfficialSource(value)
    return true
  } catch {
    return false
  }
}
