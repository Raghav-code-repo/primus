import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Save,
  Check,
  Trash2,
  Search,
  RefreshCw,
} from 'lucide-react'

import { Button } from '../../../components/ui/button'
import { Card } from '../../../components/ui/card'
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
  programApi,
  gradeApi,
  subjectApi,
} from '../../../api/academicCatalogApi'
import { CurriculumForm } from '../../../components/academic-catalog/CurriculumForm'
import type {
  CurriculumVersion,
  CurriculumTopic,
  CurriculumSubtopic,
  CurriculumTopicRequest,
  CurriculumSubtopicRequest,
  Subject,
  Program,
  Grade,
  Topic,
  Subtopic,
} from '../../../types/academicCatalog'

type ViewMode = 'picker' | 'builder'

interface SyllabusTopic extends CurriculumTopic {
  topicName?: string
  topicCode?: string
  subtopics: SyllabusSubtopic[]
}

interface SyllabusSubtopic extends CurriculumSubtopic {
  subtopicName?: string
  subtopicCode?: string
}

function nextDisplayOrder(items: { displayOrder: number }[]): number {
  if (items.length === 0) return 1
  return Math.max(...items.map((i) => i.displayOrder ?? 0)) + 1
}

function move<T>(items: T[], from: number, to: number): T[] {
  const result = [...items]
  const removed = result.splice(from, 1)[0]
  result.splice(to, 0, removed as T)
  return result
}

export function CurriculumStudioPage() {
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlCurriculumId = searchParams.get('curriculumId')

  const [programs, setPrograms] = useState<Program[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [curriculums, setCurriculums] = useState<CurriculumVersion[]>([])

  const [viewMode, setViewMode] = useState<ViewMode>(
    urlCurriculumId ? 'builder' : 'picker',
  )
  const [selectedCurriculum, setSelectedCurriculum] = useState<CurriculumVersion | null>(null)

  const [masterTopics, setMasterTopics] = useState<Topic[]>([])
  const [masterSubtopics, setMasterSubtopics] = useState<Subtopic[]>([])
  const [syllabusTopics, setSyllabusTopics] = useState<SyllabusTopic[]>([])
  const [masterBankSearch, setMasterBankSearch] = useState('')

  const [loading, setLoading] = useState({
    reference: false,
    curriculums: false,
    syllabus: false,
    masterBank: false,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [curriculumFormOpen, setCurriculumFormOpen] = useState(false)
  const [editingCurriculum, setEditingCurriculum] = useState<CurriculumVersion | null>(null)

  const [subtopicPickerTopicId, setSubtopicPickerTopicId] = useState<string | null>(null)
  const [subtopicPickerSubtopicId, setSubtopicPickerSubtopicId] = useState<number | null>(null)

  const syllabusRequestId = useRef(0)

  const loadReferenceData = useCallback(async () => {
    setLoading((prev) => ({ ...prev, reference: true }))
    setError(null)
    try {
      const [programsData, gradesData, subjectsData, curriculumsData] = await Promise.all([
        programApi.listPrograms(),
        gradeApi.listGrades(),
        subjectApi.listSubjects(),
        curriculumApi.listCurriculums(),
      ])
      setPrograms(programsData)
      setGrades(gradesData)
      setSubjects(subjectsData)
      setCurriculums(curriculumsData)
    } catch (err) {
      const apiError = err as any
      setError(apiError.message ?? 'Failed to load reference data.')
      toast({ variant: 'error', title: 'Load failed', description: apiError.message ?? 'Could not load reference data.' })
    } finally {
      setLoading((prev) => ({ ...prev, reference: false }))
    }
  }, [toast])

  const loadCurriculumDetail = useCallback(async (id: string): Promise<CurriculumVersion | null> => {
    try {
      return await curriculumApi.getCurriculum(id)
    } catch {
      return null
    }
  }, [])

  const loadSyllabus = useCallback(async (curriculumId: string) => {
    const requestId = ++syllabusRequestId.current
    setLoading((prev) => ({ ...prev, syllabus: true }))
    setError(null)
    try {
      const curriculum = await loadCurriculumDetail(curriculumId)
      if (requestId !== syllabusRequestId.current) return
      if (!curriculum) {
        throw new Error('Curriculum not found.')
      }
      setSelectedCurriculum(curriculum)

      const subjectId = curriculum.subjectId

      const [curriculumTopics, masterTopicsData] = await Promise.all([
        curriculumTopicApi.listCurriculumTopicsByVersion(curriculumId),
        topicApi.listTopics(subjectId, 'ACTIVE'),
      ])
      if (requestId !== syllabusRequestId.current) return

      setMasterTopics(masterTopicsData)

      const topicIds = masterTopicsData.map((t) => t.id)
      const subtopicResults = await Promise.all(
        topicIds.map((topicId) => subtopicApi.listSubtopics(topicId, 'ACTIVE')),
      )
      if (requestId !== syllabusRequestId.current) return

      const flatSubtopics = subtopicResults.flat()
      setMasterSubtopics(flatSubtopics)

      const subtopicById = new Map(flatSubtopics.map((s) => [s.id, s]))
      const topicById = new Map(masterTopicsData.map((t) => [t.id, t]))

      const enrichedTopics: SyllabusTopic[] = await Promise.all(
        curriculumTopics.map(async (ct) => {
          const topic = topicById.get(ct.topicId)
          const curriculumSubtopics = await curriculumSubtopicApi.listCurriculumSubtopicsByTopic(ct.id)
          const subtopics: SyllabusSubtopic[] = curriculumSubtopics
            .map((cs) => {
              const subtopic = subtopicById.get(cs.subtopicId)
              return {
                ...cs,
                subtopicName: subtopic?.subtopicName,
                subtopicCode: subtopic?.subtopicCode,
              }
            })
            .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
          return {
            ...ct,
            topicName: topic?.topicName,
            topicCode: topic?.topicCode,
            subtopics,
          }
        }),
      )

      if (requestId !== syllabusRequestId.current) return
      enrichedTopics.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      setSyllabusTopics(enrichedTopics)
    } catch (err) {
      if (requestId !== syllabusRequestId.current) return
      const apiError = err as any
      setError(apiError.message ?? 'Failed to load syllabus.')
      toast({ variant: 'error', title: 'Load failed', description: apiError.message ?? 'Could not load syllabus.' })
    } finally {
      if (requestId === syllabusRequestId.current) {
        setLoading((prev) => ({ ...prev, syllabus: false }))
      }
    }
  }, [loadCurriculumDetail, toast])

  useEffect(() => {
    loadReferenceData()
  }, [loadReferenceData])

  useEffect(() => {
    if (viewMode === 'builder' && urlCurriculumId) {
      setSelectedCurriculum(null)
      loadSyllabus(urlCurriculumId)
    } else if (viewMode === 'builder' && !urlCurriculumId) {
      setViewMode('picker')
    }
  }, [viewMode, urlCurriculumId, loadSyllabus])

  const selectCurriculum = useCallback(
    async (curriculum: CurriculumVersion) => {
      setViewMode('builder')
      await setSearchParams({ curriculumId: curriculum.id }, { replace: true })
    },
    [setSearchParams],
  )

  const createCurriculum = useCallback(() => {
    setEditingCurriculum(null)
    setCurriculumFormOpen(true)
  }, [])

  const handleSaveDraft = useCallback(async () => {
    if (!selectedCurriculum) return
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
        status: selectedCurriculum.status,
      })
      await loadReferenceData()
      toast({ variant: 'success', title: 'Draft saved' })
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Save failed', description: apiError.message ?? 'Could not save draft.' })
    } finally {
      setSaving(false)
    }
  }, [selectedCurriculum])

  const handlePublishCurriculum = useCallback(async () => {
    if (!selectedCurriculum) return
    if (!window.confirm('Publish this curriculum? Published curriculums cannot be modified.')) return
    setSaving(true)
    try {
      await curriculumApi.publishCurriculum(selectedCurriculum.id)
      await loadReferenceData()
      await loadSyllabus(selectedCurriculum.id)
      toast({ variant: 'success', title: 'Curriculum published' })
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Publish failed', description: apiError.message ?? 'Could not publish curriculum.' })
    } finally {
      setSaving(false)
    }
  }, [selectedCurriculum, loadReferenceData, loadSyllabus])

  /* ---------- topic mapping ---------- */

  const syllabusTopicIds = useMemo(
    () => new Set(syllabusTopics.map((t) => t.topicId)),
    [syllabusTopics],
  )

  const handleAddTopicToSyllabus = useCallback(async (topicId: number) => {
    if (!selectedCurriculum) return
    if (syllabusTopicIds.has(topicId)) {
      toast({ variant: 'error', title: 'Duplicate', description: 'This topic is already in the syllabus.' })
      return
    }
    setSaving(true)
    try {
      const request: CurriculumTopicRequest = {
        curriculumVersionId: selectedCurriculum.id,
        topicId,
        displayOrder: nextDisplayOrder(syllabusTopics),
      }
      await curriculumTopicApi.createCurriculumTopic(request)
      toast({ variant: 'success', title: 'Topic added to syllabus' })
      await loadSyllabus(selectedCurriculum.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Add failed', description: apiError.message ?? 'Could not add topic.' })
    } finally {
      setSaving(false)
    }
  }, [selectedCurriculum, syllabusTopicIds, syllabusTopics, loadSyllabus, toast])

  const handleRemoveTopicFromSyllabus = useCallback(async (curriculumTopicId: string) => {
    if (!window.confirm('Remove this topic from the syllabus? Its subtopic mappings are removed too. The master topic is not deleted.')) return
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
  }, [selectedCurriculum, loadSyllabus, toast])

  /* ---------- subtopic mapping ---------- */

  const handleAddSubtopicToSyllabus = useCallback(
    async (curriculumTopicId: string, subtopicId: number) => {
      const topicEntry = syllabusTopics.find((t) => t.id === curriculumTopicId)
      if (!topicEntry) return
      if (topicEntry.subtopics.some((s) => s.subtopicId === subtopicId)) {
        toast({ variant: 'error', title: 'Duplicate', description: 'This subtopic is already mapped under this topic.' })
        return
      }
      setSaving(true)
      try {
        const request: CurriculumSubtopicRequest = {
          curriculumTopicId,
          subtopicId,
          displayOrder: nextDisplayOrder(topicEntry.subtopics),
        }
        await curriculumSubtopicApi.createCurriculumSubtopic(request)
        toast({ variant: 'success', title: 'Subtopic added to syllabus' })
        await loadSyllabus(selectedCurriculum!.id)
      } catch (err) {
        const apiError = err as any
        toast({ variant: 'error', title: 'Add failed', description: apiError.message ?? 'Could not add subtopic.' })
      } finally {
        setSaving(false)
      }
    },
    [selectedCurriculum, syllabusTopics, loadSyllabus, toast],
  )

  const handleRemoveSubtopicFromSyllabus = useCallback(
    async (curriculumSubtopicId: string) => {
      if (!window.confirm('Remove this subtopic from the syllabus? The master subtopic is not deleted.')) return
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
    },
    [selectedCurriculum, loadSyllabus, toast],
  )

  /* ---------- activation ---------- */

  const handleActivateCurriculumTopic = useCallback(async (curriculumTopicId: string) => {
    if (selectedCurriculum?.status === 'PUBLISHED') {
      toast({
        variant: 'error',
        title: 'Activation blocked',
        description: 'Cannot activate topic mapping in a PUBLISHED curriculum version. Mappings must be activated before publishing.',
      })
      return
    }
    if (!window.confirm('Activate this topic mapping? This cannot be undone.')) return
    setSaving(true)
    try {
      await curriculumTopicApi.activateCurriculumTopic(curriculumTopicId)
      toast({ variant: 'success', title: 'Topic mapping activated' })
      await loadSyllabus(selectedCurriculum!.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Activate failed', description: apiError.message ?? 'Could not activate topic mapping.' })
    } finally {
      setSaving(false)
    }
  }, [selectedCurriculum, loadSyllabus, toast])

  const handleActivateCurriculumSubtopic = useCallback(async (curriculumSubtopicId: string) => {
    if (selectedCurriculum?.status === 'PUBLISHED') {
      toast({
        variant: 'error',
        title: 'Activation blocked',
        description: 'Cannot activate subtopic mapping in a PUBLISHED curriculum version. Mappings must be activated before publishing.',
      })
      return
    }
    if (!window.confirm('Activate this subtopic mapping? This cannot be undone.')) return
    setSaving(true)
    try {
      await curriculumSubtopicApi.activateCurriculumSubtopic(curriculumSubtopicId)
      toast({ variant: 'success', title: 'Subtopic mapping activated' })
      await loadSyllabus(selectedCurriculum!.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Activate failed', description: apiError.message ?? 'Could not activate subtopic mapping.' })
    } finally {
      setSaving(false)
    }
  }, [selectedCurriculum, loadSyllabus, toast])

  /* ---------- validation ---------- */

  const handleValidateCurriculum = useCallback(async () => {
    if (!selectedCurriculum) return
    setSaving(true)
    const results: string[] = []
    try {
      // 1. Program exists and is active
      const program = programs.find((p) => p.id === selectedCurriculum.programId)
      if (!program) {
        results.push('❌ Program not found.')
      } else if (program.status !== 'ACTIVE') {
        results.push(`❌ Program "${program.programName}" is not ACTIVE (status: ${program.status}).`)
      } else {
        results.push(`✅ Program "${program.programName}" is ACTIVE.`)
      }

      // 2. Grade exists and is active
      const grade = grades.find((g) => g.id === selectedCurriculum.gradeId)
      if (!grade) {
        results.push('❌ Grade not found.')
      } else if (grade.status !== 'ACTIVE') {
        results.push(`❌ Grade "${grade.gradeName}" is not ACTIVE (status: ${grade.status}).`)
      } else {
        results.push(`✅ Grade "${grade.gradeName}" is ACTIVE.`)
      }

      // 3. Subject exists and is active
      const subject = subjects.find((s) => s.id === selectedCurriculum.subjectId)
      if (!subject) {
        results.push('❌ Subject not found.')
      } else if (subject.status !== 'ACTIVE') {
        results.push(`❌ Subject "${subject.subjectName}" is not ACTIVE (status: ${subject.status}).`)
      } else {
        results.push(`✅ Subject "${subject.subjectName}" is ACTIVE.`)
      }

      // 4. Published curriculum exists for the exact combination
      if (selectedCurriculum.status !== 'PUBLISHED') {
        results.push(`❌ Curriculum version "${selectedCurriculum.versionNo}" is ${selectedCurriculum.status}, not PUBLISHED. Publish it first.`)
      } else {
        results.push(`✅ Curriculum version "${selectedCurriculum.versionNo}" is PUBLISHED.`)
      }

      // 5. Curriculum topic mappings exist
      const topicCount = syllabusTopics.length
      if (topicCount === 0) {
        results.push('❌ No topic mappings exist for this curriculum. Add topics from the master bank.')
      } else {
        results.push(`✅ ${topicCount} topic mapping(s) exist.`)
      }

      // 6. All topic mappings are ACTIVE
      const inactiveTopics = syllabusTopics.filter((t) => t.status !== 'ACTIVE')
      if (inactiveTopics.length > 0) {
        results.push(`❌ ${inactiveTopics.length} topic mapping(s) are not ACTIVE. Activate them before publishing.`)
      } else {
        results.push(`✅ All ${topicCount} topic mapping(s) are ACTIVE.`)
      }

      // 7. Curriculum subtopic mappings exist
      const subtopicCount = syllabusTopics.reduce((sum, t) => sum + t.subtopics.length, 0)
      if (subtopicCount === 0 && topicCount > 0) {
        results.push('❌ No subtopic mappings exist under the mapped topics. Add subtopics.')
      } else if (subtopicCount > 0) {
        results.push(`✅ ${subtopicCount} subtopic mapping(s) exist.`)
      }

      // 8. All subtopic mappings are ACTIVE
      const allSubtopics = syllabusTopics.flatMap((t) => t.subtopics)
      const inactiveSubtopics = allSubtopics.filter((s) => s.status !== 'ACTIVE')
      if (inactiveSubtopics.length > 0) {
        results.push(`❌ ${inactiveSubtopics.length} subtopic mapping(s) are not ACTIVE. Activate them before publishing.`)
      } else if (allSubtopics.length > 0) {
        results.push(`✅ All ${allSubtopics.length} subtopic mapping(s) are ACTIVE.`)
      }

      // 9. Mapping relationships belong to selected curriculum version
      const mismatchedTopics = syllabusTopics.filter((t) => t.curriculumVersionId !== selectedCurriculum.id)
      if (mismatchedTopics.length > 0) {
        results.push(`❌ ${mismatchedTopics.length} topic mapping(s) do not belong to curriculum version "${selectedCurriculum.id}".`)
      } else {
        results.push(`✅ All topic mappings belong to curriculum version "${selectedCurriculum.id}".`)
      }

      // 10. Question creation can resolve curriculum_subtopic_id
      const activeSubtopicMappings = allSubtopics.filter((s) => s.status === 'ACTIVE')
      if (activeSubtopicMappings.length === 0) {
        results.push('❌ No ACTIVE curriculum subtopic mappings available. Question creation cannot resolve a curriculum_subtopic_id.')
      } else {
        results.push(`✅ ${activeSubtopicMappings.length} ACTIVE curriculum subtopic mapping(s) available for question creation.`)
      }

      toast({
        variant: results.some((r) => r.startsWith('❌')) ? 'warning' : 'success',
        title: 'Curriculum Validation Complete',
        description: results.length > 0 ? results.join(' ') : 'Validation passed.',
      })
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Validation failed', description: apiError.message ?? 'Could not validate curriculum.' })
    } finally {
      setSaving(false)
    }
  }, [selectedCurriculum, programs, grades, subjects, syllabusTopics, toast])


  /* ---------- reordering ---------- */

  const handleReorderTopics = useCallback(async (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return
    if (!selectedCurriculum) return
    const ordered = move(syllabusTopics, fromIndex, toIndex)
    setSaving(true)
    try {
      await Promise.all(
        ordered.map((topic, index) =>
          curriculumTopicApi.updateCurriculumTopic(topic.id, {
            curriculumVersionId: topic.curriculumVersionId,
            topicId: topic.topicId,
            displayOrder: index + 1,
            // PUT replaces the record: keep the fields we are not changing.
            description: topic.description ?? undefined,
          } satisfies CurriculumTopicRequest),
        ),
      )
      toast({ variant: 'success', title: 'Topics reordered' })
      await loadSyllabus(selectedCurriculum.id)
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Reorder failed', description: apiError.message ?? 'Could not reorder topics.' })
    } finally {
      setSaving(false)
    }
  }, [selectedCurriculum, syllabusTopics, loadSyllabus, toast])

  const handleReorderSubtopics = useCallback(
    async (curriculumTopicId: string, fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return
      const topicEntry = syllabusTopics.find((t) => t.id === curriculumTopicId)
      if (!topicEntry) return
      const ordered = move(topicEntry.subtopics, fromIndex, toIndex)
      setSaving(true)
      try {
        await Promise.all(
          ordered.map((subtopic, index) =>
            curriculumSubtopicApi.updateCurriculumSubtopic(subtopic.id, {
              curriculumTopicId: subtopic.curriculumTopicId,
              subtopicId: subtopic.subtopicId,
              displayOrder: index + 1,
              // PUT replaces the record: keep the fields we are not changing.
              description: subtopic.description ?? undefined,
            } satisfies CurriculumSubtopicRequest),
          ),
        )
        toast({ variant: 'success', title: 'Subtopics reordered' })
        await loadSyllabus(selectedCurriculum!.id)
      } catch (err) {
        const apiError = err as any
        toast({ variant: 'error', title: 'Reorder failed', description: apiError.message ?? 'Could not reorder subtopics.' })
      } finally {
        setSaving(false)
      }
    },
    [selectedCurriculum, syllabusTopics, loadSyllabus, toast],
  )

  /* ---------- derived data ---------- */

  const selectedProgram = useMemo(() => programs.find((p) => p.id === selectedCurriculum?.programId), [
    programs,
    selectedCurriculum,
  ])
  const selectedGrade = useMemo(() => grades.find((g) => g.id === selectedCurriculum?.gradeId), [
    grades,
    selectedCurriculum,
  ])
  const selectedSubject = useMemo(() => subjects.find((s) => s.id === selectedCurriculum?.subjectId), [
    subjects,
    selectedCurriculum,
  ])

  const subtopicsByTopic = useMemo(() => {
    const map = new Map<number, Subtopic[]>()
    for (const subtopic of masterSubtopics) {
      const list = map.get(subtopic.topicId) ?? []
      list.push(subtopic)
      map.set(subtopic.topicId, list)
    }
    return map
  }, [masterSubtopics])

  const filteredMasterTopics = useMemo(() => {
    const q = masterBankSearch.trim().toLowerCase()
    if (!q) return masterTopics
    return masterTopics.filter((topic) => {
      const topicMatch =
        topic.topicName.toLowerCase().includes(q) || topic.topicCode.toLowerCase().includes(q)
      const subtopicMatch = (subtopicsByTopic.get(topic.id) ?? []).some(
        (s) =>
          s.subtopicName.toLowerCase().includes(q) || s.subtopicCode.toLowerCase().includes(q),
      )
      return topicMatch || subtopicMatch
    })
  }, [masterTopics, subtopicsByTopic, masterBankSearch])

  const isSubtopicMappedUnderTopic = (curriculumTopicId: string, subtopicId: number) => {
    const topicEntry = syllabusTopics.find((t) => t.id === curriculumTopicId)
    return topicEntry?.subtopics.some((s) => s.subtopicId === subtopicId) ?? false
  }

  /* ---------- readiness indicator ---------- */

  const readiness = useMemo(() => {
    if (!selectedCurriculum) return null

    const program = programs.find((p) => p.id === selectedCurriculum.programId)
    const grade = grades.find((g) => g.id === selectedCurriculum.gradeId)
    const subject = subjects.find((s) => s.id === selectedCurriculum.subjectId)

    const totalTopics = syllabusTopics.length
    const activeTopics = syllabusTopics.filter((t) => t.status === 'ACTIVE').length
    const totalSubtopics = syllabusTopics.reduce((sum, t) => sum + t.subtopics.length, 0)
    const activeSubtopics = syllabusTopics.reduce((sum, t) => sum + t.subtopics.filter((s) => s.status === 'ACTIVE').length, 0)

    let stage: string
    let message: string
    let ready: boolean

    if (!program || !grade || !subject) {
      stage = 'Curriculum Missing'
      message = 'Program, grade, or subject is missing. Complete Foundation Setup first.'
      ready = false
    } else if (selectedCurriculum.status !== 'PUBLISHED') {
      stage = 'Curriculum Draft'
      message = `Curriculum version "${selectedCurriculum.versionNo}" is ${selectedCurriculum.status}. Publish it before creating questions.`
      ready = false
    } else if (totalTopics === 0) {
      stage = 'Topics Pending'
      message = 'No topic mappings exist. Add topics from the master bank.'
      ready = false
    } else if (activeTopics < totalTopics) {
      stage = 'Topics Pending'
      message = `${totalTopics - activeTopics} topic mapping(s) are not ACTIVE. Activate them.`
      ready = false
    } else if (totalSubtopics === 0) {
      stage = 'Subtopics Pending'
      message = 'No subtopic mappings exist. Add subtopics to the mapped topics.'
      ready = false
    } else if (activeSubtopics < totalSubtopics) {
      stage = 'Subtopics Pending'
      message = `${totalSubtopics - activeSubtopics} subtopic mapping(s) are not ACTIVE. Activate them.`
      ready = false
    } else if (selectedCurriculum.status === 'PUBLISHED' && activeTopics === totalTopics && activeSubtopics === totalSubtopics) {
      stage = 'Published / Active'
      message = 'Curriculum is ready for question creation.'
      ready = true
    } else {
      stage = 'Ready to Publish'
      message = 'All mappings are active. Publish the curriculum to enable question creation.'
      ready = false
    }

    return {
      program,
      grade,
      subject,
      curriculumVersion: selectedCurriculum.versionNo,
      curriculumStatus: selectedCurriculum.status,
      totalTopics,
      activeTopics,
      totalSubtopics,
      activeSubtopics,
      stage,
      message,
      ready,
    }
  }, [selectedCurriculum, programs, grades, subjects, syllabusTopics])


  /* ---------- drag and drop ---------- */

  const [dragTopicIndex, setDragTopicIndex] = useState<number | null>(null)
  const [dragSubtopic, setDragSubtopic] = useState<{ topicId: string; index: number } | null>(null)

  const handleTopicDragStart = useCallback((index: number) => {
    setDragTopicIndex(index)
  }, [])

  const handleTopicDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
  }, [])

  const handleTopicDrop = useCallback(
    (_e: React.DragEvent, targetIndex: number) => {
      const from = dragTopicIndex
      if (from === null || from === targetIndex) {
        setDragTopicIndex(null)
        return
      }
      setDragTopicIndex(null)
      void handleReorderTopics(from, targetIndex)
    },
    [dragTopicIndex, handleReorderTopics],
  )

  const handleSubtopicDragStart = useCallback((topicId: string, index: number) => {
    setDragSubtopic({ topicId, index })
  }, [])

  const handleSubtopicDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
  }, [])

  const handleSubtopicDrop = useCallback(
    (_e: React.DragEvent, topicId: string, targetIndex: number) => {
      const drag = dragSubtopic
      if (!drag || drag.topicId !== topicId || drag.index === targetIndex) {
        setDragSubtopic(null)
        return
      }
      setDragSubtopic(null)
      void handleReorderSubtopics(topicId, drag.index, targetIndex)
    },
    [dragSubtopic, handleReorderSubtopics],
  )

  /* ---------- render ---------- */

  const referenceLoading = loading.reference || loading.curriculums

  if (referenceLoading) {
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

  const curriculumLabel = selectedSubject ? selectedSubject.subjectName : ''
  const gradeLabel = selectedGrade ? selectedGrade.gradeName : ''
  const programLabel = selectedProgram ? selectedProgram.programName : ''

  return (
    <div className="page curriculum-studio-page">
      <header className="page__header">
        <div className="page__header-inner">
          <p className="page__eyebrow">Academic Catalog</p>
          <h1 className="page__title">Curriculum Studio</h1>
          <p className="page__subtitle">
            Build a syllabus by mapping master topics and subtopics to a curriculum version.
          </p>
        </div>
        <div className="page__actions">
          {viewMode === 'picker' ? (
            <>
              <Button
                variant="primary"
                size="sm"
                onClick={createCurriculum}
                disabled={loading.reference || saving}
              >
                {saving ? <RefreshCw size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}{' '}
                New Curriculum
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setViewMode('picker')
                  void setSearchParams({}, { replace: true })
                }}
              >
                ← Choose a different curriculum
              </Button>
            </>
          )}
        </div>
      </header>

      {viewMode === 'picker' && (
        <section className="curriculum-picker">
          <Card padded>
            <h2>Select a curriculum version</h2>
            <p className="muted">
              Choose the curriculum version whose syllabus you want to build. Topics and
              subtopics are mapped to the selected curriculum only.
            </p>
            {curriculums.length === 0 ? (
              <EmptyState
                title="No curriculums available"
                description="Create a curriculum version first, then open Curriculum Studio."
                action={
                  <Button variant="primary" size="sm" onClick={createCurriculum} disabled={saving}>
                    <Plus size={14} strokeWidth={2} /> New Curriculum
                  </Button>
                }
              />
            ) : (
              <div className="curriculum-picker__list">
                {curriculums.map((c) => {
                  const program = programs.find((p) => p.id === c.programId)
                  const grade = grades.find((g) => g.id === c.gradeId)
                  const subject = subjects.find((s) => s.id === c.subjectId)
                  return (
                    <Button
                      key={c.id}
                      variant="ghost"
                      size="md"
                      onClick={() => selectCurriculum(c)}
                      className="curriculum-picker__item"
                    >
                      <div className="curriculum-picker__info">
                        <div className="curriculum-picker__name">{c.versionName}</div>
                        <div className="curriculum-picker__meta">
                          {program?.programName} • {grade?.gradeName} • {subject?.subjectName} •{' '}
                          {c.versionNo}
                        </div>
                      </div>
                      <span className={`status-badge status-badge--${c.status}`}>{c.status}</span>
                    </Button>
                  )
                })}
              </div>
            )}
          </Card>
        </section>
      )}

      {viewMode === 'builder' && selectedCurriculum && (
        <>
          <div className="studio__context">
            <div className="studio__context-badge">
              <span className={`status-badge status-badge--${selectedCurriculum.status}`}>
                {selectedCurriculum.status}
              </span>
            </div>
            <div className="studio__context-path">
              <span className="context__segment">{programLabel || '—'}</span>
              <span className="context__segment">{gradeLabel || '—'}</span>
              <span className="context__segment">{curriculumLabel || '—'}</span>
              <span className="context__segment">Version {selectedCurriculum.versionNo}</span>
            </div>
            <div className="studio__context-actions">
              {selectedCurriculum.status === 'DRAFT' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSaveDraft}
                  disabled={saving}
                >
                  {saving ? <RefreshCw size={14} strokeWidth={2} /> : <Save size={14} strokeWidth={2} />}{' '}
                  Save Draft
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={handlePublishCurriculum}
                disabled={selectedCurriculum.status === 'PUBLISHED' || saving}
              >
                {saving ? <RefreshCw size={14} strokeWidth={2} /> : <Check size={14} strokeWidth={2} />}{' '}
                Publish
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleValidateCurriculum}
                disabled={saving || !selectedCurriculum}
              >
                {saving ? <RefreshCw size={14} strokeWidth={2} /> : <Search size={14} strokeWidth={2} />}{' '}
                Validate
              </Button>
            </div>
          </div>

          {/* Readiness Indicator */}
          {readiness && (
            <div className="studio__readiness">
              <h3>Curriculum Readiness</h3>
              <div className="readiness__grid">
                <div className="readiness__item">
                  <span className="readiness__label">Program</span>
                  <span className="readiness__value">{readiness.program?.programName || '—'}</span>
                </div>
                <div className="readiness__item">
                  <span className="readiness__label">Grade</span>
                  <span className="readiness__value">{readiness.grade?.gradeName || '—'}</span>
                </div>
                <div className="readiness__item">
                  <span className="readiness__label">Subject</span>
                  <span className="readiness__value">{readiness.subject?.subjectName || '—'}</span>
                </div>
                <div className="readiness__item">
                  <span className="readiness__label">Curriculum Version</span>
                  <span className="readiness__value">{readiness.curriculumVersion}</span>
                </div>
                <div className="readiness__item">
                  <span className="readiness__label">Curriculum Status</span>
                  <span className={`readiness__value status-badge status-badge--${readiness.curriculumStatus}`}>{readiness.curriculumStatus}</span>
                </div>
                <div className="readiness__item">
                  <span className="readiness__label">Total Topics</span>
                  <span className="readiness__value">{readiness.totalTopics}</span>
                </div>
                <div className="readiness__item">
                  <span className="readiness__label">Active Topics</span>
                  <span className="readiness__value">{readiness.activeTopics}</span>
                </div>
                <div className="readiness__item">
                  <span className="readiness__label">Total Subtopics</span>
                  <span className="readiness__value">{readiness.totalSubtopics}</span>
                </div>
                <div className="readiness__item">
                  <span className="readiness__label">Active Subtopics</span>
                  <span className="readiness__value">{readiness.activeSubtopics}</span>
                </div>
                <div className="readiness__item readiness__status">
                  <span className="readiness__label">Readiness Status</span>
                  <span className={`readiness__value readiness__value--${readiness.ready ? 'ready' : 'pending'}`}>
                    {readiness.stage}: {readiness.message}
                  </span>
                </div>
              </div>

              {/* Individual mapping statuses */}
              {syllabusTopics.length > 0 && (
                <div className="readiness__mappings">
                  <h4>Topic Mappings</h4>
                  {syllabusTopics.map((topicEntry) => {
                    const topic = (masterTopics.find((t) => t.id === topicEntry.topicId) ?? {}) as Topic
                    return (
                      <div
                        key={topicEntry.id}
                        className="readiness__mapping-row"
                      >
                        <div className="readiness__mapping-name">
                          <span className="readiness__mapping-topic">{topicEntry.topicName ?? topic.topicName}</span>
                          <span className={`badge--xs badge--${topicEntry.status === 'DRAFT' ? 'warning' : topicEntry.status === 'ACTIVE' ? 'success' : 'muted'}`}>
                            {topicEntry.status}
                          </span>
                        </div>
                        <div className="readiness__mapping-subtopics">
                          {topicEntry.subtopics.map((subtopicEntry) => (
                            <span key={subtopicEntry.id} className="readiness__mapping-subtopic">
                              {subtopicEntry.subtopicName}
                              <span className={`badge--xs badge--${subtopicEntry.status === 'DRAFT' ? 'warning' : subtopicEntry.status === 'ACTIVE' ? 'success' : 'muted'}`}>
                                {subtopicEntry.status}
                              </span>
                            </span>
                          ))}
                          {topicEntry.subtopics.length === 0 && (
                            <span className="readiness__mapping-subtopic muted">—</span>
                          )}
                        </div>
                        {topicEntry.status !== 'ACTIVE' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleActivateCurriculumTopic(topicEntry.id)}
                            disabled={saving || loading.syllabus || selectedCurriculum?.status === 'PUBLISHED'}
                            title={selectedCurriculum?.status === 'PUBLISHED' ? 'Cannot activate mappings in a PUBLISHED curriculum version' : 'Activate topic mapping'}
                          >
                            {selectedCurriculum?.status === 'PUBLISHED' ? 'Locked' : 'Activate'}
                          </Button>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <div className="studio__panels">
            {/* Left: Available Master Bank */}
            <div className="panel panel--master-bank">
              <div className="panel__header">
                <span className="panel__title">Available Master Bank</span>
                <span className="panel__subtitle">
                  Master topics & subtopics for {curriculumLabel || '—'}
                </span>
              </div>
              <div className="panel__body">
                <div className="master-bank__search">
                  <Search size={16} strokeWidth={2} aria-hidden="true" />
                  <input
                    type="text"
                    placeholder="Search topics & subtopics…"
                    value={masterBankSearch}
                    onChange={(e) => setMasterBankSearch(e.target.value)}
                    className="search-input"
                  />
                </div>
                {loading.masterBank && (
                  <div className="page--centered" style={{ padding: '2rem 0' }}>
                    <Spinner size="sm" />
                  </div>
                )}
                {!loading.masterBank && error && (
                  <Alert variant="error">{error}</Alert>
                )}
                {!loading.masterBank && !error && filteredMasterTopics.length === 0 && (
                  <EmptyState
                    title="No master topics available"
                    description={
                      masterBankSearch
                        ? 'No topics or subtopics match your search.'
                        : 'No active master topics exist for this subject. Create and activate topics in Foundation Setup first.'
                    }
                  />
                )}
                {!loading.masterBank && !error && filteredMasterTopics.length > 0 && (
                  <ul className="topic-list">
                    {filteredMasterTopics.map((topic) => {
                      const alreadyMapped = syllabusTopicIds.has(topic.id)
                      const topicSubtopics = subtopicsByTopic.get(topic.id) ?? []
                      const topicMatch = !masterBankSearch ||
                        topic.topicName.toLowerCase().includes(masterBankSearch.toLowerCase()) ||
                        topic.topicCode.toLowerCase().includes(masterBankSearch.toLowerCase())
                      return (
                        <li key={topic.id} className="topic-item">
                          <div className="topic-item__header">
                            <div className="topic-item__badge">{topic.topicCode}</div>
                            <span className="topic-item__name">{topic.topicName}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                void handleAddTopicToSyllabus(topic.id)
                              }}
                              disabled={alreadyMapped || saving || loading.syllabus}
                              title={alreadyMapped ? 'Already mapped to syllabus' : 'Add topic to syllabus'}
                            >
                              {alreadyMapped ? 'Added' : <Plus size={14} strokeWidth={2} />}
                            </Button>
                          </div>
                          <div className="topic-item__subtopics">
                            {topicSubtopics.length === 0 && topicMatch && (
                              <div className="empty-subtopics">No active subtopics</div>
                            )}
                            {topicSubtopics
                              .filter((s) => !masterBankSearch || s.subtopicName.toLowerCase().includes(masterBankSearch.toLowerCase()) || s.subtopicCode.toLowerCase().includes(masterBankSearch.toLowerCase()))
                              .map((subtopic) => {
                                const mappedUnderTopic = syllabusTopics
                                  .find((t) => t.topicId === topic.id)
                                  ?.subtopics.some((s) => s.subtopicId === subtopic.id)
                                return (
                                  <div
                                    key={subtopic.id}
                                    className={`subtopic-item ${mappedUnderTopic ? 'subtopic-item--mapped' : ''}`}
                                  >
                                    <span className="subtopic-item__badge">{subtopic.subtopicCode}</span>
                                    <span className="subtopic-item__name">{subtopic.subtopicName}</span>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        const ct = syllabusTopics.find((t) => t.topicId === topic.id)
                                        if (ct) {
                                          void handleAddSubtopicToSyllabus(ct.id, subtopic.id)
                                        }
                                      }}
                                      disabled={
                                        mappedUnderTopic || saving || loading.syllabus || !syllabusTopicIds.has(topic.id)
                                      }
                                      title={
                                        mappedUnderTopic
                                          ? 'Already mapped under this topic'
                                          : syllabusTopicIds.has(topic.id)
                                            ? 'Add subtopic to syllabus'
                                            : 'Add the parent topic first'
                                      }
                                    >
                                      {mappedUnderTopic ? 'Added' : <Plus size={14} strokeWidth={2} />}
                                    </Button>
                                  </div>
                                )
                              })}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>

            {/* Right: Active Syllabus Tree */}
            <div className="panel panel--syllabus-tree">
              <div className="panel__header">
                <span className="panel__title">Active Syllabus Tree</span>
                <span className="panel__subtitle">Display order is managed automatically</span>
              </div>
              <div className="panel__body">
                {loading.syllabus && (
                  <div className="page--centered" style={{ padding: '2rem 0' }}>
                    <Spinner size="sm" />
                  </div>
                )}
                {!loading.syllabus && error && <Alert variant="error">{error}</Alert>}
                {!loading.syllabus && !error && syllabusTopics.length === 0 && (
                  <EmptyState
                    title="No topics in syllabus"
                    description="Add topics from the master bank on the left. Subtopics appear under their mapped topic."
                  />
                )}
                {!loading.syllabus && !error && syllabusTopics.length > 0 && (
                  <div className="syllabus-tree">
                    {syllabusTopics.map((topicEntry, topicIndex) => {
                      const topic = (masterTopics.find((t) => t.id === topicEntry.topicId) ?? {}) as Topic
                      return (
                        <div
                          key={topicEntry.id}
                          className="syllabus-topic-node"
                          draggable={true}
                          onDragStart={() => handleTopicDragStart(topicIndex)}
                          onDragOver={handleTopicDragOver}
                          onDrop={(e) => handleTopicDrop(e, topicIndex)}
                        >
                          <div className="syllabus-topic-node__header">
                            <span className="syllabus-topic-node__number">{topicEntry.displayOrder}</span>
                            <span className="syllabus-topic-node__badge">{topicEntry.topicCode ?? topic.topicCode}</span>
                            <span className="syllabus-topic-node__name">
                              {topicEntry.topicName ?? topic.topicName}
                            </span>
                            <div className="syllabus-topic-node__actions">
                              {topicEntry.status !== 'ACTIVE' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => void handleActivateCurriculumTopic(topicEntry.id)}
                                  disabled={saving || loading.syllabus || selectedCurriculum?.status === 'PUBLISHED'}
                                  title={selectedCurriculum?.status === 'PUBLISHED' ? 'Cannot activate mappings in a PUBLISHED curriculum version' : 'Activate topic mapping'}
                                >
                                  {selectedCurriculum?.status === 'PUBLISHED' ? 'Locked' : 'Activate'}
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  if (topicIndex <= 0) return
                                  void handleReorderTopics(topicIndex, topicIndex - 1)
                                }}
                                disabled={topicIndex <= 0 || saving || loading.syllabus}
                                title="Move up"
                              >
                                <ArrowUp size={14} strokeWidth={2} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  if (topicIndex >= syllabusTopics.length - 1) return
                                  void handleReorderTopics(topicIndex, topicIndex + 1)
                                }}
                                disabled={topicIndex >= syllabusTopics.length - 1 || saving || loading.syllabus}
                                title="Move down"
                              >
                                <ArrowDown size={14} strokeWidth={2} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void handleRemoveTopicFromSyllabus(topicEntry.id)}
                                disabled={saving || loading.syllabus}
                                title="Remove from syllabus"
                              >
                                <Trash2 size={14} strokeWidth={2} />
                              </Button>
                            </div>
                          </div>
                          <div className="syllabus-topic-node__body">
                            <div className="subtopic-list">
                              {topicEntry.subtopics.map((subtopicEntry, subIndex) => (
                                <div
                                  key={subtopicEntry.id}
                                  className="subtopic-item"
                                  draggable={true}
                                  onDragStart={() => handleSubtopicDragStart(topicEntry.id, subIndex)}
                                  onDragOver={handleSubtopicDragOver}
                                  onDrop={(e) => handleSubtopicDrop(e, topicEntry.id, subIndex)}
                                >
                                  <span className="subtopic-item__number">
                                    {topicEntry.displayOrder}.{subIndex + 1}
                                  </span>
                                  <span className="subtopic-item__badge">
                                    {subtopicEntry.subtopicCode}
                                  </span>
                                  <span className="subtopic-item__name">
                                    {subtopicEntry.subtopicName}
                                  </span>
                                  <div className="subtopic-item__actions">
                                    {subtopicEntry.status !== 'ACTIVE' && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => void handleActivateCurriculumSubtopic(subtopicEntry.id)}
                                        disabled={saving || loading.syllabus || selectedCurriculum?.status === 'PUBLISHED'}
                                        title={selectedCurriculum?.status === 'PUBLISHED' ? 'Cannot activate mappings in a PUBLISHED curriculum version' : 'Activate subtopic mapping'}
                                      >
                                        {selectedCurriculum?.status === 'PUBLISHED' ? 'Locked' : 'Activate'}
                                      </Button>
                                    )}
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        if (subIndex <= 0) return
                                        void handleReorderSubtopics(topicEntry.id, subIndex, subIndex - 1)
                                      }}
                                      disabled={subIndex <= 0 || saving || loading.syllabus}
                                      title="Move up"
                                    >
                                      <ArrowUp size={14} strokeWidth={2} />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        if (subIndex >= topicEntry.subtopics.length - 1) return
                                        void handleReorderSubtopics(topicEntry.id, subIndex, subIndex + 1)
                                      }}
                                      disabled={subIndex >= topicEntry.subtopics.length - 1 || saving || loading.syllabus}
                                      title="Move down"
                                    >
                                      <ArrowDown size={14} strokeWidth={2} />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => void handleRemoveSubtopicFromSyllabus(subtopicEntry.id)}
                                      disabled={saving || loading.syllabus}
                                      title="Remove from syllabus"
                                    >
                                      <Trash2 size={14} strokeWidth={2} />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              {topicEntry.subtopics.length === 0 && (
                                <div className="empty-subtopics">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setSubtopicPickerTopicId(topicEntry.id)
                                      setSubtopicPickerSubtopicId(null)
                                    }}
                                  >
                                    <Plus size={14} strokeWidth={2} /> Add subtopic
                                  </Button>
                                </div>
                              )}
                              {subtopicPickerTopicId === topicEntry.id && (
                                <div className="subtopic-picker">
                                  <label>Add subtopic to {topicEntry.topicName ?? topicEntry.topicCode}</label>
                                  <select
                                    className="form-control form-control--select"
                                    value={String(subtopicPickerSubtopicId ?? '')}
                                    onChange={(e) => setSubtopicPickerSubtopicId(Number(e.target.value) || null)}
                                  >
                                    <option value="">Select a subtopic…</option>
                                    {(subtopicsByTopic.get(topicEntry.topicId ?? 0) ?? [])
                                      .filter((s) => !isSubtopicMappedUnderTopic(topicEntry.id, s.id))
                                      .map((s) => (
                                        <option key={s.id} value={s.id}>
                                          {s.subtopicCode} – {s.subtopicName}
                                        </option>
                                      ))}
                                  </select>
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => {
                                      if (subtopicPickerSubtopicId == null) return
                                      void handleAddSubtopicToSyllabus(topicEntry.id, subtopicPickerSubtopicId)
                                      setSubtopicPickerTopicId(null)
                                      setSubtopicPickerSubtopicId(null)
                                    }}
                                    disabled={subtopicPickerSubtopicId == null || saving || loading.syllabus}
                                  >
                                    Add
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => {
                                    setSubtopicPickerTopicId(null)
                                    setSubtopicPickerSubtopicId(null)
                                  }}>
                                    Cancel
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {curriculumFormOpen && (
            <CurriculumForm
              open={curriculumFormOpen}
              onClose={() => setCurriculumFormOpen(false)}
              onSave={() => {
                setSelectedCurriculum(null)
                setViewMode('picker')
                void setSearchParams({}, { replace: true })
                loadReferenceData()
              }}
              programs={programs}
              grades={grades}
              subjects={subjects}
              editing={editingCurriculum}
            />
          )}
        </>
      )}
    </div>
  )
}
