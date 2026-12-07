/**
 * Reports Content Page.
 *
 * Content Library analytics with topics and subtopics data.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'

import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import { PageHeader } from '../../components/PageHeader'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/ui/badge'
import {
  topicApi,
  subtopicApi,
} from '../../api/academicCatalogApi'

export function ReportsContentPage() {
  const { toast } = useToast()
  const [topics, setTopics] = useState<any[]>([])
  const [subtopics, setSubtopics] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [topicData, subtopicData] = await Promise.all([
        topicApi.listTopics(),
        subtopicApi.listSubtopics(),
      ])
      setTopics(topicData)
      setSubtopics(subtopicData)
    } catch (err: any) {
      setError(err?.message || 'Failed to load content data.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filteredTopics = useMemo(() => {
    if (!searchQuery.trim()) return topics
    const q = searchQuery.toLowerCase()
    return topics.filter(
      (t) =>
        t.topicName.toLowerCase().includes(q) ||
        t.topicCode.toLowerCase().includes(q),
    )
  }, [topics, searchQuery])

  if (loading) {
    return (
      <div className="page page--centered" style={{ padding: '4rem 0' }}>
        <PageHeader title="Content Reports" subtitle="Topic and subtopic analytics" backTo="/admin/dashboard" />
        <Spinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="page page--centered" style={{ padding: '4rem 0' }}>
        <PageHeader title="Content Reports" subtitle="Topic and subtopic analytics" backTo="/admin/dashboard" />
        <Alert variant="error" title="Load failed">{error}</Alert>
      </div>
    )
  }

  return (
    <div className="page page--with-header">
      <PageHeader
        title="Content Reports"
        subtitle="Topic and subtopic content analytics."
        backTo="/admin/dashboard"
      />

      <div className="page__body">
        <div className="reports-toolbar">
          <div className="toolbar-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search topics and subtopics…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control"
            />
          </div>
          <div className="toolbar-count">
            <span className="count-badge">
              {topics.length} topics &nbsp;|&nbsp; {subtopics.length} subtopics
            </span>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Topic</th>
                <th>Code</th>
                <th>Subtopics</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredTopics.map((topic) => (
                <tr key={topic.id}>
                  <td>{topic.topicName}</td>
                  <td>{topic.topicCode}</td>
                  <td>{topic.subtopicCount || 0}</td>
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
