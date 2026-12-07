/**
 * Reports Courses Page.
 *
 * Course and curriculum data analytics with table view.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'

import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import { PageHeader } from '../../components/PageHeader'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/ui/badge'
import {
  programApi,
  gradeApi,
  subjectApi,
} from '../../api/academicCatalogApi'

export function ReportsCoursesPage() {
  const { toast } = useToast()
  const [programs, setPrograms] = useState<any[]>([])
  const [grades, setGrades] = useState<any[]>([])
  const [subjects, setSubjects] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [programData, gradeData, subjectData] = await Promise.all([
        programApi.listPrograms(),
        gradeApi.listGrades(),
        subjectApi.listSubjects(),
      ])
      setPrograms(programData)
      setGrades(gradeData)
      setSubjects(subjectData)
    } catch (err: any) {
      setError(err?.message || 'Failed to load course data.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filteredPrograms = useMemo(() => {
    if (!searchQuery.trim()) return programs
    const q = searchQuery.toLowerCase()
    return programs.filter(
      (p) =>
        p.programName.toLowerCase().includes(q) ||
        p.programCode.toLowerCase().includes(q),
    )
  }, [programs, searchQuery])

  if (loading) {
    return (
      <div className="page page--centered" style={{ padding: '4rem 0' }}>
        <PageHeader title="Course Reports" subtitle="Course and curriculum analytics" backTo="/admin/dashboard" />
        <Spinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="page page--centered" style={{ padding: '4rem 0' }}>
        <PageHeader title="Course Reports" subtitle="Course and curriculum analytics" backTo="/admin/dashboard" />
        <Alert variant="error" title="Load failed">{error}</Alert>
      </div>
    )
  }

  return (
    <div className="page page--with-header">
      <PageHeader
        title="Course Reports"
        subtitle="Course catalog, grades, and curriculum analytics."
        backTo="/admin/dashboard"
      />

      <div className="page__body">
        <div className="reports-toolbar">
          <div className="toolbar-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search courses and subjects…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control"
            />
          </div>
          <div className="toolbar-count">
            <span className="count-badge">
              {programs.length} programs &nbsp;|&nbsp; {grades.length} grades &nbsp;|&nbsp; {subjects.length} subjects
            </span>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Program</th>
                <th>Code</th>
                <th>Category</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredPrograms.map((program) => (
                <tr key={program.id}>
                  <td>{program.programName}</td>
                  <td>{program.programCode}</td>
                  <td>{program.programCategory}</td>
                  <td>
                    <Badge variant="success" size="sm">Active</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
