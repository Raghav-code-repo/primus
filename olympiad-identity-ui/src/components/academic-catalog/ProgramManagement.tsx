import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Plus, Edit3, RotateCcw } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Modal } from '../../components/ui/modal'
import { Button } from '../../components/ui/button'
import { Badge } from '../../components/ui/badge'
import { FormField } from '../../components/FormField'
import { EmptyState } from '../../components/EmptyState'
import { useToast } from '../../hooks/useToast'

import { programApi } from '../../api/academicCatalogApi'
import { RowActionsMenu } from '../../components/ui/row-actions-menu'
import {
  createProgramSchema,
  updateProgramSchema,
  mapProgramFormToRequest,
} from '../../validation/academicCatalogSchemas'
import type { Program, ProgramCategory, CatalogStatus } from '../../types/academicCatalog'

interface ProgramManagementProps {
  onRefresh?: () => void
}

const PROGRAM_CATEGORIES: ProgramCategory[] = [
  'BOARD',
  'COMPETITIVE',
  'CERTIFICATION',
]

const CATEGORY_LABELS: Record<ProgramCategory, string> = {
  BOARD: 'Board (CBSE/ICSE)',
  COMPETITIVE: 'Competitive Exam',
  CERTIFICATION: 'Skill Certification',
}

const STATUS_CONFIG: Record<CatalogStatus, { label: string; variant: string }> = {
  DRAFT: { label: 'Draft', variant: 'warning' },
  ACTIVE: { label: 'Active', variant: 'success' },
  ARCHIVED: { label: 'Archived', variant: 'neutral' },
}

export function ProgramManagement({ onRefresh }: ProgramManagementProps) {
  const { toast } = useToast()
  const [programs, setPrograms] = useState<Program[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [mode, setMode] = useState<'create' | 'edit'>('create')
  const [editing, setEditing] = useState<Program | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<ProgramCategory | ''>('')

  const loadPrograms = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await programApi.listPrograms()
      setPrograms(data)
    } catch {
      setError('Failed to load programs.')
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load programs.' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadPrograms()
  }, [loadPrograms])

  const filteredPrograms = useMemo(() => {
    return programs.filter((p) => {
      const matchesSearch =
        p.programName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.programCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.programAcronym.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = !categoryFilter || p.programCategory === categoryFilter
      return matchesSearch && matchesCategory
    })
  }, [programs, searchQuery, categoryFilter])

  const handleCreate = async (values: any) => {
    setSaving(true)
    try {
      const request = mapProgramFormToRequest(values)
      await programApi.createProgram(request)
      toast({ variant: 'success', title: 'Program created' })
      setOpen(false)
      await loadPrograms()
      onRefresh?.()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Create failed', description: apiError.message ?? 'Could not create program.' })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (values: any) => {
    if (!editing) return
    setSaving(true)
    try {
      const request = mapProgramFormToRequest(values)
      await programApi.updateProgram(editing.id, request)
      toast({ variant: 'success', title: 'Program updated' })
      setOpen(false)
      await loadPrograms()
      onRefresh?.()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Update failed', description: apiError.message ?? 'Could not update program.' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    setDeletingId(id)
    try {
      await programApi.deleteProgram(id)
      toast({ variant: 'success', title: 'Program deleted' })
      setDeleteOpen(false)
      await loadPrograms()
      onRefresh?.()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Delete failed', description: apiError.message ?? 'Could not delete program.' })
    } finally {
      setDeletingId(null)
    }
  }

  const form = useForm<{
    programCategory: ProgramCategory
    programAcronym: string
    programName: string
    programDescription?: string
  }>({
    resolver: zodResolver(
      mode === 'create' ? createProgramSchema : updateProgramSchema
    ) as any,
    defaultValues: {
      programCategory: 'BOARD',
      programAcronym: '',
      programName: '',
      programDescription: '',
    },
  })

  if (loading) {
    return (
      <div className="page">
        <div className="page-skeleton">
          <div className="skeleton-line" style={{ width: '60%', height: '24px' }} />
          <div className="skeleton-line" style={{ width: '40%', height: '24px', marginTop: '12px' }} />
          <div className="skeleton-table" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <div className="error-state">
          <RotateCcw size={16} strokeWidth={2} />
          <span>{error}</span>
          <Button variant="primary" size="sm" onClick={() => loadPrograms()}>
            Retry
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="page program-management">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Foundation Setup</p>
          <h1 className="page__title">Programs</h1>
          <p className="page__description">
            Manage academic programs such as boards and certifications.
          </p>
        </div>
        <div className="page__actions">
          <div className="toolbar">
            <div className="toolbar__filters">
              <div className="filter-field">
                <input
                  type="text"
                  placeholder="Search programs…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                />
              </div>
              <div className="filter-field">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter((e.target as HTMLSelectElement).value as ProgramCategory | '')}
                  className="filter-select"
                >
                  <option value="">All categories</option>
                  {PROGRAM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setMode('create')
                setEditing(null)
                form.reset({
                  programCategory: 'BOARD',
                  programAcronym: '',
                  programName: '',
                  programDescription: '',
                })
                setOpen(true)
              }}
            >
              <Plus size={16} strokeWidth={2} /> Add Program
            </Button>
          </div>
        </div>
      </header>

      <section className="card card--table">
        <div className="table-container">
          {filteredPrograms.length === 0 ? (
            <EmptyState
              title="No programs yet"
              description={
                categoryFilter || searchQuery
                  ? 'No programs match your current filters.'
                  : 'Create your first program to get started.'
              }
              action={
                categoryFilter || searchQuery ? null : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setMode('create')
                      setEditing(null)
                      form.reset({
                        programCategory: 'BOARD',
                        programAcronym: '',
                        programName: '',
                        programDescription: '',
                      })
                      setOpen(true)
                    }}
                  >
                    <Plus size={16} strokeWidth={2} /> Add Program
                  </Button>
                )
              }
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Program Code</th>
                  <th>Program Name</th>
                  <th>Category</th>
                  <th>Acronym</th>
                  <th>Status</th>
                  <th className="data-table__actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPrograms.map((program) => {
                  const statusConfig = STATUS_CONFIG[program.status]
                  return (
                    <tr key={program.id}>
                      <td className="data-table__code">
                        {program.programCode}
                      </td>
                      <td>{program.programName}</td>
                      <td>{CATEGORY_LABELS[program.programCategory]}</td>
                      <td>{program.programAcronym}</td>
                      <td>
                        <Badge
                          variant={statusConfig.variant as 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'draft' | 'published' | 'archived'}
                          size="sm"
                          className="status-badge"
                        >
                          {statusConfig.label}
                        </Badge>
                      </td>
                      <td className="data-table__actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            setMode('edit')
                            setEditing(program)
                            form.reset({
                              programCategory: program.programCategory,
                              programAcronym: program.programAcronym,
                              programName: program.programName,
                              programDescription: program.programDescription ?? '',
                            })
                            setOpen(true)
                          }}
                          aria-label={`Edit ${program.programName}`}
                        >
                          <Edit3 size={14} strokeWidth={2} />
                        </Button>
                        <RowActionsMenu
                          id={program.id}
                          status={program.status}
                          type="program"
                          onAction={(key, actionId) => {
                            if (key === 'activate') {
                              setSaving(true)
                              programApi
                                .activateProgram(actionId)
                                .then(() => {
                                  toast({
                                    variant: 'success',
                                    title: 'Program activated',
                                  })
                                  return loadPrograms()
                                })
                                .catch((err) => {
                                  const apiError = err as any
                                  toast({
                                    variant: 'error',
                                    title: 'Activate failed',
                                    description:
                                      apiError.message ??
                                      'Could not activate program.',
                                  })
                                })
                                .finally(() => setSaving(false))
                            } else if (key === 'delete') {
                              setDeletingId(actionId)
                              setDeleteOpen(true)
                            }
                          }}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={mode === 'create' ? 'Add Program' : 'Edit Program'}
        subtitle={
          mode === 'create'
            ? 'Create a new academic program.'
            : `Edit details for ${editing?.programName}.`
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit(mode === 'create' ? handleCreate : handleUpdate)()
          }}
          className="modal-form"
        >
          <FormField
            id="programCategory"
            label="Program Category"
            required
            error={form.formState.errors.programCategory?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }) => (
              <select
                id={id}
                aria-invalid={ariaInvalid}
                aria-required={ariaRequired}
                {...form.register('programCategory')}
                className="form-control form-control--select"
              >
                {PROGRAM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="programAcronym"
            label="Program Acronym"
            required
            error={form.formState.errors.programAcronym?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }) => (
              <input
                id={id}
                type="text"
                aria-invalid={ariaInvalid}
                aria-required={ariaRequired}
                placeholder="e.g. CBSE"
                maxLength={6}
                onInput={(e) => {
                  form.setValue('programAcronym', (e.target as HTMLInputElement).value.toUpperCase())
                }}
                {...form.register('programAcronym')}
                className="form-control"
              />
            )}
          </FormField>

          <FormField
            id="programName"
            label="Program Name"
            required
            error={form.formState.errors.programName?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }) => (
              <input
                id={id}
                type="text"
                aria-invalid={ariaInvalid}
                aria-required={ariaRequired}
                placeholder="e.g. Central Board of Secondary Education"
                {...form.register('programName')}
                className="form-control"
              />
            )}
          </FormField>

          <FormField
            id="programDescription"
            label="Program Description"
            error={form.formState.errors.programDescription?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid }) => (
              <textarea
                id={id}
                aria-invalid={ariaInvalid}
                rows={4}
                placeholder="Enter a description for this program"
                {...form.register('programDescription')}
                className="form-control form-control--textarea"
              />
            )}
          </FormField>

          <div className="modal__footer-actions">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={saving}
            >
              {saving ? (
                <span className="btn-loading">
                  <RotateCcw size={16} strokeWidth={2} className="spin" />
                  Saving…
                </span>
              ) : (
                `Save ${mode === 'create' ? 'Program' : 'Program'}`
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Program"
        subtitle="This action cannot be undone."
      >
        <p className="delete-confirm__text">
          Are you sure you want to delete this program?
        </p>
        <div className="modal__footer-actions">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteOpen(false)}
            disabled={deletingId !== null}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              const id = deletingId
              if (id) {
                setDeleteOpen(false)
                handleDelete(id)
              }
            }}
            disabled={deletingId !== null}
          >
            {deletingId !== null ? (
              <span className="btn-loading">
                <RotateCcw size={16} strokeWidth={2} className="spin" />
                Deleting…
              </span>
            ) : (
              'Delete'
            )}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
