import { type ReactNode } from 'react'

export interface BadgeProps {
  children?: ReactNode
  variant?:
    | 'primary'
    | 'success'
    | 'warning'
    | 'danger'
    | 'info'
    | 'neutral'
    | 'draft'
    | 'published'
    | 'archived'
  size?: 'sm' | 'md'
  className?: string
}

/**
 * Pill-shaped badge with optional status dot.
 * Variants:
 *   draft    -> amber/yellow
 *   published/active -> green
 *   archived/inactive -> grey
 */
export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  className,
}: BadgeProps) {
  return (
    <span
      className={[
        'badge',
        `badge--${variant}`,
        `badge--${size}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  )
}
