import { useCallback, useEffect, useState } from 'react'
import { Save, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Modal } from '../ui/modal'
import { Button } from '../ui/button'
import { Alert } from '../Alert'
import { FormField } from '../FormField'
import { Spinner } from '../ui/spinner'
import { useToast } from '../../hooks/useToast'

import { topicApi, subjectApi } from '../../api/academicCatalogApi'
import {
  createTopicSchema,
  mapTopicFormToRequest,
} from '../../validation/academicCatalogSchemas'
import type { Subject, Topic } from '../../types/academicCatalog'

interface TopicFormProps {
  open: boolean
  onClose: () => void
  onSave: () => void
  subjectId?: number | null
  editing?: Topic | null
}

export function TopicForm({
  open,
  onClose,
  onSave,
  subjectId: initialSubjectId,
  editing,
}: TopicFormProps) {
  const { toast } = useToast()
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadSubjects = useCallback(async () => {
    setError(null)
    try {
      const data = await subjectApi.listSubjects()
      setSubjects(data)
    } catch (err) {
      setError('Failed to load subjects.')
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load subjects.' })
    }
  }, [toast])

  useEffect(() => {
    if (open) {
      loadSubjects()
    }
  }, [open, loadSubjects])

  const form = useForm<{
    subjectId: number
    topicName: string
    topicDescription: string
  }>({
    resolver: zodResolver(createTopicSchema) as any,
    defaultValues: {
      subjectId: initialSubjectId ?? 0,
      topicName: editing?.topicName ?? '',
      topicDescription: editing?.topicDescription ?? '',
    },
  })

  const handleSubmit = async (values: any) => {
    setSaving(true)
    setError(null)
    try {
      const request = mapTopicFormToRequest(values)
      if (editing) {
        await topicApi.updateTopic(editing.id, request)
        toast({ variant: 'success', title: 'Topic updated' })
      } else {
        await topicApi.createTopic(request)
        toast({ variant: 'success', title: 'Topic created' })
      }
      onSave()
      onClose()
    } catch (err) {
      const apiError = err as any
      setError(apiError.message ?? 'Failed to save topic.')
      toast({ variant: 'error', title: 'Save failed', description: apiError.message ?? 'Could not save topic.' })
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Topic' : 'Create Topic'}
      subtitle={
        editing
          ? `Editing topic ${editing.topicName}`
          : 'Create a new topic within a subject.'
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

        {saving && <Spinner label="Saving topic" className="spinner-center" />}

        {!saving && (
          <>
            {/* Section A: Academic Context */}
            <section className="modal-section">
              <h2 className="modal-section__title">Academic Context</h2>
              <p className="modal-section__subtitle">
                Select the subject this topic belongs to.
              </p>
              <div className="modal-section__fields form-grid">
                <FormField
                  id="topicSubjectId"
                  label="Subject"
                  required
                  error={form.formState.errors.subjectId?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <select
                      id={id}
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      value={String(form.watch('subjectId') || '')}
                      onChange={(e) => {
                        form.setValue('subjectId', Number(e.target.value))
                      }}
                      className="form-control form-control--select"
                      disabled={!!editing}
                    >
                      <option value="">Select a subject</option>
                      {subjects.length === 0 ? (
                        <option disabled>No subjects available</option>
                      ) : (
                        subjects.map((subject) => (
                          <option key={subject.id} value={String(subject.id)}>
                            {subject.subjectName}
                          </option>
                        ))
                      )}
                    </select>
                  )}
                </FormField>
              </div>
            </section>

            {/* Section B: Topic Information */}
            <section className="modal-section">
              <h2 className="modal-section__title">Topic Information</h2>
              <p className="modal-section__subtitle">
                Define the topic name and description.
              </p>
              <div className="modal-section__fields form-grid">
                <FormField
                  id="topicName"
                  label="Topic Name"
                  required
                  error={form.formState.errors.topicName?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <input
                      id={id}
                      type="text"
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      placeholder="e.g. Linear Equations"
                      {...form.register('topicName')}
                      className="form-control"
                    />
                  )}
                </FormField>

                <FormField
                  id="topicDescription"
                  label="Topic Description"
                  required
                  error={form.formState.errors.topicDescription?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <textarea
                      id={id}
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      rows={4}
                      placeholder="Enter a description for this topic"
                      {...form.register('topicDescription')}
                      className="form-control"
                    />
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
            <Button variant="primary" size="sm" type="submit" disabled={saving}>
              {saving ? <Loader2 size={16} strokeWidth={2} /> : <Save size={16} strokeWidth={2} />}{' '}
              {saving ? 'Saving…' : editing ? 'Update Topic' : 'Create Topic'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
