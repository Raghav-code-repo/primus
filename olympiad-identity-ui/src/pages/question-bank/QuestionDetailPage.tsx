import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { RefreshCw, ChevronRight } from 'lucide-react'

import { PageHeader } from '../../components/PageHeader'
import { Alert } from '../../components/Alert'
import { EmptyState } from '../../components/EmptyState'
import { StatusBadge } from '../../components/question-bank/StatusBadge'
import { QuestionBankWorkflowTracker } from '../../components/question-bank/QuestionBankWorkflowTracker'
import { questionApi } from '../../api/questionApi'
import { ApiError } from '../../api/errors'
import { useToast } from '../../hooks/useToast'
import type { Question } from '../../types/question'
import type { QuestionVersionSummary } from '../../types/question'

/**
 * Question details with its available versions.
 *
 * Opens a question and lists its versions so a user can open an individual
 * version to view its detail and run lifecycle actions.
 */
export function QuestionDetailPage() {
  const { questionId = '' } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [question, setQuestion] = useState<Question | null>(null)
  const [versions, setVersions] = useState<QuestionVersionSummary[]>([])
  const [error, setError] = useState<string | null>(null)
  const [resultKey, setResultKey] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const requestKey = `question#${questionId}#${reloadToken}`

  const loading = resultKey !== requestKey

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1)
  }, [])

  useEffect(() => {
    if (!questionId) {
      return
    }
    let active = true
    const key = requestKey

    Promise.all([
      questionApi.get(questionId),
      questionApi.listVersions(questionId),
    ])
      .then(([detail, versionData]) => {
        if (active && key === requestKey) {
          setQuestion(detail)
          setVersions(versionData)
          setResultKey(key)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (!active) {
          return
        }
        if (key === requestKey) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'The question could not be loaded from the Content Service.',
          )
          toast({
            variant: 'error',
            title: 'Load failed',
            description: 'The question and its versions could not be loaded.',
          })
          setResultKey(key)
        }
      })

    return () => {
      active = false
    }
  }, [questionId, requestKey, toast])

  const openVersion = (versionId: string) => {
    navigate(`/admin/question-bank/${questionId}/versions/${versionId}`)
  }

  return (
    <div className="page">
      <PageHeader
        title="Question"
        eyebrow="Content Service"
        backTo="/admin/question-bank"
        actions={
          <button
            className="button button--ghost button--small"
            type="button"
            onClick={reload}
            disabled={loading}
          >
            <RefreshCw size={16} strokeWidth={2} />
            {' '}Refresh
          </button>
        }
      />

      {question != null ? (
        <QuestionBankWorkflowTracker
          status={question.status}
          compact={true}
          showDescriptions={false}
        />
      ) : null}

      {error ? (
        <Alert variant="error" title="The question could not be loaded">
          {error}
        </Alert>
      ) : null}

      {!loading && question ? (
        <>
          <section className="card" aria-labelledby="question-detail-heading">
            <h2 className="card__title" id="question-detail-heading">
              Question details
            </h2>
            <dl className="detail-list">
              <div className="detail-list__row">
                <dt>Question ID</dt>
                <dd className="detail-list__mono">{question.id}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Type</dt>
                <dd>{question.questionType}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Status</dt>
                <dd><StatusBadge status={question.status} /></dd>
              </div>
              <div className="detail-list__row">
                <dt>Latest version</dt>
                <dd>
                  {question.latestVersionNumber != null
                    ? String(question.latestVersionNumber)
                    : '—'}
                </dd>
              </div>
              <div className="detail-list__row">
                <dt>Created</dt>
                <dd>{new Date(question.createdAt).toLocaleString()}</dd>
              </div>
            </dl>
          </section>

          <section className="card" aria-labelledby="version-list-heading">
            <div className="page__header">
              <h2 className="card__title" id="version-list-heading">
                Versions
              </h2>
            </div>

            {!loading && versions.length === 0 ? (
              <EmptyState
                title="No versions"
                description="This question has no versions yet."
              />
            ) : null}

            {!loading && versions.length > 0 ? (
              <div className="table-wrapper">
                <table className="table">
                  <caption className="sr-only">
                    Versions of question {question.id}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Version</th>
                      <th scope="col">Question text</th>
                      <th scope="col">Difficulty</th>
                      <th scope="col">Status</th>
                      <th scope="col">Created</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {versions.map((version) => (
                      <tr key={version.id}>
                        <td>#{version.versionNumber}</td>
                        <td>{version.questionText}</td>
                        <td>{version.difficulty ?? '—'}</td>
                        <td><StatusBadge status={version.status} size="sm" /></td>
                        <td>{new Date(version.createdAt).toLocaleDateString()}</td>
                        <td className="card__actions">
                          <Link
                            className="button button--ghost button--small"
                            to={`/admin/question-bank/${questionId}/versions/${version.id}`}
                            onClick={() => openVersion(version.id)}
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
        </>
      ) : null}

      {loading ? (
        <p className="card__text" role="status">
          Loading the question and its versions…
        </p>
      ) : null}
    </div>
  )
}
