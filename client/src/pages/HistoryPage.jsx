import { ArrowUpRight, CalendarDays, Filter, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Notice from '../components/Notice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { getAccessToken } from '../services/authToken.js'
import { listIncidents } from '../services/incidentService.js'
import { formatDate } from '../utils/formatDate.js'

const exposureLabels = {
  en: {
    received_only: 'Received suspicious message',
    clicked_link: 'Clicked a link',
    entered_details: 'Shared personal details',
    shared_otp_pin: 'Shared an OTP or PIN',
    transferred_money: 'Transferred money',
    installed_app: 'Installed an unfamiliar app',
    unsure: 'Not sure',
  },
  ta: {
    received_only: 'சந்தேகமான செய்தி கிடைத்தது',
    clicked_link: 'இணைப்பைத் திறந்தது',
    entered_details: 'தனிப்பட்ட விவரங்களைப் பகிர்ந்தது',
    shared_otp_pin: 'OTP அல்லது PIN பகிர்ந்தது',
    transferred_money: 'பணம் அனுப்பியது',
    installed_app: 'அறியாத செயலியை நிறுவியது',
    unsure: 'உறுதியாகத் தெரியவில்லை',
  },
}

const statusLabels = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
}

export default function HistoryPage() {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(Boolean(getAccessToken()))
  const [error, setError] = useState('')
  const requiresSignIn = !getAccessToken()
  usePageTitle('Incident history')

  useEffect(() => {
    if (!getAccessToken()) {
      return
    }

    listIncidents()
      .then(({ incidents: savedIncidents }) => setIncidents(savedIncidents))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  const filteredItems = useMemo(() => incidents.filter((incident) => {
    const category = incident.analysis?.category ?? ''
    const exposure = exposureLabels[incident.language]?.[incident.exposureState] ?? incident.exposureState
    const matchesQuery = `${category} ${exposure}`.toLowerCase().includes(query.toLowerCase())
    return matchesQuery && (statusFilter === 'all' || incident.status === statusFilter)
  }), [incidents, query, statusFilter])

  return (
    <>
      <PageHeader
        description="Review your private incident records, linked analyses, and response steps."
        eyebrow="PRIVATE HISTORY"
        title="Incident history"
        action={<span className="subtle-badge"><CalendarDays size={14} /> Owner-only records</span>}
      />
      {requiresSignIn && (
        <Notice kind="warning" title="Sign in to view incident history">
          Incident records are private to your account. <Link to="/login">Sign in</Link> to continue.
        </Notice>
      )}
      {error && <Notice kind="error" title="Could not load incident history">{error}</Notice>}
      {loading && <p aria-live="polite" role="status">Loading your incident history…</p>}
      {!loading && !requiresSignIn && !error && (
        <section className="panel history-panel">
          <div className="history-toolbar">
            <div className="search-field">
              <Search aria-hidden="true" size={17} />
              <label className="sr-only" htmlFor="history-search">Search incidents</label>
              <input
                id="history-search"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search your incidents"
                type="search"
                value={query}
              />
            </div>
            <div className="filter-select-wrap">
              <Filter aria-hidden="true" size={16} />
              <label className="sr-only" htmlFor="incident-status-filter">Filter by status</label>
              <select
                id="incident-status-filter"
                onChange={(event) => setStatusFilter(event.target.value)}
                value={statusFilter}
              >
                <option value="all">All statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>
          <div className="table-scroll">
            <table className="data-table history-table">
              <thead>
                <tr>
                  <th scope="col">Incident</th>
                  <th scope="col">Linked analysis</th>
                  <th scope="col">Status</th>
                  <th scope="col">Updated</th>
                  <th scope="col"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((incident) => (
                  <tr key={incident.id}>
                    <td>
                      <span className="table-primary">
                        {exposureLabels[incident.language]?.[incident.exposureState] ?? incident.exposureState}
                      </span>
                      <span className="table-secondary">
                        Created {formatDate(incident.createdAt)}
                      </span>
                    </td>
                    <td>
                      {incident.analysis ? (
                        <Link className="inline-link" to={`/analysis/${incident.analysisId}`}>
                          {incident.analysis.category} · {incident.analysis.riskLevel}
                        </Link>
                      ) : (
                        <span className="table-secondary">Analysis unavailable</span>
                      )}
                    </td>
                    <td>
                      <span className={`risk-pill ${incident.status === 'resolved' ? 'risk-low' : 'risk-medium'}`}>
                        <span />{statusLabels[incident.status] ?? incident.status}
                      </span>
                    </td>
                    <td>{formatDate(incident.updatedAt ?? incident.createdAt)}</td>
                    <td>
                      <Link
                        aria-label={`Open incident ${exposureLabels[incident.language]?.[incident.exposureState] ?? incident.exposureState}`}
                        className="table-action"
                        to={`/response/${incident.id}`}
                      >
                        <ArrowUpRight size={17} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredItems.length === 0 && (
              <div className="empty-state history-empty">
                <Filter size={22} />
                <strong>{incidents.length ? 'No incidents match those filters.' : 'No incidents saved yet.'}</strong>
                <span>{incidents.length ? 'Try another search or status.' : 'Create one from a saved analysis when you need response guidance.'}</span>
              </div>
            )}
          </div>
          <div className="history-footer">
            Showing {filteredItems.length} of {incidents.length} incidents
          </div>
        </section>
      )}
    </>
  )
}
