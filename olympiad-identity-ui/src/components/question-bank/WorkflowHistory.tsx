import {
  resolveDisplayName,
  isUuidLike,
} from '../../utils/displayName'
import type { ReviewerCandidate } from '../../types/question'
import type { WorkflowHistoryEntry } from '../../types/question'

interface WorkflowHistoryProps {
  entries: WorkflowHistoryEntry[]
  /** Optional user directory used to resolve performer/reviewer names. */
  users?: ReviewerCandidate[]
  className?: string
}

function userDisplayName(
  userId: string | null | undefined,
  users: ReviewerCandidate[],
): string {
  if (!userId) return '—'
  const user = users.find((u) => u.id === userId)
  if (user) {
    return resolveDisplayName({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    })
  }
  // Fall back to the UUID only when it cannot be resolved from the directory.
  return isUuidLike(userId) ? userId : userId
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return value
  }
}

/**
 * Audit table of the version review history, rendered in chronological order
 * (oldest first). The backend returns entries in descending creation-date
 * order, so they are deliberately reversed here.
 */
export function WorkflowHistory({
  entries,
  users = [],
  className,
}: WorkflowHistoryProps) {
  const ordered = [...entries].reverse()

  if (ordered.length === 0) {
    return (
      <div className={['card', className].filter(Boolean).join(' ')}>
        <h2 className="card__title">Workflow history</h2>
        <p className="card__text">No lifecycle actions recorded yet.</p>
      </div>
    )
  }

  return (
    <div className={['card', className].filter(Boolean).join(' ')}>
      <h2 className="card__title">Workflow history</h2>
      <div className="table-wrapper">
        <table className="table">
          <caption className="sr-only">
            Question version review history
          </caption>
          <thead>
            <tr>
              <th scope="col">Action</th>
              <th scope="col">Previous status</th>
              <th scope="col">New status</th>
              <th scope="col">Performed by</th>
              <th scope="col">Assigned reviewer</th>
              <th scope="col">Comments</th>
              <th scope="col">Date &amp; time</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((entry) => (
              <tr key={entry.versionReviewHistoryId}>
                <td>{entry.action}</td>
                <td>
                  <span className="badge">{entry.previousStatus ?? '—'}</span>
                </td>
                <td>
                  <span className="badge">{entry.newStatus ?? '—'}</span>
                </td>
                <td>
                  {userDisplayName(entry.performedByUserId, users)}
                </td>
                <td>
                  {userDisplayName(entry.assignedReviewerUserId, users)}
                </td>
                <td>{entry.comments ?? '—'}</td>
                <td>{formatDateTime(entry.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
