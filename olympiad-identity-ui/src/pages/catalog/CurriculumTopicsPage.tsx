import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, Search, RefreshCw, Save } from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import {
  curriculumTopicApi,
  curriculumApi,
  topicApi,
} from '../../api/academicCatalogApi'
import type {
  CurriculumTopic,
  CurriculumTopicRequest,
  CurriculumVersion,
  Topic,
} from '../../types/academicCatalog'
import { FormField } from '../../components/FormField'
import { statusBadgeClass } from '../../utils/catalogStatus'

const PAGE_SIZE = 10

const EMPTY_FORM: CurriculumTopicRequest = {
  curriculumVersionId: '',
  topicId: 0,
  displayOrder: 1,
  description: '',
}

export function CatalogCurriculumTopicsPage() {
  const { toast } = useToast()
  const [curriculumTopics, setCurriculumTopics] = useState<CurriculumTopic[]>([])
  const [curriculums, setCurriculums] = useState<CurriculumVersion[]>([])
  const [masterTopics, setMasterTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState<CurriculumTopicRequest>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const editing = editingId !== null

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // GET /curriculum-topics is paginated; load every page for the table.
      const [topicData, curriculumData, masterTopicData] = await Promise.all([
        curriculumTopicApi.listAllCurriculumTopics(),
        curriculumApi.listCurriculums(),
        topicApi.listTopics(),
      ])
      setCurriculumTopics(topicData)
      setCurriculums(curriculumData)
      setMasterTopics(masterTopicData)
    } catch (err: any) {
      setError(err?.message || 'Failed to load curriculum topics.')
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
  const topicById = useMemo(
    () => new Map(masterTopics.map((t) => [t.id, t])),
    [masterTopics],
  )

  const getCurriculumName = (id: string) => {
    const c = curriculumById.get(id)
    return c ? `${c.versionName} (${c.versionNo})` : 'Unknown'
  }

  const getTopicLabel = (id: number) => {
    const t = topicById.get(id)
    return t ? `${t.topicName} (${t.topicCode})` : `Topic #${id}`
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return curriculumTopics
    return curriculumTopics.filter((ct) => {
      const topic = topicById.get(ct.topicId)
      return (
        String(ct.topicId).includes(q) ||
        (topic?.topicName ?? '').toLowerCase().includes(q) ||
        (topic?.topicCode ?? '').toLowerCase().includes(q) ||
        getCurriculumName(ct.curriculumVersionId).toLowerCase().includes(q)
      )
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curriculumTopics, searchQuery, topicById, curriculumById])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)

  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, currentPage])

  // Only offer master topics that belong to the subject of the selected curriculum.
  const topicOptions = useMemo(() => {
    const curriculum = curriculumById.get(formData.curriculumVersionId)
    if (!curriculum) return masterTopics
    return masterTopics.filter((t) => t.subjectId === curriculum.subjectId)
  }, [masterTopics, curriculumById, formData.curriculumVersionId])

  const handleCreate = () => {
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setModalOpen(true)
  }

  const handleEdit = (ct: CurriculumTopic) => {
    if (curriculumById.get(ct.curriculumVersionId)?.status === 'PUBLISHED') {
      toast({ variant: 'error', title: 'Edit blocked', description: 'Published curriculums cannot be modified.' })
      return
    }
    setEditingId(ct.id)
    setFormData({
      curriculumVersionId: ct.curriculumVersionId,
      topicId: ct.topicId,
      displayOrder: ct.displayOrder,
      description: ct.description ?? '',
    })
    setModalOpen(true)
  }

  const handleActivate = async (ct: CurriculumTopic) => {
    if (curriculumById.get(ct.curriculumVersionId)?.status === 'PUBLISHED') {
      toast({ variant: 'error', title: 'Activation blocked', description: 'Cannot activate mappings in a PUBLISHED curriculum version.' })
      return
    }
    setSaving(true)
    try {
      await curriculumTopicApi.activateCurriculumTopic(ct.id)
      await loadData()
      toast({ variant: 'success', title: 'Topic mapping activated', description: 'The topic mapping is now ACTIVE.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Activate failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.curriculumVersionId) {
      toast({ variant: 'error', title: 'Validation', description: 'Select a curriculum version.' })
      return
    }
    if (!formData.topicId) {
      toast({ variant: 'error', title: 'Validation', description: 'Select a topic.' })
      return
    }
    if (!formData.displayOrder || formData.displayOrder < 1) {
      toast({ variant: 'error', title: 'Validation', description: 'Display order must be at least 1.' })
      return
    }

    const request: CurriculumTopicRequest = {
      ...formData,
      description: formData.description?.trim() || undefined,
    }

    setSaving(true)
    try {
      if (editingId) {
        // PUT /api/v1/curriculum-topics/{id} - the id of the curriculum topic itself.
        await curriculumTopicApi.updateCurriculumTopic(editingId, request)
      } else {
        await curriculumTopicApi.createCurriculumTopic(request)
      }
      setModalOpen(false)
      await loadData()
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
    setDeleting(true)
    try {
      const message = await curriculumTopicApi.deleteCurriculumTopic(confirmTargetId)
      toast({
        variant: 'success',
        title: 'Deleted',
        description: message || 'Curriculum topic deleted successfully.',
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
          <h1 className="page__title">Curriculum Topics</h1>
          <p className="page__subtitle">
            Manage curriculum topics. A curriculum topic maps a topic to a curriculum version.
          </p>
        </div>
        <div className="page__actions">
          <Button variant="primary" size="sm" onClick={handleCreate} disabled={loading || saving}>
            <Plus size={16} strokeWidth={2} /> Add Curriculum Topic
          </Button>
        </div>
      </header>

      <div className="page__body">
        <div className="catalog-toolbar">
          <div className="catalog-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by topic, code or curriculum…"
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
              Page {currentPage} of {totalPages} &middot; {filtered.length} curriculum topics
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

        {!loading && !error && filtered.length > 0 && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Curriculum Version</th>
                  <th>Topic</th>
                  <th>Display Order</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th className="table-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((ct) => (
                  <tr key={ct.id}>
                    <td>{getCurriculumName(ct.curriculumVersionId)}</td>
                    <td>{getTopicLabel(ct.topicId)}</td>
                    <td>{ct.displayOrder}</td>
                    <td>{ct.description || '—'}</td>
                    <td>
                      <span className={`status-badge ${statusBadgeClass(ct.status)}`}>
                        {ct.status ?? 'DRAFT'}
                      </span>
                    </td>
                    <td className="table-actions">
                      {ct.status !== 'ACTIVE' && curriculumById.get(ct.curriculumVersionId)?.status !== 'PUBLISHED' && (
                        <Button variant="ghost" size="sm" onClick={() => void handleActivate(ct)} disabled={saving} title="Activate topic mapping">
                          Activate
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(ct)} title="Edit">
                        <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(ct.id)} title="Delete">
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
              <select
                id={id}
                className="form-control form-control--select"
                value={formData.curriculumVersionId}
                onChange={(e) =>
                  setFormData({ ...formData, curriculumVersionId: e.target.value, topicId: 0 })
                }
              >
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
            label="Topic"
            required
            hint="Topics of the curriculum's subject"
          >
            {({ id }) => (
              <select
                id={id}
                className="form-control form-control--select"
                value={formData.topicId || ''}
                onChange={(e) => setFormData({ ...formData, topicId: Number(e.target.value) || 0 })}
              >
                <option value="">Select a topic</option>
                {topicOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.topicName} ({t.topicCode})
                  </option>
                ))}
              </select>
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
        title="Delete Curriculum Topic"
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
