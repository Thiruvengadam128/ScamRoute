import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CircleHelp,
  KeyRound,
  Link2,
  MessageCircle,
  Smartphone,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import Notice from '../components/Notice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { responseGuidance } from '../utils/demoData.js'
import { usePageTitle } from '../hooks/usePageTitle.js'

const choices = [
  { id: 'received', label: 'I only received it', icon: MessageCircle },
  { id: 'clicked', label: 'I opened a link', icon: Link2 },
  { id: 'details', label: 'I entered personal details', icon: UserRound },
  { id: 'otp', label: 'I shared an OTP or PIN', icon: KeyRound },
  { id: 'paid', label: 'I transferred money', icon: Banknote },
  { id: 'installed', label: 'I installed an unknown app', icon: Smartphone },
]

export default function ResponsePage() {
  const { id } = useParams()
  const location = useLocation()
  const [selected, setSelected] = useState(location.state?.exposure ?? '')
  const [showGuidance, setShowGuidance] = useState(false)
  const guidance = selected ? responseGuidance[selected] : null
  usePageTitle('Response centre')

  function chooseSituation(value) {
    setSelected(value)
    setShowGuidance(true)
  }

  return (
    <>
      <Link className="back-link" to={`/analysis/${id}`}><ArrowLeft size={16} /> Back to result</Link>
      <PageHeader
        description="There is no blame in asking for help. Choose the closest option to see practical guidance."
        eyebrow="CALM, PRACTICAL NEXT STEPS"
        title="What happened so far?"
      />
      <Notice>
        Do not share passwords, OTPs or PINs here. ScamRoute does not contact a
        bank, submit a report or perform actions on your behalf.
      </Notice>

      <div className="response-layout">
        <section aria-label="Choose what happened" className="response-choice-list">
          {choices.map(({ id: choiceId, label, icon: Icon }) => (
            <button
              aria-pressed={selected === choiceId}
              className={`response-choice ${selected === choiceId ? 'response-choice-selected' : ''}`}
              key={choiceId}
              onClick={() => chooseSituation(choiceId)}
              type="button"
            >
              <span className="response-choice-icon"><Icon size={19} /></span>
              <span>{label}</span>
              <ArrowRight aria-hidden="true" className="response-choice-arrow" size={16} />
            </button>
          ))}
          <button
            aria-pressed={selected === 'unsure'}
            className={`response-choice ${selected === 'unsure' ? 'response-choice-selected' : ''}`}
            onClick={() => {
              setSelected('unsure')
              setShowGuidance(true)
            }}
            type="button"
          >
            <span className="response-choice-icon"><CircleHelp size={19} /></span>
            <span>I’m not sure</span>
            <ArrowRight aria-hidden="true" className="response-choice-arrow" size={16} />
          </button>
        </section>

        <section aria-live="polite" className="panel response-guidance">
          {guidance && showGuidance ? (
            <>
              <div className="guidance-heading">
                <span className="guidance-icon"><CheckCircle2 size={21} /></span>
                <div>
                  <p className="eyebrow">SUGGESTED GUIDANCE</p>
                  <h2>{guidance.title}</h2>
                </div>
              </div>
              <p className="guidance-intro">{guidance.intro}</p>
              {selected === 'unsure' ? (
                <ul className="step-list">
                  <li>Pause and do not share more details or approve a payment.</li>
                  <li>Verify through the organisation’s official app or a trusted contact method.</li>
                  <li>If money or account access may be involved, contact your bank or provider promptly.</li>
                </ul>
              ) : (
                <ol className="step-list">
                  {guidance.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              )}
              {selected === 'paid' && (
                <div className="urgent-resource">
                  <strong>For suspected financial cyber fraud in India</strong>
                  <p>Contact your bank immediately, call 1930, and use the official reporting portal.</p>
                  <a href="https://www.cybercrime.gov.in/" rel="noreferrer" target="_blank">
                    National Cyber Crime Reporting Portal <ArrowRight size={15} />
                  </a>
                </div>
              )}
              <p className="guidance-footnote">
                Guidance is general information, not a guarantee that any step
                fully secures an account or device.
              </p>
            </>
          ) : (
            <div className="guidance-empty">
              <span className="guidance-icon"><CircleHelp size={21} /></span>
              <h2>Your next step can be simple.</h2>
              <p>Select an option to see guidance relevant to what happened.</p>
              <span className="small-muted">You can change your selection at any time.</span>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
