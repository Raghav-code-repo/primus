import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, ChevronRight } from 'lucide-react'

import { Breadcrumbs } from '../../components/Breadcrumbs'
import { Alert } from '../../components/Alert'
import { EmptyState } from '../../components/EmptyState'
import { StatusBadge } from '../../components/question-bank/StatusBadge'
import { questionApi } from '../../api/questionApi'
import { ApiError } from '../../api/errors'
import { useToast } from '../../hooks/useToast'
import { useAuth } from '../../auth/useAuth'
import { PERMISSION_QUESTION_READ } from '../../auth/permissions'
import type { Question } from '../../types/question'

/**
 * Approved Questions.
 *
 * Lists question versions whose latest version is in APPROVED status.
 * Approved versions are ready for publishing but no lifecycle actions are
 * offered from this read-only view — use Ready to Publish to publish them.
 * Unpublished content is never exposed to students through this view.
 */
export function ApprovedQuestionsPage() {
  const { hasPermission } = useAuth()
  const { toast } = useToast()
  const [questions, setQuestions] = useState<Question[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    questionApi
      .list({ status: 'APPROVED' })
      .then((data) => {
        setQuestions(data.questions)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setError(
          err instanceof ApiError
            ? err.message
            : 'The approved questions could not be loaded.',
        )
        toast({
          variant: 'error',
          title: 'Load failed',
          description: 'The approved questions could not be loaded.',
        })
        setLoading(false)
      })
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  const canRead = hasPermission(PERMISSION_QUESTION_READ)

  if (!canRead) {
    return (
      <div className="page">
        <Alert variant="error" title="Not authorized">
          You do not have the QUESTION_READ permission required to view
          approved questions.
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
          { label: 'Approved Questions' },
        ]}
      />

      <header className="page__header">
        <div>
          <p className="page__eyebrow">Content Service</p>
          <h1 className="page__title">Approved Questions</h1>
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
        <Alert variant="error" title="The approved questions could not be loaded">
          {error}
        </Alert>
      ) : null}

      <section className="card" aria-labelledby="approved-questions-heading">
        <div className="page__header">
          <h2 className="card__title" id="approved-questions-heading">
            {questions.length} approved question{questions.length === 1 ? '' : 's'}
          </h2>
        </div>

        {loading ? (
          <p className="card__text" role="status">
            Loading approved questions…
          </p>
        ) : null}

        {!loading && questions.length === 0 ? (
          <EmptyState
            title="No approved questions"
            description="No question versions are in APPROVED status."
          />
        ) : null}

        {!loading && questions.length > 0 ? (
          <div className="table-wrapper">
            <table className="table">
              <caption className="sr-only">
                Approved question versions
              </caption>
              <thead>
                <tr>
                  <th scope="col">Question</th>
                  <th scope="col">Type</th>
                  <th scope="col">Version</th>
                  <th scope="col">Status</th>
                  <th scope="col">Created</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {questions
                  .filter((q) => q.latestVersionId != null)
                  .map((question) => (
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
                          status={question.latestVersionStatus ?? 'APPROVED'}
                          size="sm"
                        />
                      </td>
                      <td>
                        {new Date(question.createdAt).toLocaleDateString()}
                      </td>
                      <td className="card__actions">
                        <Link
                          className="button button--ghost button--small"
                          to={`/admin/question-bank/${question.id}/versions/${question.latestVersionId}`}
                        >
                          <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
                          {' '}Open
                        </Link>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  )
}
