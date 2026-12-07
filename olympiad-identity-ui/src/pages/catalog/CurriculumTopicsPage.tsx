import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, Search, RefreshCw } from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import {
  curriculumTopicApi,
  curriculumApi,
} from '../../api/academicCatalogApi'
import type { CurriculumTopic, CurriculumTopicRequest, CurriculumVersion } from '../../types/academicCatalog'
import { FormField } from '../../components/FormField'

export function CatalogCurriculumTopicsPage() {
  const { toast } = useToast()
  const [curriculumTopics, setCurriculumTopics] = useState<CurriculumTopic[]>([])
  const [curriculums, setCurriculums] = useState<CurriculumVersion[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState<CurriculumTopicRequest>({
    curriculumVersionId: '',
    topicId: 0,
    displayOrder: 1,
  })
  const [saving, setSaving] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState<string | null>(null)

  const loadCurriculumTopics = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [topicData, curriculumData] = await Promise.all([
        curriculumTopicApi.listCurriculumTopics(),
        curriculumApi.listCurriculums(),
      ])
      setCurriculums(curriculumData)
      let filtered = topicData
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        filtered = topicData.filter((t) => t.topicId.toString().includes(q))
      }
      setCurriculumTopics(filtered)
    } catch (err: any) {
      setError(err?.message || 'Failed to load curriculum topics.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [searchQuery, toast])

  useEffect(() => {
    loadCurriculumTopics()
  }, [loadCurriculumTopics])

  const filteredCurriculumTopics = useMemo(() => {
    const start = (page - 1) * 10
    return curriculumTopics.slice(start, start + 10)
  }, [curriculumTopics, page])

  const totalPages = Math.ceil(curriculumTopics.length / 10) || 1

  const handleCreate = () => {
    setEditing(false)
    setFormData({ curriculumVersionId: '', topicId: 0, displayOrder: 1 })
    setModalOpen(true)
  }

  const handleEdit = (ct: CurriculumTopic) => {
    setEditing(true)
    setFormData({
      curriculumVersionId: ct.curriculumVersionId,
      topicId: ct.topicId,
      displayOrder: ct.displayOrder,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing && formData.curriculumVersionId) {
        await curriculumTopicApi.updateCurriculumTopic(formData.curriculumVersionId, formData as any)
      } else {
        await curriculumTopicApi.createCurriculumTopic(formData as CurriculumTopicRequest)
      }
      setModalOpen(false)
      await loadCurriculumTopics()
      toast({ variant: 'success', title: 'Saved', description: 'Curriculum topic saved successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Save failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (id: string) => {
    setConfirmTargetId(id)
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    if (!confirmTargetId) return
    try {
      await curriculumTopicApi.deleteCurriculumTopic(confirmTargetId)
      toast({ variant: 'success', title: 'Deleted', description: 'Curriculum topic deleted successfully.' })
      setConfirmOpen(false)
      setConfirmTargetId(null)
      await loadCurriculumTopics()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      setConfirmOpen(false)
    }
  }

  const getCurriculumName = (id: string) => {
    const c = curriculums.find((c) => c.id === id)
    return c ? `${c.versionName} (${c.versionNo})` : 'Unknown'
  }

  return (
    <div className="page page--with-header">
      <header className="page__header">
        <div className="page__header-inner">
          <h1 className="page__title">Curriculum Topics</h1>
          <p className="page__subtitle">
            Manage curriculum topics. A curriculum topic maps a topic to a curriculum version.
          </p>
        </div>
        <div className="page__actions">
          <Button
            variant="primary"
            size="sm"
            onClick={handleCreate}
            disabled={loading || saving}
          >
            {saving ? <RefreshCw size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}{' '}
            Add Curriculum Topic
          </Button>
        </div>
      </header>

      <div className="page__body">
        <div className="catalog-toolbar">
          <div className="catalog-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by topic ID…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              className="form-control"
            />
          </div>
          <div className="catalog-pagination">
            <span className="pagination-info">
              Page {page} of {totalPages} &middot; {curriculumTopics.length} curriculum topics
            </span>
            <div className="pagination-controls">
              <Button
                variant="ghost"
                size="sm"
                disabled={page === 1 || loading}
                onClick={() => setPage(page - 1)}
              >
                Prev
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={page >= totalPages || loading}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>

        {loading && (
          <div className="page--centered" style={{ padding: '4rem 0' }}>
            <Spinner size="lg" />
          </div>
        )}

        {!loading && error && (
          <div className="alert alert--error" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && curriculumTopics.length === 0 && (
          <div className="page page--centered" style={{ padding: '4rem 0' }}>
            <div className="empty-state">
              <span className="empty-state__icon">
                <Trash2 size={48} strokeWidth={2} />
              </span>
              <h3 className="empty-state__title">No curriculum topics found</h3>
              <p className="empty-state__description">
                {searchQuery.trim()
                  ? 'No curriculum topics match your search.'
                  : 'Get started by creating your first curriculum topic.'}
              </p>
              {!searchQuery.trim() && (
                <Button variant="primary" size="sm" onClick={handleCreate}>
                  <Plus size={16} strokeWidth={2} /> Add Curriculum Topic
                </Button>
              )}
            </div>
          </div>
        )}

        {!loading && !error && curriculumTopics.length > 0 && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Curriculum Version</th>
                  <th>Topic ID</th>
                  <th>Display Order</th>
                  <th className="table-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCurriculumTopics.map((ct) => (
                  <tr key={ct.id}>
                    <td>{getCurriculumName(ct.curriculumVersionId)}</td>
                    <td>{ct.topicId}</td>
                    <td>{ct.displayOrder}</td>
                    <td className="table-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(ct)}
                        title="Edit"
                      >
                        <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(ct.id)}
                        title="Delete"
                      >
                        <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Curriculum Topic' : 'Create Curriculum Topic'}
        subtitle={editing ? 'Modify an existing curriculum topic' : 'Add a new curriculum topic mapping'}
      >
        <form onSubmit={handleSubmit} className="modal-form">
          <FormField
            id="curriculumVersionId"
            label="Curriculum Version"
            required
            hint="Select the curriculum version this topic belongs to"
          >
            {({ id }) => (
              <select id={id} className="form-control form-control--select" value={formData.curriculumVersionId} onChange={(e) => setFormData({ ...formData, curriculumVersionId: e.target.value })}>
                <option value="">Select a curriculum version</option>
                {curriculums.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.versionName} ({c.versionNo})
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField
            id="topicId"
            label="Topic ID"
            required
            hint="ID of the master topic"
          >
            {({ id }) => (
              <input
                id={id}
                type="number"
                className="form-control"
                value={formData.topicId}
                onChange={(e) => setFormData({ ...formData, topicId: parseInt(e.target.value) || 0 })}
              />
            )}
          </FormField>
          <FormField
            id="displayOrder"
            label="Display Order"
            required
            hint="Order in which this topic appears in the curriculum"
          >
            {({ id }) => (
              <input
                id={id}
                type="number"
                className="form-control"
                value={formData.displayOrder}
                onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value) || 1 })}
              />
            )}
          </FormField>
          <div className="modal-form__actions">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={saving}>
              {saving ? <RefreshCw size={16} strokeWidth={2} /> : <SaveIcon size={16} strokeWidth={2} />}{' '}
              {editing ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete Curriculum Topic"
        subtitle="This action cannot be undone."
      >
        <div className="modal-form__actions">
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={handleConfirm} disabled={saving}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function SaveIcon({ size = 16, strokeWidth = 2 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  )
}


