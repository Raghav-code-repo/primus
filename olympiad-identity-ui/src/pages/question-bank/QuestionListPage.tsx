import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { RefreshCw, ChevronRight, Search } from 'lucide-react'

import { Breadcrumbs } from '../../components/Breadcrumbs'
import { Alert } from '../../components/Alert'
import { EmptyState } from '../../components/EmptyState'
import { StatusBadge } from '../../components/question-bank/StatusBadge'
import { questionApi } from '../../api/questionApi'
import { ApiError } from '../../api/errors'
import { useToast } from '../../hooks/useToast'
import type { Question, QuestionStatus } from '../../types/question'

const PAGE_SIZE = 10

/**
 * Question Bank question list with search, status filtering and pagination.
 *
 * All data comes from the Content Service through the existing Axios client.
 * No mock data is used.
 */
export function QuestionListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { toast } = useToast()
  const [questions, setQuestions] = useState<Question[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  const page = Number(searchParams.get('page') ?? '1')
  const size = PAGE_SIZE
  const search = searchParams.get('search') ?? ''
  const status = searchParams.get('status') ?? ''
  const questionType = searchParams.get('questionType') ?? ''
  const difficulty = searchParams.get('difficulty') ?? ''

  const [resultKey, setResultKey] = useState('')
  const requestKey = `questions#${page}#${size}#${search}#${status}#${questionType}#${difficulty}#${reloadToken}`

  const loading = resultKey !== requestKey

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1)
  }, [])

  useEffect(() => {
    let active = true
    const key = requestKey

    questionApi
      .list({
        page: page - 1,
        size,
        search: search || undefined,
        status: (status as QuestionStatus) || undefined,
        questionType: questionType || undefined,
        difficulty: difficulty || undefined,
      })
      .then((data) => {
        if (active && key === requestKey) {
          setQuestions(data.questions)
          setTotalPages(data.totalPages)
          setTotalElements(data.totalElements)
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
              : 'The questions could not be loaded from the Content Service.',
          )
          toast({
            variant: 'error',
            title: 'Load failed',
            description: 'The question list could not be loaded.',
          })
          setResultKey(key)
        }
      })

    return () => {
      active = false
    }
  }, [requestKey, toast, page, size, search, status, questionType, difficulty])

  const setStatusFilter = (value: string) => {
    setSearchParams({ page: '1', status: value })
  }

  const setQuestionTypeFilter = (value: string) => {
    setSearchParams({ page: '1', questionType: value })
  }

  const setDifficultyFilter = (value: string) => {
    setSearchParams({ page: '1', difficulty: value })
  }

  const setPage = (value: number) => {
    setSearchParams({ page: String(value) })
  }

  const hasPrevious = page > 1
  const hasNext = page < totalPages

  return (
    <div className="page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Question Bank' },
        ]}
      />

      <header className="page__header">
        <div>
          <p className="page__eyebrow">Content Service</p>
          <h1 className="page__title">Question Bank</h1>
        </div>
        <div className="card__actions">
          <Link
            className="button button--primary button--small"
            to="/admin/question-bank/new"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 14 }}>+</span> Create question
            </span>
          </Link>
          <button
            className="button button--ghost button--small"
            type="button"
            onClick={reload}
            disabled={loading}
          >
            <RefreshCw size={16} strokeWidth={2} />
            {' '}Refresh
          </button>
        </div>
      </header>

      {error ? (
        <Alert variant="error" title="The questions could not be loaded">
          {error}
        </Alert>
      ) : null}

      <section className="card" aria-labelledby="question-list-heading">
        <div className="page__header">
          <h2 className="card__title" id="question-list-heading">
            {loading ? 'Loading questions…' : `${questions.length} question${questions.length === 1 ? '' : 's'}`}
          </h2>
        </div>

        <div className="form-grid">
          <div className="form-section">
            <div className="search-box">
              <Search size={16} strokeWidth={2} aria-hidden="true" />
              <input
                className="form-input"
                type="text"
                placeholder="Search by question ID or text…"
                value={search}
                onChange={(e) => {
                  setSearchParams({ page: '1', search: e.target.value })
                }}
                aria-label="Search questions"
              />
            </div>
          </div>
          <div className="form-section">
            <label className="form-label" htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              className="form-input"
              value={status}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              {['DRAFT', 'SUBMITTED', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="form-section">
            <label className="form-label" htmlFor="filter-type">Type</label>
            <select
              id="filter-type"
              className="form-input"
              value={questionType}
              onChange={(e) => setQuestionTypeFilter(e.target.value)}
              aria-label="Filter by question type"
            >
              <option value="">All types</option>
              {['MCQ', 'SHORT_ANSWER', 'ESSAY', 'TRUE_FALSE'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="form-section">
            <label className="form-label" htmlFor="filter-difficulty">Difficulty</label>
            <select
              id="filter-difficulty"
              className="form-input"
              value={difficulty}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              aria-label="Filter by difficulty"
            >
              <option value="">All difficulties</option>
              {['EASY', 'MEDIUM', 'HARD'].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="card__text" role="status">
            Requesting the question list from the Content Service…
          </p>
        ) : null}

        {!loading && !error && questions.length === 0 ? (
          <EmptyState
            title="No questions found"
            description={
              search || status || questionType || difficulty
                ? 'No questions match your search and filter.'
                : 'The Content Service returned an empty question list.'
            }
            action={
              <Link className="button button--primary button--small" to="/admin/question-bank/new">
                Create your first question
              </Link>
            }
          />
        ) : null}

        {!loading && questions.length > 0 ? (
          <>
            <div className="table-wrapper">
              <table className="table">
                <caption className="sr-only">
                  Questions available in the Content Service
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Question ID</th>
                    <th scope="col">Question</th>
                    <th scope="col">Type</th>
                    <th scope="col">Curriculum</th>
                    <th scope="col">Difficulty</th>
                    <th scope="col">Version</th>
                    <th scope="col">Workflow Status</th>
                    <th scope="col">Created Date</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((question) => (
                    <tr key={question.id}>
                      <td className="detail-list__mono">{question.id}</td>
                      <td>—</td>
                      <td>{question.questionType}</td>
                      <td>
                        {(question.curriculumSubtopicIds?.length ?? 0) > 0
                          ? `${question.curriculumSubtopicIds?.length ?? 0} subtopic(s)`
                          : '—'}
                      </td>
                      <td>{question.latestVersionDifficulty ?? '—'}</td>
                      <td>
                        {question.latestVersionNumber != null
                          ? `#${question.latestVersionNumber}`
                          : '—'}
                      </td>
                      <td>
                        <StatusBadge status={question.status} size="sm" />
                      </td>
                      <td>{new Date(question.createdAt).toLocaleDateString()}</td>
                      <td className="card__actions">
                        <Link
                          className="button button--ghost button--small"
                          to={`/admin/question-bank/${question.id}`}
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

            <div className="pagination">
              <button
                className="button button--ghost button--small"
                type="button"
                onClick={() => setPage(page - 1)}
                disabled={!hasPrevious || loading}
              >
                Previous
              </button>
              <span className="pagination__info">
                Page {page} of {totalPages}
              </span>
              <button
                className="button button--ghost button--small"
                type="button"
                onClick={() => setPage(page + 1)}
                disabled={!hasNext || loading}
              >
                Next
              </button>
              <span className="pagination__info">
                {totalElements} total
              </span>
            </div>
          </>
        ) : null}
      </section>
    </div>
  )
}
