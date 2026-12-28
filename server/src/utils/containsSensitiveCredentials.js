const sensitivePatterns = [
  /\b(?:otp|one[- ]time (?:password|code)|pin|cvv|cvc|security code)\b(?:\s+code)?\s*(?:(?:is|:|=|#|-)\s*)?\d{3,8}\b/i,
  /\b(?:password|passcode)\b\s*(?:(?:is|:|=|#)\s*)\S{4,}/i,
  /\b(?:card|account)\s*(?:number|no\.?)\s*(?:(?:is|:|=|#|-)\s*)?(?:\d[ -]?){8,19}\b/i,
]

export function containsSensitiveCredentials(value) {
  return (
    typeof value === 'string' &&
    sensitivePatterns.some((pattern) => pattern.test(value))
  )
}
