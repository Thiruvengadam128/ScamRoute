import {
  ArrowRight,
  FileImage,
  FileText,
  Link2,
  LockKeyhole,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'

const inputTypes = [
  { icon: MessageSquareText, label: 'Text messages', note: 'SMS and WhatsApp' },
  { icon: FileImage, label: 'Screenshots', note: 'Review extracted text' },
  { icon: FileText, label: 'Email content', note: 'Paste the message body' },
  { icon: Link2, label: 'Suspicious links', note: 'Check the URL string' },
]

export default function LandingPage() {
  usePageTitle('Understand the message')

  return (
    <div className="landing-page">
      <header className="marketing-nav">
        <Brand />
        <nav aria-label="Main">
          <a href="#how-it-works">How it works</a>
          <a href="#privacy">Privacy</a>
          <Link to="/learn">Safety library</Link>
        </nav>
        <div className="marketing-actions">
          <Link className="text-link" to="/login">
            Log in
          </Link>
          <Link className="button button-primary button-small" to="/analyze">
            Start analysis <ArrowRight size={16} />
          </Link>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="hero-copy">
            <div className="eyebrow-pill">
              <ShieldCheck size={15} />
              DIGITAL SAFETY, MADE CLEARER
            </div>
            <h1>
              Understand the message.
              <br />
              <span>Choose a safer next step.</span>
            </h1>
            <p className="hero-description">
              ScamRoute helps you review suspicious messages, notice common
              warning signs and find practical guidance — in English or Tamil.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" to="/analyze">
                Start an analysis <ArrowRight size={17} />
              </Link>
              <a className="button button-outline" href="#how-it-works">
                See how it works
              </a>
            </div>
            <div className="hero-reassurance">
              <LockKeyhole size={15} />
              <span>Privacy-first by design</span>
              <span className="reassurance-divider" />
              <span>No definitive “safe” verdicts</span>
            </div>
          </div>
          <div aria-label="Illustration of a message safety review" className="hero-visual">
            <span className="hero-preview-label">Illustrative preview</span>
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-shield">
              <ShieldCheck aria-hidden="true" size={72} strokeWidth={1.4} />
            </div>
            <div className="floating-card floating-message">
              <div className="floating-icon icon-blue">
                <MessageSquareText size={17} />
              </div>
              <div>
                <strong>Message received</strong>
                <small>Review warning signs</small>
              </div>
              <span className="floating-check">✓</span>
            </div>
            <div className="floating-card floating-indicator">
              <span className="indicator-dot" />
              <div>
                <strong>Urgency detected</strong>
                <small>One indicator to review</small>
              </div>
            </div>
            <div className="hero-visual-caption">
              <Sparkles size={15} />
              Clear explanations. Practical next steps.
            </div>
          </div>
        </section>

        <section className="landing-trust-row" id="privacy">
          <div>
            <LockKeyhole size={19} />
            <span>
              <strong>Your content stays yours</strong>
              <small>Saving is designed to be opt-in.</small>
            </span>
          </div>
          <div>
            <ShieldCheck size={19} />
            <span>
              <strong>Indicators, not verdicts</strong>
              <small>Understand what can and cannot be known.</small>
            </span>
          </div>
          <div>
            <FileText size={19} />
            <span>
              <strong>Grounded guidance</strong>
              <small>Official sources are shown with results.</small>
            </span>
          </div>
        </section>

        <section className="landing-section" id="how-it-works">
          <div className="section-intro">
            <p className="eyebrow">A CALMER WAY TO CHECK</p>
            <h2>One place to think through a suspicious message.</h2>
            <p>
              ScamRoute gives you a clear process without pretending to know
              more than the evidence supports.
            </p>
          </div>
          <div className="input-grid">
            {inputTypes.map(({ icon: Icon, label, note }, index) => (
              <article className="input-card" key={label}>
                <div className="input-card-top">
                  <span className="input-icon">
                    <Icon size={20} />
                  </span>
                  <span className="step-number">0{index + 1}</span>
                </div>
                <h3>{label}</h3>
                <p>{note}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-how">
          <div className="how-card">
            <p className="eyebrow">HOW SCAMROUTE HELPS</p>
            <h2>From uncertainty to a more informed next step.</h2>
            <div className="how-steps">
              <div><span>1</span><p><strong>Share what you received</strong><small>Paste text or select an input type.</small></p></div>
              <div><span>2</span><p><strong>Review the warning signs</strong><small>See indicators, evidence and uncertainty.</small></p></div>
              <div><span>3</span><p><strong>Choose what to do next</strong><small>Find calm, situation-specific guidance.</small></p></div>
            </div>
          </div>
          <div className="quote-card">
            <div className="quote-mark">“</div>
            <p>
              ScamRoute can help explain warning signs. It cannot prove that a
              message is safe or fraudulent.
            </p>
            <span>Our most important limitation</span>
            <Link to="/learn">Explore the safety library <ArrowRight size={15} /></Link>
          </div>
        </section>

        <section className="landing-cta">
          <div>
            <p className="eyebrow">TAKE A MOMENT BEFORE YOU ACT</p>
            <h2>Not sure about a message?</h2>
            <p>Review the signs and find a safer next step.</p>
          </div>
          <Link className="button button-white" to="/analyze">
            Start analysis <ArrowRight size={17} />
          </Link>
        </section>
      </main>

      <footer className="landing-footer">
        <Brand />
        <p>Understand the message. Spot the warning signs. Take safer next steps.</p>
        <span>© 2026 ScamRoute · An informational safety tool</span>
      </footer>
    </div>
  )
}
