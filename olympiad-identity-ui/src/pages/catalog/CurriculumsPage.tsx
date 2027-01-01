/**
 * Curriculums Page.
 *
 * Manages curriculum versions with tabs for Foundation Setup, Content Library,
 * Curriculum Studio, Reports, and Academic Catalog.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, Search, RefreshCw } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import { FormField } from '../../components/FormField'
import {
  curriculumApi,
  curriculumTopicApi,
  curriculumSubtopicApi,
  subtopicApi,
  topicApi,
  programApi,
  gradeApi,
  subjectApi,
} from '../../api/academicCatalogApi'
import type {
  CreateCurriculumVersionRequest,
  CurriculumSubtopic,
  CurriculumTopic,
  CurriculumVersion,
  Grade,
  Program,
  Subject,
  Subtopic,
  Topic,
} from '../../types/academicCatalog'

type CurriculumVersionStatus = CurriculumVersion['status']

type Tab = 'syllabus' | 'syllabus-builder'

export function CatalogCurriculumsPage() {
  const { toast } = useToast()
  const [searchParams] = useSearchParams()
  const [curriculums, setCurriculums] = useState<CurriculumVersion[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [activeTab, setActiveTab] = useState<Tab>(
    (searchParams.get('tab') === 'syllabus-builder' ? 'syllabus-builder' : 'syllabus') as Tab,
  )

  // Syllabus Builder drill-down state
  const [selectedCurriculumId, setSelectedCurriculumId] = useState<string | null>(null)
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null)
  const [topics, setTopics] = useState<CurriculumTopic[]>([])
  const [subtopics, setSubtopics] = useState<CurriculumSubtopic[]>([])
  const [masterTopics, setMasterTopics] = useState<Topic[]>([])
  const [masterSubtopics, setMasterSubtopics] = useState<Subtopic[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [topicsLoading, setTopicsLoading] = useState(false)
  const [subtopicsLoading, setSubtopicsLoading] = useState(false)

  // Create/Edit curriculum modal: cascading dropdown search state
  const [programSearch, setProgramSearch] = useState('')
  const [gradeSearch, setGradeSearch] = useState('')
  const [subjectSearch, setSubjectSearch] = useState('')

  // Syllabus modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState<{
    programId: number
    gradeId: number
    subjectId: number
    versionNo: string
    versionName: string
    effectiveFrom: string
    effectiveTo?: string
    status: CurriculumVersionStatus
  }>({
    programId: 0,
    gradeId: 0,
    subjectId: 0,
    versionNo: '',
    versionName: '',
    effectiveFrom: '',
    effectiveTo: '',
    status: 'DRAFT',
  })
  const [saving, setSaving] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState<string | null>(null)

  // Topic modal state
  const [topicModalOpen, setTopicModalOpen] = useState(false)
  const [topicEditingId, setTopicEditingId] = useState<string | null>(null)
  const topicEditing = topicEditingId !== null
  const [topicFormData, setTopicFormData] = useState<{
    curriculumVersionId: string
    topicId: number
    displayOrder: number
    description: string
  }>({
    curriculumVersionId: '',
    topicId: 0,
    displayOrder: 1,
    description: '',
  })
  const [topicSaving, setTopicSaving] = useState(false)

  const [topicConfirmOpen, setTopicConfirmOpen] = useState(false)
  const [topicConfirmTargetId, setTopicConfirmTargetId] = useState<string | null>(null)

  // Subtopic modal state
  const [subtopicModalOpen, setSubtopicModalOpen] = useState(false)
  const [subtopicEditingId, setSubtopicEditingId] = useState<string | null>(null)
  const subtopicEditing = subtopicEditingId !== null
  const [subtopicFormData, setSubtopicFormData] = useState<{
    curriculumTopicId: string
    subtopicId: number
    displayOrder: number
    description: string
  }>({
    curriculumTopicId: '',
    subtopicId: 0,
    displayOrder: 1,
    description: '',
  })
  const [subtopicSaving, setSubtopicSaving] = useState(false)
  const [subtopicConfirmOpen, setSubtopicConfirmOpen] = useState(false)
  const [subtopicConfirmTargetId, setSubtopicConfirmTargetId] = useState<string | null>(null)

  const loadCurriculums = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await curriculumApi.listCurriculums()
      let filtered = data
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        filtered = data.filter(
          (c) =>
            c.versionName.toLowerCase().includes(q) ||
            c.versionNo.toLowerCase().includes(q),
        )
      }
      setCurriculums(filtered)
    } catch (err: any) {
      setError(err?.message || 'Failed to load curriculums.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [searchQuery, toast])

  const loadTopics = useCallback(async (curriculumId: string) => {
    setTopicsLoading(true)
    try {
      // The by-version search is paginated; the API layer loads every page.
      const data = await curriculumTopicApi.listCurriculumTopicsByVersion(curriculumId)
      data.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      setTopics(data)
    } catch (err: any) {
      toast({ variant: 'error', title: 'Load topics failed', description: err?.message || 'Unknown error' })
    } finally {
      setTopicsLoading(false)
    }
  }, [toast])

  const loadSubtopics = useCallback(async (topicId: string) => {
    setSubtopicsLoading(true)
    try {
      const data = await curriculumSubtopicApi.listCurriculumSubtopicsByTopic(topicId)
      data.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      setSubtopics(data)
    } catch (err: any) {
      toast({ variant: 'error', title: 'Load subtopics failed', description: err?.message || 'Unknown error' })
    } finally {
      setSubtopicsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadCurriculums()
  }, [loadCurriculums])

  // Master data is needed to show names (the curriculum mappings only carry
  // the master ids) and to populate the pickers.
  const loadMasterData = useCallback(async () => {
    try {
      const [topicData, subtopicData, programData, gradeData, subjectData] =
        await Promise.all([
          topicApi.listTopics(),
          subtopicApi.listSubtopics(),
          programApi.listPrograms(),
          gradeApi.listGrades(),
          subjectApi.listSubjects(),
        ])
      setMasterTopics(topicData)
      setMasterSubtopics(subtopicData)
      setPrograms(programData)
      setGrades(gradeData)
      setSubjects(subjectData)
    } catch (err: any) {
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Could not load topics.' })
    }
  }, [toast])

  useEffect(() => {
    if (activeTab === 'syllabus-builder') {
      loadMasterData()
    }
  }, [activeTab, loadMasterData])

  const masterTopicById = useMemo(
    () => new Map(masterTopics.map((t) => [t.id, t])),
    [masterTopics],
  )
  const masterSubtopicById = useMemo(
    () => new Map(masterSubtopics.map((s) => [s.id, s])),
    [masterSubtopics],
  )
  const programById = useMemo(() => new Map(programs.map((p) => [p.id, p])), [programs])
  const gradeById = useMemo(() => new Map(grades.map((g) => [g.id, g])), [grades])
  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects])

  // Filtered lists for create/edit dropdowns (case-insensitive name search)
  const filteredPrograms = useMemo(() => {
    const q = programSearch.trim().toLowerCase()
    return programs.filter((p) => p.programName.toLowerCase().includes(q))
  }, [programs, programSearch])

  const filteredGrades = useMemo(() => {
    const q = gradeSearch.trim().toLowerCase()
    return grades.filter((g) => g.gradeName.toLowerCase().includes(q))
  }, [grades, gradeSearch])

  const filteredSubjects = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase()
    return subjects.filter((s) => s.subjectName.toLowerCase().includes(q))
  }, [subjects, subjectSearch])
  const selectedCurriculum = useMemo(
    () => curriculums.find((c) => c.id === selectedCurriculumId) ?? null,
    [curriculums, selectedCurriculumId],
  )
  const selectedCurriculumTopic = useMemo(
    () => topics.find((t) => t.id === selectedTopicId) ?? null,
    [topics, selectedTopicId],
  )
  // Master topics of the curriculum's subject that are not mapped yet.
  const availableMasterTopics = useMemo(() => {
    if (!selectedCurriculum) return []
    const used = new Set(topics.map((t) => t.topicId))
    return masterTopics.filter(
      (t) => t.subjectId === selectedCurriculum.subjectId && !used.has(t.id),
    )
  }, [masterTopics, selectedCurriculum, topics])

  const filteredCurriculums = useMemo(() => {
    const start = (page - 1) * 10
    return curriculums.slice(start, start + 10)
  }, [curriculums, page])

  const totalPages = Math.ceil(curriculums.length / 10) || 1

  const handleCreate = () => {
    setEditing(false)
    setEditingId(null)
    setFormData({
      programId: 0,
      gradeId: 0,
      subjectId: 0,
      versionNo: '',
      versionName: '',
      effectiveFrom: '',
      effectiveTo: '',
      status: 'DRAFT',
    })
    setModalOpen(true)
  }

  // Create/Edit curriculum: cascading dropdown handlers
  const handleProgramChange = useCallback((programId: number) => {
    setFormData((prev) => ({
      ...prev,
      programId,
      gradeId: 0,
      subjectId: 0,
    }))
    setGradeSearch('')
    setSubjectSearch('')
  }, [])

  const handleGradeChange = useCallback((gradeId: number) => {
    setFormData((prev) => ({
      ...prev,
      gradeId,
      subjectId: 0,
    }))
    setSubjectSearch('')
  }, [])

  const handleSubjectChange = useCallback((subjectId: number) => {
    setFormData((prev) => ({ ...prev, subjectId }))
  }, [])

  const handleEdit = (curriculum: CurriculumVersion) => {
    if (curriculum.status === 'PUBLISHED') {
      toast({ variant: 'error', title: 'Edit blocked', description: 'Published curriculums cannot be modified.' })
      return
    }
    setEditing(true)
    setEditingId(curriculum.id)
    setFormData({
      programId: curriculum.programId,
      gradeId: curriculum.gradeId,
      subjectId: curriculum.subjectId,
      versionNo: curriculum.versionNo,
      versionName: curriculum.versionName,
      effectiveFrom: curriculum.effectiveFrom,
      effectiveTo: curriculum.effectiveTo ?? '',
      status: curriculum.status,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const request: CreateCurriculumVersionRequest = {
        ...formData,
        effectiveTo: formData.effectiveTo || undefined,
      }
      if (editing && editingId) {
        await curriculumApi.updateCurriculum(editingId, request)
      } else {
        await curriculumApi.createCurriculum(request)
      }
      setModalOpen(false)
      await loadCurriculums()
      toast({ variant: 'success', title: 'Saved', description: 'Curriculum saved successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Save failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (id: string) => {
    setConfirmTargetId(id)
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    if (!confirmTargetId) return
    try {
      await curriculumApi.deleteCurriculum(confirmTargetId)
      toast({ variant: 'success', title: 'Deleted', description: 'Curriculum deleted successfully.' })
      setConfirmOpen(false)
      setConfirmTargetId(null)
      await loadCurriculums()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      setConfirmOpen(false)
    }
  }

  const handlePublish = async (id: string) => {
    setSaving(true)
    try {
      await curriculumApi.publishCurriculum(id)
      await loadCurriculums()
      toast({ variant: 'success', title: 'Published', description: 'Curriculum published successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Publish failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleActivateTopic = async (id: string) => {
    if (selectedCurriculum?.status === 'PUBLISHED') {
      toast({ variant: 'error', title: 'Activation blocked', description: 'Cannot activate mappings in a PUBLISHED curriculum version.' })
      return
    }
    setSaving(true)
    try {
      await curriculumTopicApi.activateCurriculumTopic(id)
      if (selectedCurriculumId) await loadTopics(selectedCurriculumId)
      toast({ variant: 'success', title: 'Topic mapping activated', description: 'The topic mapping is now ACTIVE.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Activate failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleActivateSubtopic = async (id: string) => {
    if (selectedCurriculum?.status === 'PUBLISHED') {
      toast({ variant: 'error', title: 'Activation blocked', description: 'Cannot activate mappings in a PUBLISHED curriculum version.' })
      return
    }
    setSaving(true)
    try {
      await curriculumSubtopicApi.activateCurriculumSubtopic(id)
      if (selectedTopicId) await loadSubtopics(selectedTopicId)
      toast({ variant: 'success', title: 'Subtopic mapping activated', description: 'The subtopic mapping is now ACTIVE.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Activate failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  // Topic handlers
  const handleSelectCurriculum = (id: string) => {
    setSelectedCurriculumId(id)
    setSelectedTopicId(null)
    setTopics([])
    setSubtopics([])
    loadTopics(id)
  }

  const handleSelectTopic = (id: string) => {
    setSelectedTopicId(id)
    setSubtopics([])
    loadSubtopics(id)
  }

  const handleAddTopic = async (topicId: number) => {
    if (!selectedCurriculumId) return
    const maxOrder = topics.reduce((m, t) => Math.max(m, t.displayOrder || 0), 0)
    try {
      await curriculumTopicApi.createCurriculumTopic({
        curriculumVersionId: selectedCurriculumId,
        topicId,
        displayOrder: maxOrder + 1,
      })
      await loadTopics(selectedCurriculumId)
      toast({ variant: 'success', title: 'Added', description: 'Topic added to curriculum.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Add failed', description: err?.message || 'Unknown error' })
    }
  }

  const handleEditTopic = (topic: CurriculumTopic) => {
    if (selectedCurriculum?.status === 'PUBLISHED') {
      toast({ variant: 'error', title: 'Edit blocked', description: 'Published curriculums cannot be modified.' })
      return
    }
    setTopicEditingId(topic.id)
    setTopicFormData({
      curriculumVersionId: topic.curriculumVersionId,
      topicId: topic.topicId,
      displayOrder: topic.displayOrder,
      description: topic.description ?? '',
    })
    setTopicModalOpen(true)
  }

  const handleSubmitTopic = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!topicFormData.topicId) {
      toast({ variant: 'error', title: 'Validation', description: 'Select a topic.' })
      return
    }
    setTopicSaving(true)
    try {
      const request = {
        curriculumVersionId: topicFormData.curriculumVersionId,
        topicId: topicFormData.topicId,
        displayOrder: topicFormData.displayOrder,
        description: topicFormData.description.trim() || undefined,
      }
      if (topicEditingId) {
        // PUT /api/v1/curriculum-topics/{id}: the id of the curriculum topic mapping.
        await curriculumTopicApi.updateCurriculumTopic(topicEditingId, request)
      } else {
        await curriculumTopicApi.createCurriculumTopic(request)
      }
      setTopicModalOpen(false)
      if (selectedCurriculumId) {
        await loadTopics(selectedCurriculumId)
      }
      toast({ variant: 'success', title: 'Saved', description: 'Topic saved successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Save failed', description: err?.message || 'Unknown error' })
    } finally {
      setTopicSaving(false)
    }
  }

  const handleDeleteTopic = (id: string) => {
    setTopicConfirmTargetId(id)
    setTopicConfirmOpen(true)
  }

  const handleConfirmTopicDelete = async () => {
    if (!topicConfirmTargetId) return
    try {
      await curriculumTopicApi.deleteCurriculumTopic(topicConfirmTargetId)
      setTopicConfirmOpen(false)
      if (selectedTopicId === topicConfirmTargetId) {
        setSelectedTopicId(null)
        setSubtopics([])
      }
      setTopicConfirmTargetId(null)
      if (selectedCurriculumId) {
        await loadTopics(selectedCurriculumId)
      }
      toast({ variant: 'success', title: 'Deleted', description: 'Topic deleted successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      setTopicConfirmOpen(false)
    }
  }

  // Subtopic handlers
  const handleEditSubtopic = (subtopic: CurriculumSubtopic) => {
    if (selectedCurriculum?.status === 'PUBLISHED') {
      toast({ variant: 'error', title: 'Edit blocked', description: 'Published curriculums cannot be modified.' })
      return
    }
    setSubtopicEditingId(subtopic.id)
    setSubtopicFormData({
      curriculumTopicId: subtopic.curriculumTopicId,
      subtopicId: subtopic.subtopicId,
      displayOrder: subtopic.displayOrder,
      description: subtopic.description ?? '',
    })
    setSubtopicModalOpen(true)
  }

  const handleSubmitSubtopic = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subtopicFormData.curriculumTopicId || !subtopicFormData.subtopicId) {
      toast({ variant: 'error', title: 'Validation', description: 'Select a curriculum topic and a subtopic.' })
      return
    }
    setSubtopicSaving(true)
    try {
      const request = {
        curriculumTopicId: subtopicFormData.curriculumTopicId,
        subtopicId: subtopicFormData.subtopicId,
        displayOrder: subtopicFormData.displayOrder,
        description: subtopicFormData.description.trim() || undefined,
      }
      if (subtopicEditingId) {
        // PUT /api/v1/curriculum-subtopics/{id}: the id of the curriculum subtopic mapping.
        await curriculumSubtopicApi.updateCurriculumSubtopic(subtopicEditingId, request)
      } else {
        await curriculumSubtopicApi.createCurriculumSubtopic(request)
      }
      setSubtopicModalOpen(false)
      if (selectedTopicId) {
        await loadSubtopics(selectedTopicId)
      }
      toast({ variant: 'success', title: 'Saved', description: 'Subtopic saved successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Save failed', description: err?.message || 'Unknown error' })
    } finally {
      setSubtopicSaving(false)
    }
  }

  const handleDeleteSubtopic = (id: string) => {
    setSubtopicConfirmTargetId(id)
    setSubtopicConfirmOpen(true)
  }

  const handleConfirmSubtopicDelete = async () => {
    if (!subtopicConfirmTargetId) return
    try {
      await curriculumSubtopicApi.deleteCurriculumSubtopic(subtopicConfirmTargetId)
      setSubtopicConfirmOpen(false)
      setSubtopicConfirmTargetId(null)
      if (selectedTopicId) {
        await loadSubtopics(selectedTopicId)
      }
      toast({ variant: 'success', title: 'Deleted', description: 'Subtopic deleted successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      setSubtopicConfirmOpen(false)
    }
  }

  const statusClass = (status: CurriculumVersionStatus) => {
    switch (status) {
      case 'PUBLISHED': return 'status-badge--published'
      case 'DRAFT': return 'status-badge--draft'
      case 'ARCHIVED': return 'status-badge--archived'
      default: return 'status-badge--draft'
    }
  }

  return (
    <div className="page page--with-header">
      <header className="page__header">
        <div className="page__header-inner">
          <h1 className="page__title">Curriculum Studio</h1>
          <p className="page__subtitle">
            Manage curriculum versions and build syllabi with topics and subtopics.
          </p>
        </div>
        <div className="page__actions">
          <div className="catalog-tabs">
            <Button
              variant={activeTab === 'syllabus' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('syllabus')}
            >
              Syllabus
            </Button>
            <Button
              variant={activeTab === 'syllabus-builder' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('syllabus-builder')}
            >
              Syllabus Builder
            </Button>
          </div>
          {activeTab === 'syllabus' && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleCreate}
              disabled={loading || saving}
            >
              {saving ? <RefreshCw size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}{' '}
              Add Curriculum
            </Button>
          )}
        </div>
      </header>

      <div className="page__body">
        <div className="page-content">
          {activeTab === 'syllabus' && (
            <>
              <div className="catalog-toolbar">
                <div className="catalog-search">
                  <Search size={16} strokeWidth={2} aria-hidden="true" />
                  <input
                    type="text"
                    placeholder="Search by name or version…"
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
                    Page {page} of {totalPages} &middot; {curriculums.length} curriculums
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

              {!loading && !error && curriculums.length === 0 && (
                <div className="page page--centered" style={{ padding: '4rem 0' }}>
                  <div className="empty-state">
                    <span className="empty-state__icon">
                      <Trash2 size={48} strokeWidth={2} />
                    </span>
                    <h3 className="empty-state__title">No curriculums found</h3>
                    <p className="empty-state__description">
                      {searchQuery.trim()
                        ? 'No curriculums match your search.'
                        : 'Get started by creating your first curriculum.'}
                    </p>
                    {!searchQuery.trim() && (
                      <Button variant="primary" size="sm" onClick={handleCreate}>
                        <Plus size={16} strokeWidth={2} /> Add Curriculum
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {!loading && !error && curriculums.length > 0 && (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Version No</th>
                        <th>Version Name</th>
                        <th>Program</th>
                        <th>Grade</th>
                        <th>Subject</th>
                        <th>Effective From</th>
                        <th>Status</th>
                        <th className="table-actions">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCurriculums.map((c) => (
                        <tr key={c.id}>
                          <td>{c.versionNo}</td>
                          <td>{c.versionName}</td>
                          <td>
                            {programById.get(c.programId)?.programName ?? `Program #${c.programId}`}
                          </td>
                          <td>
                            {gradeById.get(c.gradeId)?.gradeName ?? `Grade #${c.gradeId}`}
                          </td>
                          <td>
                            {subjectById.get(c.subjectId)?.subjectName ?? `Subject #${c.subjectId}`}
                          </td>
                          <td>{c.effectiveFrom}</td>
                          <td>
                            <span className={`status-badge ${statusClass(c.status)}`}>
                              {c.status}
                            </span>
                          </td>
                          <td className="table-actions">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(c)}
                              disabled={c.status === 'PUBLISHED'}
                              title={c.status === 'PUBLISHED' ? 'Published curriculums cannot be modified' : 'Edit'}
                            >
                              <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                            </Button>
                            {c.status === 'DRAFT' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void handlePublish(c.id)}
                                disabled={saving}
                                title="Publish curriculum"
                              >
                                Publish
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(c.id)}
                              disabled={c.status === 'PUBLISHED'}
                              title={c.status === 'PUBLISHED' ? 'Published curriculums cannot be deleted' : 'Delete'}
                            >
                              <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {activeTab === 'syllabus-builder' && (
            <div className="syllabus-builder-tab">
              <div className="catalog-toolbar">
                <div className="catalog-search">
                  <Search size={16} strokeWidth={2} aria-hidden="true" />
                  <input
                    type="text"
                    placeholder="Search curriculum versions…"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setPage(1)
                    }}
                    className="form-control"
                  />
                </div>
              </div>

              <div className="page__body-inner">
                <div className="syllabus-builder-grid">
                  <div className="syllabus-builder-panel">
                    <h3 className="panel-title">Curriculum Versions</h3>
                    <div className="panel-list">
                      {curriculums
                        .filter((c) =>
                          searchQuery.trim()
                            ? c.versionName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              c.versionNo.toLowerCase().includes(searchQuery.toLowerCase())
                          : true,
                      )
                      .slice(0, 10)
                      .map((c) => (
                        <div
                          key={c.id}
                          className={`panel-item ${selectedCurriculumId === c.id ? 'panel-item--selected' : ''} ${c.status === 'PUBLISHED' ? 'panel-item--published' : ''}`}
                          onClick={() => handleSelectCurriculum(c.id)}
                        >
                          <div className="panel-item-info">
                            <div className="panel-item-name">{c.versionName}</div>
                            <div className="panel-item-version">{c.versionNo}</div>
                          </div>
                        </div>
                      ))}
                      {curriculums.length === 0 && (
                        <div className="panel-empty">
                          No curriculum versions. Create one in the Syllabus tab.
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="syllabus-builder-panel">
                    <h3 className="panel-title">Curriculum Topics</h3>
                    {selectedCurriculumId && (
                      <div className="panel-add">
                        <select
                          className="form-control form-control--select"
                          value=""
                          onChange={(e) => {
                            const val = Number(e.target.value)
                            if (val) void handleAddTopic(val)
                          }}
                        >
                          <option value="">Add topic…</option>
                          {availableMasterTopics.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.topicName} ({t.topicCode})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div className="panel-list">
                      {!selectedCurriculumId ? (
                        <div className="panel-empty">
                          Select a curriculum version to manage topics.
                        </div>
                      ) : topicsLoading ? (
                        <div className="panel-empty">
                          <Spinner size="sm" />
                          Loading topics…
                        </div>
                      ) : topics.length === 0 ? (
                        <div className="panel-empty">
                          No topics found for this curriculum.
                        </div>
                      ) : (
                        <div className="panel-list-items">
                          {topics.map((topic) => (
                            <div
                              key={topic.id}
                              className={`panel-item ${selectedTopicId === topic.id ? 'panel-item--selected' : ''}`}
                              onClick={() => handleSelectTopic(topic.id)}
                            >
                              <div className="panel-item-info">
                                  <div className="panel-item-name">
                                    {masterTopicById.get(topic.topicId)?.topicName ?? 'Unknown topic'}
                                  </div>
                                  <div className="panel-item-version">
                                    #{topic.displayOrder}
                                    {masterTopicById.get(topic.topicId)?.topicCode
                                      ? ` · ${masterTopicById.get(topic.topicId)?.topicCode}`
                                      : ''}
                                    {topic.status ? ` · ${topic.status}` : ''}
                                  </div>
                              </div>
                              <div className="panel-item-actions">
                                {selectedCurriculum?.status !== 'PUBLISHED' && topic.status !== 'ACTIVE' && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      void handleActivateTopic(topic.id)
                                    }}
                                    disabled={saving}
                                    title="Activate topic mapping"
                                  >
                                    Activate
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleEditTopic(topic)
                                  }}
                                  title="Edit topic"
                                >
                                  <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleDeleteTopic(topic.id)
                                  }}
                                  title="Delete topic"
                                >
                                  <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="syllabus-builder-panel">
                    <h3 className="panel-title">Curriculum Subtopics</h3>
                    {selectedTopicId && (
                      <div className="panel-add">
                        <select
                          className="form-control form-control--select"
                          defaultValue=""
                          onChange={async (e) => {
                            const val = e.target.value
                            if (!val) return
                            const maxOrder = subtopics.reduce((m, s) => Math.max(m, s.displayOrder || 0), 0)
                            try {
                              await curriculumSubtopicApi.createCurriculumSubtopic({
                                curriculumTopicId: selectedTopicId,
                                subtopicId: Number(val),
                                displayOrder: maxOrder + 1,
                                description: '',
                              })
                              await loadSubtopics(selectedTopicId)
                              toast({ variant: 'success', title: 'Added', description: 'Subtopic added.' })
                            } catch (err: any) {
                              toast({ variant: 'error', title: 'Add failed', description: err?.message || 'Unknown error' })
                            }
                            e.target.value = ''
                          }}
                        >
                          <option value="">Add subtopic…</option>
                          {masterSubtopics
                            .filter(
                              (ms) =>
                                selectedCurriculumTopic !== null &&
                                ms.topicId === selectedCurriculumTopic.topicId &&
                                !subtopics.some((s) => s.subtopicId === ms.id),
                            )
                            .map((ms) => (
                              <option key={ms.id} value={ms.id}>
                                {ms.subtopicName} ({ms.subtopicCode})
                              </option>
                            ))}
                        </select>
                      </div>
                    )}
                    <div className="panel-list">
                      {!selectedTopicId ? (
                        <div className="panel-empty">
                          Select a topic to manage subtopics.
                        </div>
                      ) : subtopicsLoading ? (
                        <div className="panel-empty">
                          <Spinner size="sm" />
                          Loading subtopics…
                        </div>
                      ) : subtopics.length === 0 ? (
                        <div className="panel-empty">
                          No subtopics found for this topic.
                        </div>
                      ) : (
                        <div className="panel-list-items">
                          {subtopics.map((subtopic) => (
                            <div
                              key={subtopic.id}
                              className="panel-item"
                            >
                              <div className="panel-item-info">
                                  <div className="panel-item-name">
                                    {masterSubtopicById.get(subtopic.subtopicId)?.subtopicName ??
                                      'Unknown subtopic'}
                                  </div>
                                <div className="panel-item-version">
                                  #{subtopic.displayOrder}
                                  {masterSubtopicById.get(subtopic.subtopicId)?.subtopicCode
                                    ? ` · ${masterSubtopicById.get(subtopic.subtopicId)?.subtopicCode}`
                                    : ''}
                                  {subtopic.status ? ` · ${subtopic.status}` : ''}
                                </div>
                              </div>
                              <div className="panel-item-actions">
                                {selectedCurriculum?.status !== 'PUBLISHED' && subtopic.status !== 'ACTIVE' && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      void handleActivateSubtopic(subtopic.id)
                                    }}
                                    disabled={saving}
                                    title="Activate subtopic mapping"
                                  >
                                    Activate
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleEditSubtopic(subtopic)
                                  }}
                                  title="Edit subtopic"
                                >
                                  <Edit2 size={14} strokeWidth={2} aria-hidden="true" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleDeleteSubtopic(subtopic.id)
                                  }}
                                  title="Delete subtopic"
                                >
                                  <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
      </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Curriculum' : 'Create Curriculum'}
        subtitle={editing ? 'Modify an existing curriculum' : 'Add a new curriculum version'}
      >
        <form onSubmit={handleSubmit} className="modal-form">
          <FormField
            id="programId"
            label="Program Name"
            required
            hint="Select the program this curriculum belongs to"
          >
            {({ id }) => (
              <>
                <input
                  id={`${id}-search`}
                  type="text"
                  className="form-control"
                  placeholder="Search programs…"
                  value={programSearch}
                  onChange={(e) => setProgramSearch(e.target.value)}
                  disabled={saving || loading}
                />
                <select
                  id={id}
                  className="form-control form-control--select mt-2"
                  value={formData.programId}
                  onChange={(e) => {
                    const val = Number(e.target.value)
                    handleProgramChange(val || 0)
                  }}
                  disabled={saving || loading}
                >
                  <option value="">Select a program…</option>
                  {filteredPrograms.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.programName}
                    </option>
                  ))}
                </select>
              </>
            )}
          </FormField>
          <FormField
            id="gradeId"
            label="Grade"
            required
            hint="Select the grade this curriculum belongs to"
          >
            {({ id }) => (
              <>
                <input
                  id={`${id}-search`}
                  type="text"
                  className="form-control"
                  placeholder="Search grades…"
                  value={gradeSearch}
                  onChange={(e) => setGradeSearch(e.target.value)}
                  disabled={saving || loading || formData.programId === 0}
                />
                <select
                  id={id}
                  className="form-control form-control--select mt-2"
                  value={formData.gradeId}
                  onChange={(e) => {
                    const val = Number(e.target.value)
                    handleGradeChange(val || 0)
                  }}
                  disabled={saving || loading || formData.programId === 0}
                >
                  <option value="">Select a grade…</option>
                  {filteredGrades.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.gradeName}
                    </option>
                  ))}
                </select>
              </>
            )}
          </FormField>
          <FormField
            id="subjectId"
            label="Subject"
            required
            hint="Select the subject this curriculum belongs to"
          >
            {({ id }) => (
              <>
                <input
                  id={`${id}-search`}
                  type="text"
                  className="form-control"
                  placeholder="Search subjects…"
                  value={subjectSearch}
                  onChange={(e) => setSubjectSearch(e.target.value)}
                  disabled={saving || loading || formData.gradeId === 0}
                />
                <select
                  id={id}
                  className="form-control form-control--select mt-2"
                  value={formData.subjectId}
                  onChange={(e) => {
                    const val = Number(e.target.value)
                    handleSubjectChange(val || 0)
                  }}
                  disabled={saving || loading || formData.gradeId === 0}
                >
                  <option value="">Select a subject…</option>
                  {filteredSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subjectName}
                    </option>
                  ))}
                </select>
              </>
            )}
          </FormField>
          <FormField
            id="versionNo"
            label="Version Number"
            required
            hint="Version identifier, e.g. 1.0, 2.1"
          >
            {({ id }) => (
              <input
                id={id}
                type="text"
                className="form-control"
                value={formData.versionNo}
                onChange={(e) => setFormData({ ...formData, versionNo: e.target.value })}
              />
            )}
          </FormField>
          <FormField
            id="versionName"
            label="Version Name"
            required
            hint="Display name for this version"
          >
            {({ id }) => (
              <input
                id={id}
                type="text"
                className="form-control"
                value={formData.versionName}
                onChange={(e) => setFormData({ ...formData, versionName: e.target.value })}
              />
            )}
          </FormField>
          <FormField
            id="effectiveFrom"
            label="Effective From"
            required
            hint="Start date for this version"
          >
            {({ id }) => (
              <input
                id={id}
                type="date"
                className="form-control"
                value={formData.effectiveFrom}
                onChange={(e) => setFormData({ ...formData, effectiveFrom: e.target.value })}
              />
            )}
          </FormField>
          <FormField
            id="effectiveTo"
            label="Effective To"
            hint="Optional end date"
          >
            {({ id }) => (
              <input
                id={id}
                type="date"
                className="form-control"
                value={formData.effectiveTo}
                onChange={(e) => setFormData({ ...formData, effectiveTo: e.target.value })}
              />
            )}
          </FormField>
          <FormField
            id="status"
            label="Status"
            required
          >
            {({ id }) => (
              <select id={id} className="form-control form-control--select" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as CurriculumVersionStatus })}>
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="ARCHIVED">Archived</option>
              </select>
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
        title="Delete Curriculum"
        subtitle="This action cannot be undone."
      >
        <div className="modal-form__actions">
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleConfirm} disabled={saving}>
            Delete
          </Button>
        </div>
      </Modal>

      {/* Topic Modal */}
      <Modal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title={topicEditing ? 'Edit Curriculum Topic' : 'Add Curriculum Topic'}
        subtitle={topicEditing ? 'Modify an existing curriculum topic' : 'Map a topic to this curriculum'}
      >
        <form onSubmit={handleSubmitTopic} className="modal-form">
          <FormField id="topicId" label="Topic" required hint="Topics of the curriculum's subject">
            {({ id }) => (
              <select
                id={id}
                className="form-control form-control--select"
                value={topicFormData.topicId || ''}
                disabled={topicEditing}
                onChange={(e) => setTopicFormData({ ...topicFormData, topicId: Number(e.target.value) || 0 })}
              >
                <option value="">Select a topic</option>
                {masterTopics
                  .filter((t) => !selectedCurriculum || t.subjectId === selectedCurriculum.subjectId)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.topicName} ({t.topicCode})
                    </option>
                  ))}
              </select>
            )}
          </FormField>
          <FormField id="topicDisplayOrder" label="Display Order" required hint="Order within the curriculum">
            {({ id }) => (
              <input
                id={id}
                type="number"
                min={1}
                className="form-control"
                value={topicFormData.displayOrder}
                onChange={(e) =>
                  setTopicFormData({ ...topicFormData, displayOrder: parseInt(e.target.value, 10) || 1 })
                }
              />
            )}
          </FormField>
          <FormField
            id="description"
            label="Description"
            hint="Optional description"
          >
            {({ id }) => (
              <textarea
                id={id}
                className="form-control"
                rows={3}
                value={topicFormData.description}
                onChange={(e) => setTopicFormData({ ...topicFormData, description: e.target.value })}
              />
            )}
          </FormField>
          <div className="modal-form__actions">
            <Button variant="ghost" size="sm" onClick={() => setTopicModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={topicSaving}>
              {topicSaving ? <RefreshCw size={16} strokeWidth={2} /> : <SaveIcon size={16} strokeWidth={2} />}{' '}
              {topicEditing ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={topicConfirmOpen}
        onClose={() => setTopicConfirmOpen(false)}
        title="Delete Topic"
        subtitle="This action cannot be undone."
      >
        <div className="modal-form__actions">
          <Button variant="ghost" size="sm" onClick={() => setTopicConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleConfirmTopicDelete} disabled={topicSaving}>
            Delete Topic
          </Button>
        </div>
      </Modal>

      {/* Subtopic Modal */}
      <Modal
        open={subtopicModalOpen}
        onClose={() => setSubtopicModalOpen(false)}
        title={subtopicEditing ? 'Edit Subtopic' : 'Create Subtopic'}
        subtitle={subtopicEditing ? 'Modify an existing subtopic' : 'Add a new subtopic'}
      >
        <form onSubmit={handleSubmitSubtopic} className="modal-form">
          <FormField
            id="curriculumTopicId"
            label="Curriculum Topic"
            required
            hint="Select the curriculum topic this subtopic belongs to"
          >
            {({ id }) => (
              <select id={id} className="form-control form-control--select" value={subtopicFormData.curriculumTopicId} onChange={(e) => setSubtopicFormData({ ...subtopicFormData, curriculumTopicId: e.target.value })}>
                <option value="">Select a curriculum topic</option>
                {topics.map((topic) => {
                  const master = masterTopicById.get(topic.topicId)
                  return (
                    <option key={topic.id} value={topic.id}>
                      {master ? `${master.topicName} (${master.topicCode})` : `Topic #${topic.topicId}`}
                    </option>
                  )
                })}
              </select>
            )}
          </FormField>
          <FormField id="subtopicId" label="Subtopic" required hint="Subtopics of the selected topic">
            {({ id }) => (
              <select
                id={id}
                className="form-control form-control--select"
                value={subtopicFormData.subtopicId || ''}
                disabled={subtopicEditing}
                onChange={(e) =>
                  setSubtopicFormData({ ...subtopicFormData, subtopicId: Number(e.target.value) || 0 })
                }
              >
                <option value="">Select a subtopic</option>
                {masterSubtopics
                  .filter((ms) => {
                    const ct = topics.find((t) => t.id === subtopicFormData.curriculumTopicId)
                    return !ct || ms.topicId === ct.topicId
                  })
                  .map((ms) => (
                    <option key={ms.id} value={ms.id}>
                      {ms.subtopicName} ({ms.subtopicCode})
                    </option>
                  ))}
              </select>
            )}
          </FormField>
          <FormField
            id="displayOrder"
            label="Display Order"
            required
            hint="Display order within the topic"
          >
            {({ id }) => (
              <input
                id={id}
                type="number"
                className="form-control"
                value={subtopicFormData.displayOrder}
                onChange={(e) => setSubtopicFormData({ ...subtopicFormData, displayOrder: parseInt(e.target.value) || 1 })}
              />
            )}
          </FormField>
          <FormField
            id="description"
            label="Description"
            hint="Optional description"
          >
            {({ id }) => (
              <textarea
                id={id}
                className="form-control"
                rows={3}
                value={subtopicFormData.description}
                onChange={(e) => setSubtopicFormData({ ...subtopicFormData, description: e.target.value })}
              />
            )}
          </FormField>
          <div className="modal-form__actions">
            <Button variant="ghost" size="sm" onClick={() => setSubtopicModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={subtopicSaving}>
              {subtopicSaving ? <RefreshCw size={16} strokeWidth={2} /> : <SaveIcon size={16} strokeWidth={2} />}{' '}
              {subtopicEditing ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={subtopicConfirmOpen}
        onClose={() => setSubtopicConfirmOpen(false)}
        title="Delete Subtopic"
        subtitle="This action cannot be undone."
      >
        <div className="modal-form__actions">
          <Button variant="ghost" size="sm" onClick={() => setSubtopicConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={handleConfirmSubtopicDelete} disabled={subtopicSaving}>
            Delete Subtopic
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
