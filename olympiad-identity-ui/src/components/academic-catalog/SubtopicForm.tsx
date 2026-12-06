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

import { topicApi } from '../../api/academicCatalogApi'
import { subtopicApi } from '../../api/academicCatalogApi'
import {
  createSubtopicSchema,
  mapSubtopicFormToRequest,
} from '../../validation/academicCatalogSchemas'
import type { Topic, Subtopic } from '../../types/academicCatalog'

interface SubtopicFormProps {
  open: boolean
  onClose: () => void
  onSave: () => void
  topicId?: number | null
  editing?: Subtopic | null
}

export function SubtopicForm({
  open,
  onClose,
  onSave,
  topicId: initialTopicId,
  editing,
}: SubtopicFormProps) {
  const { toast } = useToast()
  const [topics, setTopics] = useState<Topic[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadTopics = useCallback(async () => {
    setError(null)
    try {
      const data = await topicApi.listTopics()
      setTopics(data)
    } catch (err) {
      setError('Failed to load topics.')
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load topics.' })
    } finally {
      setSaving(false)
    }
  }, [toast])

  useEffect(() => {
    if (open) {
      loadTopics()
    }
  }, [open, loadTopics])

  const form = useForm<{
    topicId: number
    subtopicName: string
    subtopicDescription: string
  }>({
    resolver: zodResolver(createSubtopicSchema) as any,
    defaultValues: {
      topicId: initialTopicId ?? 0,
      subtopicName: editing?.subtopicName ?? '',
      subtopicDescription: editing?.subtopicDescription ?? '',
    },
  })

  const handleSubmit = async (values: any) => {
    setSaving(true)
    setError(null)
    try {
      const request = mapSubtopicFormToRequest(values)
      if (editing) {
        await subtopicApi.updateSubtopic(editing.id as any, request)
        toast({ variant: 'success', title: 'Subtopic updated' })
      } else {
        await subtopicApi.createSubtopic(request)
        toast({ variant: 'success', title: 'Subtopic created' })
      }
      onSave()
      onClose()
    } catch (err) {
      const apiError = err as any
      setError(apiError.message ?? 'Failed to save subtopic.')
      toast({ variant: 'error', title: 'Save failed', description: apiError.message ?? 'Could not save subtopic.' })
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Subtopic' : 'Create Subtopic'}
      subtitle={
        editing
          ? `Editing subtopic ${editing.subtopicName}`
          : 'Create a new subtopic within a topic.'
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

        {saving && <Spinner label="Saving subtopic" className="spinner-center" />}

        {!saving && (
          <>
            {/* Section A: Parent Topic */}
            <section className="modal-section">
              <h2 className="modal-section__title">Parent Topic</h2>
              <p className="modal-section__subtitle">
                Select the parent topic this subtopic belongs to.
              </p>
              <div className="modal-section__fields form-grid">
                <FormField
                  id="subtopicTopicId"
                  label="Topic"
                  required
                  error={form.formState.errors.topicId?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <select
                      id={id}
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      value={String(form.watch('topicId') || '')}
                      onChange={(e) => {
                        form.setValue('topicId', Number(e.target.value))
                      }}
                      className="form-control form-control--select"
                      disabled={!!editing}
                    >
                      <option value="">Select a topic</option>
                      {topics.length === 0 ? (
                        <option disabled>No topics available</option>
                      ) : (
                        topics.map((topic) => (
                          <option key={topic.id} value={String(topic.id)}>
                            {topic.topicName}
                          </option>
                         ))
                       )}
                       </select>
                       )}
                 </FormField>
              </div>
            </section>

            {/* Section B: Subtopic Information */}
            <section className="modal-section">
              <h2 className="modal-section__title">Subtopic Information</h2>
              <p className="modal-section__subtitle">
                Define the subtopic name and description.
              </p>
              <div className="modal-section__fields form-grid">
                <FormField
                  id="subtopicName"
                  label="Subtopic Name"
                  required
                  error={form.formState.errors.subtopicName?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <input
                      id={id}
                      type="text"
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      placeholder="e.g. Polynomials"
                      {...form.register('subtopicName')}
                      className="form-control"
                    />
                  )}
                </FormField>

                <FormField
                  id="subtopicDescription"
                  label="Subtopic Description"
                  required
                  error={form.formState.errors.subtopicDescription?.message}
                >
                  {({ id, 'aria-invalid': ariaInvalid, 'aria-required': ariaRequired }: any) => (
                    <textarea
                      id={id}
                      aria-invalid={ariaInvalid}
                      aria-required={ariaRequired}
                      rows={4}
                      placeholder="Enter a description for this subtopic"
                      {...form.register('subtopicDescription')}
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
              {saving ? 'Saving…' : editing ? 'Update Subtopic' : 'Create Subtopic'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
