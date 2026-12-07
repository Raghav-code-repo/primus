/**
 * Modules Page.
 *
 * Manages course modules. Note: The Course Service does not currently expose
 * module management endpoints, so this page is a placeholder for future
 * implementation.
 */

import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'

import { Button } from '../../../components/ui/button'
import { Alert } from '../../../components/Alert'

export function ModulesPage() {
  const [modules, setModules] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadModules = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // The Course Service does not currently expose module management endpoints.
      // This page is a placeholder for future implementation.
      setModules([])
    } catch (err: any) {
      setError(err?.message || 'Failed to load modules.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadModules()
  }, [loadModules])

  const handleCreate = () => {
    // Placeholder for future module creation
  }

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <p className="page__eyebrow">Course Management</p>
          <h1 className="page__title">Modules</h1>
        </div>
        <Button variant="primary" size="sm" onClick={handleCreate} disabled={loading || !modules.length}>
          <Plus size={16} strokeWidth={2} /> New Module
        </Button>
      </div>

      <section className="card" aria-labelledby="modules-heading">
        <h2 className="card__title" id="modules-heading">
          Modules
        </h2>

        {loading ? (
          <p className="card__text" role="status">
            Loading modules from the Course Service…
          </p>
        ) : null}

        {error && (
          <Alert variant="error" title="Failed to load modules">
            {error}
          </Alert>
        )}

        {!loading && !error && modules.length === 0 && (
          <div className="card__actions">
            <p className="card__text">
              No modules have been created yet. Module management will be
              available once the Course Service exposes module endpoints.
            </p>
            <Button variant="primary" size="sm" onClick={handleCreate}>
              <Plus size={16} strokeWidth={2} /> Create Module
            </Button>
          </div>
        )}

        {!loading && modules.length > 0 && (
          <div className="table-wrapper">
            <table className="table">
              <caption className="sr-only">Course modules</caption>
              <thead>
                <tr>
                  <th scope="col">Module Title</th>
                  <th scope="col">Course</th>
                  <th scope="col">Order</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {modules.map((module) => (
                  <tr key={module.id}>
                    <td>{module.title}</td>
                    <td>{module.courseTitle}</td>
                    <td>{module.order}</td>
                    <td>
                      <div className="card__actions">
                        <Button variant="ghost" size="sm" title="Edit module" />
                        <Button variant="ghost" size="sm" title="Delete module" />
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
