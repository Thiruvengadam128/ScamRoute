export class RagProviderError extends Error {
  constructor(code) {
    super(code)
    this.name = 'RagProviderError'
    this.code = code
  }
}

export class DocumentExtractionError extends Error {
  constructor(code) {
    super(code)
    this.name = 'DocumentExtractionError'
    this.code = code
  }
}
