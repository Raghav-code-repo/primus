import { Badge } from '../ui/badge'
import type { QuestionStatus } from '../../types/question'
import {
  QUESTION_STATUS_BADGE,
  QUESTION_STATUS_LABELS,
} from '../../types/question'

interface StatusBadgeProps {
  status: QuestionStatus
  size?: 'sm' | 'md'
  className?: string
}

/**
 * Colored pill badge for a Question Bank lifecycle status.
 * Reuses the existing Badge component and the shared status mapping.
 */
export function StatusBadge({
  status,
  size = 'md',
  className,
}: StatusBadgeProps) {
  const variant = QUESTION_STATUS_BADGE[status]
  const label = QUESTION_STATUS_LABELS[status]
  return (
    <Badge variant={variant} size={size} className={className}>
      {label}
    </Badge>
  )
}
