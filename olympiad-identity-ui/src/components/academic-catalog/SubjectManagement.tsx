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

import { subjectApi } from '../../api/academicCatalogApi'
import { RowActionsMenu } from '../../components/ui/row-actions-menu'
import {
  createSubjectSchema,
  mapSubjectFormToRequest,
} from '../../validation/academicCatalogSchemas'
import type { Subject, AcademicStream, CatalogStatus } from '../../types/academicCatalog'

interface SubjectManagementProps {
  onRefresh?: () => void
}

const ACADEMIC_STREAMS: AcademicStream[] = ['STEM', 'COMMERCE', 'ARTS']

const STREAM_LABELS: Record<AcademicStream, string> = {
  STEM: 'STEM',
  COMMERCE: 'Commerce',
  ARTS: 'Arts',
}

const STATUS_CONFIG: Record<CatalogStatus, { label: string; variant: string }> = {
  DRAFT: { label: 'Draft', variant: 'warning' },
  ACTIVE: { label: 'Active', variant: 'success' },
  ARCHIVED: { label: 'Archived', variant: 'neutral' },
}

export function SubjectManagement({ onRefresh }: SubjectManagementProps) {
  const { toast } = useToast()
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [mode, setMode] = useState<'create' | 'edit'>('create')
  const [editing, setEditing] = useState<Subject | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [streamFilter, setStreamFilter] = useState<AcademicStream | ''>('')

  const loadSubjects = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await subjectApi.listSubjects()
      setSubjects(data)
    } catch {
      setError('Failed to load subjects.')
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load subjects.' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadSubjects()
  }, [loadSubjects])

  const filteredSubjects = useMemo(() => {
    return subjects.filter((s) => {
      const matchesSearch =
        s.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.subjectCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.subjectAcronym.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStream = !streamFilter || s.subjectStream === streamFilter
      return matchesSearch && matchesStream
    })
  }, [subjects, searchQuery, streamFilter])

  const handleCreate = async (values: any) => {
    setSaving(true)
    try {
      const request = mapSubjectFormToRequest(values)
      await subjectApi.createSubject(request)
      toast({ variant: 'success', title: 'Subject created' })
      setOpen(false)
      await loadSubjects()
      onRefresh?.()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Create failed', description: apiError.message ?? 'Could not create subject.' })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (values: any) => {
    if (!editing) return
    setSaving(true)
    try {
      const request = mapSubjectFormToRequest(values)
      await subjectApi.updateSubject(editing.id, request)
      toast({ variant: 'success', title: 'Subject updated' })
      setOpen(false)
      await loadSubjects()
      onRefresh?.()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Update failed', description: apiError.message ?? 'Could not update subject.' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    setDeletingId(id)
    try {
      await subjectApi.deleteSubject(id)
      toast({ variant: 'success', title: 'Subject deleted' })
      setDeleteOpen(false)
      await loadSubjects()
      onRefresh?.()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Delete failed', description: apiError.message ?? 'Could not delete subject.' })
    } finally {
      setDeletingId(null)
    }
  }

  const form = useForm<{
    subjectName: string
    subjectAcronym: string
    subjectStream: AcademicStream
    subjectDescription: string
  }>({
    resolver: zodResolver(createSubjectSchema) as any,
    defaultValues: {
      subjectName: '',
      subjectAcronym: '',
      subjectStream: 'STEM',
      subjectDescription: '',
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
          <Button variant="primary" size="sm" onClick={() => loadSubjects()}>
            Retry
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="page subject-management">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Foundation Setup</p>
          <h1 className="page__title">Subjects</h1>
          <p className="page__description">
            Manage academic subjects. Subjects are the building blocks for
            topics and subtopics.
          </p>
        </div>
        <div className="page__actions">
          <div className="toolbar">
            <div className="toolbar__filters">
              <div className="filter-field">
                <input
                  type="text"
                  placeholder="Search subjects…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                />
              </div>
              <div className="filter-field">
                <select
                  value={streamFilter}
                  onChange={(e) => setStreamFilter((e.target as HTMLSelectElement).value as AcademicStream | '')}
                  className="filter-select"
                >
                  <option value="">All streams</option>
                  {ACADEMIC_STREAMS.map((stream) => (
                    <option key={stream} value={stream}>
                      {STREAM_LABELS[stream]}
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
                  subjectName: '',
                  subjectAcronym: '',
                  subjectStream: 'STEM',
                  subjectDescription: '',
                })
                setOpen(true)
              }}
            >
              <Plus size={16} strokeWidth={2} /> Add Subject
            </Button>
          </div>
        </div>
      </header>

      <section className="card card--table">
        <div className="table-container">
          {filteredSubjects.length === 0 ? (
            <EmptyState
              title="No subjects yet"
              description={
                streamFilter || searchQuery
                  ? 'No subjects match your current filters.'
                  : 'Create your first subject to get started.'
              }
              action={
                streamFilter || searchQuery ? null : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setMode('create')
                      setEditing(null)
                      form.reset({
                        subjectName: '',
                        subjectAcronym: '',
                        subjectStream: 'STEM',
                        subjectDescription: '',
                      })
                      setOpen(true)
                    }}
                  >
                    <Plus size={16} strokeWidth={2} /> Add Subject
                  </Button>
                )
              }
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject Code</th>
                  <th>Subject Name</th>
                  <th>Acronym</th>
                  <th>Stream</th>
                  <th>Status</th>
                  <th className="data-table__actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.map((subject) => {
                  const statusConfig = STATUS_CONFIG[subject.status]
                  return (
                    <tr key={subject.id}>
                      <td className="data-table__code">
                        {subject.subjectCode}
                      </td>
                      <td>{subject.subjectName}</td>
                      <td>{subject.subjectAcronym}</td>
                      <td>
                        <Badge variant="neutral" size="sm" className="stream-badge">
                          {STREAM_LABELS[subject.subjectStream]}
                        </Badge>
                      </td>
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
                            setEditing(subject)
                            form.reset({
                              subjectName: subject.subjectName,
                              subjectAcronym: subject.subjectAcronym,
                              subjectStream: subject.subjectStream,
                              subjectDescription: subject.subjectDescription,
                            })
                            setOpen(true)
                          }}
                          aria-label={`Edit ${subject.subjectName}`}
                        >
                          <Edit3 size={14} strokeWidth={2} />
                        </Button>
                        <RowActionsMenu
                          id={subject.id}
                          status={subject.status}
                          type="subject"
                          onAction={(key, actionId) => {
                            if (key === 'activate') {
                              setSaving(true)
                              subjectApi
                                .activateSubject(actionId)
                                .then(() => {
                                  toast({
                                    variant: 'success',
                                    title: 'Subject activated',
                                  })
                                  return loadSubjects()
                                })
                                .catch((err) => {
                                  const apiError = err as any
                                  toast({
                                    variant: 'error',
                                    title: 'Activate failed',
                                    description:
                                      apiError.message ??
                                      'Could not activate subject.',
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
        title={mode === 'create' ? 'Add Subject' : 'Edit Subject'}
        subtitle={
          mode === 'create'
            ? 'Create a new academic subject.'
            : `Edit details for ${editing?.subjectName}.`
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit(mode === 'create' ? handleCreate : handleUpdate)()
          }}
          className="modal-form"
        >
          {/* Subject Code - read-only */}
          {editing ? (
            <FormField
              id="subjectCode"
              label="Subject Code"
              required
              hint="Generated automatically when you save."
            >
              {({ id }) => (
                <div className="readonly-field">
                  <input
                    id={id}
                    type="text"
                    readOnly
                    defaultValue={editing.subjectCode}
                    className="form-control form-control--readonly"
                  />
                </div>
              )}
            </FormField>
          ) : null}

          <FormField
            id="subjectName"
            label="Subject Name"
            required
            error={form.formState.errors.subjectName?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }) => (
              <input
                id={id}
                type="text"
                aria-invalid={ariaInvalid}
                aria-required={ariaRequired}
                placeholder="e.g. Mathematics"
                {...form.register('subjectName')}
                className="form-control"
              />
            )}
          </FormField>

          <FormField
            id="subjectAcronym"
            label="Subject Acronym"
            required
            error={form.formState.errors.subjectAcronym?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }) => (
              <input
                id={id}
                type="text"
                aria-invalid={ariaInvalid}
                aria-required={ariaRequired}
                placeholder="e.g. MATH"
                maxLength={4}
                onInput={(e) => {
                  form.setValue('subjectAcronym', (e.target as HTMLInputElement).value.toUpperCase())
                }}
                {...form.register('subjectAcronym')}
                className="form-control"
              />
            )}
          </FormField>

          <FormField
            id="subjectStream"
            label="Academic Stream"
            required
            error={form.formState.errors.subjectStream?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }) => (
              <select
                id={id}
                aria-invalid={ariaInvalid}
                aria-required={ariaRequired}
                {...form.register('subjectStream')}
                className="form-control form-control--select"
              >
                {ACADEMIC_STREAMS.map((stream) => (
                  <option key={stream} value={stream}>
                    {STREAM_LABELS[stream]}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="subjectDescription"
            label="Subject Description"
            required
            error={form.formState.errors.subjectDescription?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }) => (
              <textarea
                id={id}
                aria-invalid={ariaInvalid}
                aria-required={ariaRequired}
                rows={4}
                placeholder="Enter a description for this subject"
                {...form.register('subjectDescription')}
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
                `Save ${mode === 'create' ? 'Subject' : 'Subject'}`
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Subject"
        subtitle="This action cannot be undone. Related topics and subtopics may be affected."
      >
        <p className="delete-confirm__text">
          Are you sure you want to delete this subject?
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
