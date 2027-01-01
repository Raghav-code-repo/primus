import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, Search, RefreshCw, Save } from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import {
  curriculumApi,
  curriculumSubtopicApi,
  curriculumTopicApi,
  subtopicApi,
  topicApi,
} from '../../api/academicCatalogApi'
import type {
  CurriculumSubtopic,
  CurriculumSubtopicRequest,
  CurriculumTopic,
  CurriculumVersion,
  Subtopic,
  Topic,
} from '../../types/academicCatalog'
import { FormField } from '../../components/FormField'
import { statusBadgeClass } from '../../utils/catalogStatus'

const PAGE_SIZE = 10

const EMPTY_FORM: CurriculumSubtopicRequest = {
  curriculumTopicId: '',
  subtopicId: 0,
  displayOrder: 1,
  description: '',
}

export function CatalogCurriculumSubtopicsPage() {
  const { toast } = useToast()
  const [curriculumSubtopics, setCurriculumSubtopics] = useState<CurriculumSubtopic[]>([])
  const [curriculumTopics, setCurriculumTopics] = useState<CurriculumTopic[]>([])
  const [curriculums, setCurriculums] = useState<CurriculumVersion[]>([])
  const [masterTopics, setMasterTopics] = useState<Topic[]>([])
  const [masterSubtopics, setMasterSubtopics] = useState<Subtopic[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState<CurriculumSubtopicRequest>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const editing = editingId !== null

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Both curriculum endpoints are paginated; load every page for the table.
      const [subtopicData, topicData, curriculumData, masterTopicData, masterSubtopicData] =
        await Promise.all([
          curriculumSubtopicApi.listAllCurriculumSubtopics(),
          curriculumTopicApi.listAllCurriculumTopics(),
          curriculumApi.listCurriculums(),
          topicApi.listTopics(),
          subtopicApi.listSubtopics(),
        ])
      setCurriculumSubtopics(subtopicData)
      setCurriculumTopics(topicData)
      setCurriculums(curriculumData)
      setMasterTopics(masterTopicData)
      setMasterSubtopics(masterSubtopicData)
    } catch (err: any) {
      setError(err?.message || 'Failed to load curriculum subtopics.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadData()
  }, [loadData])

  const curriculumById = useMemo(
    () => new Map(curriculums.map((c) => [c.id, c])),
    [curriculums],
  )
  const curriculumTopicById = useMemo(
    () => new Map(curriculumTopics.map((ct) => [ct.id, ct])),
    [curriculumTopics],
  )
  const topicById = useMemo(
    () => new Map(masterTopics.map((t) => [t.id, t])),
    [masterTopics],
  )
  const subtopicById = useMemo(
    () => new Map(masterSubtopics.map((s) => [s.id, s])),
    [masterSubtopics],
  )

  const getCurriculumTopicLabel = useCallback(
    (id: string) => {
      const ct = curriculumTopicById.get(id)
      if (!ct) return 'Unknown'
      const topic = topicById.get(ct.topicId)
      const curriculum = curriculumById.get(ct.curriculumVersionId)
      const topicName = topic ? topic.topicName : `Topic #${ct.topicId}`
      return curriculum ? `${topicName} — ${curriculum.versionName} (${curriculum.versionNo})` : topicName
    },
    [curriculumTopicById, topicById, curriculumById],
  )

  const getSubtopicLabel = useCallback(
    (id: number) => {
      const s = subtopicById.get(id)
      return s ? `${s.subtopicName} (${s.subtopicCode})` : `Subtopic #${id}`
    },
    [subtopicById],
  )

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return curriculumSubtopics
    return curriculumSubtopics.filter(
      (cst) =>
        String(cst.subtopicId).includes(q) ||
        getSubtopicLabel(cst.subtopicId).toLowerCase().includes(q) ||
        getCurriculumTopicLabel(cst.curriculumTopicId).toLowerCase().includes(q),
    )
  }, [curriculumSubtopics, searchQuery, getSubtopicLabel, getCurriculumTopicLabel])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)

  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, currentPage])

  const canActivateSubtopic = (cst: CurriculumSubtopic) => {
    const parent = curriculumTopicById.get(cst.curriculumTopicId)
    return cst.status !== 'ACTIVE' && (!parent || curriculumById.get(parent.curriculumVersionId)?.status !== 'PUBLISHED')
  }

  // Only offer master subtopics that belong to the master topic of the chosen curriculum topic.
  const subtopicOptions = useMemo(() => {
    const ct = curriculumTopicById.get(formData.curriculumTopicId)
    if (!ct) return masterSubtopics
    return masterSubtopics.filter((s) => s.topicId === ct.topicId)
  }, [masterSubtopics, curriculumTopicById, formData.curriculumTopicId])

  const handleCreate = () => {
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setModalOpen(true)
  }

  const handleEdit = (cst: CurriculumSubtopic) => {
    const parent = curriculumTopicById.get(cst.curriculumTopicId)
    if (parent && curriculumById.get(parent.curriculumVersionId)?.status === 'PUBLISHED') {
      toast({ variant: 'error', title: 'Edit blocked', description: 'Published curriculums cannot be modified.' })
      return
    }
    setEditingId(cst.id)
    setFormData({
      curriculumTopicId: cst.curriculumTopicId,
      subtopicId: cst.subtopicId,
      displayOrder: cst.displayOrder,
      description: cst.description ?? '',
    })
    setModalOpen(true)
  }

  const handleActivate = async (cst: CurriculumSubtopic) => {
    const parent = curriculumTopicById.get(cst.curriculumTopicId)
    if (parent && curriculumById.get(parent.curriculumVersionId)?.status === 'PUBLISHED') {
      toast({ variant: 'error', title: 'Activation blocked', description: 'Cannot activate mappings in a PUBLISHED curriculum version.' })
      return
    }
    setSaving(true)
    try {
      await curriculumSubtopicApi.activateCurriculumSubtopic(cst.id)
      await loadData()
      toast({ variant: 'success', title: 'Subtopic mapping activated', description: 'The subtopic mapping is now ACTIVE.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Activate failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.curriculumTopicId) {
      toast({ variant: 'error', title: 'Validation', description: 'Select a curriculum topic.' })
      return
    }
    if (!formData.subtopicId) {
      toast({ variant: 'error', title: 'Validation', description: 'Select a subtopic.' })
      return
    }
    if (!formData.displayOrder || formData.displayOrder < 1) {
      toast({ variant: 'error', title: 'Validation', description: 'Display order must be at least 1.' })
      return
    }

    const request: CurriculumSubtopicRequest = {
      ...formData,
      description: formData.description?.trim() || undefined,
    }

    setSaving(true)
    try {
      if (editingId) {
        // PUT /api/v1/curriculum-subtopics/{id} - the id of the curriculum subtopic itself.
        await curriculumSubtopicApi.updateCurriculumSubtopic(editingId, request)
      } else {
        await curriculumSubtopicApi.createCurriculumSubtopic(request)
      }
      setModalOpen(false)
      await loadData()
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
    setDeleting(true)
    try {
      const message = await curriculumSubtopicApi.deleteCurriculumSubtopic(confirmTargetId)
      toast({
        variant: 'success',
        title: 'Deleted',
        description: message || 'Curriculum subtopic deleted successfully.',
      })
      setConfirmOpen(false)
      setConfirmTargetId(null)
      await loadData()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      setConfirmOpen(false)
    } finally {
      setDeleting(false)
    }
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
          <Button variant="primary" size="sm" onClick={handleCreate} disabled={loading || saving}>
            <Plus size={16} strokeWidth={2} /> Add Curriculum Subtopic
          </Button>
        </div>
      </header>

      <div className="page__body">
        <div className="catalog-toolbar">
          <div className="catalog-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by subtopic or topic…"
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
              Page {currentPage} of {totalPages} &middot; {filtered.length} curriculum subtopics
            </span>
            <div className="pagination-controls">
              <Button
                variant="ghost"
                size="sm"
                disabled={currentPage === 1 || loading}
                onClick={() => setPage(currentPage - 1)}
              >
                Prev
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={currentPage >= totalPages || loading}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </Button>
              <Button variant="ghost" size="sm" onClick={loadData} disabled={loading} title="Refresh">
                <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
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

        {!loading && !error && filtered.length === 0 && (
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

        {!loading && !error && filtered.length > 0 && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Curriculum Topic</th>
                  <th>Subtopic</th>
                  <th>Display Order</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th className="table-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((cst) => (
                  <tr key={cst.id}>
                    <td>{getCurriculumTopicLabel(cst.curriculumTopicId)}</td>
                    <td>{getSubtopicLabel(cst.subtopicId)}</td>
                    <td>{cst.displayOrder}</td>
                    <td>{cst.description || '—'}</td>
                    <td>
                      <span className={`status-badge ${statusBadgeClass(cst.status)}`}>
                        {cst.status ?? 'DRAFT'}
                      </span>
                    </td>
                    <td className="table-actions">
                      {canActivateSubtopic(cst) && (
                        <Button variant="ghost" size="sm" onClick={() => void handleActivate(cst)} disabled={saving} title="Activate subtopic mapping">
                          Activate
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(cst)} title="Edit">
                        <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(cst.id)} title="Delete">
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
              <select
                id={id}
                className="form-control form-control--select"
                value={formData.curriculumTopicId}
                onChange={(e) =>
                  setFormData({ ...formData, curriculumTopicId: e.target.value, subtopicId: 0 })
                }
              >
                <option value="">Select a curriculum topic</option>
                {curriculumTopics.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {getCurriculumTopicLabel(ct.id)}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField
            id="subtopicId"
            label="Subtopic"
            required
            hint="Subtopics of the selected topic"
          >
            {({ id }) => (
              <select
                id={id}
                className="form-control form-control--select"
                value={formData.subtopicId || ''}
                onChange={(e) => setFormData({ ...formData, subtopicId: Number(e.target.value) || 0 })}
              >
                <option value="">Select a subtopic</option>
                {subtopicOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.subtopicName} ({s.subtopicCode})
                  </option>
                ))}
              </select>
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
                min={1}
                className="form-control"
                value={formData.displayOrder}
                onChange={(e) =>
                  setFormData({ ...formData, displayOrder: parseInt(e.target.value, 10) || 1 })
                }
              />
            )}
          </FormField>
          <FormField id="description" label="Description" hint="Optional description">
            {({ id }) => (
              <textarea
                id={id}
                className="form-control"
                rows={3}
                value={formData.description ?? ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            )}
          </FormField>
          <div className="modal-form__actions">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={saving}>
              {saving ? <RefreshCw size={16} strokeWidth={2} /> : <Save size={16} strokeWidth={2} />}{' '}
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
          <Button variant="danger" size="sm" onClick={handleConfirm} disabled={deleting}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  )
}
