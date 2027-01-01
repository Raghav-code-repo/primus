import { useCallback, useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useFieldArray } from 'react-hook-form'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Minus, Plus } from 'lucide-react'

import { Alert } from '../../components/Alert'
import { FormField } from '../../components/FormField'
import type { FormFieldRenderProps } from '../../components/FormField'
import { questionApi } from '../../api/questionApi'
import { ApiError } from '../../api/errors'
import {
  questionVersionSchema,
  type QuestionVersionFormValues,
} from '../../validation/questionSchemas'

/**
 * Edit an existing question version.
 *
 * Only DRAFT versions can be edited. The page is pre-populated from the
 * backend and submits changes through `PUT /api/v1/question-versions/:id`.
 * Published versions are never editable here — the backend enforces this.
 */
export function EditQuestionVersionPage() {
  const { questionId = '', questionVersionId = '' } = useParams<{
    questionId: string
    questionVersionId: string
  }>()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const methods = useForm<QuestionVersionFormValues>({
    resolver: zodResolver(questionVersionSchema),
    defaultValues: {
      questionText: '',
      difficulty: 'EASY',
      explanation: '',
      options: [],
      answerData: '',
      answerExplanation: '',
    },
  })

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = methods

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'options',
  })

  const addOption = useCallback(() => {
    append({ optionText: '', displayOrder: fields.length + 1 })
  }, [append, fields.length])

  useEffect(() => {
    if (!questionVersionId) {
      navigate('/admin/question-bank', { replace: true })
      return
    }

    questionApi
      .getVersion(questionVersionId)
      .then((version) => {
        setValue('questionText', version.questionText)
        setValue('difficulty', (version.difficulty ?? 'EASY') as 'EASY' | 'MEDIUM' | 'HARD')
        setValue('explanation', version.explanation ?? '')
        setValue('answerData', version.correctAnswer ?? '')
        setValue('answerExplanation', version.explanation ?? '')
        setValue(
          'options',
          version.options.map((o) => ({
            optionText: o.text,
            displayOrder: (o.displayOrder ?? 0) as number,
          })),
        )
        setLoading(false)
      })
      .catch((err: unknown) => {
        setFormError(
          err instanceof ApiError
            ? err.message
            : 'The version could not be loaded.',
        )
        setLoading(false)
      })
  }, [questionVersionId, navigate, setValue])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    const optionsPayload = values.options.map((o, idx) => ({
      optionText: o.optionText,
      displayOrder: idx + 1,
    }))

    try {
      await questionApi.updateVersion(questionVersionId, {
        questionText: values.questionText,
        difficulty: values.difficulty,
        explanation: values.explanation ?? undefined,
        options: optionsPayload,
        answerData: values.answerData,
        answerExplanation: values.answerExplanation ?? undefined,
        tagIds: [],
      })
      navigate(
        `/admin/question-bank/${questionId}/versions/${questionVersionId}`,
        { replace: true },
      )
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.isValidationError) {
          const fieldNames = Object.keys(error.fieldErrors)
          if (fieldNames.length > 0) {
            const first = fieldNames[0]
            if (first) {
              setFormError(error.fieldErrors[first] ?? null)
            }
            return
          }
        }
        setFormError(error.message)
        return
      }
      setFormError('The version could not be updated. Please try again.')
    }
  })

  if (loading) {
    return (
      <div className="page">
        <p className="card__text" role="status">
          Loading version…
        </p>
      </div>
    )
  }

  if (!questionId || !questionVersionId) {
    navigate('/admin/question-bank', { replace: true })
    return null
  }

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Content Service</p>
          <h1 className="page__title">Edit Version</h1>
        </div>
        <div className="card__actions">
          <Link className="button button--ghost" to={`/admin/question-bank/${questionId}/versions/${questionVersionId}`}>
            Cancel
          </Link>
        </div>
      </header>

      {formError ? (
        <Alert variant="error" title="The version could not be updated">
          {formError}
        </Alert>
      ) : null}

      <section className="card" aria-labelledby="edit-version-heading">
        <h2 className="card__title" id="edit-version-heading">
          Version content
        </h2>
        <p className="card__text">
          Edit the question text, difficulty, options, and correct answer for
          version of question {questionId}.
        </p>

        <form className="form" onSubmit={onSubmit} noValidate>
          <FormField
            id="questionText"
            label="Question text"
            error={errors.questionText?.message ?? undefined}
            hint="The full text of the question."
            required
          >
            {(fieldProps: FormFieldRenderProps) => (
              <textarea
                {...fieldProps}
                {...register('questionText')}
                className="form-input"
                rows={4}
                placeholder="What is the capital of France?"
              />
            )}
          </FormField>

          <FormField
            id="difficulty"
            label="Difficulty"
            error={errors.difficulty?.message ?? undefined}
            hint="For example: easy, medium, or hard."
            required
          >
            {(fieldProps: FormFieldRenderProps) => (
              <input
                {...fieldProps}
                {...register('difficulty')}
                className="form-input"
                type="text"
                placeholder="medium"
              />
            )}
          </FormField>

          <FormField
            id="explanation"
            label="Explanation"
            error={errors.explanation?.message ?? undefined}
            hint="Optional explanation shown after answering."
          >
            {(fieldProps: FormFieldRenderProps) => (
              <textarea
                {...fieldProps}
                {...register('explanation')}
                className="form-input"
                rows={3}
                placeholder="Paris is the capital and most populous city of France."
              />
            )}
          </FormField>

          <h3 className="form-section__title">Options</h3>
          <p className="form-section__hint">
            Add at least two answer options. Mark the correct answer below.
          </p>
          {fields.map((field, index) => {
            return (
              <div key={field.id} className="option-row">
                <FormField
                  id={`options.${index}.optionText`}
                  label={`Option ${index + 1}`}
                  error={
                    errors.options?.[index]?.optionText?.message ?? undefined
                  }
                  required
                >
                  {(fieldProps: FormFieldRenderProps) => (
                    <input
                      {...fieldProps}
                      {...register(`options.${index}.optionText`)}
                      className="form-input"
                      type="text"
                      placeholder={`Option ${index + 1}`}
                    />
                  )}
                </FormField>
                <FormField
                  id={`options.${index}.displayOrder`}
                  label="Display order"
                  error={
                    errors.options?.[index]?.displayOrder?.message ?? undefined
                  }
                  required
                >
                  {(fieldProps: FormFieldRenderProps) => (
                    <input
                      {...fieldProps}
                      {...register(`options.${index}.displayOrder`)}
                      className="form-input"
                      type="number"
                      min="1"
                    />
                  )}
                </FormField>
                <button
                  type="button"
                  className="button button--ghost button--small"
                  onClick={() => remove(index)}
                  disabled={fields.length <= 2}
                  aria-label={`Remove option ${index + 1}`}
                >
                  <Minus size={14} strokeWidth={2} />
                </button>
              </div>
            )
          })}
          <button
            type="button"
            className="button button--ghost button--small"
            onClick={addOption}
          >
            <Plus size={14} strokeWidth={2} /> Add option
          </button>

          <FormField
            id="answerData"
            label="Correct answer"
            error={errors.answerData?.message ?? undefined}
            hint="The exact text of the correct option."
            required
          >
            {(fieldProps: FormFieldRenderProps) => (
              <input
                {...fieldProps}
                {...register('answerData')}
                className="form-input"
                type="text"
                placeholder="Paris"
              />
            )}
          </FormField>

          <FormField
            id="answerExplanation"
            label="Answer explanation"
            error={errors.answerExplanation?.message ?? undefined}
            hint="Optional explanation for why this answer is correct."
          >
            {(fieldProps: FormFieldRenderProps) => (
              <textarea
                {...fieldProps}
                {...register('answerExplanation')}
                className="form-input"
                rows={3}
                placeholder="Paris has been the capital of France since 508 CE."
              />
            )}
          </FormField>

          <div className="card__actions">
            <button
              className="button button--primary"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Updating…' : 'Update version'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
