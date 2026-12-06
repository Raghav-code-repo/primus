import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'

interface PageHeaderProps {
  /** Main page heading (<h1>). */
  title: string
  /** Optional one-line description below the title. */
  subtitle?: string
  /** Optional small uppercase eyebrow above the title (e.g. section name). */
  eyebrow?: string
  /** Route the Back button navigates to. Defaults to the home/dashboard route. */
  backTo?: string
  /** Label for the Back button. Defaults to "Back". */
  backLabel?: string
  /** Optional action buttons rendered on the right side of the header. */
  actions?: ReactNode
  /** Optional callback invoked when the Back button is clicked.
   *  If provided, the default navigation to `backTo` is skipped and this
   *  callback is responsible for navigation (useful for unsaved-changes
   *  confirmation dialogs). */
  onBack?: () => void
}

/**
 * Reusable page header with a Back button, title block, and optional actions.
 *
 * Layout:
 *   Left:  Back button + title block (eyebrow, h1, subtitle)
 *   Right: actions slot
 *
 * The header sits inside the same centered max-width container as the navbar
 * and page content. On screens below 640px it stacks vertically.
 */
export function PageHeader({
  title,
  subtitle,
  eyebrow,
  backTo = '/dashboard',
  backLabel = 'Back',
  actions,
  onBack,
}: PageHeaderProps) {
  const navigate = useNavigate()

  const handleBack = () => {
    if (onBack) {
      onBack()
    } else {
      navigate(backTo)
    }
  }

  return (
    <header className="page-header">
      <div className="page-header__inner">
        <Link
          to={backTo}
          className="page-header__back"
          onClick={(e) => {
            e.preventDefault()
            handleBack()
          }}
          aria-label={`Back to ${backLabel}`}
        >
          <ChevronLeft size={16} strokeWidth={2} />
          <span>{backLabel}</span>
        </Link>
        <div className="page-header__title-block">
          {eyebrow && (
            <p className="page-header__eyebrow">{eyebrow}</p>
          )}
          <h1 className="page-header__title">{title}</h1>
          {subtitle && (
            <p className="page-header__subtitle">{subtitle}</p>
          )}
        </div>
        <div className="page-header__actions">{actions}</div>
      </div>
    </header>
  )
}
