import { useState } from 'react'
import { Save, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Modal } from '../ui/modal'
import { Button } from '../ui/button'
import { Alert } from '../Alert'
import { FormField } from '../FormField'
import { Spinner } from '../ui/spinner'
import { useToast } from '../../hooks/useToast'

import { curriculumApi } from '../../api/academicCatalogApi'
import {
  createCurriculumVersionSchema,
  mapCurriculumFormToRequest,
} from '../../validation/academicCatalogSchemas'
import type {
  CurriculumVersion,
  Program,
  Grade,
  Subject,
} from '../../types/academicCatalog'

interface CurriculumFormProps {
  open: boolean
  onClose: () => void
  onSave: () => void
  programs: Program[]
  grades: Grade[]
  subjects: Subject[]
  editing?: CurriculumVersion | null
}

export function CurriculumForm({
  open,
  onClose,
  onSave,
  programs,
  grades,
  subjects,
  editing,
}: CurriculumFormProps) {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const form = useForm<{
    programId: number
    gradeId: number
    subjectId: number
    versionNo: string
    versionName: string
    effectiveFrom: string
    effectiveTo: string
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  }>({
    resolver: zodResolver(createCurriculumVersionSchema) as any,
    defaultValues: {
      programId: editing?.programId ?? 0,
      gradeId: editing?.gradeId ?? 0,
      subjectId: editing?.subjectId ?? 0,
      versionNo: editing?.versionNo ?? '',
      versionName: editing?.versionName ?? '',
      effectiveFrom: editing?.effectiveFrom ?? '',
      effectiveTo: editing?.effectiveTo ?? '',
      status: editing?.status ?? 'DRAFT',
    },
  })

  // Use form.watch() for reactive access to form values inside render props
  const programId = form.watch('programId')
  const gradeId = form.watch('gradeId')
  const subjectId = form.watch('subjectId')

  const handleSubmit = async (values: any) => {
    setSaving(true)
    setError(null)
    try {
      const request = mapCurriculumFormToRequest(values)
      if (editing) {
        await curriculumApi.updateCurriculum(editing.id, request)
        toast({ variant: 'success', title: 'Curriculum updated' })
      } else {
        await curriculumApi.createCurriculum(request)
        toast({ variant: 'success', title: 'Curriculum created' })
      }
      onSave()
      onClose()
    } catch (err) {
      const apiError = err as any
      setError(apiError.message ?? 'Failed to save curriculum.')
      toast({ variant: 'error', title: 'Save failed', description: apiError.message ?? 'Could not save curriculum.' })
    } finally {
      setSaving(false)
    }
  }

  const handleProgramChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const numValue = Number(event.target.value)
    form.setValue('programId', numValue)
    // Reset grade and subject when program changes
    form.setValue('gradeId', 0)
    form.setValue('subjectId', 0)
  }

  const handleGradeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const numValue = Number(event.target.value)
    form.setValue('gradeId', numValue)
    // Reset subject when grade changes
    form.setValue('subjectId', 0)
  }

  const isDraft = editing?.status === 'DRAFT'
  const canPublish = isDraft

  if (!open) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Curriculum' : 'Create Curriculum'}
      subtitle={
        editing
          ? `Editing curriculum ${editing.versionName}`
          : 'Create a new curriculum version for your academic program.'
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          form.handleSubmit(handleSubmit)()
        }}
        className="modal-form"
      >
        {error && <Alert variant="error" title="Error">{error}</Alert>}

        {saving && <Spinner label="Saving curriculum" className="spinner-center" />}

        {!saving && (
          <>
            {/* Section A: Academic Information */}
            <section className="modal-section">
              <h2 className="modal-section__title">Academic Information</h2>
              <p className="modal-section__subtitle">
                Select the program, grade, and subject this curriculum version
                belongs to.
              </p>
              <div className="modal-section__fields form-grid">
                <FormField
                  id="curriculumProgramId"
                  label="Program"
                  required
                  error={form.formState.errors.programId?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <select
                      id={id}
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      value={String(programId || '')}
                      onChange={handleProgramChange}
                      className="form-control form-control--select"
                    >
                      <option value="">Select a program</option>
                      {programs.length === 0 ? (
                        <option disabled>No programs available</option>
                      ) : (
                        programs.map((program) => (
                          <option key={program.id} value={String(program.id)}>
                            {program.programName}
                          </option>
                        ))
                      )}
                    </select>
                  )}
                </FormField>

                <FormField
                  id="curriculumGradeId"
                  label="Grade"
                  required
                  error={form.formState.errors.gradeId?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <select
                      id={id}
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      value={String(gradeId || '')}
                      onChange={handleGradeChange}
                      className="form-control form-control--select"
                      disabled={!programId || grades.length === 0}
                    >
                      <option value="">Select a grade</option>
                      {!programId && (
                        <option disabled>Select a program first</option>
                      )}
                      {programId && grades.length === 0 && (
                        <option disabled>No grades available</option>
                      )}
                      {programId && grades.length > 0 &&
                        grades.map((grade) => (
                          <option key={grade.id} value={String(grade.id)}>
                            {grade.gradeName}
                          </option>
                        ))}
                    </select>
                  )}
                </FormField>

                <FormField
                  id="curriculumSubjectId"
                  label="Subject"
                  required
                  error={form.formState.errors.subjectId?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <select
                      id={id}
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      value={String(subjectId || '')}
                      onChange={(e) => {
                        form.setValue('subjectId', Number(e.target.value))
                      }}
                      className="form-control form-control--select"
                      disabled={!gradeId || subjects.length === 0}
                    >
                      <option value="">Select a subject</option>
                      {!gradeId && (
                        <option disabled>Select a grade first</option>
                      )}
                      {gradeId && subjects.length === 0 && (
                        <option disabled>No subjects available</option>
                      )}
                      {gradeId && subjects.length > 0 &&
                        subjects.map((subject) => (
                          <option key={subject.id} value={String(subject.id)}>
                            {subject.subjectName}
                          </option>
                        ))}
                    </select>
                  )}
                </FormField>
              </div>
            </section>

            {/* Section B: Version Information */}
            <section className="modal-section">
              <h2 className="modal-section__title">Version Information</h2>
              <p className="modal-section__subtitle">
                Define the version number and name for this curriculum.
              </p>
              <div className="modal-section__fields form-grid">
                <FormField
                  id="curriculumVersionNo"
                  label="Version No"
                  required
                  error={form.formState.errors.versionNo?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <input
                      id={id}
                      type="text"
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      placeholder="e.g. V2026.1"
                      {...form.register('versionNo')}
                      className="form-control"
                    />
                  )}
                </FormField>

                <FormField
                  id="curriculumVersionName"
                  label="Version Name"
                  required
                  error={form.formState.errors.versionName?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <input
                      id={id}
                      type="text"
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      placeholder="e.g. Class 6 Mathematics"
                      {...form.register('versionName')}
                      className="form-control"
                    />
                  )}
                </FormField>
              </div>
            </section>

            {/* Section C: Validity and Status */}
            <section className="modal-section">
              <h2 className="modal-section__title">Validity and Status</h2>
              <p className="modal-section__subtitle">
                Set the effective date range and publication status for this
                curriculum version.
              </p>
              <div className="modal-section__fields form-grid">
                <FormField
                  id="curriculumEffectiveFrom"
                  label="Effective From"
                  required
                  error={form.formState.errors.effectiveFrom?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <input
                      id={id}
                      type="date"
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      {...form.register('effectiveFrom')}
                      className="form-control"
                    />
                  )}
                </FormField>

                <FormField
                  id="curriculumEffectiveTo"
                  label="Effective To"
                  error={form.formState.errors.effectiveTo?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid }: any) => (
                    <input
                      id={id}
                      type="date"
                      aria-invalid={ariaInvalid}
                      {...form.register('effectiveTo')}
                      className="form-control"
                    />
                  )}
                </FormField>

                <FormField
                  id="curriculumStatus"
                  label="Status"
                  required
                  error={form.formState.errors.status?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <select
                      id={id}
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      {...form.register('status')}
                      className="form-control form-control--select"
                    >
                      <option value="DRAFT">Draft</option>
                      <option value="PUBLISHED">Published</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                  )}
                </FormField>
              </div>
            </section>
          </>
        )}

        <div className="modal-footer">
          <div className="modal-footer__actions">
            <Button variant="ghost" size="sm" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            {canPublish && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  form.setValue('status', 'PUBLISHED')
                  form.handleSubmit(handleSubmit)()
                }}
                disabled={saving}
              >
                {saving ? <Loader2 size={16} strokeWidth={2} /> : <Save size={16} strokeWidth={2} />}{' '}
                Publish
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={saving}
            >
              {saving ? <Loader2 size={16} strokeWidth={2} /> : <Save size={16} strokeWidth={2} />}{' '}
              {saving ? 'Saving…' : editing ? 'Update Curriculum' : 'Create Curriculum'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
