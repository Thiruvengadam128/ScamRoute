const credentialPatterns = [
  /(\b(?:otp|one[- ]time (?:password|code)|pin|cvv|cvc|security code)\b(?:\s+code)?\s*(?:(?:is|:|=|#|-)\s*)?)\d{3,8}\b/giu,
  /(\b(?:otp|one[- ]time (?:password|code)|pin|verification code|security code)\b\s*(?:(?:is|:|=|#|-)\s*))([a-z0-9]{4,20})\b/giu,
  /(\b(?:one[- ]time password|password|passcode)\b\s*(?:(?:is|:|=|#)\s*))\S{4,}/giu,
  /(\b(?:card|account)\s*(?:number|no\.?)\s*(?:(?:is|:|=|#|-)\s*)?)(?:\d[ -]?){8,19}\b/giu,
  /((?:OTP|PIN|ஒருமுறை கடவுச்சொல்|ரகசிய குறியீடு|கடவுச்சொல்|ரகசிய எண்)\s*(?:(?:எண்|is|:|=|-)\s*))([a-z0-9._-]{3,60})\b/giu,
  /((?:கடவுச்சொல்|ரகசிய குறியீடு|ஒருமுறை கடவுச்சொல்)\s*(?:(?:is|:|=|-)\s*))\S{4,}/giu,
]

export function redactCredentials(value) {
  return credentialPatterns.reduce(
    (text, pattern) => text.replace(pattern, '$1[REDACTED]'),
    value,
  )
}

export function redactPersonalData(value) {
  return value
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu, '[EMAIL]')
    .replace(/\b(?:\+?91[-\s]?)?[6-9]\d{9}\b/gu, '[PHONE]')
    .replace(/\b[a-z0-9._-]+@[a-z0-9.-]+\b/giu, '[UPI ID]')
}

export function redactForAi(value) {
  return redactPersonalData(redactCredentials(value))
    .replace(/https?:\/\/[^\s<>"')]+/giu, '[LINK]')
    .replace(/www\.[^\s<>"')]+/giu, '[LINK]')
    .replace(/\b(?:\d[ -]?){8,19}\b/gu, '[NUMBER]')
}

export function sanitizeEvidence(value) {
  return redactPersonalData(redactCredentials(value))
    .replace(/https?:\/\/[^\s<>"')]+/giu, '[LINK]')
    .replace(/www\.[^\s<>"')]+/giu, '[LINK]')
    .slice(0, 180)
}

export function createRedactedPreview(value) {
  return redactPersonalData(redactCredentials(value))
    .replace(/https?:\/\/[^\s<>"')]+/giu, '[LINK]')
    .replace(/www\.[^\s<>"')]+/giu, '[LINK]')
    .slice(0, 1000)
}
