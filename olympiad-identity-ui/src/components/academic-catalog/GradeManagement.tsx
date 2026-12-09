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

import { gradeApi } from '../../api/academicCatalogApi'
import { RowActionsMenu } from '../../components/ui/row-actions-menu'
import { createGradeSchema, mapGradeFormToRequest } from '../../validation/academicCatalogSchemas'
import type { Grade, GradeStage, CatalogStatus } from '../../types/academicCatalog'

interface GradeManagementProps {
  onRefresh?: () => void
}

const GRADE_STAGES: GradeStage[] = [
  'PRE_PRIMARY',
  'PRIMARY',
  'MIDDLE',
  'SECONDARY',
  'HIGHER_SECONDARY',
  'UNDERGRADUATE',
]

const STAGE_LABELS: Record<GradeStage, string> = {
  PRE_PRIMARY: 'Pre-Primary',
  PRIMARY: 'Primary',
  MIDDLE: 'Middle',
  SECONDARY: 'Secondary',
  HIGHER_SECONDARY: 'Higher Secondary',
  UNDERGRADUATE: 'Undergraduate',
}

const STATUS_CONFIG: Record<CatalogStatus, { label: string; variant: string }> = {
  DRAFT: { label: 'Draft', variant: 'warning' },
  ACTIVE: { label: 'Active', variant: 'success' },
  ARCHIVED: { label: 'Archived', variant: 'neutral' },
}

export function GradeManagement({ onRefresh }: GradeManagementProps) {
  const { toast } = useToast()
  const [grades, setGrades] = useState<Grade[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [mode, setMode] = useState<'create' | 'edit'>('create')
  const [editing, setEditing] = useState<Grade | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [stageFilter, setStageFilter] = useState<GradeStage | ''>('')

  const loadGrades = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await gradeApi.listGrades()
      setGrades(data)
    } catch {
      setError('Failed to load grades.')
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load grades.' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadGrades()
  }, [loadGrades])

  const filteredGrades = useMemo(() => {
    return grades.filter((g) => {
      const matchesSearch =
        g.gradeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.gradeCode.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStage = !stageFilter || g.gradeStage === stageFilter
      return matchesSearch && matchesStage
    })
  }, [grades, searchQuery, stageFilter])

  const handleCreate = async (values: any) => {
    setSaving(true)
    try {
      const request = mapGradeFormToRequest(values)
      await gradeApi.createGrade(request)
      toast({ variant: 'success', title: 'Grade created' })
      setOpen(false)
      await loadGrades()
      onRefresh?.()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Create failed', description: apiError.message ?? 'Could not create grade.' })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (values: any) => {
    if (!editing) return
    setSaving(true)
    try {
      const request = mapGradeFormToRequest(values)
      await gradeApi.updateGrade(editing.id, request)
      toast({ variant: 'success', title: 'Grade updated' })
      setOpen(false)
      await loadGrades()
      onRefresh?.()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Update failed', description: apiError.message ?? 'Could not update grade.' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    setDeletingId(id)
    try {
      await gradeApi.deleteGrade(id)
      toast({ variant: 'success', title: 'Grade deleted' })
      setDeleteOpen(false)
      await loadGrades()
      onRefresh?.()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Delete failed', description: apiError.message ?? 'Could not delete grade.' })
    } finally {
      setDeletingId(null)
    }
  }

  const form = useForm<{
    gradeNumber: number
    gradeName: string
    gradeStage: GradeStage
  }>({
    resolver: zodResolver(createGradeSchema) as any,
    defaultValues: {
      gradeNumber: 1,
      gradeName: '',
      gradeStage: 'MIDDLE',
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
          <Button variant="primary" size="sm" onClick={() => loadGrades()}>
            Retry
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="page grade-management">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Foundation Setup</p>
          <h1 className="page__title">Grades</h1>
          <p className="page__description">
            Manage academic grades and year groups.
          </p>
        </div>
        <div className="page__actions">
          <div className="toolbar">
            <div className="toolbar__filters">
              <div className="filter-field">
                <input
                  type="text"
                  placeholder="Search grades…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                />
              </div>
              <div className="filter-field">
                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter((e.target as HTMLSelectElement).value as GradeStage | '')}
                  className="filter-select"
                >
                  <option value="">All stages</option>
                  {GRADE_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {STAGE_LABELS[stage]}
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
                  gradeNumber: 1,
                  gradeName: '',
                  gradeStage: 'MIDDLE',
                })
                setOpen(true)
              }}
            >
              <Plus size={16} strokeWidth={2} /> Add Grade
            </Button>
          </div>
        </div>
      </header>

      <section className="card card--table">
        <div className="table-container">
          {filteredGrades.length === 0 ? (
            <EmptyState
              title="No grades yet"
              description={
                stageFilter || searchQuery
                  ? 'No grades match your current filters.'
                  : 'Create your first grade to get started.'
              }
              action={
                stageFilter || searchQuery ? null : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setMode('create')
                      setEditing(null)
                      form.reset({
                        gradeNumber: 1,
                        gradeName: '',
                        gradeStage: 'MIDDLE',
                      })
                      setOpen(true)
                    }}
                  >
                    <Plus size={16} strokeWidth={2} /> Add Grade
                  </Button>
                )
              }
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Grade Code</th>
                  <th>Grade Name</th>
                  <th>Grade Number</th>
                  <th>Stage</th>
                  <th>Status</th>
                  <th className="data-table__actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredGrades.map((grade) => {
                  const statusConfig = STATUS_CONFIG[grade.status]
                  return (
                    <tr key={grade.id}>
                      <td className="data-table__code">
                        {grade.gradeCode}
                      </td>
                      <td>{grade.gradeName}</td>
                      <td>{grade.gradeNumber}</td>
                      <td>{STAGE_LABELS[grade.gradeStage]}</td>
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
                            setEditing(grade)
                            form.reset({
                              gradeNumber: grade.gradeNumber,
                              gradeName: grade.gradeName,
                              gradeStage: grade.gradeStage,
                            })
                            setOpen(true)
                          }}
                          aria-label={`Edit ${grade.gradeName}`}
                        >
                          <Edit3 size={14} strokeWidth={2} />
                        </Button>
                        <RowActionsMenu
                          id={grade.id}
                          status={grade.status}
                          type="grade"
                          onAction={(key, actionId) => {
                            if (key === 'activate') {
                              setSaving(true)
                              gradeApi
                                .activateGrade(actionId)
                                .then(() => {
                                  toast({
                                    variant: 'success',
                                    title: 'Grade activated',
                                  })
                                  return loadGrades()
                                })
                                .catch((err) => {
                                  const apiError = err as any
                                  toast({
                                    variant: 'error',
                                    title: 'Activate failed',
                                    description:
                                      apiError.message ??
                                      'Could not activate grade.',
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
        title={mode === 'create' ? 'Add Grade' : 'Edit Grade'}
        subtitle={
          mode === 'create'
            ? 'Create a new academic grade.'
            : `Edit details for ${editing?.gradeName}.`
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
            id="gradeCode"
            label="Grade Code"
            required
            hint="Generated automatically when you save."
          >
            {({ id }) => (
              <div className="readonly-field">
                <input
                  id={id}
                  type="text"
                  readOnly
                  defaultValue={editing?.gradeCode ?? ''}
                  className="form-control form-control--readonly"
                />
              </div>
            )}
          </FormField>

          <FormField
            id="gradeName"
            label="Grade Name"
            required
            error={form.formState.errors.gradeName?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }) => (
              <input
                id={id}
                type="text"
                aria-invalid={ariaInvalid}
                aria-required={ariaRequired}
                placeholder="e.g. Class 6"
                {...form.register('gradeName')}
                className="form-control"
              />
            )}
          </FormField>

              <FormField
                id="gradeNumber"
                label="Grade Number"
                required
                error={form.formState.errors.gradeNumber?.message}
              >
                {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                  <input
                    id={id}
                    type="number"
                    aria-invalid={ariaInvalid}
                    aria-required={ariaRequired}
                    min="1"
                    placeholder="e.g. 6"
                    value={String(form.watch('gradeNumber') || '')}
                    onChange={(e) => {
                      form.setValue('gradeNumber', Number(e.target.value))
                    }}
                    className="form-control"
                  />
                )}
              </FormField>

          <FormField
            id="gradeStage"
            label="Grade Stage"
            required
            error={form.formState.errors.gradeStage?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }) => (
              <select
                id={id}
                aria-invalid={ariaInvalid}
                aria-required={ariaRequired}
                {...form.register('gradeStage')}
                className="form-control form-control--select"
              >
                {GRADE_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {STAGE_LABELS[stage]}
                  </option>
                ))}
              </select>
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
                `Save ${mode === 'create' ? 'Grade' : 'Grade'}`
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Grade"
        subtitle="This action cannot be undone."
      >
        <p className="delete-confirm__text">
          Are you sure you want to delete this grade?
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
