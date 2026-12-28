import {
  ArrowRight,
  BriefcaseBusiness,
  Link2,
  Search,
  ShieldCheck,
  WalletCards,
  KeyRound,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import { useLanguage } from '../hooks/useLanguage.js'
import { learningTopics } from '../utils/learningContent.js'
import { usePageTitle } from '../hooks/usePageTitle.js'

const topicIcons = {
  key: KeyRound,
  wallet: WalletCards,
  link: Link2,
  briefcase: BriefcaseBusiness,
}

const filters = ['All topics', 'Account safety', 'Payments', 'Links', 'Jobs and investments']

export default function LearnPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All topics')
  const { language } = useLanguage()
  usePageTitle('Safety library')

  const topics = useMemo(() => learningTopics.filter((topic) => {
    const matchesCategory = category === 'All topics' || topic.category === category
    const searchable = `${topic.title} ${topic.tamilTitle} ${topic.description} ${topic.category}`.toLowerCase()
    return matchesCategory && searchable.includes(query.toLowerCase())
  }), [category, query])

  return (
    <>
      <PageHeader
        description="Short, practical explainers to help you pause, verify and protect your accounts."
        eyebrow="LEARN AND PREPARE"
        title="Cyber safety, made approachable"
        action={<span className="subtle-badge"><ShieldCheck size={14} /> English · தமிழ்</span>}
      />
      <section className="learn-hero">
        <div className="learn-hero-icon"><ShieldCheck size={26} /></div>
        <div>
          <p className="eyebrow">A GOOD FIRST STEP</p>
          <h2>Slow down. Verify independently. Ask for help.</h2>
          <p>
            Scammers often try to rush people. You are allowed to pause and
            check with an organisation using its official app or website.
          </p>
        </div>
        <Link className="button button-primary" to="/analyze">Review a message <ArrowRight size={16} /></Link>
      </section>

      <div className="learn-toolbar">
        <div className="search-field learn-search">
          <Search aria-hidden="true" size={17} />
          <label className="sr-only" htmlFor="learn-search">Search safety guides</label>
          <input
            id="learn-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search safety topics…"
            type="search"
            value={query}
          />
        </div>
        <div aria-label="Filter safety topics" className="topic-filters">
          {filters.map((item) => (
            <button
              aria-pressed={category === item}
              className={`topic-filter ${category === item ? 'topic-filter-active' : ''}`}
              key={item}
              onClick={() => setCategory(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="learning-grid">
        {topics.map((topic) => {
          const Icon = topicIcons[topic.icon] ?? ShieldCheck
          return (
            <article className="learning-card" key={topic.id}>
              <div className="learning-card-top">
                <span className="learning-icon"><Icon size={20} /></span>
                <span className="learning-category">{topic.category}</span>
              </div>
              <h2>{language === 'ta' ? topic.tamilTitle : topic.title}</h2>
              <p>{language === 'ta' ? topic.tamilDescription : topic.description}</p>
              <div className="learning-card-footer">
                <span>ScamRoute learning guide · Preview</span>
                <ArrowRight size={16} />
              </div>
            </article>
          )
        })}
        {topics.length === 0 && (
          <div className="empty-state learning-empty">
            <Search size={22} />
            <strong>No topics found.</strong>
            <span>Try another phrase or choose “All topics”.</span>
          </div>
        )}
      </div>
      <p className="learning-disclaimer">
        Learning content is general safety information. Verify current guidance
        through the relevant official organisation.
      </p>
    </>
  )
}
