import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Breadcrumbs } from '../../components/Breadcrumbs'
import { Alert } from '../../components/Alert'
import { EmptyState } from '../../components/EmptyState'
import { questionTagApi } from '../../api/questionTagApi'
import { ApiError } from '../../api/errors'
import { useToast } from '../../hooks/useToast'
import type { QuestionTag, CreateQuestionTagRequest } from '../../api/questionTagApi'

export function QuestionTagsPage() {
  const { toast } = useToast()
  const [tags, setTags] = useState<QuestionTag[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [newTagDescription, setNewTagDescription] = useState('')

  const loadTags = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await questionTagApi.list()
      setTags(data)
    } catch (err: unknown) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Question tags could not be loaded.',
      )
      toast({
        variant: 'error',
        title: 'Load failed',
        description: 'Question tags could not be loaded.',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void loadTags()
  }, [loadTags])

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTagName.trim()) return

    setCreating(true)
    try {
      const payload: CreateQuestionTagRequest = {
        name: newTagName.trim(),
        description: newTagDescription.trim() || undefined,
      }
      const created = await questionTagApi.create(payload)
      setTags((prev) => [...prev, created])
      setNewTagName('')
      setNewTagDescription('')
      toast({
        variant: 'success',
        title: 'Tag created',
        description: `The question tag "${created.name}" has been created.`,
      })
    } catch (err: unknown) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'The tag could not be created.',
      )
      toast({
        variant: 'error',
        title: 'Create failed',
        description: 'The question tag could not be created.',
      })
    } finally {
      setCreating(false)
    }
  }

  if (loading) {
    return (
      <div className="page">
        <p className="card__text" role="status">Loading tags…</p>
      </div>
    )
  }

  return (
    <div className="page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Question Bank' },
          { label: 'Question Tags' },
        ]}
      />

      <header className="page__header">
        <div>
          <p className="page__eyebrow">Content Service</p>
          <h1 className="page__title">Question Tags</h1>
        </div>
        <div className="card__actions">
          <Link className="button button--ghost" to="/admin/question-bank">
            Back to Question Bank
          </Link>
        </div>
      </header>

      {error ? (
        <Alert variant="error" title="Tags could not be loaded">{error}</Alert>
      ) : null}

      <section className="card" aria-labelledby="create-tag-heading">
        <h2 className="card__title" id="create-tag-heading">Create Tag</h2>
        <form onSubmit={handleCreateTag} className="form">
          <div className="form-grid">
            <div className="form-section">
              <label className="form-label" htmlFor="tag-name">Tag Name</label>
              <input
                id="tag-name"
                className="form-input"
                type="text"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="e.g. Algebra"
                required
              />
            </div>
            <div className="form-section">
              <label className="form-label" htmlFor="tag-description">Description</label>
              <input
                id="tag-description"
                className="form-input"
                type="text"
                value={newTagDescription}
                onChange={(e) => setNewTagDescription(e.target.value)}
                placeholder="Optional description"
              />
            </div>
            <div className="form-section">
              <button
                className="button button--primary"
                type="submit"
                disabled={creating || !newTagName.trim()}
              >
                {creating ? 'Creating…' : 'Create Tag'}
              </button>
            </div>
          </div>
        </form>
      </section>

      <section className="card" aria-labelledby="tags-list-heading">
        <h2 className="card__title" id="tags-list-heading">Existing Tags</h2>

        {tags.length === 0 ? (
          <EmptyState
            title="No question tags"
            description="No question tags have been created yet. Create your first tag above."
          />
        ) : null}

        {tags.length > 0 && (
          <div className="table-wrapper">
            <table className="table">
              <caption className="sr-only">Question tags</caption>
              <thead>
                <tr>
                  <th scope="col">Tag Name</th>
                  <th scope="col">Description</th>
                  <th scope="col">Created</th>
                </tr>
              </thead>
              <tbody>
                {tags.map((tag) => (
                  <tr key={tag.id}>
                    <td>{tag.name}</td>
                    <td>{tag.description ?? '—'}</td>
                    <td>{new Date(tag.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
