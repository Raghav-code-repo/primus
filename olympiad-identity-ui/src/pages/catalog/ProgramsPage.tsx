import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, CheckCircle2, XCircle, Search, RefreshCw } from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Badge } from '../../components/ui/badge'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import { useAuth } from '../../auth/useAuth'
import {
  programApi,
} from '../../api/academicCatalogApi'
import type { Program, CreateProgramRequest, UpdateProgramRequest } from '../../types/academicCatalog'
import {
  PERMISSION_PROGRAM_DELETE,
} from '../../auth/permissions'
import { FormField } from '../../components/FormField'

type CatalogStatus = Program['status']
type ProgramCategory = Program['programCategory']

const STATUS_BADGE: Record<CatalogStatus, 'draft' | 'success' | 'archived'> = {
  DRAFT: 'draft',
  ACTIVE: 'success',
  ARCHIVED: 'archived',
}

export function CatalogProgramsPage() {
  const { toast } = useToast()
  const { hasPermission } = useAuth()
  const canDelete = hasPermission(PERMISSION_PROGRAM_DELETE)
  const [programs, setPrograms] = useState<Program[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState<CreateProgramRequest & UpdateProgramRequest>({
    programCategory: 'BOARD',
    programAcronym: '',
    programName: '',
    programDescription: '',
  })
  const [saving, setSaving] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'delete' | 'activate' | null>(null)
  const [confirmTargetId, setConfirmTargetId] = useState<number | null>(null)
  const [confirmTargetName, setConfirmTargetName] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)

  const loadPrograms = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await programApi.listPrograms()
      let filtered = data
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        filtered = data.filter(
          (p) =>
            p.programName.toLowerCase().includes(q) ||
            p.programCode.toLowerCase().includes(q) ||
            p.programAcronym.toLowerCase().includes(q),
        )
      }
      setPrograms(filtered)
    } catch (err: any) {
      setError(err?.message || 'Failed to load programs.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [searchQuery, toast])

  useEffect(() => {
    loadPrograms()
  }, [loadPrograms])

  const filteredPrograms = useMemo(() => {
    const start = (page - 1) * 10
    return programs.slice(start, start + 10)
  }, [programs, page])

  const totalPages = Math.ceil(programs.length / 10) || 1

  const handleCreate = () => {
    setEditing(false)
    setFormData({
      programCategory: 'BOARD',
      programAcronym: '',
      programName: '',
      programDescription: '',
    })
    setModalOpen(true)
  }

  const handleEdit = (program: Program) => {
    setEditing(true)
    setFormData({
      programCategory: program.programCategory,
      programAcronym: program.programAcronym,
      programName: program.programName,
      programDescription: program.programDescription ?? '',
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing && formData.programName) {
        const target = programs.find(
          (p) =>
            p.programName === formData.programName &&
            p.programAcronym === formData.programAcronym,
        )
        if (target) {
          await programApi.updateProgram(target.id, formData as UpdateProgramRequest)
        }
      } else {
        await programApi.createProgram(formData as CreateProgramRequest)
      }
      setModalOpen(false)
      await loadPrograms()
      toast({ variant: 'success', title: 'Saved', description: 'Program saved successfully.' })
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
        await programApi.deleteProgram(confirmTargetId)
        toast({ variant: 'success', title: 'Deleted', description: 'Program deleted successfully.' })
      } else {
        await programApi.activateProgram(confirmTargetId)
        toast({ variant: 'success', title: 'Activated', description: 'Program activated successfully.' })
      }
      setConfirmOpen(false)
      setConfirmTargetId(null)
      setConfirmTargetName(null)
      setConfirmAction(null)
      await loadPrograms()
    } catch (err: any) {
      if (err?.status === 409) {
        setConfirmError(err?.message || 'This program cannot be deleted because it has dependent records.')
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
          <h1 className="page__title">Programs</h1>
          <p className="page__subtitle">
            Manage academic programs. Programs group related grades and subjects.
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
            Add Program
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
              Page {page} of {totalPages} &middot; {programs.length} programs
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

        {!loading && !error && programs.length === 0 && (
          <div className="page page--centered" style={{ padding: '4rem 0' }}>
            <div className="empty-state">
              <XCircle size={48} strokeWidth={2} className="empty-state__icon" />
              <h3 className="empty-state__title">No programs found</h3>
              <p className="empty-state__description">
                {searchQuery.trim()
                  ? 'No programs match your search.'
                  : 'Get started by creating your first program.'}
              </p>
              {!searchQuery.trim() && (
                <Button variant="primary" size="sm" onClick={handleCreate}>
                  <Plus size={16} strokeWidth={2} /> Add Program
                </Button>
              )}
            </div>
          </div>
        )}

        {!loading && !error && programs.length > 0 && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Acronym</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="table-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPrograms.map((program) => (
                  <tr key={program.id}>
                    <td>{program.programCode}</td>
                    <td>{program.programName}</td>
                    <td>{program.programAcronym}</td>
                    <td>{program.programCategory}</td>
                    <td>
                      <Badge variant={STATUS_BADGE[program.status]} className={statusColor(program.status)}>
                        {program.status}
                      </Badge>
                    </td>
                    <td>{new Date(program.createdAt).toLocaleDateString()}</td>
                    <td className="table-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(program)}
                        title="Edit"
                        disabled={loading || saving}
                      >
                        <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      {program.status === 'ACTIVE' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleActivate(program.id)}
                          title="Deactivate"
                          disabled={loading || saving}
                        >
                          <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleActivate(program.id)}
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
                          onClick={() => handleDelete(program.id, program.programName)}
                          title="Delete"
                          disabled={loading || saving || deletingId === program.id}
                        >
                          {deletingId === program.id ? (
                            <span>Deleting…</span>
                          ) : (
                            <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                          )}
                        </Button>
                      ) : (
                        <span
                          className="table-actions__disabled"
                          title="You do not have permission to delete programs."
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
        title={editing ? 'Edit Program' : 'Create Program'}
        subtitle={editing ? 'Modify an existing program' : 'Add a new academic program'}
      >
        <form onSubmit={handleSubmit} className="modal-form">
          <FormField
            id="programCategory"
            label="Category"
            required
          >
            {({ id }) => (
              <select id={id} className="form-control form-control--select" value={formData.programCategory} onChange={(e) => setFormData({ ...formData, programCategory: e.target.value as ProgramCategory })}>
                <option value="BOARD">Board</option>
                <option value="COMPETITIVE">Competitive</option>
                <option value="CERTIFICATION">Certification</option>
              </select>
            )}
          </FormField>
          <FormField
            id="programAcronym"
            label="Acronym"
            required
            hint="Short code, e.g. JEE, NEET, CBSE"
          >
            {({ id }) => (
              <input
                id={id}
                type="text"
                className="form-control"
                value={formData.programAcronym}
                onChange={(e) => setFormData({ ...formData, programAcronym: e.target.value })}
              />
            )}
          </FormField>
          <FormField
            id="programName"
            label="Program Name"
            required
            hint="Full name of the program"
          >
            {({ id }) => (
              <input
                id={id}
                type="text"
                className="form-control"
                value={formData.programName}
                onChange={(e) => setFormData({ ...formData, programName: e.target.value })}
              />
            )}
          </FormField>
          <FormField
            id="programDescription"
            label="Description"
            hint="Optional description"
          >
            {({ id }) => (
              <textarea
                id={id}
                className="form-control"
                rows={3}
                value={formData.programDescription}
                onChange={(e) => setFormData({ ...formData, programDescription: e.target.value })}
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
        title={confirmAction === 'delete' ? 'Delete Program' : 'Activate Program'}
        subtitle={
          confirmAction === 'delete'
            ? `Are you sure you want to delete the program "${confirmTargetName}"? This action cannot be undone and may affect associated grades, subjects and curriculum records.`
            : 'Activate this program to make it available for selection.'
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
