/**
 * Lessons Page.
 *
 * Lists lessons across all courses. Lessons are managed by the Content Service
 * at /api/content/lessons.
 */

import { useCallback, useEffect, useState } from 'react'
import { Plus, Edit2, Trash2 } from 'lucide-react'

import { Button } from '../../../components/ui/button'
import { Spinner } from '../../../components/ui/spinner'
import { useToast } from '../../../hooks/useToast'
import { Alert } from '../../../components/Alert'
import {
  contentApi,
} from '../../../api/contentApi'
import type { Lesson } from '../../../types/content'

export function LessonsPage() {
  const { toast } = useToast()
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadLessons = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await contentApi.list()
      setLessons(data)
    } catch (err: any) {
      setError(err?.message || 'Failed to load lessons.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadLessons()
  }, [loadLessons])

  const handleCreate = () => {
    // Placeholder for future lesson creation
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this lesson? This cannot be undone.')) return
    try {
      await contentApi.remove(id)
      toast({ variant: 'success', title: 'Deleted', description: 'Lesson deleted successfully.' })
      setLessons(lessons.filter((l) => l.id !== id))
    } catch (err: any) {
      toast({ variant: 'error', title: 'Delete failed', description: err?.message || 'Unknown error' })
    }
  }

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <p className="page__eyebrow">Content Management</p>
          <h1 className="page__title">Lessons</h1>
        </div>
        <Button variant="primary" size="sm" onClick={handleCreate} disabled={loading}>
          <Plus size={16} strokeWidth={2} /> New Lesson
        </Button>
      </div>

      <section className="card" aria-labelledby="lessons-heading">
        <h2 className="card__title" id="lessons-heading">
          Lessons
        </h2>

        {loading && (
          <div className="page__centered" style={{ padding: '4rem 0' }}>
            <Spinner size="lg" />
          </div>
        )}

        {!loading && error && (
          <Alert variant="error" title="Failed to load lessons">
            {error}
          </Alert>
        )}

        {!loading && !error && lessons.length === 0 && (
          <div className="card__actions">
            <p className="card__text">
              No lessons have been created yet.
            </p>
            <Button variant="primary" size="sm" onClick={handleCreate}>
              <Plus size={16} strokeWidth={2} /> Create Lesson
            </Button>
          </div>
        )}

        {!loading && lessons.length > 0 && (
          <div className="table-wrapper">
            <table className="table">
              <caption className="sr-only">Lessons</caption>
              <thead>
                <tr>
                  <th scope="col">Lesson Title</th>
                  <th scope="col">Course</th>
                  <th scope="col">Order</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {lessons.map((lesson) => (
                <tr key={lesson.id}>
                    <td>{lesson.title}</td>
                    <td>{lesson.courseId}</td>
                    <td>{lesson.chapterNumber}</td>
                    <td>
                      <div className="card__actions">
                        <Button variant="ghost" size="sm" title="Edit lesson">
                          <Edit2 size={14} strokeWidth={2} aria-hidden="true" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(lesson.id)} title="Delete lesson">
                          <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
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
