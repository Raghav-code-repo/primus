import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, CheckCircle2, XCircle, Search, RefreshCw } from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Badge } from '../../components/ui/badge'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import {
  subtopicApi,
  topicApi,
} from '../../api/academicCatalogApi'
import type { Subtopic, CreateSubtopicRequest, Topic } from '../../types/academicCatalog'
import { FormField } from '../../components/FormField'

type CatalogStatus = Subtopic['status']

const STATUS_BADGE: Record<CatalogStatus, 'draft' | 'success' | 'archived'> = {
  DRAFT: 'draft',
  ACTIVE: 'success',
  ARCHIVED: 'archived',
}

export function CatalogSubtopicsPage() {
  const { toast } = useToast()
  const [subtopics, setSubtopics] = useState<Subtopic[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState<CreateSubtopicRequest>({
    topicId: 0,
    subtopicName: '',
    subtopicDescription: '',
  })
  const [saving, setSaving] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'delete' | 'activate' | null>(null)
  const [confirmTargetId, setConfirmTargetId] = useState<number | null>(null)

  const loadSubtopics = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [subtopicData, topicData] = await Promise.all([
        subtopicApi.listSubtopics(),
        topicApi.listTopics(),
      ])
      setTopics(topicData)
      let filtered = subtopicData
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        filtered = subtopicData.filter(
          (s) =>
            s.subtopicName.toLowerCase().includes(q) ||
            s.subtopicCode.toLowerCase().includes(q),
        )
      }
      setSubtopics(filtered)
    } catch (err: any) {
      setError(err?.message || 'Failed to load subtopics.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [searchQuery, toast])

  useEffect(() => {
    loadSubtopics()
  }, [loadSubtopics])

  const filteredSubtopics = useMemo(() => {
    const start = (page - 1) * 10
    return subtopics.slice(start, start + 10)
  }, [subtopics, page])

  const totalPages = Math.ceil(subtopics.length / 10) || 1

  const handleCreate = () => {
    setEditing(false)
    setFormData({ topicId: 0, subtopicName: '', subtopicDescription: '' })
    setModalOpen(true)
  }

  const handleEdit = (subtopic: Subtopic) => {
    setEditing(true)
    setFormData({
      topicId: subtopic.topicId,
      subtopicName: subtopic.subtopicName,
      subtopicDescription: subtopic.subtopicDescription,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        const target = subtopics.find((s) => s.subtopicCode === formData.subtopicName)
        if (target) {
          await subtopicApi.updateSubtopic(target.id, formData as any)
        }
      } else {
        await subtopicApi.createSubtopic(formData as CreateSubtopicRequest)
      }
      setModalOpen(false)
      await loadSubtopics()
      toast({ variant: 'success', title: 'Saved', description: 'Subtopic saved successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Save failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (id: number) => {
    setConfirmTargetId(id)
    setConfirmAction('delete')
    setConfirmOpen(true)
  }

  const handleActivate = (id: number) => {
    setConfirmTargetId(id)
    setConfirmAction('activate')
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    if (!confirmTargetId || !confirmAction) return
    try {
      if (confirmAction === 'delete') {
        await subtopicApi.deleteSubtopic(confirmTargetId)
        toast({ variant: 'success', title: 'Deleted', description: 'Subtopic deleted successfully.' })
      } else if (confirmAction === 'activate') {
        await subtopicApi.activateSubtopic(confirmTargetId)
        toast({ variant: 'success', title: 'Activated', description: 'Subtopic activated successfully.' })
      }
      setConfirmOpen(false)
      setConfirmTargetId(null)
      setConfirmAction(null)
      await loadSubtopics()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      setConfirmOpen(false)
    }
  }

  const getTopicName = (topicId: number) => {
    const t = topics.find((t) => t.id === topicId)
    return t ? t.topicName : 'Unknown'
  }

  const statusColor = (status: CatalogStatus): string => {
    switch (status) {
      case 'ACTIVE': return 'text-success'
      case 'DRAFT': return 'text-warning'
      case 'ARCHIVED': return 'text-muted'
      default: return 'text-muted'
    }
  }

  return (
    <div className="page page--with-header">
      <header className="page__header">
        <div className="page__header-inner">
          <h1 className="page__title">Subtopics</h1>
          <p className="page__subtitle">
            Manage academic subtopics. Subtopics belong to topics and represent fine-grained learning units.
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
            Add Subtopic
          </Button>
        </div>
      </header>

      <div className="page__body">
        <div className="catalog-toolbar">
          <div className="catalog-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by name or code…"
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
              Page {page} of {totalPages} &middot; {subtopics.length} subtopics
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

        {!loading && !error && subtopics.length === 0 && (
          <div className="page page--centered" style={{ padding: '4rem 0' }}>
            <div className="empty-state">
              <XCircle size={48} strokeWidth={2} className="empty-state__icon" />
              <h3 className="empty-state__title">No subtopics found</h3>
              <p className="empty-state__description">
                {searchQuery.trim()
                  ? 'No subtopics match your search.'
                  : 'Get started by creating your first subtopic.'}
              </p>
              {!searchQuery.trim() && (
                <Button variant="primary" size="sm" onClick={handleCreate}>
                  <Plus size={16} strokeWidth={2} /> Add Subtopic
                </Button>
              )}
            </div>
          </div>
        )}

        {!loading && !error && subtopics.length > 0 && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Topic</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="table-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubtopics.map((subtopic) => (
                  <tr key={subtopic.id}>
                    <td>{subtopic.subtopicCode}</td>
                    <td>{subtopic.subtopicName}</td>
                    <td>{getTopicName(subtopic.topicId)}</td>
                    <td>
                      <Badge variant={STATUS_BADGE[subtopic.status]} className={statusColor(subtopic.status)}>
                        {subtopic.status}
                      </Badge>
                    </td>
                    <td>{new Date(subtopic.createdAt).toLocaleDateString()}</td>
                    <td className="table-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(subtopic)}
                        title="Edit"
                      >
                        <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      {subtopic.status === 'ACTIVE' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleActivate(subtopic.id)}
                          title="Deactivate"
                        >
                          <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleActivate(subtopic.id)}
                          title="Activate"
                        >
                          <XCircle size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(subtopic.id)}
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
        title={editing ? 'Edit Subtopic' : 'Create Subtopic'}
        subtitle={editing ? 'Modify an existing subtopic' : 'Add a new subtopic'}
      >
        <form onSubmit={handleSubmit} className="modal-form">
          <FormField
            id="topicId"
            label="Topic"
            required
            hint="Select the topic this subtopic belongs to"
          >
            {({ id }) => (
              <select id={id} className="form-control form-control--select" value={formData.topicId} onChange={(e) => setFormData({ ...formData, topicId: parseInt(e.target.value) || 0 })}>
                <option value="">Select a topic</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.topicName} ({t.topicCode})
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField
            id="subtopicName"
            label="Subtopic Name"
            required
            hint="Full name, e.g. Quadratic Equations, Chemical Bonding"
          >
            {({ id }) => (
              <input
                id={id}
                type="text"
                className="form-control"
                value={formData.subtopicName}
                onChange={(e) => setFormData({ ...formData, subtopicName: e.target.value })}
              />
            )}
          </FormField>
          <FormField
            id="subtopicDescription"
            label="Description"
            hint="Optional description"
          >
            {({ id }) => (
              <textarea
                id={id}
                className="form-control"
                rows={3}
                value={formData.subtopicDescription}
                onChange={(e) => setFormData({ ...formData, subtopicDescription: e.target.value })}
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
        title={confirmAction === 'delete' ? 'Delete Subtopic' : 'Activate Subtopic'}
        subtitle={
          confirmAction === 'delete'
            ? 'This action cannot be undone.'
            : 'Activate this subtopic to make it available for selection.'
        }
      >
        <div className="modal-form__actions">
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant={confirmAction === 'delete' ? 'danger' : 'primary'}
            size="sm"
            onClick={handleConfirm}
            disabled={saving}
          >
            {confirmAction === 'delete' ? 'Delete' : 'Activate'}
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


