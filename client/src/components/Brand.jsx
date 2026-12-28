import { Link } from 'react-router-dom'
import mark from '../assets/brand-mark.svg'

export default function Brand({ light = false }) {
  return (
    <Link
      aria-label="ScamRoute home"
      className={`brand ${light ? 'brand-light' : ''}`}
      to="/"
    >
      <img alt="" className="brand-mark" height="40" src={mark} width="40" />
      <span className="brand-name">
        Scam<span>Route</span>
      </span>
    </Link>
  )
}
