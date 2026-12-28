import { AlertTriangle } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Notice from './Notice.jsx'
import { createIncident } from '../services/incidentService.js'

const exposureOptions = {
  en: [
    ['received_only', 'I only received the suspicious message'],
    ['clicked_link', 'I clicked or opened a link'],
    ['entered_details', 'I entered personal details'],
    ['shared_otp_pin', 'I shared an OTP or PIN'],
    ['transferred_money', 'I transferred money'],
    ['installed_app', 'I installed an unfamiliar app'],
    ['unsure', 'I am not sure'],
  ],
  ta: [
    ['received_only', 'சந்தேகமான செய்தியை மட்டும் பெற்றேன்'],
    ['clicked_link', 'இணைப்பைத் திறந்தேன்'],
    ['entered_details', 'தனிப்பட்ட விவரங்களை உள்ளிட்டேன்'],
    ['shared_otp_pin', 'OTP அல்லது PIN பகிர்ந்தேன்'],
    ['transferred_money', 'பணம் அனுப்பினேன்'],
    ['installed_app', 'அறியாத செயலியை நிறுவினேன்'],
    ['unsure', 'என்ன நடந்தது எனத் தெரியவில்லை'],
  ],
}

export default function CreateIncidentCard({ analysisId, language = 'en' }) {
  const navigate = useNavigate()
  const [exposureState, setExposureState] = useState('received_only')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const { incident } = await createIncident({
        analysisId,
        exposureState,
        language,
      })
      navigate(`/response/${incident.id}`, { state: { incident } })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="next-step-card">
      <div className="next-step-icon"><AlertTriangle size={20} /></div>
      <p className="eyebrow">INCIDENT RESPONSE</p>
      <h2>What happened so far?</h2>
      <p>Record the situation without entering any private codes or financial details.</p>
      {!analysisId ? (
        <Notice kind="warning" title="Save an analysis to create an incident">
          Sign in, then run the analysis again with the optional save consent enabled. <Link to="/login">Sign in</Link>
        </Notice>
      ) : (
        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="incident-exposure">Choose what happened</label>
          <select
            className="select-input"
            id="incident-exposure"
            onChange={(event) => setExposureState(event.target.value)}
            value={exposureState}
          >
            {(exposureOptions[language] ?? exposureOptions.en).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <p className="small-muted">Never enter an OTP, password, PIN, or complete banking credential.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-white button-full" disabled={pending} type="submit">
            {pending ? 'Saving incident…' : 'Save incident and view steps'}
          </button>
        </form>
      )}
    </section>
  )
}
