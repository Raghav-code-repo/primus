import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, CheckCircle2, XCircle, Search, RefreshCw } from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Badge } from '../../components/ui/badge'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import { useAuth } from '../../auth/useAuth'
import {
  subjectApi,
} from '../../api/academicCatalogApi'
import type { Subject, CreateSubjectRequest } from '../../types/academicCatalog'
import {
  PERMISSION_SUBJECT_DELETE,
} from '../../auth/permissions'
import { FormField } from '../../components/FormField'

type CatalogStatus = Subject['status']
type AcademicStream = Subject['subjectStream']

const STATUS_BADGE: Record<CatalogStatus, 'draft' | 'success' | 'archived'> = {
  DRAFT: 'draft',
  ACTIVE: 'success',
  ARCHIVED: 'archived',
}

export function CatalogSubjectsPage() {
  const { toast } = useToast()
  const { hasPermission } = useAuth()
  const canDelete = hasPermission(PERMISSION_SUBJECT_DELETE)
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState<CreateSubjectRequest>({
    subjectName: '',
    subjectAcronym: '',
    subjectStream: 'STEM',
    subjectDescription: '',
  })
  const [saving, setSaving] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'delete' | 'activate' | null>(null)
  const [confirmTargetId, setConfirmTargetId] = useState<number | null>(null)
  const [confirmTargetName, setConfirmTargetName] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)

  const loadSubjects = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await subjectApi.listSubjects()
      let filtered = data
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        filtered = data.filter(
          (s) =>
            s.subjectName.toLowerCase().includes(q) ||
            s.subjectCode.toLowerCase().includes(q) ||
            s.subjectAcronym.toLowerCase().includes(q),
        )
      }
      setSubjects(filtered)
    } catch (err: any) {
      setError(err?.message || 'Failed to load subjects.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [searchQuery, toast])

  useEffect(() => {
    loadSubjects()
  }, [loadSubjects])

  const filteredSubjects = useMemo(() => {
    const start = (page - 1) * 10
    return subjects.slice(start, start + 10)
  }, [subjects, page])

  const totalPages = Math.ceil(subjects.length / 10) || 1

  const handleCreate = () => {
    setEditing(false)
    setFormData({
      subjectName: '',
      subjectAcronym: '',
      subjectStream: 'STEM',
      subjectDescription: '',
    })
    setModalOpen(true)
  }

  const handleEdit = (subject: Subject) => {
    setEditing(true)
    setFormData({
      subjectName: subject.subjectName,
      subjectAcronym: subject.subjectAcronym,
      subjectStream: subject.subjectStream,
      subjectDescription: subject.subjectDescription,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        const target = subjects.find((s) => s.subjectCode === formData.subjectName)
        if (target) {
          await subjectApi.updateSubject(target.id, formData as any)
        }
      } else {
        await subjectApi.createSubject(formData as CreateSubjectRequest)
      }
      setModalOpen(false)
      await loadSubjects()
      toast({ variant: 'success', title: 'Saved', description: 'Subject saved successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Save failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (id: number, name: string) => {
    setConfirmTargetId(id)
    setConfirmTargetName(name)
    setConfirmAction('delete')
    setConfirmError(null)
    setConfirmOpen(true)
  }

  const handleActivate = (id: number) => {
    setConfirmTargetId(id)
    setConfirmAction('activate')
    setConfirmError(null)
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    if (!confirmTargetId || !confirmAction) return
    setConfirmError(null)

    const isDelete = confirmAction === 'delete'
    setDeletingId(confirmTargetId)

    try {
      if (isDelete) {
        await subjectApi.deleteSubject(confirmTargetId)
        toast({ variant: 'success', title: 'Deleted', description: 'Subject deleted successfully.' })
      } else {
        await subjectApi.activateSubject(confirmTargetId)
        toast({ variant: 'success', title: 'Activated', description: 'Subject activated successfully.' })
      }
      setConfirmOpen(false)
      setConfirmTargetId(null)
      setConfirmTargetName(null)
      setConfirmAction(null)
      await loadSubjects()
    } catch (err: any) {
      if (err?.status === 409) {
        setConfirmError(err?.message || 'This subject cannot be deleted because it has dependent records.')
      } else {
        setConfirmError(err?.message || 'Action failed.')
        toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      }
    } finally {
      setDeletingId(null)
    }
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
          <h1 className="page__title">Subjects</h1>
          <p className="page__subtitle">
            Manage academic subjects. Subjects are taught within programs and grades.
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
            Add Subject
          </Button>
        </div>
      </header>

      <div className="page__body">
        <div className="catalog-toolbar">
          <div className="catalog-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by name, code or acronym…"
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
              Page {page} of {totalPages} &middot; {subjects.length} subjects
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

        {!loading && !error && subjects.length === 0 && (
          <div className="page page--centered" style={{ padding: '4rem 0' }}>
            <div className="empty-state">
              <XCircle size={48} strokeWidth={2} className="empty-state__icon" />
              <h3 className="empty-state__title">No subjects found</h3>
              <p className="empty-state__description">
                {searchQuery.trim()
                  ? 'No subjects match your search.'
                  : 'Get started by creating your first subject.'}
              </p>
              {!searchQuery.trim() && (
                <Button variant="primary" size="sm" onClick={handleCreate}>
                  <Plus size={16} strokeWidth={2} /> Add Subject
                </Button>
              )}
            </div>
          </div>
        )}

        {!loading && !error && subjects.length > 0 && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Acronym</th>
                  <th>Stream</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="table-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.map((subject) => (
                  <tr key={subject.id}>
                    <td>{subject.subjectCode}</td>
                    <td>{subject.subjectName}</td>
                    <td>{subject.subjectAcronym}</td>
                    <td>{subject.subjectStream}</td>
                    <td>
                      <Badge variant={STATUS_BADGE[subject.status]} className={statusColor(subject.status)}>
                        {subject.status}
                      </Badge>
                    </td>
                    <td>{new Date(subject.createdAt).toLocaleDateString()}</td>
                    <td className="table-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(subject)}
                        title="Edit"
                        disabled={loading || saving}
                      >
                        <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      {subject.status === 'ACTIVE' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleActivate(subject.id)}
                          title="Deactivate"
                          disabled={loading || saving}
                        >
                          <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleActivate(subject.id)}
                          title="Activate"
                          disabled={loading || saving}
                        >
                          <XCircle size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      )}
                      {canDelete ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(subject.id, subject.subjectName)}
                          title="Delete"
                          disabled={loading || saving || deletingId === subject.id}
                        >
                          {deletingId === subject.id ? (
                            <span>Deleting…</span>
                          ) : (
                            <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                          )}
                        </Button>
                      ) : (
                        <span
                          className="table-actions__disabled"
                          title="You do not have permission to delete subjects."
                        >
                          <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                        </span>
                      )}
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
        title={editing ? 'Edit Subject' : 'Create Subject'}
        subtitle={editing ? 'Modify an existing subject' : 'Add a new subject'}
      >
        <form onSubmit={handleSubmit} className="modal-form">
          <FormField
            id="subjectStream"
            label="Stream"
            required
          >
            {({ id }) => (
              <select id={id} className="form-control form-control--select" value={formData.subjectStream} onChange={(e) => setFormData({ ...formData, subjectStream: e.target.value as AcademicStream })}>
                <option value="STEM">STEM</option>
                <option value="COMMERCE">Commerce</option>
                <option value="ARTS">Arts</option>
              </select>
            )}
          </FormField>
          <FormField
            id="subjectName"
            label="Subject Name"
            required
            hint="Full name, e.g. Mathematics, Physics"
          >
            {({ id }) => (
              <input
                id={id}
                type="text"
                className="form-control"
                value={formData.subjectName}
                onChange={(e) => setFormData({ ...formData, subjectName: e.target.value })}
              />
            )}
          </FormField>
          <FormField
            id="subjectAcronym"
            label="Acronym"
            required
            hint="Short code, e.g. MATH, PHYS"
          >
            {({ id }) => (
              <input
                id={id}
                type="text"
                className="form-control"
                value={formData.subjectAcronym}
                onChange={(e) => setFormData({ ...formData, subjectAcronym: e.target.value })}
              />
            )}
          </FormField>
          <FormField
            id="subjectDescription"
            label="Description"
            hint="Optional description"
          >
            {({ id }) => (
              <textarea
                id={id}
                className="form-control"
                rows={3}
                value={formData.subjectDescription}
                onChange={(e) => setFormData({ ...formData, subjectDescription: e.target.value })}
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
        title={confirmAction === 'delete' ? 'Delete Subject' : 'Activate Subject'}
        subtitle={
          confirmAction === 'delete'
            ? `Are you sure you want to delete the subject "${confirmTargetName}"? This action cannot be undone and may affect associated curriculum topics and subtopics.`
            : 'Activate this subject to make it available for selection.'
        }
      >
        {confirmError && (
          <div className="alert alert--error" role="alert" style={{ marginBottom: 16 }}>
            {confirmError}
          </div>
        )}
        <div className="modal-form__actions">
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant={confirmAction === 'delete' ? 'danger' : 'primary'}
            size="sm"
            onClick={handleConfirm}
            disabled={deletingId === confirmTargetId || saving}
          >
            {deletingId === confirmTargetId ? 'Deleting…' : confirmAction === 'delete' ? 'Delete' : 'Activate'}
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
