import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, Search, RefreshCw } from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import {
  curriculumSubtopicApi,
  curriculumTopicApi,
} from '../../api/academicCatalogApi'
import type { CurriculumSubtopic, CurriculumSubtopicRequest, CurriculumTopic } from '../../types/academicCatalog'
import { FormField } from '../../components/FormField'

export function CatalogCurriculumSubtopicsPage() {
  const { toast } = useToast()
  const [curriculumSubtopics, setCurriculumSubtopics] = useState<CurriculumSubtopic[]>([])
  const [curriculumTopics, setCurriculumTopics] = useState<CurriculumTopic[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState<CurriculumSubtopicRequest>({
    curriculumTopicId: '',
    subtopicId: 0,
    displayOrder: 1,
  })
  const [saving, setSaving] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState<string | null>(null)

  const loadCurriculumSubtopics = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [subtopicData, topicData] = await Promise.all([
        curriculumSubtopicApi.listCurriculumSubtopics(),
        curriculumTopicApi.listCurriculumTopics(),
      ])
      setCurriculumTopics(topicData)
      let filtered = subtopicData
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        filtered = subtopicData.filter((s) => s.subtopicId.toString().includes(q))
      }
      setCurriculumSubtopics(filtered)
    } catch (err: any) {
      setError(err?.message || 'Failed to load curriculum subtopics.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [searchQuery, toast])

  useEffect(() => {
    loadCurriculumSubtopics()
  }, [loadCurriculumSubtopics])

  const filteredCurriculumSubtopics = useMemo(() => {
    const start = (page - 1) * 10
    return curriculumSubtopics.slice(start, start + 10)
  }, [curriculumSubtopics, page])

  const totalPages = Math.ceil(curriculumSubtopics.length / 10) || 1

  const handleCreate = () => {
    setEditing(false)
    setFormData({ curriculumTopicId: '', subtopicId: 0, displayOrder: 1 })
    setModalOpen(true)
  }

  const handleEdit = (cst: CurriculumSubtopic) => {
    setEditing(true)
    setFormData({
      curriculumTopicId: cst.curriculumTopicId,
      subtopicId: cst.subtopicId,
      displayOrder: cst.displayOrder,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing && formData.curriculumTopicId) {
        await curriculumSubtopicApi.updateCurriculumSubtopic(formData.curriculumTopicId, formData as CurriculumSubtopicRequest)
      } else {
        await curriculumSubtopicApi.createCurriculumSubtopic(formData as CurriculumSubtopicRequest)
      }
      setModalOpen(false)
      await loadCurriculumSubtopics()
      toast({ variant: 'success', title: 'Saved', description: 'Curriculum subtopic saved successfully.' })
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
      await curriculumSubtopicApi.deleteCurriculumSubtopic(confirmTargetId)
      toast({ variant: 'success', title: 'Deleted', description: 'Curriculum subtopic deleted successfully.' })
      setConfirmOpen(false)
      setConfirmTargetId(null)
      await loadCurriculumSubtopics()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      setConfirmOpen(false)
    }
  }

  const getCurriculumTopicName = (id: string) => {
    const ct = curriculumTopics.find((ct) => ct.id === id)
    return ct ? `Topic #${ct.topicId}` : 'Unknown'
  }

  return (
    <div className="page page--with-header">
      <header className="page__header">
        <div className="page__header-inner">
          <h1 className="page__title">Curriculum Subtopics</h1>
          <p className="page__subtitle">
            Manage curriculum subtopics. A curriculum subtopic maps a subtopic to a curriculum topic.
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
            Add Curriculum Subtopic
          </Button>
        </div>
      </header>

      <div className="page__body">
        <div className="catalog-toolbar">
          <div className="catalog-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by subtopic ID…"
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
              Page {page} of {totalPages} &middot; {curriculumSubtopics.length} curriculum subtopics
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

        {!loading && !error && curriculumSubtopics.length === 0 && (
          <div className="page page--centered" style={{ padding: '4rem 0' }}>
            <div className="empty-state">
              <Trash2 size={48} strokeWidth={2} className="empty-state__icon" />
              <h3 className="empty-state__title">No curriculum subtopics found</h3>
              <p className="empty-state__description">
                {searchQuery.trim()
                  ? 'No curriculum subtopics match your search.'
                  : 'Get started by creating your first curriculum subtopic.'}
              </p>
              {!searchQuery.trim() && (
                <Button variant="primary" size="sm" onClick={handleCreate}>
                  <Plus size={16} strokeWidth={2} /> Add Curriculum Subtopic
                </Button>
              )}
            </div>
          </div>
        )}

        {!loading && !error && curriculumSubtopics.length > 0 && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Curriculum Topic</th>
                  <th>Subtopic ID</th>
                  <th>Display Order</th>
                  <th className="table-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCurriculumSubtopics.map((cst) => (
                  <tr key={cst.id}>
                    <td>{getCurriculumTopicName(cst.curriculumTopicId)}</td>
                    <td>{cst.subtopicId}</td>
                    <td>{cst.displayOrder}</td>
                    <td className="table-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(cst)}
                        title="Edit"
                      >
                        <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(cst.id)}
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
        title={editing ? 'Edit Curriculum Subtopic' : 'Create Curriculum Subtopic'}
        subtitle={editing ? 'Modify an existing curriculum subtopic' : 'Add a new curriculum subtopic mapping'}
      >
        <form onSubmit={handleSubmit} className="modal-form">
          <FormField
            id="curriculumTopicId"
            label="Curriculum Topic"
            required
            hint="Select the curriculum topic this subtopic belongs to"
          >
            {({ id }) => (
              <select id={id} className="form-control form-control--select" value={formData.curriculumTopicId} onChange={(e) => setFormData({ ...formData, curriculumTopicId: e.target.value })}>
                <option value="">Select a curriculum topic</option>
                {curriculumTopics.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    Topic #{ct.topicId} (Order {ct.displayOrder})
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField
            id="subtopicId"
            label="Subtopic ID"
            required
            hint="ID of the master subtopic"
          >
            {({ id }) => (
              <input
                id={id}
                type="number"
                className="form-control"
                value={formData.subtopicId}
                onChange={(e) => setFormData({ ...formData, subtopicId: parseInt(e.target.value) || 0 })}
              />
            )}
          </FormField>
          <FormField
            id="displayOrder"
            label="Display Order"
            required
            hint="Order in which this subtopic appears in the curriculum topic"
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
        title="Delete Curriculum Subtopic"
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


