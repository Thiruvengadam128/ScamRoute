import {
  LockKeyhole,
  Globe2,
  Shield,
  Trash2,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Notice from '../components/Notice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { useLanguage } from '../hooks/useLanguage.js'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { getAccessToken } from '../services/authToken.js'
import { getCurrentUser } from '../services/authService.js'

export default function SettingsPage() {
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [loadingProfile, setLoadingProfile] = useState(Boolean(getAccessToken()))
  const signedIn = Boolean(getAccessToken())
  const { language, setLanguage } = useLanguage()
  usePageTitle('Settings')

  useEffect(() => {
    if (!getAccessToken()) return
    getCurrentUser()
      .then(({ user }) => setProfile(user))
      .catch((error) => setProfileError(error.message))
      .finally(() => setLoadingProfile(false))
  }, [])

  return (
    <>
      <PageHeader
        description="Review your account and language preference. Saving analysis remains an explicit per-request choice."
        eyebrow="YOUR PREFERENCES"
        title="Settings"
      />
      <Notice kind="warning">
        ScamRoute does not support account deletion or saved-record deletion yet.
        Do not use it as the sole store for information you may need removed.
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
              <div><h2 id="profile-title">Profile</h2><p>Account information from the authenticated API.</p></div>
            </div>
            <div className="profile-preview">
              {profile ? (
                <>
                  <span className="avatar avatar-large">{profile.name.slice(0, 1).toUpperCase()}</span>
                  <div><strong>{profile.name}</strong><p>{profile.email}</p></div>
                  <span className="subtle-badge">{profile.role.replaceAll('_', ' ')}</span>
                </>
              ) : (
                <div>
                  <strong>{loadingProfile ? 'Loading account…' : signedIn ? 'Profile unavailable' : 'Not signed in'}</strong>
                  <p>{profileError || 'Sign in to view your account profile.'}</p>
                  {!signedIn && <Link to="/login">Sign in</Link>}
                </div>
              )}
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
            <p className="small-muted">The selected language applies to analysis and incident guidance. It is held for this browser session.</p>
          </section>

          <section aria-labelledby="privacy-title" className="panel settings-panel" id="privacy-controls">
            <div className="settings-section-title">
              <div className="settings-section-icon"><Shield size={18} /></div>
              <div><h2 id="privacy-title">Privacy controls</h2><p>Saving is off by default and always optional.</p></div>
            </div>
            <div className="settings-row">
              <span><strong>Save analyses</strong><small>Each analysis is saved only when you select its save-consent checkbox.</small></span>
            </div>
            <div className="privacy-inline-note">
              <LockKeyhole size={16} />
              Do not submit passwords, OTPs, PINs or card security codes.
            </div>
          </section>

          <section aria-labelledby="data-title" className="panel settings-panel" id="data-controls">
            <div className="settings-section-title">
              <div className="settings-section-icon"><Trash2 size={18} /></div>
              <div><h2 id="data-title">Your data</h2><p>Account and saved-analysis deletion are not yet available.</p></div>
            </div>
            <div className="privacy-inline-note">
              <Trash2 size={16} />
              Use only fictional or non-sensitive content until deletion and export controls are implemented.
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
