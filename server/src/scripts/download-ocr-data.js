import { randomUUID } from 'node:crypto'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const tessdataCommit = '87416418657359cb625c412a48b6e1d6d41c29bd'
const languages = ['eng', 'tam']
const serverDirectory = fileURLToPath(new URL('../../', import.meta.url))
const outputDirectory = join(serverDirectory, 'tessdata')

await mkdir(outputDirectory, { recursive: true })

for (const language of languages) {
  const sourceUrl = `https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/${tessdataCommit}/${language}.traineddata`
  const temporaryPath = join(
    outputDirectory,
    `.${language}.${randomUUID()}.part`,
  )

  try {
    const response = await fetch(sourceUrl, {
      redirect: 'error',
      signal: AbortSignal.timeout(60000),
    })
    if (!response.ok) {
      throw new Error(`Could not download the ${language} OCR data.`)
    }

    const contentType = response.headers.get('content-type') ?? ''
    const data = Buffer.from(await response.arrayBuffer())
    if (
      contentType.includes('text/html') ||
      data.length < 1024 * 1024 ||
      data.length > 30 * 1024 * 1024
    ) {
      throw new Error(`The downloaded ${language} OCR data failed validation.`)
    }

    await writeFile(temporaryPath, data, { flag: 'wx' })
    await rename(temporaryPath, join(outputDirectory, `${language}.traineddata`))
    console.log(`Installed ${language}.traineddata (${data.length} bytes).`)
  } finally {
    await rm(temporaryPath, { force: true })
  }
}
