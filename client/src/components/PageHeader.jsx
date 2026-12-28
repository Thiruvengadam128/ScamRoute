export default function PageHeader({
  eyebrow,
  title,
  description,
  action,
  children,
}) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
        {children}
      </div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  )
}
