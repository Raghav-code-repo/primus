import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, ChevronRight, Clock, Search } from 'lucide-react'

import { Breadcrumbs } from '../../components/Breadcrumbs'
import { Alert } from '../../components/Alert'
import { EmptyState } from '../../components/EmptyState'
import { StatusBadge } from '../../components/question-bank/StatusBadge'
import { VersionActionDialog } from '../../components/question-bank/VersionActionDialog'
import { questionApi } from '../../api/questionApi'
import { ApiError, toApiError } from '../../api/errors'
import { useToast } from '../../hooks/useToast'
import { useAuth } from '../../auth/useAuth'
import { PERMISSION_QUESTION_REVIEW } from '../../auth/permissions'
import type { MyReviewResponse, ActionKind } from '../../types/question'

const QUESTION_TYPES = ['MCQ', 'SHORT_ANSWER', 'ESSAY', 'TRUE_FALSE']
const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD']

/**
 * My Reviews.
 *
 * Lists question versions assigned to the currently authenticated reviewer
 * via the backend endpoint GET /api/v1/questions/my-reviews. The backend
 * scopes results to the authenticated user's ID from the JWT principal.
 * No hardcoded reviewer UUID is used.
 */
export function MyReviewsPage() {
  const { hasPermission } = useAuth()
  const { toast } = useToast()
  const [reviews, setReviews] = useState<MyReviewResponse[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [search, setSearch] = useState('')
  const [questionType, setQuestionType] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [sortBy] = useState('createdAt')
  const [sortDir] = useState('desc')
  const [actionDialogOpen, setActionDialogOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<ActionKind | null>(null)
  const [pendingVersionId, setPendingVersionId] = useState<string | null>(null)

  const canReview = hasPermission(PERMISSION_QUESTION_REVIEW)

  const load = useCallback(() => {
    if (!canReview) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    questionApi
      .listMyReviews({
        page,
        size,
        search: search || undefined,
        questionType: questionType || undefined,
        difficulty: difficulty || undefined,
        sortBy,
        sortDir,
      })
      .then((data) => {
        setReviews(data.reviews)
        setTotalPages(data.totalPages)
        setLoading(false)
      })
      .catch((err: unknown) => {
        const apiError = toApiError(
          err instanceof ApiError ? err.status : 0,
          err instanceof ApiError ? err.message : err,
        )
        setError(apiError.message)
        toast({
          variant: 'error',
          title: 'Load failed',
          description: 'My reviews could not be loaded.',
        })
        setLoading(false)
      })
  }, [page, size, search, questionType, difficulty, sortBy, sortDir, canReview, toast])

  useEffect(() => {
    load()
  }, [load])

  const handleAction = (action: ActionKind, versionId: string | null | undefined) => {
    if (!versionId) {
      setError('This review has no associated question version ID. Cannot open review.')
      return
    }
    setPendingVersionId(versionId)
    setPendingAction(action)
    setActionDialogOpen(true)
  }

  const handleActionCompleted = () => {
    setActionDialogOpen(false)
    setPendingAction(null)
    setPendingVersionId(null)
    load()
  }

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
  }

  if (!canReview) {
    return (
      <div className="page">
        <Alert variant="error" title="Not authorized">
          You do not have the QUESTION_REVIEW permission required to view your
          reviews.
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
          { label: 'My Reviews' },
        ]}
      />

      <header className="page__header">
        <div>
          <p className="page__eyebrow">Content Service</p>
          <h1 className="page__title">My Reviews</h1>
        </div>
        <div className="card__actions">
          <div className="form-grid">
            <div className="search-box">
              <Search size="16" strokeWidth={2} aria-hidden="true" />
              <input
                className="form-input"
                type="text"
                placeholder="Search by question ID or text…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(0)
                }}
                aria-label="Search reviews"
              />
            </div>
            <select
              className="form-input"
              value={questionType}
              onChange={(e) => {
                setQuestionType(e.target.value)
                setPage(0)
              }}
              aria-label="Filter by question type"
            >
              <option value="">All types</option>
              {QUESTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              className="form-input"
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value)
                setPage(0)
              }}
              aria-label="Filter by difficulty"
            >
              <option value="">All difficulties</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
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
        </div>
      </header>

      {error ? (
        <Alert variant="error" title="Your reviews could not be loaded">
          {error}
        </Alert>
      ) : null}

      <section className="card" aria-labelledby="my-reviews-heading">
        <div className="page__header">
          <h2 className="card__title" id="my-reviews-heading">
            {reviews.length} review{reviews.length === 1 ? '' : 's'} assigned
          </h2>
        </div>

        {loading ? (
          <p className="card__text" role="status">
            Loading your reviews…
          </p>
        ) : null}

        {!loading && reviews.length === 0 ? (
          <EmptyState
            title="No reviews assigned to you"
            description="No questions are currently assigned to you for review."
          />
        ) : null}

        {!loading && reviews.length > 0 ? (
          <>
            <div className="table-wrapper">
              <table className="table">
                <caption className="sr-only">
                  Question versions assigned to you for review
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Question ID</th>
                    <th scope="col">Version</th>
                    <th scope="col">Question</th>
                    <th scope="col">Type</th>
                    <th scope="col">Difficulty</th>
                    <th scope="col">Status</th>
                    <th scope="col">Assigned</th>
                    <th scope="col">Submitted</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((review) => (
                    <tr key={review.questionId}>
                      <td className="detail-list__mono">
                        {review.questionId}
                      </td>
                      <td>
                        {review.versionNumber != null
                          ? `#${review.versionNumber}`
                          : '—'}
                      </td>
                      <td>{review.questionText ?? '—'}</td>
                      <td>{review.questionType}</td>
                      <td>{review.difficulty ?? '—'}</td>
                      <td>
                        <StatusBadge
                          status={review.workflowStatus}
                          size="sm"
                        />
                      </td>
                      <td>
                        {review.assignedAt != null
                          ? new Date(review.assignedAt).toLocaleDateString()
                          : '—'}
                      </td>
                      <td>
                        {review.submittedAt != null
                          ? new Date(review.submittedAt).toLocaleDateString()
                          : '—'}
                      </td>
                      <td className="card__actions">
                        {review.questionVersionId != null ? (
                          <>
                            <Link
                              className="button button--ghost button--small"
                              to={`/admin/question-bank/${review.questionId}/versions/${review.questionVersionId}`}
                            >
                              <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
                              {' '}Open Review
                            </Link>
                            {review.workflowStatus === 'SUBMITTED' && (
                              <button
                                className="button button--ghost button--small"
                                type="button"
                                onClick={() =>
                                  handleAction(
                                    'startReview',
                                    review.questionVersionId,
                                  )
                                }
                              >
                                <Clock size={14} strokeWidth={2} aria-hidden="true" />
                                {' '}Start Review
                              </button>
                            )}
                            {review.workflowStatus === 'IN_REVIEW' && (
                              <button
                                className="button button--secondary button--small"
                                type="button"
                                onClick={() =>
                                  handleAction('approve', review.questionVersionId)
                                }
                              >
                                Approve
                              </button>
                            )}
                            {review.workflowStatus === 'IN_REVIEW' && (
                              <button
                                className="button button--ghost button--small"
                                type="button"
                                onClick={() =>
                                  handleAction('reject', review.questionVersionId)
                                }
                              >
                                Reject
                              </button>
                            )}
                            {review.workflowStatus === 'REJECTED' && (
                              <button
                                className="button button--secondary button--small"
                                type="button"
                                onClick={() =>
                                  handleAction(
                                    'requestRevision',
                                    review.questionVersionId,
                                  )
                                }
                              >
                                Request Revision
                              </button>
                            )}
                          </>
                        ) : (
                          <span className="text-muted">No version</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="card__actions">
                <button
                  className="button button--ghost button--small"
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page === 0}
                >
                  Previous
                </button>
                <span className="card__text">
                  Page {page + 1} of {totalPages}
                </span>
                <button
                  className="button button--ghost button--small"
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages - 1}
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : null}
      </section>

      <VersionActionDialog
        open={actionDialogOpen && pendingVersionId != null}
        onClose={() => setActionDialogOpen(false)}
        action={pendingAction ?? 'startReview'}
        questionVersionId={pendingVersionId ?? ''}
        onCompleted={handleActionCompleted}
        loading={false}
      />
    </div>
  )
}
