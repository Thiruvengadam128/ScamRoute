import { createHash } from 'node:crypto'

function splitLongToken(token, maxLength) {
  if (token.length <= maxLength) return [token]

  const parts = []
  for (let offset = 0; offset < token.length; offset += maxLength) {
    parts.push(token.slice(offset, offset + maxLength))
  }
  return parts
}

export function chunkSections(
  sections,
  { checksum, chunkSize = 650, overlap = 80 },
) {
  if (
    !Number.isInteger(chunkSize) ||
    chunkSize < 1 ||
    !Number.isInteger(overlap) ||
    overlap < 0 ||
    overlap >= chunkSize
  ) {
    throw new RangeError('Chunk overlap must be smaller than chunk size.')
  }

  const chunks = []
  for (const section of sections) {
    const words = section.text
      .trim()
      .split(/\s+/u)
      .flatMap((word) => splitLongToken(word, 8000))
      .filter(Boolean)

    for (let start = 0; start < words.length;) {
      let end = start
      let characterCount = 0
      while (end < words.length && end < start + chunkSize) {
        const nextLength = words[end].length + (end === start ? 0 : 1)
        if (end > start && characterCount + nextLength > 10000) break
        characterCount += nextLength
        end += 1
      }
      const text = words.slice(start, end).join(' ')
      const chunkIndex = chunks.length
      const chunkId = createHash('sha256')
        .update(`${checksum}\0${chunkIndex}\0${text}`, 'utf8')
        .digest('hex')

      chunks.push({
        chunkId,
        chunkIndex,
        text,
        pageOrSection: section.pageOrSection,
        tokenEstimate: end - start,
      })
      if (end === words.length) break
      start = Math.max(start + 1, end - overlap)
    }
  }
  return chunks
}
