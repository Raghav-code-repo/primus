import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { FoundationWizard } from '../../../components/academic-catalog/FoundationWizard'
import { ProgramManagement } from '../../../components/academic-catalog/ProgramManagement'
import { GradeManagement } from '../../../components/academic-catalog/GradeManagement'
import { SubjectManagement } from '../../../components/academic-catalog/SubjectManagement'

import { programApi, gradeApi } from '../../../api/academicCatalogApi'

type Section = 'programs' | 'grades' | 'subjects'

const SECTIONS: { key: Section; label: string; stepIndex: number }[] = [
  { key: 'programs', label: 'Programs', stepIndex: 0 },
  { key: 'grades', label: 'Grades', stepIndex: 1 },
  { key: 'subjects', label: 'Subjects', stepIndex: 2 },
]

export function FoundationSetupPage() {
  const [searchParams] = useSearchParams()
  const tabParam = searchParams.get('tab') as Section | null
  const [activeSection, setActiveSection] = useState<Section>(tabParam || 'programs')
  const [programCount, setProgramCount] = useState<number | null>(null)
  const [gradeCount, setGradeCount] = useState<number | null>(null)
  const [loadingCounts, setLoadingCounts] = useState(true)

  const loadCounts = useCallback(async () => {
    setLoadingCounts(true)
    try {
      const [programs, grades] = await Promise.all([
        programApi.listPrograms(),
        gradeApi.listGrades(),
      ])
      setProgramCount(programs.length)
      setGradeCount(grades.length)
    } catch {
      // Non-fatal: tabs will remain disabled until counts resolve
      setProgramCount(0)
      setGradeCount(0)
    } finally {
      setLoadingCounts(false)
    }
  }, [])

  useEffect(() => {
    loadCounts()
  }, [loadCounts])

  const activeStepIndex = SECTIONS.find((s) => s.key === activeSection)?.stepIndex ?? 0

  const isSectionDisabled = useCallback(
    (key: Section): boolean => {
      if (loadingCounts) return key !== 'programs'
      if (key === 'grades') return programCount === 0
      if (key === 'subjects') return gradeCount === 0
      return false
    },
    [loadingCounts, programCount, gradeCount],
  )

  const handleSectionChange = useCallback((key: Section) => {
    if (isSectionDisabled(key)) return
    setActiveSection(key)
  }, [isSectionDisabled])

  const isSectionActive = (key: Section) => activeSection === key

  return (
    <div className="page foundation-setup-page page-container">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Academic Catalog</p>
          <h1 className="page__title">Foundation Setup</h1>
          <p className="page__description">
            Set up the academic foundation: programs, grades, and subjects.
            Complete the steps in order to configure your institution&rsquo;s
            academic structure.
          </p>
        </div>
      </header>

      <FoundationWizard
        activeStepIndex={activeStepIndex}
        onStepClick={(index: number) => {
          const section = SECTIONS[index]
          if (section && !isSectionDisabled(section.key)) {
            setActiveSection(section.key)
          }
        }}
      />

      <nav className="foundation-tabs" aria-label="Foundation setup sections">
        {SECTIONS.map((section) => {
          const disabled = isSectionDisabled(section.key)
          return (
            <button
              key={section.key}
              type="button"
              disabled={disabled}
              className={`foundation-tab${isSectionActive(section.key) ? ' foundation-tab--active' : ''}${disabled ? ' foundation-tab--disabled' : ''}`}
              onClick={() => handleSectionChange(section.key)}
              aria-pressed={isSectionActive(section.key)}
              role="tab"
              aria-selected={isSectionActive(section.key)}
              aria-disabled={disabled}
            >
              {section.label}
              {disabled && section.key === 'grades' && (
                <span className="tab-hint">Create a program first</span>
              )}
              {disabled && section.key === 'subjects' && (
                <span className="tab-hint">Create a grade first</span>
              )}
            </button>
          )
        })}
      </nav>

      {loadingCounts && (
        <div className="loading-counts">
          <p>Loading foundation data…</p>
        </div>
      )}

      <section className="foundation-content">
        {activeSection === 'programs' && <ProgramManagement />}
        {activeSection === 'grades' && <GradeManagement />}
        {activeSection === 'subjects' && <SubjectManagement />}
      </section>
    </div>
  )
}
