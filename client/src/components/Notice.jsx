import { CircleAlert, Info } from 'lucide-react'

export default function Notice({ children, kind = 'info', title }) {
  const Icon = ['warning', 'error'].includes(kind) ? CircleAlert : Info
  return (
    <div className={`notice notice-${kind}`} role={kind === 'error' ? 'alert' : 'note'}>
      <Icon aria-hidden="true" size={18} />
      <div>
        {title && <strong>{title}</strong>}
        <div>{children}</div>
      </div>
    </div>
  )
}
