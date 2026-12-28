import {
  ArrowRight,
  ArrowUpRight,
  BadgeAlert,
  FileSearch,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import Notice from '../components/Notice.jsx'
import PageHeader from '../components/PageHeader.jsx'
import StatCard from '../components/StatCard.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { getAccessToken } from '../services/authToken.js'
import { listSavedAnalyses } from '../services/analysisService.js'
import { listIncidents } from '../services/incidentService.js'
import { formatDate } from '../utils/formatDate.js'

const chartColors = ['#167b86', '#2f6d96', '#c9852b', '#a9504e', '#665c9d']

export default function DashboardPage() {
  const [analyses, setAnalyses] = useState([])
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(Boolean(getAccessToken()))
  const [error, setError] = useState('')
  const requiresSignIn = !getAccessToken()
  usePageTitle('Dashboard')

  useEffect(() => {
    if (!getAccessToken()) {
      return
    }

    Promise.all([listSavedAnalyses(), listIncidents()])
      .then(([analysisResponse, incidentResponse]) => {
        setAnalyses(analysisResponse.analyses)
        setIncidents(incidentResponse.incidents)
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  const categoryData = useMemo(() => {
    const counts = new Map()
    analyses.forEach((analysis) => {
      counts.set(analysis.category, (counts.get(analysis.category) ?? 0) + 1)
    })
    return [...counts.entries()].map(([name, count], index) => ({
      name,
      count,
      color: chartColors[index % chartColors.length],
    }))
  }, [analyses])

  const highRiskCount = analyses.filter((analysis) =>
    ['high', 'critical', 'high_concern'].includes(analysis.riskLevel),
  ).length
  const openIncidentCount = incidents.filter((incident) =>
    incident.status !== 'resolved',
  ).length

  return (
    <>
      <PageHeader
        description="A private overview of the analyses and incident reports saved to your account."
        eyebrow="YOUR WORKSPACE"
        title="Your safety activity"
        action={
          <Link className="button button-primary" to="/analyze">
            <FileSearch size={17} /> New analysis
          </Link>
        }
      />
      <p className="dashboard-url-action">
        <Link className="inline-link" to="/analyze/url">
          Check a suspicious URL without opening it <ArrowRight size={15} />
        </Link>
      </p>
      {requiresSignIn && (
        <Notice kind="warning" title="Sign in to view saved activity">
          Dashboard counts and history include only your saved records. <Link to="/login">Sign in</Link> or <Link to="/register">create an account</Link>.
        </Notice>
      )}
      {error && <Notice kind="error" title="Could not load your activity">{error}</Notice>}
      {loading && <p aria-live="polite" role="status">Loading your saved activity…</p>}

      <div className="stats-grid">
        <StatCard
          detail="Opt-in records only"
          icon={FileSearch}
          label="Saved analyses"
          tone="navy"
          value={analyses.length}
        />
        <StatCard
          detail="Rule indicators, not verified scam counts"
          icon={BadgeAlert}
          label="High-risk indicators"
          tone="amber"
          value={highRiskCount}
        />
        <StatCard
          detail="Private response records"
          icon={ShieldCheck}
          label="Incidents"
          tone="teal"
          value={incidents.length}
        />
        <StatCard
          detail="Open or being addressed"
          icon={ShieldCheck}
          label="Active incidents"
          tone="blue"
          value={openIncidentCount}
        />
      </div>

      <div className="dashboard-grid">
        <section aria-labelledby="activity-chart-title" className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">SAVED ACTIVITY</p>
              <h2 id="activity-chart-title">Analysis categories</h2>
              <p className="panel-subtitle">Counts are based only on analyses you chose to save.</p>
            </div>
          </div>
          {categoryData.length ? (
            <div aria-label="Saved analysis categories" className="chart-wrap" role="img">
              <ResponsiveContainer height="100%" width="100%">
                <BarChart data={categoryData} margin={{ top: 12, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid stroke="#edf1f5" strokeDasharray="3 3" vertical={false} />
                  <XAxis axisLine={false} dataKey="name" tick={{ fill: '#718096', fontSize: 11 }} tickLine={false} />
                  <YAxis axisLine={false} allowDecimals={false} tick={{ fill: '#718096', fontSize: 11 }} tickLine={false} />
                  <Tooltip cursor={{ fill: '#f5f8fa' }} />
                  <Bar dataKey="count" name="Saved analyses" radius={[5, 5, 0, 0]}>
                    {categoryData.map((item) => <Cell fill={item.color} key={item.name} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state"><FileSearch size={22} /><strong>No saved analyses yet.</strong><span>Choose save consent when submitting an analysis to see it here.</span></div>
          )}
          <div className="chart-footnote"><span><span className="legend-dot" />Your saved data</span></div>
        </section>

        <section aria-labelledby="safety-tip-title" className="panel tip-panel">
          <div className="tip-illustration">
            <div className="tip-shield"><ShieldCheck size={38} /></div>
          </div>
          <p className="eyebrow">SAFETY REMINDER</p>
          <h2 id="safety-tip-title">Pause before you share a code.</h2>
          <p>Banks and legitimate support teams should not ask you to share an OTP or PIN over a message or call.</p>
          <Link className="inline-link" to="/learn">Explore account safety <ArrowRight size={15} /></Link>
        </section>
      </div>

      <section aria-labelledby="recent-activity-title" className="panel activity-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">RECENT ACTIVITY</p>
            <h2 id="recent-activity-title">Saved analyses</h2>
          </div>
          <Link className="inline-link" to="/history">View incidents <ArrowUpRight size={15} /></Link>
        </div>
        {analyses.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr><th scope="col">Analysis category</th><th scope="col">Risk level</th><th scope="col">Saved</th><th scope="col"><span className="sr-only">Open</span></th></tr>
              </thead>
              <tbody>
                {analyses.slice(0, 5).map((analysis) => (
                  <tr key={analysis.id}>
                    <td><span className="table-primary">{analysis.category}</span><span className="table-secondary">{analysis.inputType}</span></td>
                    <td><span className={`risk-pill ${['high', 'critical', 'high_concern'].includes(analysis.riskLevel) ? 'risk-high' : 'risk-medium'}`}><span />{analysis.riskLevel.replaceAll('_', ' ')}</span></td>
                    <td>{formatDate(analysis.createdAt)}</td>
                    <td><Link aria-label={`Open saved analysis ${analysis.category}`} className="table-action" to={`/analysis/${analysis.id}`}><ArrowUpRight size={17} /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="table-footnote">No saved analyses to display.</p>
        )}
      </section>
    </>
  )
}
