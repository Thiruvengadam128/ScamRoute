import {
  AlertTriangle,
  ArrowRight,
  FileImage,
  FileText,
  Link2,
  LoaderCircle,
  MessageSquareText,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Notice from '../components/Notice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { useLanguage } from '../hooks/useLanguage.js'
import { usePageTitle } from '../hooks/usePageTitle.js'
import {
  analyzeImage,
  analyzeText,
  analyzeUrl,
  getAiStatus,
} from '../services/analysisService.js'

const inputTabs = [
  { id: 'text', label: 'Text message', icon: MessageSquareText },
  { id: 'screenshot', label: 'Screenshot', icon: FileImage },
  { id: 'email', label: 'Email content', icon: FileText },
  { id: 'url', label: 'Suspicious URL', icon: Link2 },
]

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg']

export default function AnalyzePage() {
  const location = useLocation()
  const [inputType, setInputType] = useState(
    location.pathname === '/analyze/url' ? 'url' : 'text',
  )
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState(null)
  const [ocrLanguage, setOcrLanguage] = useState('en')
  const [ocrStatus, setOcrStatus] = useState('idle')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [extractionProgress, setExtractionProgress] = useState(0)
  const [extractionStage, setExtractionStage] = useState('')
  const [extractedText, setExtractedText] = useState('')
  const [ocrConfidence, setOcrConfidence] = useState(null)
  const [ocrWarning, setOcrWarning] = useState('')
  const [ocrConfirmed, setOcrConfirmed] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [saveConsent, setSaveConsent] = useState(false)
  const [aiConsent, setAiConsent] = useState(false)
  const [reputationConsent, setReputationConsent] = useState(false)
  const [aiAvailability, setAiAvailability] = useState({
    status: 'checking',
    available: false,
  })
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const previewUrlRef = useRef('')
  const fileInputRef = useRef(null)
  const navigate = useNavigate()
  const { language, setLanguage } = useLanguage()
  usePageTitle(
    inputType === 'url'
      ? 'Analyze a URL'
      : inputType === 'email'
        ? 'Analyze email'
        : 'Analyze a message',
  )

  useEffect(() => {
    let active = true
    getAiStatus()
      .then((status) => {
        if (active) setAiAvailability(status)
      })
      .catch(() => {
        if (active) {
          setAiAvailability({ status: 'unavailable', available: false })
        }
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    },
    [],
  )

  function chooseInputType(nextType) {
    setInputType(nextType)
    setError('')
  }

  function setSelectedImage(nextFile) {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    previewUrlRef.current = nextFile ? URL.createObjectURL(nextFile) : ''
    setPreviewUrl(previewUrlRef.current)
    setFile(nextFile)
  }

  async function validateImage(selectedFile) {
    if (selectedFile.size === 0) {
      setError('The selected image is empty. Choose a PNG or JPEG screenshot.')
      return false
    }
    if (selectedFile.size > MAX_IMAGE_BYTES) {
      setError('The image must be 5 MB or smaller.')
      return false
    }

    let signature
    try {
      signature = new Uint8Array(
        await selectedFile.slice(0, 8).arrayBuffer(),
      )
    } catch {
      setError('Could not read the selected image. Choose another file.')
      return false
    }
    const isPng =
      signature.length === 8 &&
      signature[0] === 0x89 &&
      signature[1] === 0x50 &&
      signature[2] === 0x4e &&
      signature[3] === 0x47 &&
      signature[4] === 0x0d &&
      signature[5] === 0x0a &&
      signature[6] === 0x1a &&
      signature[7] === 0x0a
    const isJpeg =
      signature.length >= 3 &&
      signature[0] === 0xff &&
      signature[1] === 0xd8 &&
      signature[2] === 0xff
    const detectedType = isPng ? 'image/png' : isJpeg ? 'image/jpeg' : null
    if (
      !detectedType ||
      (selectedFile.type && selectedFile.type !== detectedType) ||
      !ALLOWED_IMAGE_TYPES.includes(detectedType)
    ) {
      setError('Choose a valid PNG or JPEG image.')
      return false
    }

    setError('')
    setSelectedImage(
      selectedFile.type
        ? selectedFile
        : new File([selectedFile], selectedFile.name, { type: detectedType }),
    )
    setOcrStatus('idle')
    setUploadProgress(0)
    setExtractionProgress(0)
    setExtractionStage('')
    setExtractedText('')
    setOcrConfidence(null)
    setOcrWarning('')
    setOcrConfirmed(false)
    return true
  }

  function clearImage() {
    setSelectedImage(null)
    setOcrStatus('idle')
    setUploadProgress(0)
    setExtractionProgress(0)
    setExtractionStage('')
    setExtractedText('')
    setOcrConfidence(null)
    setOcrWarning('')
    setOcrConfirmed(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleExtractText() {
    if (!file) {
      setError('Choose a PNG or JPEG screenshot first.')
      return
    }

    setError('')
    setOcrStatus('extracting')
    setUploadProgress(0)
    setExtractionProgress(0)
    setExtractionStage('Preparing your screenshot')
    setExtractedText('')
    setOcrConfidence(null)
    setOcrWarning('')
    setOcrConfirmed(false)

    try {
      const result = await analyzeImage(file, ocrLanguage, {
        onUploadProgress: ({ percent }) => setUploadProgress(percent),
        onResponseProgress: ({ stage, progress }) => {
          setExtractionStage(
            stage === 'recognizing' ? 'Reading text' : 'Preparing OCR',
          )
          setExtractionProgress(progress)
        },
      })
      setExtractedText(result.extractedText)
      setOcrConfidence(result.confidence)
      setOcrWarning(result.warnings?.join(' ') ?? '')
      setOcrStatus('complete')
    } catch (requestError) {
      setOcrStatus('error')
      setError(requestError.message)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (
      (inputType === 'text' || inputType === 'email') &&
      !text.trim()
    ) {
      setError('Enter message content to continue.')
      return
    }
    if (
      inputType === 'screenshot' &&
      (ocrStatus !== 'complete' || !extractedText.trim() || !ocrConfirmed)
    ) {
      setError('Review the extracted text and confirm it before analysis.')
      return
    }
    if (inputType === 'url') {
      try {
        const parsedUrl = new URL(url.trim())
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
          setError('Only web links beginning with http:// or https:// can be checked.')
          return
        }
      } catch {
        setError('Enter a complete web address, such as https://example.com.')
        return
      }
    }

    setPending(true)
    try {
      const result = inputType === 'url'
        ? await analyzeUrl(url.trim(), language, {
            saveConsent,
            aiConsent,
            reputationConsent,
          })
        : await analyzeText(
          (inputType === 'screenshot' ? extractedText : text).trim(),
          language,
          inputType === 'email' ? 'email' : 'text',
          saveConsent,
          aiConsent,
        )
      navigate('/analysis/latest', { state: { result } })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <PageHeader
        description={
          inputType === 'url'
            ? 'Inspect visible URL characteristics, evidence, and uncertainty without opening the site.'
            : 'Review a suspicious message and learn which details may deserve a closer look.'
        }
        eyebrow="PRIVATE BY DEFAULT"
        title={inputType === 'url' ? 'Review a suspicious web address' : 'What would you like to check?'}
      />

      <div className="analysis-layout">
        <section aria-labelledby="analysis-form-title" className="panel analysis-panel">
          <h2 className="sr-only" id="analysis-form-title">Choose what to analyze</h2>
          <div aria-label="Choose input type" className="analysis-tabs" role="tablist">
            {inputTabs.map(({ id, label, icon: Icon }) => (
              <button
                aria-selected={inputType === id}
                className={`analysis-tab ${inputType === id ? 'analysis-tab-active' : ''}`}
                id={`tab-${id}`}
                key={id}
                onClick={() => chooseInputType(id)}
                role="tab"
                type="button"
              >
                <Icon aria-hidden="true" size={17} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <p className="analysis-phase-note">
            Text messages, screenshots, email content, and URLs are analyzed
            through the connected ScamRoute API.
          </p>

          <form
            aria-labelledby={`tab-${inputType}`}
            className="analysis-form"
            onSubmit={handleSubmit}
            role="tabpanel"
          >
            {inputType === 'text' && (
              <>
                <label className="field-label" htmlFor="message-text">Paste the message</label>
                <p className="field-hint">Include the wording that made you unsure. You can remove names or phone numbers first.</p>
                <textarea
                  className="text-input text-area"
                  id="message-text"
                  maxLength="6000"
                  onChange={(event) => setText(event.target.value)}
                  placeholder="Paste a suspicious SMS or WhatsApp message here…"
                  rows="8"
                  value={text}
                />
                <div className="textarea-meta">
                  <span>Do not include passwords, OTPs, PINs or card security codes.</span>
                  <span>{text.length}/6000</span>
                </div>
              </>
            )}
            {inputType === 'email' && (
              <>
                <label className="field-label" htmlFor="email-content">Paste email content</label>
                <p className="field-hint">You may omit personal details and email signatures.</p>
                <textarea
                  className="text-input text-area"
                  id="email-content"
                  maxLength="6000"
                  onChange={(event) => setText(event.target.value)}
                  placeholder="Paste the email text here…"
                  rows="8"
                  value={text}
                />
                <div className="textarea-meta">
                  <span>Do not include passwords, OTPs, PINs or card security codes.</span>
                  <span>{text.length}/6000</span>
                </div>
              </>
            )}
            {inputType === 'screenshot' && (
              <div className="upload-area">
                <label className="field-label" htmlFor="screenshot">Upload a screenshot</label>
                <p className="field-hint">PNG or JPEG · Up to 5 MB · Processed in memory, not saved</p>
                <input
                  accept="image/png,image/jpeg"
                  className="sr-only"
                  id="screenshot"
                  onChange={(event) => {
                    const selectedFile = event.target.files?.[0]
                    if (selectedFile) void validateImage(selectedFile)
                  }}
                  ref={fileInputRef}
                  type="file"
                />
                {!file ? (
                  <button
                    className={`upload-dropzone ${dragging ? 'upload-dropzone-active' : ''}`}
                    onClick={() => fileInputRef.current?.click()}
                    onDragEnter={(event) => {
                      event.preventDefault()
                      setDragging(true)
                    }}
                    onDragLeave={(event) => {
                      event.preventDefault()
                      setDragging(false)
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault()
                      setDragging(false)
                      const droppedFile = event.dataTransfer.files?.[0]
                      if (droppedFile) void validateImage(droppedFile)
                    }}
                    type="button"
                  >
                    <span className="upload-icon"><Upload size={21} /></span>
                    <strong>Choose a screenshot</strong>
                    <span>or drag and drop an image here</span>
                  </button>
                ) : (
                  <div className="selected-image">
                    {previewUrl && (
                      <img
                        alt={`Preview of ${file.name}`}
                        className="image-preview"
                        src={previewUrl}
                      />
                    )}
                    <div className="selected-file">
                      <span className="selected-file-icon"><FileImage size={19} /></span>
                      <span><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(2)} MB · Not uploaded</small></span>
                      <button
                        aria-label="Remove selected screenshot"
                        className="icon-button"
                        disabled={ocrStatus === 'extracting'}
                        onClick={clearImage}
                        type="button"
                      >
                        <X size={18} />
                      </button>
                    </div>
                    <div className="image-actions">
                      <label className="field-label" htmlFor="ocr-language">OCR language</label>
                      <select
                        className="select-input language-select"
                        disabled={ocrStatus === 'extracting'}
                        id="ocr-language"
                        onChange={(event) => {
                          setOcrLanguage(event.target.value)
                          setOcrStatus('idle')
                          setExtractedText('')
                          setOcrConfidence(null)
                          setOcrWarning('')
                          setOcrConfirmed(false)
                        }}
                        value={ocrLanguage}
                      >
                        <option value="en">English</option>
                        <option value="ta">தமிழ் (Tamil)</option>
                      </select>
                      <button
                        className="button button-secondary"
                        disabled={ocrStatus === 'extracting'}
                        onClick={() => {
                          if (fileInputRef.current) fileInputRef.current.value = ''
                          fileInputRef.current?.click()
                        }}
                        type="button"
                      >
                        Replace image
                      </button>
                      <button
                        className="button button-primary"
                        disabled={ocrStatus === 'extracting'}
                        onClick={handleExtractText}
                        type="button"
                      >
                        {ocrStatus === 'extracting' ? (
                          <LoaderCircle className="spin" size={16} />
                        ) : (
                          <FileText size={16} />
                        )}
                        {ocrStatus === 'extracting' ? 'Extracting…' : 'Extract text'}
                      </button>
                    </div>
                  </div>
                )}
                {ocrStatus === 'extracting' && (
                  <div className="ocr-progress" aria-live="polite" role="status">
                    <div>
                      <span>{uploadProgress < 100 ? 'Uploading screenshot' : extractionStage}</span>
                      <span>{uploadProgress < 100 ? `${uploadProgress}%` : `${extractionProgress}%`}</span>
                    </div>
                    <progress
                      aria-label={uploadProgress < 100 ? 'Screenshot upload progress' : 'OCR extraction progress'}
                      max="100"
                      value={uploadProgress < 100 ? uploadProgress : extractionProgress}
                    />
                  </div>
                )}
                {ocrStatus === 'complete' && (
                  <div className="ocr-result">
                    <label className="field-label" htmlFor="extracted-text">
                      Review and correct extracted text
                    </label>
                    <p className="field-hint">
                      OCR can confuse characters and digits. Confirm the corrected
                      text before it is sent for scam analysis.
                    </p>
                    {ocrConfidence !== null && (
                      <p className="ocr-confidence">
                        OCR confidence: <strong>{ocrConfidence}%</strong>
                        {ocrWarning && <span>{ocrWarning}</span>}
                      </p>
                    )}
                    <textarea
                      className="text-input text-area"
                      id="extracted-text"
                      maxLength="6000"
                      onChange={(event) => {
                        setExtractedText(event.target.value)
                        setOcrConfirmed(false)
                      }}
                      rows="7"
                      value={extractedText}
                    />
                    <label className="ocr-confirm">
                      <input
                        checked={ocrConfirmed}
                        onChange={(event) => setOcrConfirmed(event.target.checked)}
                        type="checkbox"
                      />
                      I reviewed this text and confirm it is ready for analysis.
                    </label>
                  </div>
                )}
                <Notice kind="warning">
                  Never upload screenshots containing a real OTP, password,
                  PIN, or full payment detail. The image is processed locally
                  by this server and is not stored or sent to the AI provider.
                  Only text you review and confirm is sent for analysis.
                </Notice>
              </div>
            )}
            {inputType === 'url' && (
              <>
                <label className="field-label" htmlFor="suspicious-url">Suspicious web address</label>
                <p className="field-hint">Paste the URL as text. ScamRoute will not open it.</p>
                <div className="url-input-wrap">
                  <Link2 aria-hidden="true" size={18} />
                  <input
                    autoCapitalize="none"
                    autoComplete="url"
                    className="text-input"
                    id="suspicious-url"
                    maxLength="2048"
                    onChange={(event) => setUrl(event.target.value)}
                    placeholder="https://example.com"
                    spellCheck="false"
                    type="url"
                    value={url}
                  />
                </div>
                <Notice>
                  ScamRoute inspects the URL text only and never opens the
                  website. Do not visit suspicious links to test them. No
                  indicator or reputation result can guarantee that a site is
                  safe.
                </Notice>
                <div className="url-examples">
                  <p className="field-label">Test examples · not live evaluations</p>
                  <button
                    className="inline-link"
                    onClick={() => setUrl('https://example.com/login?next=account')}
                    type="button"
                  >
                    Example with account-related path terms
                  </button>
                  <button
                    className="inline-link"
                    onClick={() => setUrl('https://bit.ly/example')}
                    type="button"
                  >
                    Example shortened link
                  </button>
                </div>
              </>
            )}

            <div className="language-row">
              <div>
                <label className="field-label" htmlFor="explanation-language">Explanation language</label>
                <p className="field-hint">Choose the language for guidance.</p>
              </div>
              <select
                className="select-input language-select"
                id="explanation-language"
                onChange={(event) => setLanguage(event.target.value)}
                value={language}
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
              </select>
            </div>

            <div className="ai-availability" aria-live="polite" role="status">
              <span
                className={`ai-availability-indicator ai-availability-${aiAvailability.status}`}
              />
              <span>
                <strong>AI availability:</strong>{' '}
                {{
                  checking: 'Checking the server configuration…',
                  available: 'Local AI is available; it is optional.',
                  disabled: 'AI is disabled; rule-based analysis remains available.',
                  unavailable: 'Local AI is unavailable; rule-based analysis remains available.',
                  timeout: 'Local AI check timed out; rule-based analysis remains available.',
                  model_unavailable: 'The configured model is not installed; rule-based analysis remains available.',
                  invalid_response: 'The AI service returned an invalid status; rule-based analysis remains available.',
                }[aiAvailability.status] ?? 'AI status is unknown; rule-based analysis remains available.'}
              </span>
            </div>

            <div className="save-consent ai-consent">
              <label>
                <input
                  checked={aiConsent}
                  disabled={!aiAvailability.available}
                  onChange={(event) => setAiConsent(event.target.checked)}
                  type="checkbox"
                />
                {inputType === 'url'
                  ? 'Include sanitized URL details in optional local AI and knowledge retrieval'
                  : 'Include redacted text in optional local AI and knowledge retrieval'}
              </label>
              <p>
                When enabled, sanitized URL details or redacted text may be
                sent to the server-configured local Ollama chat and embedding
                models. Private history is not included. AI content is not a
                verdict and does not change rule scores or evidence.
              </p>
            </div>

            {inputType === 'url' && (
              <div className="save-consent">
                <label>
                  <input
                    checked={reputationConsent}
                    onChange={(event) => setReputationConsent(event.target.checked)}
                    type="checkbox"
                  />
                  Request optional external domain reputation checks
                </label>
                <p>
                  Only the domain (not the path, query, fragment, or URL
                  credentials) is sent to configured providers. This requires
                  provider keys and may be subject to their rate limits and
                  terms. Leave unchecked for local-only analysis.
                </p>
              </div>
            )}

            <div className="privacy-callout">
              <ShieldCheck aria-hidden="true" size={19} />
              <p>
                <strong>Privacy reminder</strong>
                <span>
                  {inputType === 'url'
                    ? 'Never include a password, OTP, PIN, or personal access token in a URL. URLs are not saved by default.'
                    : 'Never submit a real password, OTP, PIN, or full payment detail. The message is not saved by default.'}
                </span>
              </p>
            </div>

            <div className="save-consent">
              <label>
                <input
                  checked={saveConsent}
                  onChange={(event) => setSaveConsent(event.target.checked)}
                  type="checkbox"
                />
                Save a redacted preview and analysis to my history
              </label>
              <p>
                Saving requires sign-in. {inputType === 'url'
                  ? 'The URL is saved with credentials, query, fragment, and secret-like path values removed.'
                  : inputType === 'email'
                    ? 'The original email is never stored.'
                    : 'The original message is never stored.'}
                <Link to="/login"> Sign in</Link>
              </p>
            </div>

            {error && (
              <div className="form-error-box" role="alert">
                <AlertTriangle aria-hidden="true" size={18} />
                <span>{error}</span>
              </div>
            )}

            <button
              className="button button-primary button-full analyze-submit"
              disabled={
                pending ||
                (inputType === 'screenshot' &&
                  (ocrStatus !== 'complete' || !ocrConfirmed))
              }
              type="submit"
            >
              {pending ? <LoaderCircle className="spin" size={17} /> : <ShieldCheck size={17} />}
              {pending
                ? 'Sending request…'
                : inputType === 'screenshot'
                  ? 'Analyze reviewed text'
                  : inputType === 'url'
                    ? 'Analyze URL'
                    : inputType === 'email'
                      ? 'Analyze email'
                      : 'Analyze message'}
              {!pending && <ArrowRight className="button-trailing" size={17} />}
            </button>
            <p className="submit-footnote">
              {pending
                ? aiConsent
                  ? inputType === 'url'
                    ? 'Checking URL indicators and requested local AI and knowledge retrieval.'
                    : 'Running rules and the requested local AI explanation and knowledge retrieval.'
                  : 'Running the local rules-only check.'
                : inputType === 'url'
                  ? 'URL indicators and reputation results are not a safety guarantee.'
                  : 'Rules-based indicators are not a fraud verdict or probability.'}
            </p>
          </form>
        </section>

        <aside className="analysis-aside">
          <div className="panel aside-info-panel">
            <div className="aside-icon"><ShieldCheck size={20} /></div>
            <h2>A careful second look</h2>
            <p>
              ScamRoute is designed to explain indicators and uncertainty, not
              issue a guaranteed fraud verdict.
            </p>
            <ul className="check-list">
              <li>Understand why a detail may be concerning</li>
              <li>Review official safety guidance</li>
              <li>Choose practical next steps</li>
            </ul>
            <Link className="inline-link" to="/learn">
              Browse safety guides <ArrowRight size={15} />
            </Link>
          </div>
          <div className="aside-resource-card">
            <div className="resource-mini-icon"><ShieldCheck size={17} /></div>
            <div>
              <strong>Already lost money?</strong>
              <p>Contact your bank and call India’s 1930 helpline promptly.</p>
              <a href="https://www.cybercrime.gov.in/" rel="noreferrer" target="_blank">
                Visit official reporting portal
              </a>
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}
