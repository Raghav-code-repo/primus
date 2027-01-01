import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, CheckCircle2, XCircle, Search, RefreshCw } from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Badge } from '../../components/ui/badge'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import { useAuth } from '../../auth/useAuth'
import {
  gradeApi,
} from '../../api/academicCatalogApi'
import type { Grade, CreateGradeRequest } from '../../types/academicCatalog'
import {
  PERMISSION_GRADE_DELETE,
} from '../../auth/permissions'
import { FormField } from '../../components/FormField'

type CatalogStatus = Grade['status']
type GradeStage = Grade['gradeStage']

const STATUS_BADGE: Record<CatalogStatus, 'draft' | 'success' | 'archived'> = {
  DRAFT: 'draft',
  ACTIVE: 'success',
  ARCHIVED: 'archived',
}

export function CatalogGradesPage() {
  const { toast } = useToast()
  const { hasPermission } = useAuth()
  const canDelete = hasPermission(PERMISSION_GRADE_DELETE)
  const [grades, setGrades] = useState<Grade[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState<CreateGradeRequest>({
    gradeNumber: 1,
    gradeName: '',
    gradeStage: 'PRIMARY',
  })
  const [saving, setSaving] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'delete' | 'activate' | null>(null)
  const [confirmTargetId, setConfirmTargetId] = useState<number | null>(null)
  const [confirmTargetName, setConfirmTargetName] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)

  const loadGrades = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await gradeApi.listGrades()
      let filtered = data
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        filtered = data.filter(
          (g) =>
            g.gradeName.toLowerCase().includes(q) ||
            g.gradeCode.toLowerCase().includes(q),
        )
      }
      setGrades(filtered)
    } catch (err: any) {
      setError(err?.message || 'Failed to load grades.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [searchQuery, toast])

  useEffect(() => {
    loadGrades()
  }, [loadGrades])

  const filteredGrades = useMemo(() => {
    const start = (page - 1) * 10
    return grades.slice(start, start + 10)
  }, [grades, page])

  const totalPages = Math.ceil(grades.length / 10) || 1

  const handleCreate = () => {
    setEditing(false)
    setFormData({ gradeNumber: 1, gradeName: '', gradeStage: 'PRIMARY' })
    setModalOpen(true)
  }

  const handleEdit = (grade: Grade) => {
    setEditing(true)
    setFormData({
      gradeNumber: grade.gradeNumber,
      gradeName: grade.gradeName,
      gradeStage: grade.gradeStage,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        const target = grades.find((g) => g.gradeCode === formData.gradeName)
        if (target) {
          await gradeApi.updateGrade(target.id, formData as any)
        }
      } else {
        await gradeApi.createGrade(formData as CreateGradeRequest)
      }
      setModalOpen(false)
      await loadGrades()
      toast({ variant: 'success', title: 'Saved', description: 'Grade saved successfully.' })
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
        await gradeApi.deleteGrade(confirmTargetId)
        toast({ variant: 'success', title: 'Deleted', description: 'Grade deleted successfully.' })
      } else {
        await gradeApi.activateGrade(confirmTargetId)
        toast({ variant: 'success', title: 'Activated', description: 'Grade activated successfully.' })
      }
      setConfirmOpen(false)
      setConfirmTargetId(null)
      setConfirmTargetName(null)
      setConfirmAction(null)
      await loadGrades()
    } catch (err: any) {
      if (err?.status === 409) {
        setConfirmError(err?.message || 'This grade cannot be deleted because it has dependent records.')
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
          <h1 className="page__title">Grades</h1>
          <p className="page__subtitle">
            Manage academic grades. Grades represent year groups within programs.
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
            Add Grade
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
              Page {page} of {totalPages} &middot; {grades.length} grades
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

        {!loading && !error && grades.length === 0 && (
          <div className="page page--centered" style={{ padding: '4rem 0' }}>
            <div className="empty-state">
              <XCircle size={48} strokeWidth={2} className="empty-state__icon" />
              <h3 className="empty-state__title">No grades found</h3>
              <p className="empty-state__description">
                {searchQuery.trim()
                  ? 'No grades match your search.'
                  : 'Get started by creating your first grade.'}
              </p>
              {!searchQuery.trim() && (
                <Button variant="primary" size="sm" onClick={handleCreate}>
                  <Plus size={16} strokeWidth={2} /> Add Grade
                </Button>
              )}
            </div>
          </div>
        )}

        {!loading && !error && grades.length > 0 && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Number</th>
                  <th>Stage</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="table-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredGrades.map((grade) => (
                  <tr key={grade.id}>
                    <td>{grade.gradeCode}</td>
                    <td>{grade.gradeName}</td>
                    <td>{grade.gradeNumber}</td>
                    <td>{grade.gradeStage}</td>
                    <td>
                      <Badge variant={STATUS_BADGE[grade.status]} className={statusColor(grade.status)}>
                        {grade.status}
                      </Badge>
                    </td>
                    <td>{new Date(grade.createdAt).toLocaleDateString()}</td>
                    <td className="table-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(grade)}
                        title="Edit"
                        disabled={loading || saving}
                      >
                        <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      {grade.status === 'ACTIVE' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleActivate(grade.id)}
                          title="Deactivate"
                          disabled={loading || saving}
                        >
                          <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleActivate(grade.id)}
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
                          onClick={() => handleDelete(grade.id, grade.gradeName)}
                          title="Delete"
                          disabled={loading || saving || deletingId === grade.id}
                        >
                          {deletingId === grade.id ? (
                            <span>Deleting…</span>
                          ) : (
                            <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                          )}
                        </Button>
                      ) : (
                        <span
                          className="table-actions__disabled"
                          title="You do not have permission to delete grades."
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
        title={editing ? 'Edit Grade' : 'Create Grade'}
        subtitle={editing ? 'Modify an existing grade' : 'Add a new grade'}
      >
        <form onSubmit={handleSubmit} className="modal-form">
          <FormField
            id="gradeNumber"
            label="Grade Number"
            required
            hint="Numeric grade level, e.g. 1, 2, 3"
          >
            {({ id }) => (
              <input
                id={id}
                type="number"
                className="form-control"
                value={formData.gradeNumber}
                onChange={(e) => setFormData({ ...formData, gradeNumber: parseInt(e.target.value) || 1 })}
              />
            )}
          </FormField>
          <FormField
            id="gradeName"
            label="Grade Name"
            required
            hint="Full name, e.g. Grade 1, Year 7"
          >
            {({ id }) => (
              <input
                id={id}
                type="text"
                className="form-control"
                value={formData.gradeName}
                onChange={(e) => setFormData({ ...formData, gradeName: e.target.value })}
              />
            )}
          </FormField>
          <FormField
            id="gradeStage"
            label="Stage"
            required
          >
            {({ id }) => (
              <select id={id} className="form-control form-control--select" value={formData.gradeStage} onChange={(e) => setFormData({ ...formData, gradeStage: e.target.value as GradeStage })}>
                <option value="PRE_PRIMARY">Pre-Primary</option>
                <option value="PRIMARY">Primary</option>
                <option value="MIDDLE">Middle</option>
                <option value="SECONDARY">Secondary</option>
                <option value="HIGHER_SECONDARY">Higher Secondary</option>
                <option value="UNDERGRADUATE">Undergraduate</option>
              </select>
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
        title={confirmAction === 'delete' ? 'Delete Grade' : 'Activate Grade'}
        subtitle={
          confirmAction === 'delete'
            ? `Are you sure you want to delete the grade "${confirmTargetName}"? This action cannot be undone and may affect associated curriculum records.`
            : 'Activate this grade to make it available for selection.'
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
