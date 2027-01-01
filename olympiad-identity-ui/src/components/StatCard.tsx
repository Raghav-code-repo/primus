import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface StatCardProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  /** Optional route to navigate to when the card is clicked. */
  to?: string
}

/** A single number of a dashboard, for example the number of enrollments. */
export function StatCard({ label, value, hint, to }: StatCardProps) {
  const content = (
    <div className="stat-card">
      <p className="stat-card__label">{label}</p>
      <p className="stat-card__value">{value}</p>
      {hint ? <p className="stat-card__hint">{hint}</p> : null}
    </div>
  )

  if (!to) return content

  return (
    <Link to={to} className="stat-card__link" style={{ textDecoration: 'none', color: 'inherit' }}>
      {content}
    </Link>
  )
}
