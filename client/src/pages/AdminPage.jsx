import {
  BookOpenCheck,
  Check,
  FileUp,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import Notice from '../components/Notice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import {
  getKnowledgeDocuments,
  importKnowledgeDocument,
  reindexKnowledgeDocument,
  updateKnowledgeVerification,
} from '../services/knowledgeService.js'

const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024

function formatDate(value) {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not recorded'
    : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date)
}

function statusClass(status) {
  if (status === 'verified') return 'source-current'
  if (status === 'rejected') return 'source-rejected'
  return 'source-review'
}

export default function AdminPage() {
  const [documents, setDocuments] = useState([])
  const [title, setTitle] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [language, setLanguage] = useState('en')
  const [publicationDate, setPublicationDate] = useState('')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  usePageTitle('Knowledge administration')

  async function loadDocuments() {
    try {
      const response = await getKnowledgeDocuments()
      setDocuments(response.documents)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    getKnowledgeDocuments()
      .then((response) => {
        if (active) setDocuments(response.documents)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  function chooseFile(nextFile) {
    setMessage('')
    setError('')
    if (!nextFile) {
      setFile(null)
      return
    }
    if (nextFile.size > MAX_DOCUMENT_BYTES) {
      setFile(null)
      setError('Documents must be 10 MB or smaller.')
      return
    }
    if (!/\.(?:pdf|txt|html)$/iu.test(nextFile.name)) {
      setFile(null)
      setError('Choose a PDF, TXT, or HTML document.')
      return
    }
    setFile(nextFile)
  }

  async function handleImport(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!file) {
      setError('Choose a document to import.')
      return
    }

    const body = new FormData()
    body.append('document', file)
    body.append('title', title)
    body.append('sourceUrl', sourceUrl)
    body.append('language', language)
    if (publicationDate) {
      body.append(
        'publicationDate',
        new Date(`${publicationDate}T00:00:00.000Z`).toISOString(),
      )
    }

    setPending(true)
    try {
      const response = await importKnowledgeDocument(body)
      setMessage(
        `${response.document.title} imported with ${response.chunkCount} chunks. It remains unverified until reviewed.`,
      )
      setTitle('')
      setSourceUrl('')
      setLanguage('en')
      setPublicationDate('')
      setFile(null)
      event.currentTarget.reset()
      await loadDocuments()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  async function handleVerification(document, verificationStatus) {
    setPending(true)
    setError('')
    setMessage('')
    try {
      await updateKnowledgeVerification(document.id, verificationStatus)
      setMessage(
        verificationStatus === 'verified'
          ? `${document.title} is now eligible for retrieval.`
          : `${document.title} is no longer eligible for retrieval.`,
      )
      await loadDocuments()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  async function handleReindex(document) {
    setPending(true)
    setError('')
    setMessage('')
    try {
      const response = await reindexKnowledgeDocument(document.id)
      setMessage(
        `${document.title}: ${response.chunksReindexed} chunks re-indexed with the configured local model.`,
      )
      await loadDocuments()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <PageHeader
        description="Import manually reviewed public guidance from approved Indian government sources."
        eyebrow="RESTRICTED · KNOWLEDGE CURATORS"
        title="Knowledge administration"
      />
      <div className="admin-warning">
        <ShieldCheck size={18} />
        <p>
          <strong>Curator access required.</strong> Imports are held in memory
          during processing. Only verified documents are retrieved; no source
          URLs are fetched by this application.
        </p>
      </div>
      {error && <Notice kind="warning" title="Request not completed">{error}</Notice>}
      {message && <p className="inline-success" role="status">{message}</p>}

      <section aria-labelledby="knowledge-import-title" className="panel admin-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">MANUAL CURATION</p>
            <h2 id="knowledge-import-title">Import official guidance</h2>
          </div>
          <FileUp aria-hidden="true" className="heading-icon" size={19} />
        </div>
        <p className="panel-subtitle">
          Accepted source domains: I4C, cybercrime.gov.in, CERT-In, and RBI.
          PDF, TXT, or HTML only; maximum 10 MB. Scanned PDFs are not OCRed.
        </p>
        <form className="knowledge-import-form" onSubmit={handleImport}>
          <label className="field-label" htmlFor="knowledge-title">Document title</label>
          <input
            className="text-input"
            id="knowledge-title"
            maxLength="300"
            onChange={(event) => setTitle(event.target.value)}
            required
            value={title}
          />

          <label className="field-label" htmlFor="knowledge-source-url">Original official URL</label>
          <input
            autoCapitalize="none"
            className="text-input"
            id="knowledge-source-url"
            maxLength="2048"
            onChange={(event) => setSourceUrl(event.target.value)}
            placeholder="https://www.rbi.org.in/..."
            required
            type="url"
            value={sourceUrl}
          />

          <div className="knowledge-fields-row">
            <div>
              <label className="field-label" htmlFor="knowledge-language">Document language</label>
              <select
                className="select-input language-select"
                id="knowledge-language"
                onChange={(event) => setLanguage(event.target.value)}
                value={language}
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="knowledge-publication-date">Publication date (optional)</label>
              <input
                className="text-input"
                id="knowledge-publication-date"
                onChange={(event) => setPublicationDate(event.target.value)}
                type="date"
                value={publicationDate}
              />
            </div>
          </div>

          <label className="field-label" htmlFor="knowledge-file">Document file</label>
          <input
            accept=".pdf,.txt,.html,application/pdf,text/plain,text/html"
            className="text-input knowledge-file-input"
            id="knowledge-file"
            onChange={(event) => chooseFile(event.target.files?.[0])}
            required
            type="file"
          />
          <p className="field-hint">
            Source organisation is assigned from the approved domain, not from
            uploaded document text. The file is not retained after ingestion.
          </p>
          <button className="button button-primary" disabled={pending} type="submit">
            {pending ? <LoaderCircle className="spin" size={16} /> : <FileUp size={16} />}
            {pending ? 'Processing…' : 'Import and index'}
          </button>
        </form>
      </section>

      <section aria-labelledby="knowledge-documents-title" className="panel admin-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">OFFICIAL-SOURCE LIBRARY</p>
            <h2 id="knowledge-documents-title">Knowledge documents</h2>
          </div>
          <button
            aria-label="Refresh knowledge document list"
            className="button button-outline button-small"
            disabled={loading || pending}
            onClick={() => {
              setError('')
              void loadDocuments()
            }}
            type="button"
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
        {loading ? (
          <p className="small-muted" role="status">Loading curated documents…</p>
        ) : documents.length === 0 ? (
          <div className="knowledge-empty">
            <BookOpenCheck size={22} />
            <strong>No knowledge documents have been imported.</strong>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Document</th>
                  <th scope="col">Retrieved</th>
                  <th scope="col">Review status</th>
                  <th scope="col">Index</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((document) => (
                  <tr key={document.id}>
                    <td>
                      <a
                        className="table-primary knowledge-source-link"
                        href={document.sourceUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {document.title}
                      </a>
                      <span className="table-secondary">
                        {document.publisher} · {document.fileType?.toUpperCase() ?? 'Unknown'}
                      </span>
                    </td>
                    <td>{formatDate(document.retrievedAt)}</td>
                    <td>
                      <span className={`source-status ${statusClass(document.verificationStatus)}`}>
                        <span />
                        {document.verificationStatus}
                      </span>
                      <span className="table-secondary">
                        {document.lastVerifiedAt ? `Reviewed ${formatDate(document.lastVerifiedAt)}` : 'Not reviewed'}
                      </span>
                    </td>
                    <td>
                      <span className="table-secondary">
                        {document.chunkCount} chunks
                        {document.embeddingModels?.length
                          ? ` · ${document.embeddingModels.join(', ')}`
                          : ' · no vectors'}
                      </span>
                      <div className="knowledge-row-actions">
                        {document.verificationStatus !== 'verified' && (
                          <button
                            className="button button-outline button-small"
                            disabled={pending}
                            onClick={() => void handleVerification(document, 'verified')}
                            type="button"
                          >
                            <Check size={14} /> Verify
                          </button>
                        )}
                        {document.verificationStatus === 'verified' && (
                          <button
                            className="button button-outline button-small"
                            disabled={pending}
                            onClick={() => void handleVerification(document, 'unverified')}
                            type="button"
                          >
                            Mark unverified
                          </button>
                        )}
                        <button
                          className="button button-outline button-small"
                          disabled={pending}
                          onClick={() => void handleReindex(document)}
                          type="button"
                        >
                          <RefreshCw size={14} /> Re-index
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
