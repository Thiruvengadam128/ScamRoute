export default function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'navy',
}) {
  return (
    <article className="stat-card">
      <div className={`stat-icon stat-icon-${tone}`}>
        <Icon aria-hidden="true" size={19} />
      </div>
      <p className="stat-label">{label}</p>
      <div className="stat-value">{value}</div>
      <p className="stat-detail">{detail}</p>
    </article>
  )
}
