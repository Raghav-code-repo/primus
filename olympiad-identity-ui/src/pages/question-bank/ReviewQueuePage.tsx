import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, ChevronRight, User } from 'lucide-react'

import { Breadcrumbs } from '../../components/Breadcrumbs'
import { Alert } from '../../components/Alert'
import { EmptyState } from '../../components/EmptyState'
import { StatusBadge } from '../../components/question-bank/StatusBadge'
import { ReviewerSelectDialog } from '../../components/question-bank/ReviewerSelectDialog'
import { questionApi } from '../../api/questionApi'
import { ApiError } from '../../api/errors'
import { useToast } from '../../hooks/useToast'
import { useAuth } from '../../auth/useAuth'
import { PERMISSION_QUESTION_REVIEW } from '../../auth/permissions'
import type { Question } from '../../types/question'

const REVIEW_STATUSES: QuestionStatus[] = ['SUBMITTED', 'IN_REVIEW']

/**
 * Review Queue.
 *
 * Lists all question versions whose latest version is in SUBMITTED or
 * IN_REVIEW status. Reviewers can open a version to start or complete the
 * review, or assign a reviewer to a submitted version.
 */
export function ReviewQueuePage() {
  const { hasPermission } = useAuth()
  const { toast } = useToast()
  const [queue, setQueue] = useState<Question[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [reviewerDialogOpen, setReviewerDialogOpen] = useState(false)
  const [pendingReviewerAssignment, setPendingReviewerAssignment] = useState<{
    questionId: string
    versionId: string
  } | null>(null)
  const [candidates, setCandidates] = useState<{ id: string; email: string; firstName: string; lastName: string; roles: string[] }[]>([])

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    questionApi
      .list()
      .then((data) => {
        const pending = data.questions.filter(
          (q) =>
            q.latestVersionStatus != null &&
            REVIEW_STATUSES.includes(q.latestVersionStatus),
        )
        setQueue(pending)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setError(
          err instanceof ApiError
            ? err.message
            : 'The review queue could not be loaded.',
        )
        toast({
          variant: 'error',
          title: 'Load failed',
          description: 'The review queue could not be loaded.',
        })
        setLoading(false)
      })
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!hasPermission(PERMISSION_QUESTION_REVIEW)) return
    questionApi.listReviewerCandidates().then(setCandidates).catch(() => {
      // Non-fatal: the assign-reviewer dialog will still work, just without
      // preloaded candidates.
    })
  }, [hasPermission])

  const canReview = hasPermission(PERMISSION_QUESTION_REVIEW)

  const handleAssignReviewer = (questionId: string, versionId: string | null | undefined) => {
    if (!versionId) {
      setError('This question has no associated version ID. Cannot assign reviewer.')
      return
    }
    setPendingReviewerAssignment({ questionId, versionId })
    setReviewerDialogOpen(true)
  }

  const handleReviewerAssigned = () => {
    setReviewerDialogOpen(false)
    setPendingReviewerAssignment(null)
    load()
  }

  if (!canReview) {
    return (
      <div className="page">
        <Alert variant="error" title="Not authorized">
          You do not have the QUESTION_REVIEW permission required to view the
          review queue.
        </Alert>
      </div>
    )
  }

  return (
    <div className="page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Question Bank' },
          { label: 'Review Queue' },
        ]}
      />

      <header className="page__header">
        <div>
          <p className="page__eyebrow">Content Service</p>
          <h1 className="page__title">Review Queue</h1>
        </div>
        <div className="card__actions">
          <button
            className="button button--ghost button--small"
            type="button"
            onClick={load}
            disabled={loading}
          >
            <RefreshCw size={16} strokeWidth={2} />
            {' '}Refresh
          </button>
        </div>
      </header>

      {error ? (
        <Alert variant="error" title="The review queue could not be loaded">
          {error}
        </Alert>
      ) : null}

      <section className="card" aria-labelledby="review-queue-heading">
        <div className="page__header">
          <h2 className="card__title" id="review-queue-heading">
            {queue.length} version{queue.length === 1 ? '' : 's'} pending
            review
          </h2>
        </div>

        {loading ? (
          <p className="card__text" role="status">
            Loading the review queue…
          </p>
        ) : null}

        {!loading && queue.length === 0 ? (
          <EmptyState
            title="No versions pending review"
            description="No question versions are in SUBMITTED or IN_REVIEW status."
          />
        ) : null}

        {!loading && queue.length > 0 ? (
          <div className="table-wrapper">
            <table className="table">
              <caption className="sr-only">
                Question versions pending review
              </caption>
              <thead>
                <tr>
                  <th scope="col">Question</th>
                  <th scope="col">Type</th>
                  <th scope="col">Version</th>
                  <th scope="col">Status</th>
                  <th scope="col">Assigned Reviewer</th>
                  <th scope="col">Created</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((question) => (
                  <tr key={question.id}>
                    <td className="detail-list__mono">{question.id}</td>
                    <td>{question.questionType}</td>
                    <td>
                      {question.latestVersionNumber != null
                        ? `#${question.latestVersionNumber}`
                        : '—'}
                    </td>
                    <td>
                      <StatusBadge
                        status={question.latestVersionStatus ?? 'SUBMITTED'}
                        size="sm"
                      />
                    </td>
                    <td>
                      {question.latestVersionAssignedReviewerUserId ? (
                        <span className="detail-list__mono">
                          {question.latestVersionAssignedReviewerUserId}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>
                      {new Date(question.createdAt).toLocaleDateString()}
                    </td>
                    <td className="card__actions">
                      {question.latestVersionId != null ? (
                        <>
                          <Link
                            className="button button--ghost button--small"
                            to={`/admin/question-bank/${question.id}/versions/${question.latestVersionId}`}
                          >
                            <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
                            {' '}Open
                          </Link>
                          {question.latestVersionStatus === 'SUBMITTED' && (
                            <button
                              className="button button--ghost button--small"
                              type="button"
                              onClick={() =>
                                handleAssignReviewer(
                                  question.id,
                                  question.latestVersionId,
                                )
                              }
                            >
                              <User size={14} strokeWidth={2} aria-hidden="true" />
                              {' '}Assign
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <ReviewerSelectDialog
        open={reviewerDialogOpen && pendingReviewerAssignment?.versionId != null}
        onClose={() => setReviewerDialogOpen(false)}
        questionVersionId={pendingReviewerAssignment?.versionId ?? ''}
        onAssigned={handleReviewerAssigned}
        loading={false}
        candidates={candidates}
      />
    </div>
  )
}

type QuestionStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'PUBLISHED'
