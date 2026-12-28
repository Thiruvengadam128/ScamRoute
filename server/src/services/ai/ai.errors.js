export class AiProviderError extends Error {
  constructor(code) {
    super(code)
    this.name = 'AiProviderError'
    this.code = code
  }
}
