import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Edit3, Trash2, ArrowUp, ArrowDown, Save, Check } from 'lucide-react'

import { Button } from '../../../components/ui/button'
import { Alert } from '../../../components/Alert'
import { EmptyState } from '../../../components/EmptyState'
import { Spinner } from '../../../components/ui/spinner'
import { useToast } from '../../../hooks/useToast'

import {
  curriculumApi,
  curriculumTopicApi,
  curriculumSubtopicApi,
  topicApi,
  subtopicApi,
  subjectApi,
  programApi,
  gradeApi,
} from '../../../api/academicCatalogApi'
import {
  mapCurriculumTopicFormToRequest,
  mapCurriculumSubtopicFormToRequest,
} from '../../../validation/academicCatalogSchemas'
import type {
  CurriculumVersion,
  CurriculumTopic,
  CurriculumSubtopic,
  Subject,
  Program,
  Grade,
  Topic,
  Subtopic,
} from '../../../types/academicCatalog'

import { CurriculumForm } from '../../../components/academic-catalog/CurriculumForm'

type ViewMode = 'none' | 'curriculum-list' | 'syllabus-builder'

interface SyllabusTopic extends CurriculumTopic {
  topicName?: string
  topicCode?: string
  subtopics: SyllabusSubtopic[]
}

interface SyllabusSubtopic extends CurriculumSubtopic {
  subtopicName?: string
  subtopicCode?: string
}

export function CurriculumStudioPage() {
  const { toast } = useToast()
  const [searchParams] = useSearchParams()
  const viewParam = searchParams.get('view')
  const [viewMode, setViewMode] = useState<ViewMode>(
    viewParam === 'builder' ? 'syllabus-builder' : 'curriculum-list',
  )
  const [curriculums, setCurriculums] = useState<CurriculumVersion[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [subtopics, setSubtopics] = useState<Subtopic[]>([])
  const [selectedCurriculum, setSelectedCurriculum] = useState<CurriculumVersion | null>(null)
  const [syllabusTopics, setSyllabusTopics] = useState<SyllabusTopic[]>([])
  const [masterBankSearch, setMasterBankSearch] = useState('')
  const [loading, setLoading] = useState({
    curriculums: false,
    programs: false,
    grades: false,
    subjects: false,
    topics: false,
    subtopics: false,
    syllabus: false,
  })
  const [error, setError] = useState<string | null>(null)
  const [curriculumFormOpen, setCurriculumFormOpen] = useState(false)
  const [editingCurriculum, setEditingCurriculum] = useState<CurriculumVersion | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadCurriculums = useCallback(async () => {
    setLoading((prev) => ({ ...prev, curriculums: true }))
    setError(null)
    try {
      const data = await curriculumApi.listCurriculums()
      setCurriculums(data)
    } catch (err) {
      const apiError = err as any
      setError(apiError.message ?? 'Failed to load curriculums.')
      toast({ variant: 'error', title: 'Load failed', description: apiError.message ?? 'Could not load curriculums.' })
    } finally {
      setLoading((prev) => ({ ...prev, curriculums: false }))
    }
  }, [toast])

  const loadPrograms = useCallback(async () => {
    setLoading((prev) => ({ ...prev, programs: true }))
    try {
      const data = await programApi.listPrograms()
      setPrograms(data)
    } catch (err) {
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load programs.' })
    } finally {
      setLoading((prev) => ({ ...prev, programs: false }))
    }
  }, [toast])

  const loadGrades = useCallback(async () => {
    setLoading((prev) => ({ ...prev, grades: true }))
    try {
      const data = await gradeApi.listGrades()
      setGrades(data)
    } catch (err) {
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load grades.' })
    } finally {
      setLoading((prev) => ({ ...prev, grades: false }))
    }
  }, [toast])

  const loadSubjects = useCallback(async () => {
    setLoading((prev) => ({ ...prev, subjects: true }))
    try {
      const data = await subjectApi.listSubjects()
      setSubjects(data)
    } catch (err) {
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load subjects.' })
    } finally {
      setLoading((prev) => ({ ...prev, subjects: false }))
    }
  }, [toast])

  const loadTopics = useCallback(async () => {
    setLoading((prev) => ({ ...prev, topics: true }))
    try {
      const data = await topicApi.listTopics()
      setTopics(data)
    } catch (err) {
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load topics.' })
    } finally {
      setLoading((prev) => ({ ...prev, topics: false }))
    }
  }, [toast])

  const loadSubtopics = useCallback(async () => {
    setLoading((prev) => ({ ...prev, subtopics: true }))
    try {
      const data = await subtopicApi.listSubtopics()
      setSubtopics(data)
    } catch (err) {
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load subtopics.' })
    } finally {
      setLoading((prev) => ({ ...prev, subtopics: false }))
    }
  }, [toast])

  const loadSyllabus = useCallback(async (curriculumId: string) => {
    setLoading((prev) => ({ ...prev, syllabus: true }))
    try {
      const curriculumTopics = await curriculumTopicApi.listCurriculumTopicsByVersion(curriculumId)
      const syllabusTopics: SyllabusTopic[] = []

      for (const ct of curriculumTopics) {
        const topic = topics.find((t) => t.id === ct.topicId)
        const curriculumSubtopics = await curriculumSubtopicApi.listCurriculumSubtopicsByTopic(ct.id)
        const syllabusSubtopics: SyllabusSubtopic[] = curriculumSubtopics.map((cs) => ({
          ...cs,
          subtopicName: subtopics.find((s) => s.id === cs.subtopicId)?.subtopicName,
          subtopicCode: subtopics.find((s) => s.id === cs.subtopicId)?.subtopicCode,
        }))

        syllabusTopics.push({
          ...ct,
          topicName: topic?.topicName,
          topicCode: topic?.topicCode,
          subtopics: syllabusSubtopics.sort((a, b) => a.displayOrder - b.displayOrder),
        })
      }

      syllabusTopics.sort((a, b) => a.displayOrder - b.displayOrder)
      setSyllabusTopics(syllabusTopics)
    } catch (err) {
      const apiError = err as any
      setError(apiError.message ?? 'Failed to load syllabus.')
      toast({ variant: 'error', title: 'Load failed', description: apiError.message ?? 'Could not load syllabus.' })
    } finally {
      setLoading((prev) => ({ ...prev, syllabus: false }))
    }
  }, [topics, subtopics, toast])

  const handleDeleteCurriculum = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this curriculum?')) return
    setDeletingId(id)
    try {
      await curriculumApi.deleteCurriculum(id)
      toast({ variant: 'success', title: 'Curriculum deleted' })
      await loadCurriculums()
      if (selectedCurriculum?.id === id) {
        setSelectedCurriculum(null)
        setViewMode('curriculum-list')
      }
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Delete failed', description: apiError.message ?? 'Could not delete curriculum.' })
    } finally {
      setDeletingId(null)
    }
  }

  const handleAddTopicToSyllabus = async (topicId: number) => {
    if (!selectedCurriculum) return
    setSaving(true)
    try {
      const existing = syllabusTopics.find((t) => t.topicId === topicId)
      if (existing) {
        toast({ variant: 'error', title: 'Duplicate', description: 'This topic is already in the syllabus.' })
        return
      }
      const request = mapCurriculumTopicFormToRequest({
        curriculumVersionId: selectedCurriculum.id,
        topicId,
        displayOrder: syllabusTopics.length + 1,
      })
      await curriculumTopicApi.createCurriculumTopic(request)
      toast({ variant: 'success', title: 'Topic added to syllabus' })
      await loadSyllabus(selectedCurriculum.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Add failed', description: apiError.message ?? 'Could not add topic.' })
    } finally {
      setSaving(false)
    }
  }

  const handleRemoveTopicFromSyllabus = async (curriculumTopicId: string) => {
    if (!window.confirm('Remove this topic from the syllabus? This does not delete the master topic.')) return
    setSaving(true)
    try {
      await curriculumTopicApi.deleteCurriculumTopic(curriculumTopicId)
      toast({ variant: 'success', title: 'Topic removed from syllabus' })
      await loadSyllabus(selectedCurriculum!.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Remove failed', description: apiError.message ?? 'Could not remove topic.' })
    } finally {
      setSaving(false)
    }
  }

  const handleAddSubtopicToSyllabus = async (curriculumTopicId: string, subtopicId: number) => {
    setSaving(true)
    try {
      const topicEntry = syllabusTopics.find((t) => t.id === curriculumTopicId)
      const existingSubtopics = topicEntry?.subtopics ?? []
      const request = mapCurriculumSubtopicFormToRequest({
        curriculumTopicId,
        subtopicId,
        displayOrder: existingSubtopics.length + 1,
      })
      await curriculumSubtopicApi.createCurriculumSubtopic(request)
      toast({ variant: 'success', title: 'Subtopic added to syllabus' })
      await loadSyllabus(selectedCurriculum!.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Add failed', description: apiError.message ?? 'Could not add subtopic.' })
    } finally {
      setSaving(false)
    }
  }

  const handleRemoveSubtopicFromSyllabus = async (curriculumSubtopicId: string) => {
    if (!window.confirm('Remove this subtopic from the syllabus? This does not delete the master subtopic.')) return
    setSaving(true)
    try {
      await curriculumSubtopicApi.deleteCurriculumSubtopic(curriculumSubtopicId)
      toast({ variant: 'success', title: 'Subtopic removed from syllabus' })
      await loadSyllabus(selectedCurriculum!.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Remove failed', description: apiError.message ?? 'Could not remove subtopic.' })
    } finally {
      setSaving(false)
    }
  }

  const handleMoveTopicUp = async (curriculumTopicId: string, currentOrder: number) => {
    if (currentOrder <= 1) return
    const topicEntry = syllabusTopics.find((t) => t.id === curriculumTopicId)
    const prevEntry = syllabusTopics.find((t) => t.displayOrder === currentOrder - 1)
    if (!topicEntry || !prevEntry) return

    setSaving(true)
    try {
      await curriculumTopicApi.updateCurriculumTopic(topicEntry.id, {
        curriculumVersionId: topicEntry.curriculumVersionId,
        topicId: topicEntry.topicId,
        displayOrder: currentOrder - 1,
      })
      await curriculumTopicApi.updateCurriculumTopic(prevEntry.id, {
        curriculumVersionId: prevEntry.curriculumVersionId,
        topicId: prevEntry.topicId,
        displayOrder: currentOrder,
      })
      await loadSyllabus(selectedCurriculum!.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Reorder failed', description: apiError.message ?? 'Could not reorder topic.' })
    } finally {
      setSaving(false)
    }
  }

  const handleMoveTopicDown = async (curriculumTopicId: string, currentOrder: number) => {
    const topicEntry = syllabusTopics.find((t) => t.id === curriculumTopicId)
    const nextEntry = syllabusTopics.find((t) => t.displayOrder === currentOrder + 1)
    if (!topicEntry || !nextEntry) return

    setSaving(true)
    try {
      await curriculumTopicApi.updateCurriculumTopic(topicEntry.id, {
        curriculumVersionId: topicEntry.curriculumVersionId,
        topicId: topicEntry.topicId,
        displayOrder: currentOrder + 1,
      })
      await curriculumTopicApi.updateCurriculumTopic(nextEntry.id, {
        curriculumVersionId: nextEntry.curriculumVersionId,
        topicId: nextEntry.topicId,
        displayOrder: currentOrder,
      })
      await loadSyllabus(selectedCurriculum!.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Reorder failed', description: apiError.message ?? 'Could not reorder topic.' })
    } finally {
      setSaving(false)
    }
  }

  const handleMoveSubtopicUp = async (curriculumSubtopicId: string, currentOrder: number, curriculumTopicId: string) => {
    if (currentOrder <= 1) return
    const topicEntry = syllabusTopics.find((t) => t.id === curriculumTopicId)
    const subtopicEntry = topicEntry?.subtopics.find((s) => s.id === curriculumSubtopicId)
    const prevEntry = topicEntry?.subtopics.find((s) => s.displayOrder === currentOrder - 1)
    if (!subtopicEntry || !prevEntry) return

    setSaving(true)
    try {
      await curriculumSubtopicApi.updateCurriculumSubtopic(subtopicEntry.id, {
        curriculumTopicId: subtopicEntry.curriculumTopicId,
        subtopicId: subtopicEntry.subtopicId,
        displayOrder: currentOrder - 1,
      })
      await curriculumSubtopicApi.updateCurriculumSubtopic(prevEntry.id, {
        curriculumTopicId: prevEntry.curriculumTopicId,
        subtopicId: prevEntry.subtopicId,
        displayOrder: currentOrder,
      })
      await loadSyllabus(selectedCurriculum!.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Reorder failed', description: apiError.message ?? 'Could not reorder subtopic.' })
    } finally {
      setSaving(false)
    }
  }

  const handleMoveSubtopicDown = async (curriculumSubtopicId: string, currentOrder: number, curriculumTopicId: string) => {
    const topicEntry = syllabusTopics.find((t) => t.id === curriculumTopicId)
    const subtopicEntry = topicEntry?.subtopics.find((s) => s.id === curriculumSubtopicId)
    const nextEntry = topicEntry?.subtopics.find((s) => s.displayOrder === currentOrder + 1)
    if (!subtopicEntry || !nextEntry) return

    setSaving(true)
    try {
      await curriculumSubtopicApi.updateCurriculumSubtopic(subtopicEntry.id, {
        curriculumTopicId: subtopicEntry.curriculumTopicId,
        subtopicId: subtopicEntry.subtopicId,
        displayOrder: currentOrder + 1,
      })
      await curriculumSubtopicApi.updateCurriculumSubtopic(nextEntry.id, {
        curriculumTopicId: nextEntry.curriculumTopicId,
        subtopicId: nextEntry.subtopicId,
        displayOrder: currentOrder,
      })
      await loadSyllabus(selectedCurriculum!.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Reorder failed', description: apiError.message ?? 'Could not reorder subtopic.' })
    } finally {
      setSaving(false)
    }
  }

  const handlePublishCurriculum = async () => {
    if (!selectedCurriculum) return
    if (!window.confirm('Publish this curriculum? Published curriculums cannot be modified.')) return
    setSaving(true)
    try {
      await curriculumApi.updateCurriculum(selectedCurriculum.id, {
        programId: selectedCurriculum.programId,
        gradeId: selectedCurriculum.gradeId,
        subjectId: selectedCurriculum.subjectId,
        versionNo: selectedCurriculum.versionNo,
        versionName: selectedCurriculum.versionName,
        effectiveFrom: selectedCurriculum.effectiveFrom,
        effectiveTo: selectedCurriculum.effectiveTo ?? undefined,
        status: 'PUBLISHED',
      })
      toast({ variant: 'success', title: 'Curriculum published' })
      await loadCurriculums()
      await loadSyllabus(selectedCurriculum.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Publish failed', description: apiError.message ?? 'Could not publish curriculum.' })
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    loadCurriculums()
    loadPrograms()
    loadGrades()
    loadSubjects()
    loadTopics()
    loadSubtopics()
  }, [loadCurriculums, loadPrograms, loadGrades, loadSubjects, loadTopics, loadSubtopics])

  const availableTopics = selectedCurriculum
    ? topics.filter((t) => t.subjectId === selectedCurriculum.subjectId && t.status === 'ACTIVE')
    : []
  const availableSubtopics = subtopics.filter((s) => s.status === 'ACTIVE')

  if (loading.curriculums || loading.programs || loading.grades || loading.subjects || loading.topics || loading.subtopics) {
    return (
      <div className="page">
        <Spinner label="Loading curriculum studio" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <Alert variant="error" title="Error">{error}</Alert>
      </div>
    )
  }

  return (
    <div className="page curriculum-studio-page">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Academic Catalog</p>
          <h1 className="page__title">Curriculum Studio</h1>
        </div>
      </header>

      {viewMode === 'curriculum-list' && (
        <section className="curriculum-list-section">
          <div className="curriculum-list__toolbar">
            <h2>Curriculums</h2>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingCurriculum(null)
                setCurriculumFormOpen(true)
              }}
            >
              <Plus size={14} strokeWidth={2} /> New Curriculum
            </Button>
          </div>
          <div className="card">
            {curriculums.length === 0 ? (
              <EmptyState
                title="No curriculums found"
                description="Create your first curriculum to get started."
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setEditingCurriculum(null)
                      setCurriculumFormOpen(true)
                    }}
                  >
                    <Plus size={14} strokeWidth={2} /> New Curriculum
                  </Button>
                }
              />
            ) : (
              <ul className="curriculum-list">
                {curriculums.map((curriculum) => {
                  const program = programs.find((p) => p.id === curriculum.programId)
                  const grade = grades.find((g) => g.id === curriculum.gradeId)
                  const subject = subjects.find((s) => s.id === curriculum.subjectId)
                  const isSelected = selectedCurriculum?.id === curriculum.id
                  return (
                    <li
                      key={curriculum.id}
                      className={`curriculum-item${isSelected ? ' curriculum-item--selected' : ''}`}
                      onClick={() => {
                        setSelectedCurriculum(curriculum)
                        setViewMode('syllabus-builder')
                        loadSyllabus(curriculum.id)
                      }}
                      role="button"
                      tabIndex={0}
                    >
                      <div className="curriculum-item__info">
                        <div className="curriculum-item__name">{curriculum.versionName}</div>
                        <div className="curriculum-item__meta">
                          <span>{program?.programName ?? '-'}</span>
                          <span>•</span>
                          <span>{grade?.gradeName ?? '-'}</span>
                          <span>•</span>
                          <span>{subject?.subjectName ?? '-'}</span>
                          <span>•</span>
                          <span>{curriculum.versionNo}</span>
                        </div>
                        <div className={`status-badge ${
                          curriculum.status === 'DRAFT'
                            ? 'status-badge--draft'
                            : curriculum.status === 'PUBLISHED'
                              ? 'status-badge--published'
                              : 'status-badge--archived'
                        }`}>
                          {curriculum.status}
                        </div>
                      </div>
                      <div className="curriculum-item__actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditingCurriculum(curriculum)
                            setCurriculumFormOpen(true)
                          }}
                          disabled={curriculum.status === 'PUBLISHED'}
                          title="Edit curriculum"
                        >
                          <Edit3 size={14} strokeWidth={2} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteCurriculum(curriculum.id)
                          }}
                          disabled={curriculum.status === 'PUBLISHED' || deletingId === curriculum.id}
                          title="Delete curriculum"
                        >
                          <Trash2 size={14} strokeWidth={2} />
                        </Button>
                        {curriculum.status === 'DRAFT' && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              handlePublishCurriculum()
                            }}
                            disabled={saving}
                          >
                            <Check size={14} strokeWidth={2} />
                            Publish
                          </Button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>
      )}

      {viewMode === 'syllabus-builder' && selectedCurriculum && (
        <section className="syllabus-builder-section">
          <div className="syllabus-builder__header">
            <div className="syllabus-builder__breadcrumb">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedCurriculum(null)
                  setViewMode('curriculum-list')
                }}
              >
                ← Back to curriculums
              </Button>
              <span className="syllabus-builder__divider">/</span>
              <span className="syllabus-builder__title">{selectedCurriculum.versionName}</span>
            </div>
            <div className="syllabus-builder__meta">
              <span className="meta-badge">{selectedCurriculum.versionNo}</span>
              <span className={`status-badge ${
                selectedCurriculum.status === 'DRAFT'
                  ? 'status-badge--draft'
                  : selectedCurriculum.status === 'PUBLISHED'
                    ? 'status-badge--published'
                    : 'status-badge--archived'
              }`}>
                {selectedCurriculum.status}
              </span>
              {selectedCurriculum.status === 'DRAFT' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handlePublishCurriculum}
                  disabled={saving}
                >
                  <Check size={14} strokeWidth={2} />
                  Publish
                </Button>
              )}
              {selectedCurriculum.status !== 'PUBLISHED' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditingCurriculum(selectedCurriculum)
                    setCurriculumFormOpen(true)
                  }}
                  disabled={saving}
                >
                  <Save size={14} strokeWidth={2} />
                  Save Draft
                </Button>
              )}
            </div>
          </div>

          <div className="workspace__panels">
            {/* Available Master Bank - Left Panel */}
            <div className="panel panel--master-bank">
              <div className="panel__header">
                <span className="panel__title">Available Master Bank</span>
                <span className="panel__subtitle">
                  {subjects.find((s) => s.id === selectedCurriculum?.subjectId)?.subjectName ?? ''}
                </span>
              </div>
              <div className="panel__body">
                <div className="master-bank__section">
                  <div className="master-bank__search">
                    <input
                      type="text"
                      placeholder="Search topics & subtopics…"
                      value={masterBankSearch}
                      onChange={(e) => setMasterBankSearch(e.target.value)}
                      className="search-input"
                    />
                  </div>
                  <h4 className="section__title">Topics</h4>
                  {availableTopics.length === 0 ? (
                    <EmptyState
                      title="No active topics"
                      description="Create and activate topics in Foundation Setup first."
                    />
                  ) : (
                    <ul className="topic-list">
                      {availableTopics.map((topic) => {
                        const alreadyInSyllabus = syllabusTopics.some((t) => t.topicId === topic.id)
                        const topicSubtopics = subtopics.filter((s) => s.topicId === topic.id && s.status === 'ACTIVE')
                        const topicMatchesSearch = !masterBankSearch ||
                          topic.topicName.toLowerCase().includes(masterBankSearch.toLowerCase()) ||
                          topic.topicCode.toLowerCase().includes(masterBankSearch.toLowerCase())
                        const subtopicMatchesSearch = topicSubtopics.some((s) =>
                          s.subtopicName.toLowerCase().includes(masterBankSearch.toLowerCase()) ||
                          s.subtopicCode.toLowerCase().includes(masterBankSearch.toLowerCase())
                        )
                        if (!topicMatchesSearch && !subtopicMatchesSearch) return null
                        return (
                          <li
                            key={topic.id}
                            className={`topic-item${alreadyInSyllabus ? ' topic-item--in-syllabus' : ''}`}
                          >
                            <div className="topic-item__content">
                              <span className="topic-item__code">{topic.topicCode}</span>
                              <span className="topic-item__name">{topic.topicName}</span>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleAddTopicToSyllabus(topic.id)
                              }}
                              disabled={alreadyInSyllabus || saving}
                              title={alreadyInSyllabus ? 'Already in syllabus' : 'Add to syllabus'}
                            >
                              {alreadyInSyllabus ? 'Added' : <Plus size={14} strokeWidth={2} />}
                            </Button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            {/* Active Syllabus Tree - Right Panel */}
            <div className="panel panel--syllabus-tree">
              <div className="panel__header">
                <span className="panel__title">Active Syllabus Tree</span>
                <span className="panel__subtitle">
                  (Manages DisplayOrder automatically)
                </span>
              </div>
              <div className="panel__body">
                {syllabusTopics.length === 0 ? (
                  <EmptyState
                    title="No topics in syllabus"
                    description="Add topics from the master bank on the left."
                  />
                ) : (
                  <div className="syllabus-tree">
                    {syllabusTopics.map((topicEntry) => (
                      <div
                        key={topicEntry.id}
                        className="syllabus-topic-node"
                      >
                        <div className="syllabus-topic-node__header">
                          <span className="syllabus-topic-node__number">
                            {topicEntry.displayOrder}
                          </span>
                          <span className="syllabus-topic-node__code">{topicEntry.topicCode}</span>
                          <span className="syllabus-topic-node__name">{topicEntry.topicName}</span>
                          <div className="syllabus-topic-node__actions">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleMoveTopicUp(topicEntry.id, topicEntry.displayOrder)}
                              disabled={topicEntry.displayOrder <= 1 || saving}
                              title="Move up"
                            >
                              <ArrowUp size={14} strokeWidth={2} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleMoveTopicDown(topicEntry.id, topicEntry.displayOrder)}
                              disabled={
                                topicEntry.displayOrder >= syllabusTopics.length || saving
                              }
                              title="Move down"
                            >
                              <ArrowDown size={14} strokeWidth={2} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveTopicFromSyllabus(topicEntry.id)}
                              disabled={saving}
                              title="Remove from syllabus"
                            >
                              <Trash2 size={14} strokeWidth={2} />
                            </Button>
                          </div>
                        </div>
                        {topicEntry.subtopics.length > 0 ? (
                          <ul className="subtopic-list">
                            {topicEntry.subtopics.map((subtopicEntry) => (
                              <li
                                key={subtopicEntry.id}
                                className="subtopic-item"
                              >
                                <div className="subtopic-item__content">
                                  <span className="subtopic-item__code">{subtopicEntry.subtopicCode}</span>
                                  <span className="subtopic-item__name">{subtopicEntry.subtopicName}</span>
                                </div>
                                <div className="subtopic-item__actions">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleMoveSubtopicUp(subtopicEntry.id, subtopicEntry.displayOrder, topicEntry.id)}
                                    disabled={subtopicEntry.displayOrder <= 1 || saving}
                                    title="Move up"
                                  >
                                    <ArrowUp size={14} strokeWidth={2} />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleMoveSubtopicDown(subtopicEntry.id, subtopicEntry.displayOrder, topicEntry.id)}
                                    disabled={
                                      subtopicEntry.displayOrder >= topicEntry.subtopics.length || saving
                                    }
                                    title="Move down"
                                  >
                                    <ArrowDown size={14} strokeWidth={2} />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveSubtopicFromSyllabus(subtopicEntry.id)}
                                    disabled={saving}
                                    title="Remove from syllabus"
                                  >
                                    <Trash2 size={14} strokeWidth={2} />
                                  </Button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="empty-subtopics">
                            Drag subtopics here or
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                // Show subtopic selector - handled via available subtopics below
                              }}
                            >
                              <Plus size={14} strokeWidth={2} /> Add
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Available Subtopics for selected topic */}
          {availableSubtopics.length > 0 && (
            <div className="available-subtopics-bar">
              <span className="bar__label">Available Subtopics:</span>
              {availableSubtopics.map((subtopic) => {
                const alreadyInSyllabus = syllabusTopics.some((t) =>
                  t.subtopics.some((s) => s.subtopicId === subtopic.id)
                )
                return (
                  <Button
                    key={subtopic.id}
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      const topicEntry = syllabusTopics.find(
                        (t) => t.topicId === subtopic.topicId
                      )
                      if (topicEntry) {
                        handleAddSubtopicToSyllabus(topicEntry.id, subtopic.id)
                      }
                    }}
                    disabled={alreadyInSyllabus || saving}
                  >
                    {subtopic.subtopicCode} - {subtopic.subtopicName}
                  </Button>
                )
              })}
            </div>
          )}
        </section>
      )}

      {curriculumFormOpen && (
        <CurriculumForm
          open={curriculumFormOpen}
          onClose={() => setCurriculumFormOpen(false)}
          onSave={() => {
            setSelectedCurriculum(null)
            setViewMode('curriculum-list')
            loadCurriculums()
          }}
          programs={programs}
          grades={grades}
          subjects={subjects}
          editing={editingCurriculum}
        />
      )}
    </div>
  )
}
