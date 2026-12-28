import { ArrowLeft, SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'

export default function NotFoundPage() {
  return (
    <main className="not-found-page">
      <Brand />
      <div className="not-found-card">
        <SearchX aria-hidden="true" size={36} />
        <p className="eyebrow">PAGE NOT FOUND</p>
        <h1>We couldn’t find that page.</h1>
        <p>Check the address or return to the ScamRoute home page.</p>
        <Link className="button button-primary" to="/">
          <ArrowLeft size={16} /> Go to home
        </Link>
      </div>
    </main>
  )
}
