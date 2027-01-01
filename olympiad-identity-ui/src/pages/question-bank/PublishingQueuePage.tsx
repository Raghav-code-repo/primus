import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'

import { Breadcrumbs } from '../../components/Breadcrumbs'
import { Alert } from '../../components/Alert'
import { EmptyState } from '../../components/EmptyState'
import { StatusBadge } from '../../components/question-bank/StatusBadge'
import { VersionActionDialog } from '../../components/question-bank/VersionActionDialog'
import { questionApi } from '../../api/questionApi'
import { ApiError } from '../../api/errors'
import { useToast } from '../../hooks/useToast'
import { useAuth } from '../../auth/useAuth'
import { PERMISSION_QUESTION_PUBLISH, PERMISSION_QUESTION_READ } from '../../auth/permissions'
import type { Question } from '../../types/question'

/**
 * Publishing Queue.
 *
 * Lists question versions whose latest version is in APPROVED status and
 * pending publishing. The queue is ordered by creation date. Publishing is
 * performed through the backend publish endpoint; the queue refreshes only
 * after a successful publish response.
 */
export function PublishingQueuePage() {
  const { hasPermission } = useAuth()
  const { toast } = useToast()
  const [questions, setQuestions] = useState<Question[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [publishDialogOpen, setPublishDialogOpen] = useState(false)
  const [pendingPublishVersionId, setPendingPublishVersionId] = useState<string | null>(null)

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
            : 'The publishing queue could not be loaded.',
        )
        toast({
          variant: 'error',
          title: 'Load failed',
          description: 'The publishing queue could not be loaded.',
        })
        setLoading(false)
      })
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  const canRead = hasPermission(PERMISSION_QUESTION_READ)
  const canPublish = hasPermission(PERMISSION_QUESTION_PUBLISH)

  if (!canRead) {
    return (
      <div className="page">
        <Alert variant="error" title="Not authorized">
          You do not have the QUESTION_READ permission required to view the
          publishing queue.
        </Alert>
      </div>
    )
  }

  if (!canPublish) {
    return (
      <div className="page">
        <Alert variant="error" title="Not authorized">
          You do not have the QUESTION_PUBLISH permission required to view the
          publishing queue.
        </Alert>
      </div>
    )
  }

  const handlePublish = (versionId: string) => {
    setPendingPublishVersionId(versionId)
    setPublishDialogOpen(true)
  }

  const handlePublishCompleted = () => {
    setPublishDialogOpen(false)
    setPendingPublishVersionId(null)
    load()
  }

  return (
    <div className="page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Question Bank' },
          { label: 'Publishing Queue' },
        ]}
      />

      <header className="page__header">
        <div>
          <p className="page__eyebrow">Content Service</p>
          <h1 className="page__title">Publishing Queue</h1>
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
        <Alert variant="error" title="The publishing queue could not be loaded">
          {error}
        </Alert>
      ) : null}

      <section className="card" aria-labelledby="publishing-queue-heading">
        <div className="page__header">
          <h2 className="card__title" id="publishing-queue-heading">
            {questions.length} version{questions.length === 1 ? '' : 's'} in queue
          </h2>
        </div>

        {loading ? (
          <p className="card__text" role="status">
            Loading publishing queue…
          </p>
        ) : null}

        {!loading && questions.length === 0 ? (
          <EmptyState
            title="No versions in publishing queue"
            description="No question versions are pending publishing."
          />
        ) : null}

        {!loading && questions.length > 0 ? (
          <div className="table-wrapper">
            <table className="table">
              <caption className="sr-only">
                Approved question versions pending publishing
              </caption>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Question</th>
                  <th scope="col">Type</th>
                  <th scope="col">Version</th>
                  <th scope="col">Status</th>
                  <th scope="col">Created</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {questions
                  .filter((q) => q.latestVersionId != null)
                  .map((question, index) => (
                    <tr key={question.id}>
                      <td className="detail-list__mono">{index + 1}</td>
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
                          Open
                        </Link>
                        {question.latestVersionId != null && (
                          <button
                            className="button button--ghost button--small"
                            type="button"
                            onClick={() =>
                              handlePublish(question.latestVersionId!)
                            }
                          >
                            Publish
                          </button>
                        )}
                        </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <VersionActionDialog
        open={publishDialogOpen}
        onClose={() => setPublishDialogOpen(false)}
        action="publish"
        questionVersionId={pendingPublishVersionId!}
        onCompleted={handlePublishCompleted}
        loading={false}
      />
    </div>
  )
}

