import {
  ArrowUpRight,
  CalendarDays,
  Filter,
  LockKeyhole,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Notice from '../components/Notice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { recentAnalyses } from '../utils/demoData.js'
import { formatDate } from '../utils/formatDate.js'
import { usePageTitle } from '../hooks/usePageTitle.js'

export default function HistoryPage() {
  const [query, setQuery] = useState('')
  const [riskFilter, setRiskFilter] = useState('all')
  usePageTitle('Incident history')

  const filteredItems = useMemo(() => recentAnalyses.filter((item) => {
    const matchesQuery = `${item.title} ${item.category}`.toLowerCase().includes(query.toLowerCase())
    const matchesRisk =
      riskFilter === 'all' ||
      (riskFilter === 'high' && item.risk === 'High concern') ||
      (riskFilter === 'review' && item.risk === 'Needs verification')
    return matchesQuery && matchesRisk
  }), [query, riskFilter])

  return (
    <>
      <PageHeader
        description="Review items you chose to save. In this preview, rows are fictional examples and are not saved to an account."
        eyebrow="PRIVATE HISTORY"
        title="Incident history"
        action={<span className="subtle-badge"><CalendarDays size={14} /> Sample entries</span>}
      />
      <Notice kind="warning" title="Preview data only">
        Saved history is not connected. These examples are illustrative and
        cannot be deleted or accessed by another account.
      </Notice>
      <section className="panel history-panel">
        <div className="history-toolbar">
          <div className="search-field">
            <Search aria-hidden="true" size={17} />
            <label className="sr-only" htmlFor="history-search">Search history</label>
            <input
              id="history-search"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search example incidents…"
              type="search"
              value={query}
            />
          </div>
          <div className="filter-select-wrap">
            <SlidersHorizontal aria-hidden="true" size={16} />
            <label className="sr-only" htmlFor="risk-filter">Filter by risk status</label>
            <select
              id="risk-filter"
              onChange={(event) => setRiskFilter(event.target.value)}
              value={riskFilter}
            >
              <option value="all">All statuses</option>
              <option value="high">High concern</option>
              <option value="review">Needs verification</option>
            </select>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table history-table">
            <thead>
              <tr>
                <th scope="col">Example incident</th>
                <th scope="col">Category</th>
                <th scope="col">Risk status</th>
                <th scope="col">Date reviewed</th>
                <th scope="col"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="table-primary">{item.title}</span>
                    <span className="table-secondary">Fictional demo item</span>
                  </td>
                  <td>{item.category}</td>
                  <td>
                    <span className={`risk-pill ${item.risk === 'High concern' ? 'risk-high' : 'risk-medium'}`}>
                      <span />{item.risk}
                    </span>
                  </td>
                  <td>{formatDate(item.date)}</td>
                  <td>
                    <Link aria-label={`View ${item.title}`} className="table-action" to={`/analysis/${item.id}`}>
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
              <strong>No example items match those filters.</strong>
              <span>Try another search or status.</span>
            </div>
          )}
        </div>
        <div className="history-footer">
          Showing {filteredItems.length} of {recentAnalyses.length} example items
        </div>
      </section>
      <div className="history-privacy-note">
        <LockKeyhole aria-hidden="true" size={18} />
        <p><strong>Private by design</strong><br />When connected, history will be optional, owner-only and deletable.</p>
      </div>
    </>
  )
}
