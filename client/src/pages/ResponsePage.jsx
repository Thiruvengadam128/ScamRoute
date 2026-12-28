import { ArrowLeft, ExternalLink, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import Notice from '../components/Notice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { getAccessToken } from '../services/authToken.js'
import { getIncident, updateIncidentStatus } from '../services/incidentService.js'
import { formatDate } from '../utils/formatDate.js'

const exposureLabels = {
  en: {
    received_only: 'Received suspicious message',
    clicked_link: 'Clicked or opened a link',
    entered_details: 'Entered personal details',
    shared_otp_pin: 'Shared an OTP or PIN',
    transferred_money: 'Transferred money',
    installed_app: 'Installed an unfamiliar app',
    unsure: 'Not sure what happened',
  },
  ta: {
    received_only: 'சந்தேகமான செய்தி கிடைத்தது',
    clicked_link: 'இணைப்பைத் திறந்தது',
    entered_details: 'தனிப்பட்ட விவரங்களை உள்ளிட்டது',
    shared_otp_pin: 'OTP அல்லது PIN பகிர்ந்தது',
    transferred_money: 'பணம் அனுப்பியது',
    installed_app: 'அறியாத செயலியை நிறுவியது',
    unsure: 'என்ன நடந்தது எனத் தெரியவில்லை',
  },
}

const statusLabels = {
  en: { open: 'Open', in_progress: 'In progress', resolved: 'Resolved' },
  ta: { open: 'திறந்தது', in_progress: 'நடைபெறுகிறது', resolved: 'முடிந்தது' },
}

export default function ResponsePage() {
  const { id } = useParams()
  const location = useLocation()
  const [incident, setIncident] = useState(location.state?.incident ?? null)
  const [loading, setLoading] = useState(Boolean(getAccessToken() && !location.state?.incident))
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const requiresSignIn = !getAccessToken()
  usePageTitle('Incident response')

  useEffect(() => {
    if (!getAccessToken()) {
      return
    }

    getIncident(id)
      .then(({ incident: savedIncident }) => setIncident(savedIncident))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [id])

  async function handleStatusChange(event) {
    const status = event.target.value
    setPending(true)
    setError('')
    try {
      const { incident: updatedIncident } = await updateIncidentStatus(id, status)
      setIncident(updatedIncident)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  const language = incident?.language === 'ta' ? 'ta' : 'en'

  return (
    <>
      <Link className="back-link" to="/history"><ArrowLeft size={16} /> Back to incident history</Link>
      <PageHeader
        description="Practical next steps for the situation you recorded."
        eyebrow="CALM, PRIVATE SUPPORT"
        title="Incident response"
      />
      {requiresSignIn && (
        <Notice kind="warning" title="Sign in to view this incident">
          Incident details are private to your account. <Link to="/login">Sign in</Link> to continue.
        </Notice>
      )}
      {error && <Notice kind="error" title="Could not load or update this incident">{error}</Notice>}
      {loading && <p aria-live="polite" role="status">Loading incident…</p>}
      {!loading && !requiresSignIn && incident && (
        <>
          <Notice>
            Do not enter or share passwords, OTPs, PINs, or complete banking credentials.
            ScamRoute records only the situation category and safe response steps.
          </Notice>
          <section className="panel result-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">INCIDENT STATUS</p>
                <h2>{exposureLabels[language][incident.exposureState] ?? incident.exposureState}</h2>
              </div>
              <ShieldAlert aria-hidden="true" size={22} />
            </div>
            <p className="small-muted">Created {formatDate(incident.createdAt)} · Updated {formatDate(incident.updatedAt)}</p>
            {incident.analysis && (
              <p>
                Linked analysis: <Link className="inline-link" to={`/analysis/${incident.analysisId}`}>
                  {incident.analysis.category} · {incident.analysis.riskLevel}
                </Link>
              </p>
            )}
            <label className="field-label" htmlFor="incident-status">Update status</label>
            <select
              className="select-input"
              disabled={pending}
              id="incident-status"
              onChange={handleStatusChange}
              value={incident.status}
            >
              {Object.entries(statusLabels[language]).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </section>
          <section aria-labelledby="response-guidance-title" className="panel response-guidance">
            <p className="eyebrow">SAFE RESPONSE STEPS</p>
            <h2 id="response-guidance-title">{incident.guidance.title}</h2>
            <ol className="step-list">
              {incident.guidance.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
            {incident.exposureState === 'transferred_money' && (
              <a href="https://www.cybercrime.gov.in/" rel="noreferrer" target="_blank">
                National Cyber Crime Reporting Portal <ExternalLink size={14} />
              </a>
            )}
            <p className="guidance-footnote">
              This general guidance cannot guarantee account or device security. Contact your bank or service provider through an official channel.
            </p>
          </section>
        </>
      )}
    </>
  )
}
