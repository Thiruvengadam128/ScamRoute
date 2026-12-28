import {
  Bell,
  Check,
  ChevronRight,
  Globe2,
  LockKeyhole,
  Shield,
  Trash2,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import Notice from '../components/Notice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { useLanguage } from '../hooks/useLanguage.js'
import { usePageTitle } from '../hooks/usePageTitle.js'

export default function SettingsPage() {
  const [saveHistory, setSaveHistory] = useState(false)
  const [tips, setTips] = useState(true)
  const [status, setStatus] = useState('')
  const { language, setLanguage } = useLanguage()
  usePageTitle('Settings')

  return (
    <>
      <PageHeader
        description="Manage your language and privacy preferences. Changes are not stored in this frontend preview."
        eyebrow="YOUR PREFERENCES"
        title="Settings"
      />
      <Notice kind="warning">
        Preview only. Preferences are held in this browser tab and are not
        saved to an account.
      </Notice>
      <div className="settings-layout">
        <nav aria-label="Settings sections" className="settings-nav panel">
          <a className="settings-nav-active" href="#profile"><UserRound size={17} /> Profile</a>
          <a href="#preferences"><Globe2 size={17} /> Preferences</a>
          <a href="#privacy-controls"><LockKeyhole size={17} /> Privacy</a>
          <a href="#data-controls"><Trash2 size={17} /> Your data</a>
        </nav>

        <div className="settings-sections">
          <section aria-labelledby="profile-title" className="panel settings-panel" id="profile">
            <div className="settings-section-title">
              <div className="settings-section-icon"><UserRound size={18} /></div>
              <div><h2 id="profile-title">Profile</h2><p>Sample profile shown for layout preview.</p></div>
            </div>
            <div className="profile-preview">
              <span className="avatar avatar-large">S</span>
              <div><strong>Sample user</strong><p>Account features are not connected</p></div>
              <span className="subtle-badge">Preview</span>
            </div>
          </section>

          <section aria-labelledby="preferences-title" className="panel settings-panel" id="preferences">
            <div className="settings-section-title">
              <div className="settings-section-icon"><Globe2 size={18} /></div>
              <div><h2 id="preferences-title">Preferences</h2><p>Choose the language used for guidance.</p></div>
            </div>
            <label className="settings-row" htmlFor="settings-language">
              <span><strong>Preferred language</strong><small>English or Tamil</small></span>
              <select
                className="select-input"
                id="settings-language"
                onChange={(event) => setLanguage(event.target.value)}
                value={language}
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
              </select>
            </label>
            <div className="settings-row">
              <span><strong>Safety tips</strong><small>Show educational tips in the dashboard preview.</small></span>
              <button
                aria-checked={tips}
                aria-label="Show safety tips"
                className={`toggle ${tips ? 'toggle-on' : ''}`}
                onClick={() => setTips((value) => !value)}
                role="switch"
                type="button"
              ><span /></button>
            </div>
          </section>

          <section aria-labelledby="privacy-title" className="panel settings-panel" id="privacy-controls">
            <div className="settings-section-title">
              <div className="settings-section-icon"><Shield size={18} /></div>
              <div><h2 id="privacy-title">Privacy controls</h2><p>Saving is off by default and always optional.</p></div>
            </div>
            <div className="settings-row">
              <span><strong>Save future analyses</strong><small>When a backend exists, saving will require your choice.</small></span>
              <button
                aria-checked={saveHistory}
                aria-label="Save future analyses"
                className={`toggle ${saveHistory ? 'toggle-on' : ''}`}
                onClick={() => setSaveHistory((value) => !value)}
                role="switch"
                type="button"
              ><span /></button>
            </div>
            <div className="privacy-inline-note">
              <LockKeyhole size={16} />
              Do not submit passwords, OTPs, PINs or card security codes.
            </div>
          </section>

          <section aria-labelledby="data-title" className="panel settings-panel" id="data-controls">
            <div className="settings-section-title">
              <div className="settings-section-icon"><Bell size={18} /></div>
              <div><h2 id="data-title">Your data</h2><p>Account export and deletion require a connected service.</p></div>
            </div>
            <button className="settings-action" onClick={() => setStatus('Data export is unavailable because there is no account backend.')} type="button">
              <span><strong>Export my data</strong><small>Download account data (not connected)</small></span>
              <ChevronRight size={17} />
            </button>
            <button className="settings-action settings-action-danger" onClick={() => setStatus('No account or saved data exists in this preview. Nothing was deleted.')} type="button">
              <span><strong>Delete account and saved data</strong><small>Deletion controls will be available with the backend.</small></span>
              <ChevronRight size={17} />
            </button>
            {status && <p className="inline-success" role="status"><Check size={15} />{status}</p>}
          </section>
        </div>
      </div>
    </>
  )
}
