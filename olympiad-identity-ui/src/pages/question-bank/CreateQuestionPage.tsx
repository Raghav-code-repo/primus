import { useCallback, useEffect, useMemo, useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useFieldArray } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Minus, Plus } from 'lucide-react'

import { Alert } from '../../components/Alert'
import { AcademicEntitySelect } from '../../components/AcademicEntitySelect'
import { FormField } from '../../components/FormField'
import type { FormFieldRenderProps } from '../../components/FormField'
import { questionApi } from '../../api/questionApi'
import { ApiError } from '../../api/errors'
import { useToast } from '../../hooks/useToast'
import {
  curriculumApi,
  curriculumSubtopicApi,
  curriculumTopicApi,
  gradeApi,
  programApi,
  subjectApi,
  subtopicApi,
  topicApi,
} from '../../api/academicCatalogApi'
import {
  questionSchema,
  questionVersionSchema,
  type QuestionFormValues,
  type QuestionVersionFormValues,
  QUESTION_TYPES,
  DIFFICULTIES,
} from '../../validation/questionSchemas'
import type {
  Program,
  Grade,
  Subject,
  Topic,
  Subtopic,
  CurriculumVersion,
  CurriculumTopic,
  CurriculumSubtopic,
} from '../../types/academicCatalog'

type CreateQuestionFormValues = QuestionFormValues & QuestionVersionFormValues

const STEPS = [
  { key: 'curriculum', label: 'Curriculum' },
  { key: 'question', label: 'Question' },
  { key: 'answer', label: 'Answer' },
  { key: 'preview', label: 'Preview' },
  { key: 'save', label: 'Save' },
] as const

type StepKey = (typeof STEPS)[number]['key']

export function CreateQuestionPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeStep, setActiveStep] = useState<StepKey>('curriculum')

  const [programs, setPrograms] = useState<Program[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [subtopics, setSubtopics] = useState<Subtopic[]>([])
  const [curriculums, setCurriculums] = useState<CurriculumVersion[]>([])
  const [versionTopicMappings, setVersionTopicMappings] = useState<CurriculumTopic[]>([])
  const [topicSubtopicMappings, setTopicSubtopicMappings] = useState<CurriculumSubtopic[]>([])

  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(null)
  const [selectedGradeId, setSelectedGradeId] = useState<number | null>(null)
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null)
  const [selectedCurriculumVersionId, setSelectedCurriculumVersionId] = useState<string | null>(null)
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null)
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<number | null>(null)

  const activeCurriculumTopicMappings = useMemo(() => {
    if (!selectedCurriculumVersionId) return []
    return versionTopicMappings.filter(
      (ct) =>
        ct.curriculumVersionId === selectedCurriculumVersionId,
    )
  }, [versionTopicMappings, selectedCurriculumVersionId])

  const activeCurriculumTopicIds = useMemo(
    () => new Set(activeCurriculumTopicMappings.map((ct) => ct.topicId)),
    [activeCurriculumTopicMappings],
  )

  const filteredTopics = useMemo(
    () =>
      topics.filter(
        (t) =>
          selectedSubjectId != null &&
          t.subjectId === selectedSubjectId &&
          activeCurriculumTopicIds.has(t.id),
      ),
    [topics, selectedSubjectId, activeCurriculumTopicIds],
  )

  const activeCurriculumTopicEntry = useMemo(() => {
    if (!selectedCurriculumVersionId || !selectedTopicId) return null
    return activeCurriculumTopicMappings.find(
      (ct) => ct.topicId === selectedTopicId,
    )
  }, [activeCurriculumTopicMappings, selectedCurriculumVersionId, selectedTopicId])

  const activeCurriculumSubtopicMappings = useMemo(() => {
    if (!activeCurriculumTopicEntry) return []
    return topicSubtopicMappings.filter(
      (cs) =>
        cs.curriculumTopicId === activeCurriculumTopicEntry.id,
    )
  }, [topicSubtopicMappings, activeCurriculumTopicEntry])

  const activeCurriculumSubtopicIds = useMemo(
    () => new Set(activeCurriculumSubtopicMappings.map((cs) => cs.subtopicId)),
    [activeCurriculumSubtopicMappings],
  )

  const filteredSubtopics = useMemo(
    () =>
      subtopics.filter(
        (s) =>
          selectedTopicId != null &&
          s.topicId === selectedTopicId &&
          activeCurriculumSubtopicIds.has(s.id),
      ),
    [subtopics, selectedTopicId, activeCurriculumSubtopicIds],
  )

  const availableCurriculumVersions = useMemo(() => {
    if (!selectedProgramId || !selectedGradeId || !selectedSubjectId) return []
    return curriculums.filter(
      (c) =>
        c.programId === selectedProgramId &&
        c.gradeId === selectedGradeId &&
        c.subjectId === selectedSubjectId &&
        c.status === 'PUBLISHED',
    )
  }, [curriculums, selectedProgramId, selectedGradeId, selectedSubjectId])

  const curriculumVersionById = useMemo(
    () => new Map(availableCurriculumVersions.map((c) => [c.id, c])),
    [availableCurriculumVersions],
  )

  const [resolvedSubtopicId, setResolvedSubtopicId] = useState<string | null>(null)
  const [mappingError, setMappingError] = useState<string | null>(null)

  const resolveCurriculumSubtopicId = useCallback(
    (subtopicId: number): string | null => {
      setMappingError(null)

      if (
        !selectedProgramId ||
        !selectedGradeId ||
        !selectedSubjectId ||
        !selectedCurriculumVersionId ||
        !selectedTopicId ||
        subtopicId == null
      ) {
        return null
      }

      const selectedCurriculum = curriculumVersionById.get(selectedCurriculumVersionId)
      if (!selectedCurriculum) {
        setMappingError(
          'Selected curriculum version is not available. Please choose a different version.',
        )
        return null
      }

      const allMatchingCurriculumTopics = versionTopicMappings.filter(
        (ct) => ct.topicId === selectedTopicId,
      )

      if (allMatchingCurriculumTopics.length === 0) {
        setMappingError(
          'No topic mapping exists under the selected curriculum version for this topic. Add the topic to the curriculum first.',
        )
        return null
      }

      const activeCurriculumTopics = allMatchingCurriculumTopics.filter(
        (ct) => ct.status === 'ACTIVE',
      )

      if (activeCurriculumTopics.length === 0) {
        const hasDraft = allMatchingCurriculumTopics.some(
          (ct) => ct.status === 'DRAFT',
        )
        const hasArchived = allMatchingCurriculumTopics.some(
          (ct) => ct.status === 'ARCHIVED',
        )
        if (hasDraft) {
          setMappingError(
            'A topic mapping exists under the selected curriculum version for this topic but is still DRAFT. Activate the topic mapping in Curriculum Studio first.',
          )
        } else if (hasArchived) {
          setMappingError(
            'A topic mapping exists under the selected curriculum version for this topic but is ARCHIVED.',
          )
        } else {
          setMappingError(
            'No active topic mapping exists for this topic under the selected curriculum version.',
          )
        }
        return null
      }

      const allMatchingCurriculumSubtopics = topicSubtopicMappings.filter(
        (cs) => cs.subtopicId === subtopicId,
      )

      if (allMatchingCurriculumSubtopics.length === 0) {
        setMappingError(
          'No subtopic mapping exists under the active topic mapping for this subtopic. Add the subtopic to the curriculum topic first.',
        )
        return null
      }

      const activeMapping = allMatchingCurriculumSubtopics.find(
        (cs) => cs.status === 'ACTIVE',
      )

      if (!activeMapping) {
        const hasDraft = allMatchingCurriculumSubtopics.some(
          (cs) => cs.status === 'DRAFT',
        )
        const hasArchived = allMatchingCurriculumSubtopics.some(
          (cs) => cs.status === 'ARCHIVED',
        )
        if (hasDraft) {
          setMappingError(
            'A subtopic mapping exists under the active topic mapping for this subtopic but is still DRAFT. Activate the subtopic mapping in Curriculum Studio first.',
          )
        } else if (hasArchived) {
          setMappingError(
            'A subtopic mapping exists under the active topic mapping for this subtopic but is ARCHIVED.',
          )
        } else {
          setMappingError(
            'No active curriculum subtopic mapping exists for this subtopic.',
          )
        }
        return null
      }

      return activeMapping.id
    },
    [
      topicSubtopicMappings,
      versionTopicMappings,
      curriculumVersionById,
      selectedCurriculumVersionId,
      selectedProgramId,
      selectedGradeId,
      selectedSubjectId,
      selectedTopicId,
    ],
  )

  useEffect(() => {
    if (selectedSubtopicId == null) {
      setResolvedSubtopicId(null)
      setMappingError(null)
      return
    }
    const id = resolveCurriculumSubtopicId(selectedSubtopicId)
    setResolvedSubtopicId(id)
  }, [selectedSubtopicId, resolveCurriculumSubtopicId])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!selectedCurriculumVersionId) {
        setVersionTopicMappings([])
        return
      }
      try {
        const mappings = await curriculumTopicApi.listCurriculumTopicsByVersion(
          selectedCurriculumVersionId,
        )
        if (!cancelled) {
          setVersionTopicMappings(mappings)
        }
      } catch (err: any) {
        if (!cancelled) {
          setVersionTopicMappings([])
          toast({
            variant: 'error',
            title: 'Failed to load topics',
            description:
              err instanceof ApiError
                ? err.message
                : 'Could not load curriculum topic mappings.',
          })
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [selectedCurriculumVersionId, curriculumTopicApi, toast])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!activeCurriculumTopicEntry) {
        setTopicSubtopicMappings([])
        return
      }
      try {
        const mappings = await curriculumSubtopicApi.listCurriculumSubtopicsByTopic(
          activeCurriculumTopicEntry.id,
        )
        if (!cancelled) {
          setTopicSubtopicMappings(mappings)
        }
      } catch (err: any) {
        if (!cancelled) {
          setTopicSubtopicMappings([])
          toast({
            variant: 'error',
            title: 'Failed to load subtopics',
            description:
              err instanceof ApiError
                ? err.message
                : 'Could not load curriculum subtopic mappings.',
          })
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [activeCurriculumTopicEntry, curriculumSubtopicApi, toast])

  const loadCatalog = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [p, g, s, t, st, cv] = await Promise.all([
        programApi.listPrograms(),
        gradeApi.listGrades(),
        subjectApi.listSubjects(),
        topicApi.listTopics(),
        subtopicApi.listSubtopics(),
        curriculumApi.listCurriculums(),
      ])
      const deduplicate = <T extends { id: number | string }>(arr: T[]) => {
        const seen = new Set<string | number>()
        return arr.filter((item) => {
          if (seen.has(item.id)) return false
          seen.add(item.id)
          return true
        })
      }
      setPrograms(deduplicate(p))
      setGrades(deduplicate(g))
      setSubjects(deduplicate(s))
      setTopics(deduplicate(t))
      setSubtopics(deduplicate(st))
      setCurriculums(deduplicate(cv))
    } catch (error) {
      setLoadError(
        error instanceof ApiError ? error.message : 'Failed to load catalog data.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadCatalog()
  }, [loadCatalog])

  const combinedSchema = z.object({
    ...questionSchema.shape,
    ...questionVersionSchema.shape,
  })

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateQuestionFormValues>({
    resolver: zodResolver(combinedSchema),
    defaultValues: {
      questionType: 'MCQ',
      curriculumSubtopicIds: [],
      questionText: '',
      difficulty: 'EASY',
      explanation: '',
      options: [],
      answerData: '',
      answerExplanation: '',
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'options',
  })

  const questionType = watch('questionType')
  const questionText = watch('questionText')
  const difficulty = watch('difficulty')
  const options = watch('options')

  const [correctOptionIndex, setCorrectOptionIndex] = useState<number | null>(null)

  const addOption = useCallback(() => {
    append({ optionText: '', displayOrder: fields.length + 1 })
  }, [append, fields.length])

  const isCorrect = (index: number) => correctOptionIndex === index

  const stepIndex = STEPS.findIndex((s) => s.key === activeStep)

  const goToStep = (key: StepKey) => {
    setFormError(null)
    setActiveStep(key)
  }

  const canGoNext = (current: StepKey): boolean => {
    switch (current) {
      case 'curriculum':
        return resolvedSubtopicId != null
      case 'question':
        return !!(
          questionText &&
          difficulty &&
          questionType
        )
      case 'answer':
        return fields.length >= 2 && correctOptionIndex != null
      case 'preview':
        return true
      default:
        return false
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    const curriculumSubtopicId = resolvedSubtopicId
    if (!curriculumSubtopicId) {
      setFormError(
        mappingError ?? 'Please select a valid curriculum subtopic.',
      )
      return
    }

    if (values.options.length < 2) {
      setFormError('Please add at least two options.')
      return
    }

    if (correctOptionIndex == null || correctOptionIndex < 0 || correctOptionIndex >= values.options.length) {
      setFormError('Please select the correct option.')
      return
    }

    const selectedOption = values.options[correctOptionIndex]!
    const answerData = selectedOption.optionText

    const optionsPayload = values.options.map((o, idx) => ({
      optionText: o.optionText,
      displayOrder: o.displayOrder ?? idx + 1,
    }))

    try {
      const created = await questionApi.createQuestion({
        questionType: values.questionType,
        curriculumSubtopicIds: [curriculumSubtopicId],
        questionText: values.questionText,
        difficulty: values.difficulty,
        explanation: values.explanation ?? undefined,
        options: optionsPayload,
        answerData,
        answerExplanation: values.answerExplanation ?? undefined,
        tagIds: [],
      })

      if (created.questionVersionId) {
        navigate(
          `/admin/question-bank/${created.questionId}/versions/${created.questionVersionId}`,
          { replace: true },
        )
      } else {
        navigate(`/admin/question-bank/${created.questionId}`, { replace: true })
      }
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
      setFormError('The question could not be created. Please try again.')
    }
  })

  if (loading) {
    return (
      <div className="page">
        <p className="card__text" role="status">Loading catalog data…</p>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="page">
        <Alert variant="error" title="Could not load catalog data">{loadError}</Alert>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Content Service</p>
          <h1 className="page__title">Create Question</h1>
        </div>
        <div className="card__actions">
          <Link className="button button--ghost" to="/admin/question-bank">
            Cancel
          </Link>
        </div>
      </header>

      {formError ? (
        <Alert variant="error" title="The question could not be created">
          {formError}
        </Alert>
      ) : null}

      <nav className="stepper" aria-label="Question creation steps">
        <ol className="stepper__list">
          {STEPS.map((step, idx) => {
            const isCompleted = idx < stepIndex
            const isCurrent = idx === stepIndex
            return (
              <li key={step.key} className={`stepper__step ${isCompleted ? 'stepper__step--completed' : ''} ${isCurrent ? 'stepper__step--current' : ''}`}>
                <span className="stepper__step-marker">
                  {isCompleted ? (
                    <span className="stepper__step-check">✓</span>
                  ) : isCurrent ? (
                    String(idx + 1)
                  ) : (
                    String(idx + 1)
                  )}
                </span>
                <span className="stepper__step-label">{step.label}</span>
                {idx < STEPS.length - 1 && (
                  <span className="stepper__step-connector">
                    <ChevronRight size={12} strokeWidth={2} />
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      </nav>

      <section className="card" aria-labelledby="create-question-heading">
        <h2 className="card__title" id="create-question-heading">
          {STEPS.find((s) => s.key === activeStep)?.label}
        </h2>

        <form className="form" onSubmit={onSubmit} noValidate>

          {activeStep === 'curriculum' && (
            <>
              <FormField
                id="questionType"
                label="Question type"
                error={errors.questionType?.message ?? undefined}
                hint="The type of question to create."
                required
              >
                {(fieldProps: FormFieldRenderProps) => (
                  <select
                    {...fieldProps}
                    {...register('questionType')}
                    className="form-input"
                    disabled={isSubmitting}
                  >
                    {QUESTION_TYPES.map((qt) => (
                      <option key={qt} value={qt}>
                        {qt}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>

              <div className="curriculum-section">
                <h3 className="curriculum-section__title">
                  Curriculum &amp; Syllabus Mapping
                </h3>
                <p className="curriculum-section__subtitle">
                  Select the complete curriculum path from program down to
                  subtopic.
                </p>
                <div className="curriculum-grid">

              <FormField
                id="program"
                label="Program"
                hint="Select the curriculum program."
                required
              >
                {() => (
                  <AcademicEntitySelect
                    label="Program"
                    id="program-select"
                    options={programs.map((p) => ({
                      label: p.programName,
                      value: p.id,
                    }))}
                    value={selectedProgramId ?? null}
                    onChange={(val) => {
                      const id = typeof val === 'number' ? val : null
                      setSelectedProgramId(id)
                      setSelectedGradeId(null)
                      setSelectedSubjectId(null)
                      setSelectedCurriculumVersionId(null)
                      setSelectedTopicId(null)
                      setSelectedSubtopicId(null)
                    }}
                    disabled={isSubmitting || loading}
                    searchPlaceholder="Search programs…"
                    noResultsMessage="No programs found"
                  />
                )}
              </FormField>

              {selectedProgramId != null && (
                <FormField
                  id="grade"
                  label="Grade"
                  hint="Select the grade."
                  required
                >
                  {() => (
                    <AcademicEntitySelect
                      label="Grade"
                      id="grade-select"
                      options={grades.map((g) => ({
                        label: g.gradeName,
                        value: g.id,
                      }))}
                      value={selectedGradeId ?? null}
                      onChange={(val) => {
                        const id = typeof val === 'number' ? val : null
                        setSelectedGradeId(id)
                        setSelectedSubjectId(null)
                        setSelectedCurriculumVersionId(null)
                        setSelectedTopicId(null)
                        setSelectedSubtopicId(null)
                      }}
                      disabled={isSubmitting || loading || selectedProgramId == null}
                      searchPlaceholder="Search grades…"
                      noResultsMessage="No grades found"
                    />
                  )}
                </FormField>
              )}

              {selectedGradeId != null && (
                <FormField
                  id="subject"
                  label="Subject"
                  hint="Select the subject."
                  required
                >
                  {() => (
                    <AcademicEntitySelect
                      label="Subject"
                      id="subject-select"
                      options={subjects.map((s) => ({
                        label: s.subjectName,
                        value: s.id,
                      }))}
                      value={selectedSubjectId ?? null}
                      onChange={(val) => {
                        const id = typeof val === 'number' ? val : null
                        setSelectedSubjectId(id)
                        setSelectedCurriculumVersionId(null)
                        setSelectedTopicId(null)
                        setSelectedSubtopicId(null)
                      }}
                      disabled={
                        isSubmitting || loading || selectedGradeId == null
                      }
                      searchPlaceholder="Search subjects…"
                      noResultsMessage="No subjects found"
                    />
                  )}
                </FormField>
              )}

              {selectedSubjectId != null && availableCurriculumVersions.length > 0 && (
                <FormField
                  id="curriculumVersion"
                  label="Curriculum Version"
                  hint="Select the published curriculum version."
                  required
                >
                  {() => (
                    <AcademicEntitySelect
                      label="Curriculum Version"
                      id="curriculumVersion-select"
                      options={availableCurriculumVersions.map((cv) => ({
                        label: `${cv.versionName} – Version ${cv.versionNo}`,
                        value: cv.id,
                      }))}
                      value={selectedCurriculumVersionId ?? null}
                      onChange={(val) => {
                        const id =
                          typeof val === 'string' ? val : null
                        setSelectedCurriculumVersionId(id)
                        setSelectedTopicId(null)
                        setSelectedSubtopicId(null)
                      }}
                      disabled={
                        isSubmitting ||
                        loading ||
                        availableCurriculumVersions.length === 0
                      }
                      searchPlaceholder="Search curriculum versions…"
                      noResultsMessage="No published curriculum versions found"
                    />
                  )}
                </FormField>
              )}
              {selectedSubjectId != null && availableCurriculumVersions.length === 0 && (
                <Alert variant="warning" title="No published curriculum versions">
                  No published curriculum versions are available for the
                  selected program, grade and subject. Please activate a
                  curriculum version in Curriculum Studio first.
                </Alert>
              )}

              {selectedCurriculumVersionId != null && (
                <FormField
                  id="topic"
                  label="Topic"
                  hint="Select the topic."
                  required
                >
                  {() => (
                    <AcademicEntitySelect
                      label="Topic"
                      id="topic-select"
                      options={filteredTopics.map((t) => ({
                        label: t.topicName,
                        value: t.id,
                        status: t.status,
                      }))}
                      value={selectedTopicId ?? null}
                      onChange={(val) => {
                        const id = typeof val === 'number' ? val : null
                        setSelectedTopicId(id)
                        setSelectedSubtopicId(null)
                      }}
                      disabled={isSubmitting || loading}
                      searchPlaceholder="Search topics…"
                      noResultsMessage="No topics found for this curriculum version"
                    />
                  )}
                </FormField>
              )}

              {selectedTopicId != null && filteredSubtopics.length > 0 && (
                <FormField
                  id="subtopic"
                  label="Subtopic"
                  hint="Select the subtopic."
                  required
                >
                  {() => (
                    <AcademicEntitySelect
                      label="Subtopic"
                      id="subtopic-select"
                      options={filteredSubtopics.map((s) => ({
                        label: s.subtopicName,
                        value: s.id,
                        status: s.status,
                      }))}
                      value={selectedSubtopicId ?? null}
                      onChange={(val) => {
                        const id = typeof val === 'number' ? val : null
                        setSelectedSubtopicId(id)
                      }}
                      disabled={isSubmitting || loading}
                      searchPlaceholder="Search subtopics…"
                      noResultsMessage="No subtopics found for this topic"
                    />
                  )}
                </FormField>
              )}
            </div>

              {selectedSubtopicId != null && resolvedSubtopicId == null && mappingError != null && (
                <Alert variant="warning" title="No curriculum mapping found">
                  {mappingError}
                </Alert>
              )}

              {selectedCurriculumVersionId != null && (
                <div className="card__readiness">
                  <h3 className="card__readiness-title">Curriculum Readiness</h3>

                  <div className="card__readiness-mapping">
                    <div className="card__readiness-row">
                      <span className="card__readiness-label">Topic</span>
                      <span className="card__readiness-value">
                        {selectedTopicId != null
                          ? filteredTopics.find((t) => t.id === selectedTopicId)
                              ?.topicName ?? '—'
                          : '—'}
                      </span>
                      {selectedTopicId != null && (
                        <span
                          className={`badge--xs badge--${
                            filteredTopics.find((t) => t.id === selectedTopicId)
                              ?.status === 'DRAFT'
                              ? 'warning'
                              : filteredTopics.find(
                                  (t) => t.id === selectedTopicId,
                                )?.status === 'ACTIVE'
                              ? 'success'
                              : 'muted'
                          }`}
                          style={{
                            fontSize: '0.65rem',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {filteredTopics.find(
                            (t) => t.id === selectedTopicId,
                          )?.status ?? '—'}
                        </span>
                      )}
                    </div>
                    <div className="card__readiness-row">
                      <span className="card__readiness-label">Subtopic</span>
                      <span className="card__readiness-value">
                        {selectedSubtopicId != null
                          ? filteredSubtopics.find(
                              (s) => s.id === selectedSubtopicId,
                            )?.subtopicName ?? '—'
                          : '—'}
                      </span>
                      {selectedSubtopicId != null && (
                        <span
                          className={`badge--xs badge--${
                            filteredSubtopics.find(
                              (s) => s.id === selectedSubtopicId,
                            )?.status === 'DRAFT'
                              ? 'warning'
                              : filteredSubtopics.find(
                                  (s) => s.id === selectedSubtopicId,
                                )?.status === 'ACTIVE'
                              ? 'success'
                              : 'muted'
                          }`}
                          style={{
                            fontSize: '0.65rem',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {filteredSubtopics.find(
                            (s) => s.id === selectedSubtopicId,
                          )?.status ?? '—'}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="card__readiness-message">
                    {resolvedSubtopicId != null
                      ? 'Curriculum mapping is Active — ready for question creation.'
                      : mappingError ??
                        (selectedSubtopicId != null
                          ? 'The selected subtopic mapping is not ACTIVE. Activate it in Curriculum Studio before creating questions.'
                          : 'Select a subtopic to verify readiness.')}
                  </p>

                  {mappingError != null && selectedCurriculumVersionId != null && (
                    <button
                      className="button button--ghost button--small"
                      type="button"
                      onClick={() => {
                        navigate('/admin/curriculum-studio', {
                          state: { from: '/admin/question-bank/new' },
                        });
                      }}
                    >
                      Manage Curriculum
                    </button>
                  )}
                </div>
              )}
            </div>
          </>
          )}

          {activeStep === 'question' && (
            <>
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
                hint="Select the difficulty level."
                required
              >
                {(fieldProps: FormFieldRenderProps) => (
                  <select
                    {...fieldProps}
                    {...register('difficulty')}
                    className="form-input"
                  >
                    {DIFFICULTIES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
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
            </>
          )}

          {activeStep === 'answer' && (
            <>
              <h3 className="form-section__title">Options</h3>
              <p className="form-section__hint">
                Add at least two answer options. Select the correct answer below.
              </p>
              {fields.map((field, index) => {
                return (
                  <div key={field.id} className="option-row">
                    <label className="option-label">
                      <input
                        type="radio"
                        name="correct-option"
                        checked={isCorrect(index)}
                        onChange={() => setCorrectOptionIndex(index)}
                        required
                        aria-label={`Mark option ${index + 1} as correct`}
                      />
                      <span>{index + 1}.</span>
                    </label>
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
            </>
          )}

          {activeStep === 'preview' && (
            <>
              <h3 className="form-section__title">Preview</h3>
              <p className="card__text">
                Review your question before saving. Select a subtopic to
                confirm curriculum mapping.
              </p>
              {resolvedSubtopicId ? (
                <dl className="detail-list">
                  <div className="detail-list__row">
                    <dt>Question type</dt>
                    <dd>{questionType}</dd>
                  </div>
                  <div className="detail-list__row">
                    <dt>Difficulty</dt>
                    <dd>{difficulty}</dd>
                  </div>
                  <div className="detail-list__row">
                    <dt>Curriculum subtopic</dt>
                    <dd>
                      {filteredSubtopics.find((s) => s.id === selectedSubtopicId)
                        ?.subtopicName ?? '—'}
                    </dd>
                  </div>
                  <div className="detail-list__row">
                    <dt>Options</dt>
                    <dd>
                      {options.length > 0 ? (
                        <ul className="tag-list">
                          {options.map((o, idx) => (
                            <li key={idx}>
                              {(o.displayOrder ?? idx + 1)}. {o.optionText}
                              {correctOptionIndex === idx ? ' (correct)' : ''}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        '—'
                      )}
                    </dd>
                  </div>
                </dl>
              ) : (
                <Alert variant="warning" title="Curriculum mapping required">
                  Please select a curriculum subtopic on the Curriculum step
                  before saving.
                </Alert>
              )}
            </>
          )}

          <div className="card__actions">
            {activeStep !== 'curriculum' && (
              <button
                type="button"
                className="button button--ghost button--small"
                onClick={() => {
                  const prev = STEPS[Math.max(0, stepIndex - 1)]!
                  goToStep(prev.key)
                }}
                disabled={isSubmitting || loading}
              >
                Previous
              </button>
            )}
            {activeStep === 'save' ? (
              <button
                className="button button--primary"
                type="submit"
                disabled={
                  isSubmitting ||
                  loading ||
                  !resolvedSubtopicId ||
                  correctOptionIndex == null
                }
              >
                {isSubmitting ? 'Creating…' : 'Save as Draft'}
              </button>
            ) : (
              <button
                type="button"
                className="button button--primary button--small"
                onClick={() => {
                  if (!canGoNext(activeStep)) {
                    setFormError('Please complete the current step before continuing.')
                    return
                  }
                  const next = STEPS[Math.min(STEPS.length - 1, stepIndex + 1)]!
                  goToStep(next.key)
                }}
                disabled={isSubmitting || loading || !canGoNext(activeStep)}
              >
                {stepIndex === STEPS.length - 2 ? 'Save' : 'Save and Continue'}
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  )
}
