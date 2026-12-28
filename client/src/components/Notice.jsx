import { CircleAlert, Info } from 'lucide-react'

export default function Notice({ children, kind = 'info', title }) {
  const Icon = kind === 'warning' ? CircleAlert : Info
  return (
    <div className={`notice notice-${kind}`} role="note">
      <Icon aria-hidden="true" size={18} />
      <div>
        {title && <strong>{title}</strong>}
        <div>{children}</div>
      </div>
    </div>
  )
}
