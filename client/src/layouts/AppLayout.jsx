import {
  Activity,
  BookOpenText,
  CircleHelp,
  ClipboardList,
  LayoutDashboard,
  Menu,
  ScanSearch,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import Notice from '../components/Notice.jsx'
import { useLanguage } from '../hooks/useLanguage.js'
import { getAccessToken, clearAccessToken } from '../services/authToken.js'
import { getCurrentUser, logout } from '../services/authService.js'

const navigation = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/analyze', label: 'Analyze a message or URL', icon: ScanSearch },
  { to: '/history', label: 'Incident history', icon: ClipboardList },
  { to: '/learn', label: 'Safety library', icon: BookOpenText },
]

const pageTitles = {
  '/dashboard': 'Overview',
  '/analyze': 'Analyze a message or URL',
  '/analyze/url': 'Analyze a message or URL',
  '/history': 'Incident history',
  '/learn': 'Safety library',
  '/settings': 'Settings',
  '/admin': 'Admin workspace',
}

export default function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [logoutError, setLogoutError] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  const { language, setLanguage } = useLanguage()
  const title =
    pageTitles[location.pathname] ??
    (location.pathname.startsWith('/analysis/')
      ? 'Analysis details'
      : location.pathname.startsWith('/response/')
        ? 'Response centre'
        : 'ScamRoute')

  function closeMobileNav() {
    setMobileNavOpen(false)
  }

  useEffect(() => {
    let active = true
    if (!getAccessToken()) {
      return () => {
        active = false
      }
    }

    getCurrentUser()
      .then(({ user }) => {
        if (active) setCurrentUser(user)
      })
      .catch(() => {
        clearAccessToken()
        if (active) setCurrentUser(null)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleLogout() {
    try {
      await logout()
      setCurrentUser(null)
      navigate('/login', { replace: true })
    } catch (requestError) {
      setCurrentUser(null)
      setLogoutError(`Your local session was cleared, but server logout could not be confirmed: ${requestError.message}`)
    }
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && (
        <button
          aria-label="Close navigation"
          className="mobile-scrim"
          onClick={closeMobileNav}
          type="button"
        />
      )}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand-row">
          <Brand />
          <button
            aria-label="Close menu"
            className="icon-button sidebar-close"
            onClick={closeMobileNav}
            type="button"
          >
            <X size={19} />
          </button>
        </div>
        <p className="nav-caption">WORKSPACE</p>
        <nav aria-label="Main navigation" className="side-nav">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              className={({ isActive }) =>
                `side-link ${isActive ? 'side-link-active' : ''}`
              }
              key={to}
              onClick={closeMobileNav}
              to={to}
            >
              <Icon aria-hidden="true" size={18} />
              <span>{label}</span>
              {to === '/analyze' && <span className="nav-new">New</span>}
            </NavLink>
          ))}
        </nav>
        <p className="nav-caption nav-caption-lower">ACCOUNT</p>
        <nav aria-label="Account navigation" className="side-nav">
          <NavLink
            className={({ isActive }) =>
              `side-link ${isActive ? 'side-link-active' : ''}`
            }
            onClick={closeMobileNav}
            to="/settings"
          >
            <Settings aria-hidden="true" size={18} />
            <span>Settings</span>
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              `side-link ${isActive ? 'side-link-active' : ''}`
            }
            onClick={closeMobileNav}
            to="/admin"
          >
            <ShieldCheck aria-hidden="true" size={18} />
            <span>Knowledge administration</span>
          </NavLink>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help">
          <div className="sidebar-help-icon">
            <CircleHelp size={17} />
          </div>
          <strong>Need urgent help?</strong>
          <p>If money was lost, contact your bank and India’s 1930 helpline.</p>
          <a
            href="https://www.cybercrime.gov.in/"
            rel="noreferrer"
            target="_blank"
          >
            Official reporting options
          </a>
        </div>
        <div className="profile-link">
          <span className="avatar">{currentUser?.name?.slice(0, 1).toUpperCase() ?? 'G'}</span>
          <span className="profile-meta">
            <strong>{currentUser?.name ?? 'Guest'}</strong>
            <small>{currentUser?.email ?? 'Sign in to save incidents'}</small>
          </span>
          {currentUser ? (
            <button className="text-button" onClick={handleLogout} type="button">
              Sign out
            </button>
          ) : (
            <Link className="text-button" to="/login" onClick={closeMobileNav}>
              Sign in
            </Link>
          )}
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <button
            aria-expanded={mobileNavOpen}
            aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
            className="icon-button mobile-menu-button"
            onClick={() => setMobileNavOpen((open) => !open)}
            type="button"
          >
            <Menu size={20} />
          </button>
          <div className="topbar-title">
            <Activity aria-hidden="true" className="topbar-title-icon" size={17} />
            <span>{title}</span>
          </div>
          <div className="topbar-actions">
            <label className="language-control">
              <span className="sr-only">Preferred language</span>
              <select
                aria-label="Preferred language"
                onChange={(event) => setLanguage(event.target.value)}
                value={language}
              >
                <option value="en">English</option>
                <option value="ta">தமிழ்</option>
              </select>
            </label>
            <span className="demo-pill">
              <span className="demo-dot" />
              {currentUser ? 'Signed in' : 'Guest mode'}
            </span>
            <Link aria-label="Open settings" className="avatar avatar-top" to="/settings">
              S
            </Link>
          </div>
        </header>
        <main className="content-wrap">
          <div className="preview-banner">
            <span className="preview-banner-icon">
              <InfoIcon />
            </span>
            <p>
              <strong>Analysis is informational.</strong> OCR may misread
              characters, and no result can verify a sender, website, or guarantee safety.
            </p>
            <Link to="/analyze">Analyze a message</Link>
          </div>
          {logoutError && <Notice kind="error" title="Logout could not be confirmed">{logoutError}</Notice>}
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function InfoIcon() {
  return <CircleHelp aria-hidden="true" size={16} />
}
