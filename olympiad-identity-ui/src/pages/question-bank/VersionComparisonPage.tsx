import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'

import { Alert } from '../../components/Alert'
import { PageHeader } from '../../components/PageHeader'
import { Breadcrumbs } from '../../components/Breadcrumbs'
import { StatusBadge } from '../../components/question-bank/StatusBadge'
import { questionApi } from '../../api/questionApi'
import { ApiError } from '../../api/errors'
import { useToast } from '../../hooks/useToast'
import { diffWords } from '../../utils/textDiff'
import type { QuestionVersionDetail } from '../../types/question'

/**
 * Compare two question versions side by side.
 *
 * Shows creator information, status, timestamps, and a word-level content
 * difference highlight for the question text. Published versions are shown
 * read-only — no edit actions are offered from this page.
 */
export function VersionComparisonPage() {
  const { questionId = '', leftVersionId = '', rightVersionId = '' } =
    useParams<{ questionId: string; leftVersionId: string; rightVersionId: string }>()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [left, setLeft] = useState<QuestionVersionDetail | null>(null)
  const [right, setRight] = useState<QuestionVersionDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    if (!leftVersionId || !rightVersionId) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    Promise.all([
      questionApi.getVersion(leftVersionId),
      questionApi.getVersion(rightVersionId),
    ])
      .then(([l, r]) => {
        setLeft(l)
        setRight(r)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setError(
          err instanceof ApiError
            ? err.message
            : 'The versions could not be loaded.',
        )
        toast({
          variant: 'error',
          title: 'Load failed',
          description: 'The version comparison could not be loaded.',
        })
        setLoading(false)
      })
  }, [leftVersionId, rightVersionId, navigate, toast])

  useEffect(() => {
    load()
  }, [load])

  if (!questionId || !leftVersionId || !rightVersionId) {
    navigate('/admin/question-bank', { replace: true })
    return null
  }

  if (loading) {
    return (
      <div className="page">
        <p className="card__text" role="status">
          Loading versions…
        </p>
      </div>
    )
  }

  if (!left || !right) {
    return (
      <div className="page">
        <Alert variant="error" title="One or both versions could not be loaded">
          {error ?? 'Unknown error'}
        </Alert>
      </div>
    )
  }

  const textDiff = diffWords(left.questionText, right.questionText)

  return (
    <div className="page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Question Bank' },
          { label: `Question ${questionId}`, to: `/admin/question-bank/${questionId}` },
          { label: 'Compare Versions' },
        ]}
      />

      <PageHeader
        title="Version Comparison"
        eyebrow="Content Service"
        backTo={`/admin/question-bank/${questionId}`}
        actions={
          <div className="card__actions">
            <Link
              className="button button--ghost button--small"
              to={`/admin/question-bank/${questionId}/versions/${left.versionNumber}`}
            >
              View v{left.versionNumber}
            </Link>
            <Link
              className="button button--ghost button--small"
              to={`/admin/question-bank/${questionId}/versions/${right.versionNumber}`}
            >
              View v{right.versionNumber}
            </Link>
          </div>
        }
      />

      {error ? (
        <Alert variant="error" title="The versions could not be compared">
          {error}
        </Alert>
      ) : null}

      <section className="card" aria-labelledby="comparison-summary-heading">
        <h2 className="card__title" id="comparison-summary-heading">
          Summary
        </h2>
        <div className="comparison-grid">
          <div className="comparison-column">
            <h3 className="comparison-column__title">
              Version {left.versionNumber}
            </h3>
            <dl className="detail-list">
              <div className="detail-list__row">
                <dt>Status</dt>
                <dd><StatusBadge status={left.status} size="sm" /></dd>
              </div>
              <div className="detail-list__row">
                <dt>Difficulty</dt>
                <dd>{left.difficulty ?? '—'}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Created</dt>
                <dd>{new Date(left.createdAt).toLocaleString()}</dd>
              </div>
              {left.updatedAt ? (
                <div className="detail-list__row">
                  <dt>Updated</dt>
                  <dd>{new Date(left.updatedAt).toLocaleString()}</dd>
                </div>
              ) : null}
              {left.createdByUserId ? (
                <div className="detail-list__row">
                  <dt>Created by</dt>
                  <dd className="detail-list__mono">{left.createdByUserId}</dd>
                </div>
              ) : null}
              {left.options?.length ? (
                <div className="detail-list__row">
                  <dt>Options</dt>
                    <dd>
                      <ul className="tag-list">
                        {left.options.map((o) => (
                          <li key={o.id}>{o.text}{o.isCorrect ? ' (correct)' : ''}</li>
                        ))}
                      </ul>
                    </dd>
                </div>
              ) : null}
              {left.correctAnswer ? (
                <div className="detail-list__row">
                  <dt>Correct answer</dt>
                  <dd>{left.correctAnswer}</dd>
                </div>
              ) : null}
            </dl>
          </div>
          <div className="comparison-column">
            <h3 className="comparison-column__title">
              Version {right.versionNumber}
            </h3>
            <dl className="detail-list">
              <div className="detail-list__row">
                <dt>Status</dt>
                <dd><StatusBadge status={right.status} size="sm" /></dd>
              </div>
              <div className="detail-list__row">
                <dt>Difficulty</dt>
                <dd>{right.difficulty ?? '—'}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Created</dt>
                <dd>{new Date(right.createdAt).toLocaleString()}</dd>
              </div>
              {right.updatedAt ? (
                <div className="detail-list__row">
                  <dt>Updated</dt>
                  <dd>{new Date(right.updatedAt).toLocaleString()}</dd>
                </div>
              ) : null}
              {right.createdByUserId ? (
                <div className="detail-list__row">
                  <dt>Created by</dt>
                  <dd className="detail-list__mono">{right.createdByUserId}</dd>
                </div>
              ) : null}
              {right.options?.length ? (
                <div className="detail-list__row">
                  <dt>Options</dt>
                    <dd>
                      <ul className="tag-list">
                        {right.options.map((o) => (
                          <li key={o.id}>{o.text}{o.isCorrect ? ' (correct)' : ''}</li>
                        ))}
                      </ul>
                    </dd>
                </div>
              ) : null}
              {right.correctAnswer ? (
                <div className="detail-list__row">
                  <dt>Correct answer</dt>
                  <dd>{right.correctAnswer}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
      </section>

      <section className="card" aria-labelledby="comparison-content-heading">
        <div className="page__header">
          <h2 className="card__title" id="comparison-content-heading">
            Question text difference
          </h2>
        </div>
        <div className="diff-container">
          <div className="diff-side diff-side--left">
            <span className="diff-side__label">Version {left.versionNumber}</span>
            <span className="diff-text diff-text--left">{left.questionText}</span>
          </div>
          <div className="diff-side diff-side--right">
            <span className="diff-side__label">Version {right.versionNumber}</span>
            <span className="diff-text diff-text--right">
              {textDiff.map((token, index) => {
                switch (token.type) {
                  case 'inserted':
                    return (
                      <span key={index} className="diff__inserted">
                        {token.value}
                      </span>
                    )
                  case 'deleted':
                    return (
                      <span key={index} className="diff__deleted">
                        {token.value}
                      </span>
                    )
                  default:
                    return <span key={index}>{token.value}</span>
                }
              })}
            </span>
          </div>
        </div>
      </section>
    </div>
  )
}
