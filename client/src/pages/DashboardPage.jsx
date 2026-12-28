import {
  ArrowRight,
  ArrowUpRight,
  BadgeAlert,
  FileSearch,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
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
import PageHeader from '../components/PageHeader.jsx'
import StatCard from '../components/StatCard.jsx'
import { categoryData, recentAnalyses } from '../utils/demoData.js'
import { formatDate } from '../utils/formatDate.js'
import { usePageTitle } from '../hooks/usePageTitle.js'

export default function DashboardPage() {
  usePageTitle('Dashboard')

  return (
    <>
      <PageHeader
        description="A simple overview of your safety activity and the guidance you have reviewed."
        eyebrow="MONDAY, DECEMBER 28, 2026"
        title="Good afternoon, there"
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

      <div className="stats-grid">
        <StatCard
          detail="Illustrative preview activity"
          icon={FileSearch}
          label="Analyses reviewed"
          tone="navy"
          value="24"
        />
        <StatCard
          detail="Not a verified scam count"
          icon={BadgeAlert}
          label="High-concern examples"
          tone="amber"
          value="08"
        />
        <StatCard
          detail="From the safety library"
          icon={ShieldCheck}
          label="Guides explored"
          tone="teal"
          value="12"
        />
        <StatCard
          detail="Compared with prior period"
          icon={TrendingUp}
          label="Safer checks completed"
          tone="blue"
          value="18"
        />
      </div>

      <div className="dashboard-grid">
        <section aria-labelledby="activity-chart-title" className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">DEMO OVERVIEW</p>
              <h2 id="activity-chart-title">Example categories</h2>
              <p className="panel-subtitle">
                Illustrative sample only — not a live or verified trend.
              </p>
            </div>
            <span className="subtle-badge">Sample data</span>
          </div>
          <div aria-label="Bar chart of example message categories" className="chart-wrap" role="img">
            <ResponsiveContainer height="100%" width="100%">
              <BarChart
                data={categoryData}
                margin={{ top: 12, right: 8, left: -22, bottom: 0 }}
              >
                <CartesianGrid stroke="#edf1f5" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  axisLine={false}
                  dataKey="name"
                  tick={{ fill: '#718096', fontSize: 11 }}
                  tickLine={false}
                />
                <YAxis
                  axisLine={false}
                  allowDecimals={false}
                  tick={{ fill: '#718096', fontSize: 11 }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    border: '1px solid #e6ebf0',
                    borderRadius: 12,
                    boxShadow: '0 8px 24px rgba(21, 39, 57, .08)',
                  }}
                  cursor={{ fill: '#f5f8fa' }}
                />
                <Bar dataKey="count" name="Example items" radius={[5, 5, 0, 0]}>
                  {categoryData.map((item) => (
                    <Cell fill={item.color} key={item.name} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-footnote">
            <span><span className="legend-dot" />Fictional data</span>
            <span>No real incident data is connected</span>
          </div>
        </section>

        <section aria-labelledby="safety-tip-title" className="panel tip-panel">
          <div className="tip-illustration">
            <div className="tip-shield"><ShieldCheck size={38} /></div>
            <span className="tip-spark tip-spark-one">✦</span>
            <span className="tip-spark tip-spark-two">✦</span>
          </div>
          <p className="eyebrow">TODAY’S SAFETY TIP</p>
          <h2 id="safety-tip-title">Pause before you share a code.</h2>
          <p>
            Banks and legitimate support teams should not ask you to share an
            OTP or PIN over a message or call.
          </p>
          <Link className="inline-link" to="/learn">
            Explore account safety <ArrowRight size={15} />
          </Link>
        </section>
      </div>

      <section aria-labelledby="recent-activity-title" className="panel activity-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">RECENT ACTIVITY</p>
            <h2 id="recent-activity-title">Example analyses</h2>
          </div>
          <Link className="inline-link" to="/history">
            View history <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Example message</th>
                <th scope="col">Category</th>
                <th scope="col">Status</th>
                <th scope="col">Date</th>
                <th scope="col"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {recentAnalyses.slice(0, 3).map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="table-primary">{item.title}</span>
                    <span className="table-secondary">Fictional example</span>
                  </td>
                  <td>{item.category}</td>
                  <td>
                    <span className={`risk-pill ${item.risk === 'High concern' ? 'risk-high' : 'risk-medium'}`}>
                      <span />{item.risk}
                    </span>
                  </td>
                  <td>{formatDate(item.date)}</td>
                  <td>
                    <Link aria-label={`Open example: ${item.title}`} className="table-action" to={`/analysis/${item.id}`}>
                      <ArrowUpRight size={17} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="table-footnote">
          This is demonstration content, not activity from a signed-in user.
        </p>
      </section>
    </>
  )
}
