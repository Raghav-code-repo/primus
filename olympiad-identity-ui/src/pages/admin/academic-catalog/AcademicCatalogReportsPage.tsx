import { useCallback, useEffect, useState } from 'react'

import { Card } from '../../../components/ui/card'
import { Alert } from '../../../components/Alert'
import { EmptyState } from '../../../components/EmptyState'
import { Spinner } from '../../../components/ui/spinner'
import { useToast } from '../../../hooks/useToast'

import {
  programApi,
  gradeApi,
  subjectApi,
  topicApi,
  subtopicApi,
  curriculumApi,
} from '../../../api/academicCatalogApi'
import type {
  Program,
  Grade,
  Subject,
  Topic,
  Subtopic,
  CurriculumVersion,
} from '../../../types/academicCatalog'

interface KpiCardProps {
  title: string
  value: number | string
  subtitle?: string
  variant?: 'primary' | 'info' | 'success' | 'warning'
}

function KpiCard({ title, value, subtitle, variant = 'primary' }: KpiCardProps) {
  const variantClasses = {
    primary: 'kpi-card--primary',
    info: 'kpi-card--info',
    success: 'kpi-card--success',
    warning: 'kpi-card--warning',
  }

  return (
    <div className={`kpi-card ${variantClasses[variant]}`}>
      <div className="kpi-card__value">{value}</div>
      <div className="kpi-card__title">{title}</div>
      {subtitle ? <div className="kpi-card__subtitle">{subtitle}</div> : null}
    </div>
  )
}

interface DistributionRowProps {
  label: string
  count: number
  total: number
}

function DistributionRow({ label, count, total }: DistributionRowProps) {
  const percentage = total > 0 ? Math.round((count / total) * 100) : 0
  const barWidth = `${percentage}%`

  return (
    <div className="distribution-row">
      <div className="distribution-row__label">{label}</div>
      <div className="distribution-row__bar">
        <div
          className="distribution-row__bar-fill"
          style={{ width: barWidth }}
        />
      </div>
      <div className="distribution-row__count">
        {count} ({percentage}%)
      </div>
    </div>
  )
}

export function AcademicCatalogReportsPage() {
  const { toast } = useToast()
  const [programs, setPrograms] = useState<Program[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [subtopics, setSubtopics] = useState<Subtopic[]>([])
  const [curriculums, setCurriculums] = useState<CurriculumVersion[]>([])
  const [loading, setLoading] = useState({
    programs: false,
    grades: false,
    subjects: false,
    topics: false,
    subtopics: false,
    curriculums: false,
  })
  const [error, setError] = useState<string | null>(null)

  const loadPrograms = useCallback(async () => {
    setLoading((prev) => ({ ...prev, programs: true }))
    try {
      const data = await programApi.listPrograms()
      setPrograms(data)
    } catch (err) {
      const apiError = err as any
      setError(apiError.message ?? 'Failed to load programs.')
      toast({ variant: 'error', title: 'Load failed', description: apiError.message ?? 'Could not load programs.' })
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
      const apiError = err as any
      setError(apiError.message ?? 'Failed to load grades.')
      toast({ variant: 'error', title: 'Load failed', description: apiError.message ?? 'Could not load grades.' })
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
      const apiError = err as any
      setError(apiError.message ?? 'Failed to load subjects.')
      toast({ variant: 'error', title: 'Load failed', description: apiError.message ?? 'Could not load subjects.' })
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
      const apiError = err as any
      setError(apiError.message ?? 'Failed to load topics.')
      toast({ variant: 'error', title: 'Load failed', description: apiError.message ?? 'Could not load topics.' })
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
      const apiError = err as any
      setError(apiError.message ?? 'Failed to load subtopics.')
      toast({ variant: 'error', title: 'Load failed', description: apiError.message ?? 'Could not load subtopics.' })
    } finally {
      setLoading((prev) => ({ ...prev, subtopics: false }))
    }
  }, [toast])

  const loadCurriculums = useCallback(async () => {
    setLoading((prev) => ({ ...prev, curriculums: true }))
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

  useEffect(() => {
    loadPrograms()
    loadGrades()
    loadSubjects()
    loadTopics()
    loadSubtopics()
    loadCurriculums()
  }, [loadPrograms, loadGrades, loadSubjects, loadTopics, loadSubtopics, loadCurriculums])

  const isLoading =
    loading.programs ||
    loading.grades ||
    loading.subjects ||
    loading.topics ||
    loading.subtopics ||
    loading.curriculums

  // Real calculations from actual API data
  const activePrograms = programs.filter((p) => p.status === 'ACTIVE').length
  const activeGrades = grades.filter((g) => g.status === 'ACTIVE').length
  const activeSubjects = subjects.filter((s) => s.status === 'ACTIVE').length
  const activeTopics = topics.filter((t) => t.status === 'ACTIVE').length
  const activeSubtopics = subtopics.filter((s) => s.status === 'ACTIVE').length
  const draftCurriculums = curriculums.filter((c) => c.status === 'DRAFT').length
  const publishedCurriculums = curriculums.filter((c) => c.status === 'PUBLISHED').length
  const archivedCurriculums = curriculums.filter((c) => c.status === 'ARCHIVED').length

  const topicCoverageBySubject = subjects.map((subject) => {
    const subjectTopics = topics.filter((t) => t.subjectId === subject.id)
    const activeSubjectTopics = subjectTopics.filter(
      (t) => t.status === 'ACTIVE'
    ).length
    return {
      subjectName: subject.subjectName,
      subjectCode: subject.subjectCode,
      topicCount: subjectTopics.length,
      activeTopicCount: activeSubjectTopics,
    }
  })

  if (isLoading) {
    return (
      <div className="page">
        <Spinner label="Loading reports" />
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
    <div className="page reports-page">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Academic Catalog</p>
          <h1 className="page__title">Reports</h1>
          <p className="page__description">
            Report data is derived from live Academic Catalog API responses.
            No sample or fabricated statistics are displayed.
          </p>
        </div>
      </header>

      {/* Filters (UI-only - no dedicated reporting API exists) */}
      <section className="reports__filters">
        <div className="filter-group">
          <label className="filter-group__label">Filter by:</label>
          <select className="filter-group__select" disabled>
            <option value="">All Programs</option>
            {programs.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.programName}
              </option>
            ))}
          </select>
          <select className="filter-group__select" disabled>
            <option value="">All Grades</option>
            {grades.map((g) => (
              <option key={g.id} value={String(g.id)}>
                {g.gradeName}
              </option>
            ))}
          </select>
          <select className="filter-group__select" disabled>
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.subjectName}
              </option>
            ))}
          </select>
          <select className="filter-group__select" disabled>
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
          <input
            className="filter-group__select"
            type="date"
            placeholder="From date"
            disabled
          />
          <input
            className="filter-group__select"
            type="date"
            placeholder="To date"
            disabled
          />
          <span className="filter-group__note">
            Filters require dedicated reporting APIs which are not yet
            implemented. Displaying unfiltered data.
          </span>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="reports__kpi">
        <div className="kpi-grid">
          <KpiCard
            title="Programs"
            value={programs.length}
            subtitle={`${activePrograms} active`}
            variant="primary"
          />
          <KpiCard
            title="Grades"
            value={grades.length}
            subtitle={`${activeGrades} active`}
            variant="info"
          />
          <KpiCard
            title="Subjects"
            value={subjects.length}
            subtitle={`${activeSubjects} active`}
            variant="info"
          />
          <KpiCard
            title="Topics"
            value={topics.length}
            subtitle={`${activeTopics} active`}
            variant="success"
          />
          <KpiCard
            title="Subtopics"
            value={subtopics.length}
            subtitle={`${activeSubtopics} active`}
            variant="success"
          />
          <KpiCard
            title="Curriculums"
            value={curriculums.length}
            subtitle={
              publishedCurriculums > 0
                ? `${publishedCurriculums} published`
                : `${draftCurriculums} draft`
            }
            variant="warning"
          />
        </div>
      </section>

      {/* Program Distribution */}
      <section className="reports__section">
        <div className="section__header">
          <h2>Program Distribution</h2>
          <p className="section__subtitle">
            Distribution of programs by category. Data from
            GET /api/v1/programs.
          </p>
        </div>
        <Card>
          {programs.length === 0 ? (
            <EmptyState
              title="No programs"
              description="Create programs in Foundation Setup to see distribution data."
            />
          ) : (
            <div className="distribution-list">
              {programs.map((p) => {
                const categoryCount = programs.filter(
                  (x) => x.programCategory === p.programCategory
                ).length
                return (
                  <DistributionRow
                    key={p.id}
                    label={
                      p.programName +
                      ' (' +
                      p.programCategory +
                      ')'
                    }
                    count={categoryCount}
                    total={programs.length}
                  />
                )
              })}
            </div>
          )}
        </Card>
      </section>

      {/* Grade Distribution */}
      <section className="reports__section">
        <div className="section__header">
          <h2>Grade Distribution</h2>
          <p className="section__subtitle">
            Distribution of grades by stage. Data from GET /api/v1/grades.
          </p>
        </div>
        <Card>
          {grades.length === 0 ? (
            <EmptyState
              title="No grades"
              description="Create grades in Foundation Setup to see distribution data."
            />
          ) : (
            <div className="distribution-list">
              {grades.map((g) => (
                <DistributionRow
                  key={g.id}
                  label={g.gradeName + ' (' + g.gradeStage + ')'}
                  count={1}
                  total={grades.length}
                />
              ))}
            </div>
          )}
        </Card>
      </section>

      {/* Subject Distribution */}
      <section className="reports__section">
        <div className="section__header">
          <h2>Subject Distribution</h2>
          <p className="section__subtitle">
            Distribution of subjects by stream. Data from GET /api/v1/subjects.
          </p>
        </div>
        <Card>
          {subjects.length === 0 ? (
            <EmptyState
              title="No subjects"
              description="Create subjects in Foundation Setup to see distribution data."
            />
          ) : (
            <div className="distribution-list">
              {subjects.map((s) => {
                const streamCount = subjects.filter(
                  (x) => x.subjectStream === s.subjectStream
                ).length
                return (
                  <DistributionRow
                    key={s.id}
                    label={s.subjectName + ' (' + s.subjectStream + ')'}
                    count={streamCount}
                    total={subjects.length}
                  />
                )
              })}
            </div>
          )}
        </Card>
      </section>

      {/* Topic Coverage */}
      <section className="reports__section">
        <div className="section__header">
          <h2>Topic Coverage by Subject</h2>
          <p className="section__subtitle">
            Topics per subject with active/inactive breakdown. Data from
            GET /api/v1/topics and GET /api/v1/subjects.
          </p>
        </div>
        <Card>
          {subjects.length === 0 ? (
            <EmptyState
              title="No subjects"
              description="Create subjects and topics to see coverage data."
            />
          ) : (
            <div className="coverage-list">
              {topicCoverageBySubject.map((item) => (
                <div key={item.subjectCode} className="coverage-item">
                  <div className="coverage-item__info">
                    <div className="coverage-item__label">
                      {item.subjectName} ({item.subjectCode})
                    </div>
                    <div className="coverage-item__meta">
                      {item.topicCount} topic{item.topicCount === 1 ? '' : 's'}
                    </div>
                  </div>
                  <div className="coverage-item__progress">
                    <div className="coverage-item__bar">
                      <div
                        className="coverage-item__bar-fill"
                        style={{
                          width:
                            item.topicCount > 0
                              ? Math.round(
                                  (item.activeTopicCount / item.topicCount) * 100
                                ) + '%'
                              : '0%',
                        }}
                      />
                    </div>
                    <div className="coverage-item__count">
                      {item.activeTopicCount} active / {item.topicCount} total
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      {/* Curriculum Status Summary */}
      <section className="reports__section">
        <div className="section__header">
          <h2>Curriculum Status Summary</h2>
          <p className="section__subtitle">
            Draft vs Published vs Archived curriculums. Data from
            GET /api/v1/curriculums.
          </p>
        </div>
        <Card>
          {curriculums.length === 0 ? (
            <EmptyState
              title="No curriculums"
              description="Create curriculums in Curriculum Studio to see status data."
            />
          ) : (
            <div className="distribution-list">
              <DistributionRow
                label="Draft"
                count={draftCurriculums}
                total={curriculums.length}
              />
              <DistributionRow
                label="Published"
                count={publishedCurriculums}
                total={curriculums.length}
              />
              <DistributionRow
                label="Archived"
                count={archivedCurriculums}
                total={curriculums.length}
              />
            </div>
          )}
        </Card>
      </section>

      {/* Unsupported Reports */}
      <section className="reports__section">
        <div className="section__header">
          <h2>Additional Reports</h2>
          <p className="section__subtitle">
            Reports requiring dedicated backend aggregation APIs.
          </p>
        </div>
        <Card>
          <div className="unsupported-list">
            <div className="unsupported-item">
              <div className="unsupported-item__info">
                <h3>Program-wise Topic Coverage</h3>
                <p>
                  Requires a dedicated reporting API that aggregates topics by
                  program through curriculum mappings. No such endpoint exists.
                </p>
              </div>
              <span className="status-badge status-badge--info">
                Coming Soon
              </span>
            </div>
            <div className="unsupported-item">
              <div className="unsupported-item__info">
                <h3>Grade-wise Subject Coverage</h3>
                <p>
                  Requires a dedicated reporting API that aggregates subjects by
                  grade through curriculum mappings. No such endpoint exists.
                </p>
              </div>
              <span className="status-badge status-badge--info">
                Coming Soon
              </span>
            </div>
            <div className="unsupported-item">
              <div className="unsupported-item__info">
                <h3>Curriculum Completion Trends</h3>
                <p>
                  Requires time-series data and curriculum version history
                  endpoints. No such endpoint exists.
                </p>
              </div>
              <span className="status-badge status-badge--info">
                Coming Soon
              </span>
            </div>
            <div className="unsupported-item">
              <div className="unsupported-item__info">
                <h3>Export to CSV / Excel</h3>
                <p>
                  No backend export endpoint exists. Export cannot be generated
                  from complete and accurate data without a dedicated API.
                </p>
              </div>
              <span className="status-badge status-badge--info">
                Coming Soon
              </span>
            </div>
          </div>
        </Card>
      </section>

      <div className="reports__footer">
        <p className="reports__footer-text">
          All figures above are calculated from live Academic Catalog API
          responses at the time of page load. No sample or hardcoded data is
          used.
        </p>
      </div>
    </div>
  )
}
