import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'parse5'
import { DocumentExtractionError } from './rag.errors.js'

export const MAX_KNOWLEDGE_DOCUMENT_BYTES = 10 * 1024 * 1024
export const MAX_EXTRACTED_TEXT_CHARACTERS = 300_000
const MAX_PDF_PAGES = 200
const STANDARD_FONTS_DIRECTORY = fileURLToPath(
  new URL('../../../node_modules/pdfjs-dist/standard_fonts/', import.meta.url),
)
const STANDARD_FONT_DATA_PATH = `${STANDARD_FONTS_DIRECTORY.replace(/\\/gu, '/')}/`
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu
const HAS_CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u
const EXECUTABLE_SIGNATURES = [
  Buffer.from([0x4d, 0x5a]),
  Buffer.from([0x7f, 0x45, 0x4c, 0x46]),
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.from([0xfe, 0xed, 0xfa, 0xce]),
  Buffer.from([0xfe, 0xed, 0xfa, 0xcf]),
  Buffer.from([0xcf, 0xfa, 0xed, 0xfe]),
  Buffer.from([0xca, 0xfe, 0xba, 0xbe]),
]
const SKIPPED_HTML_TAGS = new Set([
  'head',
  'nav',
  'aside',
  'script',
  'style',
  'noscript',
  'template',
  'iframe',
  'object',
  'svg',
  'canvas',
  'form',
])
const BLOCK_HTML_TAGS = new Set([
  'address',
  'article',
  'blockquote',
  'br',
  'dd',
  'div',
  'dl',
  'dt',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'li',
  'main',
  'ol',
  'p',
  'section',
  'table',
  'td',
  'th',
  'tr',
  'ul',
])

function cleanText(value) {
  return value
    .normalize('NFC')
    .replace(CONTROL_CHARACTERS, '')
    .replace(/\r\n?/gu, '\n')
    .replace(/[ \t]+\n/gu, '\n')
    .replace(/[ \t]{2,}/gu, ' ')
    .replace(/\n{3,}/gu, '\n\n')
    .trim()
}

function decodeUtf8(buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    throw new DocumentExtractionError('INVALID_TEXT_ENCODING')
  }
}

function extractHtmlText(html) {
  const document = parse(html)
  const textParts = []

  function visit(node) {
    if (node.tagName && SKIPPED_HTML_TAGS.has(node.tagName)) return
    if (node.nodeName === '#text') {
      textParts.push(node.value)
      return
    }
    if (node.tagName && BLOCK_HTML_TAGS.has(node.tagName)) {
      textParts.push('\n')
    }
    for (const child of node.childNodes ?? []) visit(child)
    if (node.tagName && BLOCK_HTML_TAGS.has(node.tagName)) {
      textParts.push('\n')
    }
  }

  visit(document)
  return cleanText(textParts.join(' '))
}

function validateFile(file) {
  if (!file?.buffer || !Buffer.isBuffer(file.buffer) || !file.buffer.length) {
    throw new DocumentExtractionError('EMPTY_DOCUMENT')
  }
  if (file.buffer.length > MAX_KNOWLEDGE_DOCUMENT_BYTES) {
    throw new DocumentExtractionError('DOCUMENT_TOO_LARGE')
  }

  const extension = extname(file.originalname ?? '').toLowerCase()
  const mime = (file.mimetype ?? '').toLowerCase()
  if (extension === '.pdf' && mime === 'application/pdf') return 'pdf'
  if (extension === '.txt' && mime === 'text/plain') return 'txt'
  if (
    extension === '.html' &&
    ['text/html', 'application/xhtml+xml'].includes(mime)
  ) {
    return 'html'
  }
  throw new DocumentExtractionError('UNSUPPORTED_DOCUMENT_TYPE')
}

async function extractPdf(buffer) {
  if (
    !buffer
      .toString('latin1', 0, Math.min(buffer.length, 1024))
      .includes('%PDF-')
  ) {
    throw new DocumentExtractionError('INVALID_DOCUMENT_SIGNATURE')
  }

  let document
  let loadingTask
  try {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
    loadingTask = getDocument({
      data: new Uint8Array(buffer),
      isEvalSupported: false,
      standardFontDataUrl: STANDARD_FONT_DATA_PATH,
      useSystemFonts: false,
    })
    document = await loadingTask.promise
    if (document.numPages < 1 || document.numPages > MAX_PDF_PAGES) {
      throw new DocumentExtractionError('PDF_PAGE_LIMIT_EXCEEDED')
    }

    const sections = []
    let totalCharacters = 0
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber)
      const content = await page.getTextContent()
      const pageText = cleanText(
        content.items
          .filter((item) => typeof item.str === 'string')
          .map((item) => item.str)
          .join(' '),
      )
      if (pageText) {
        totalCharacters += pageText.length
        if (totalCharacters > MAX_EXTRACTED_TEXT_CHARACTERS) {
          throw new DocumentExtractionError('EXTRACTED_TEXT_TOO_LARGE')
        }
        sections.push({ pageOrSection: `Page ${pageNumber}`, text: pageText })
      }
    }
    return sections
  } catch (error) {
    if (error instanceof DocumentExtractionError) throw error
    throw new DocumentExtractionError('UNREADABLE_DOCUMENT')
  } finally {
    await loadingTask?.destroy()
  }
}

export async function extractKnowledgeDocument(file) {
  const fileType = validateFile(file)
  let sections

  if (fileType === 'pdf') {
    sections = await extractPdf(file.buffer)
  } else {
    if (
      EXECUTABLE_SIGNATURES.some((signature) =>
        file.buffer.subarray(0, signature.length).equals(signature),
      )
    ) {
      throw new DocumentExtractionError('INVALID_DOCUMENT_SIGNATURE')
    }
    const decoded = decodeUtf8(file.buffer)
    if (HAS_CONTROL_CHARACTERS.test(decoded)) {
      throw new DocumentExtractionError('INVALID_TEXT_ENCODING')
    }
    if (fileType === 'html') {
      if (!/<(?:!doctype\s+html|html|head|body|main|article|section)\b/iu.test(decoded)) {
        throw new DocumentExtractionError('INVALID_DOCUMENT_SIGNATURE')
      }
      sections = [{ pageOrSection: 'HTML document', text: extractHtmlText(decoded) }]
    } else {
      sections = [{ pageOrSection: 'Text document', text: cleanText(decoded) }]
    }
    if (sections[0].text.length > MAX_EXTRACTED_TEXT_CHARACTERS) {
      throw new DocumentExtractionError('EXTRACTED_TEXT_TOO_LARGE')
    }
  }

  if (!sections.some(({ text }) => text.trim())) {
    throw new DocumentExtractionError('NO_EXTRACTABLE_TEXT')
  }

  return { fileType, sections }
}
