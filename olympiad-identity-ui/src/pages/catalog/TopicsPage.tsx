import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, CheckCircle2, XCircle, Search, RefreshCw } from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Badge } from '../../components/ui/badge'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import {
  topicApi,
  subtopicApi,
  subjectApi,
} from '../../api/academicCatalogApi'
import type { Topic, Subject, Subtopic } from '../../types/academicCatalog'
import { FormField } from '../../components/FormField'

type CatalogStatus = Topic['status']

const STATUS_BADGE: Record<CatalogStatus, 'draft' | 'success' | 'archived'> = {
  DRAFT: 'draft',
  ACTIVE: 'success',
  ARCHIVED: 'archived',
}

type Tab = 'topics' | 'subtopics'

export function CatalogTopicsPage() {
  const { toast } = useToast()
  const [topics, setTopics] = useState<Topic[]>([])
  const [subtopics, setSubtopics] = useState<Subtopic[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('topics')

  // Topics tab state
  const [topicsSearchQuery, setTopicsSearchQuery] = useState('')
  const [topicsPage, setTopicsPage] = useState(1)

  // Subtopics tab state
  const [subtopicsSearchQuery, setSubtopicsSearchQuery] = useState('')
  const [subtopicsPage, setSubtopicsPage] = useState(1)

  // Create/Edit modal state (shared)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState<any>({
    subjectId: 0,
    topicId: 0,
    topicName: '',
    topicDescription: '',
    subtopicName: '',
    subtopicDescription: '',
  })
  const [saving, setSaving] = useState(false)

  // Confirm delete/activate state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'delete' | 'activate' | null>(null)
  const [confirmTargetId, setConfirmTargetId] = useState<number | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [topicData, subjectData, subtopicData] = await Promise.all([
        topicApi.listTopics(),
        subjectApi.listSubjects(),
        subtopicApi.listSubtopics(),
      ])
      setSubjects(subjectData)
      setTopics(topicData)
      setSubtopics(subtopicData)
    } catch (err: any) {
      setError(err?.message || 'Failed to load data.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadData()
  }, [loadData])

  // ── Topics tab filtered data ──
  const filteredTopics = useMemo(() => {
    const start = (topicsPage - 1) * 10
    let filtered = topics
    if (topicsSearchQuery.trim()) {
      const q = topicsSearchQuery.toLowerCase()
      filtered = topics.filter(
        (t) =>
          t.topicName.toLowerCase().includes(q) ||
          t.topicCode.toLowerCase().includes(q),
      )
    }
    return filtered.slice(start, start + 10)
  }, [topics, topicsSearchQuery, topicsPage])

  const topicsTotalPages = Math.ceil(
    topics.filter((t) =>
      topicsSearchQuery.trim()
        ? t.topicName.toLowerCase().includes(topicsSearchQuery.toLowerCase()) ||
          t.topicCode.toLowerCase().includes(topicsSearchQuery.toLowerCase())
        : true,
    ).length / 10,
  ) || 1

  // ── Subtopics tab filtered data ──
  const filteredSubtopics = useMemo(() => {
    const start = (subtopicsPage - 1) * 10
    let filtered = subtopics
    if (subtopicsSearchQuery.trim()) {
      const q = subtopicsSearchQuery.toLowerCase()
      filtered = subtopics.filter(
        (s) =>
          s.subtopicName.toLowerCase().includes(q) ||
          s.subtopicCode.toLowerCase().includes(q),
      )
    }
    return filtered.slice(start, start + 10)
  }, [subtopics, subtopicsSearchQuery, subtopicsPage])

  const subtopicsTotalPages = Math.ceil(
    subtopics.filter((s) =>
      subtopicsSearchQuery.trim()
        ? s.subtopicName.toLowerCase().includes(subtopicsSearchQuery.toLowerCase()) ||
          s.subtopicCode.toLowerCase().includes(subtopicsSearchQuery.toLowerCase())
        : true,
    ).length / 10,
  ) || 1

  const getSubjectName = (subjectId: number) => {
    const s = subjects.find((s) => s.id === subjectId)
    return s ? s.subjectName : 'Unknown'
  }

  const getTopicName = (topicId: number) => {
    const t = topics.find((t) => t.id === topicId)
    return t ? t.topicName : 'Unknown'
  }

  // ── Topic create/edit ──
  const handleCreateTopic = () => {
    setEditing(false)
    setFormData({
      subjectId: 0,
      topicId: 0,
      topicName: '',
      topicDescription: '',
      subtopicName: '',
      subtopicDescription: '',
    })
    setModalOpen(true)
  }

  const handleEditTopic = (topic: Topic) => {
    setEditing(true)
    setFormData({
      subjectId: topic.subjectId,
      topicName: topic.topicName,
      topicDescription: topic.topicDescription,
      subtopicName: '',
      subtopicDescription: '',
    })
    setModalOpen(true)
  }

  const handleSubmitTopic = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing && formData.topicName) {
        const target = topics.find(
          (t) =>
            t.topicName === formData.topicName &&
            t.subjectId === formData.subjectId,
        )
        if (target) {
          await topicApi.updateTopic(target.id, formData)
        }
      } else {
        await topicApi.createTopic(formData)
      }
      setModalOpen(false)
      await loadData()
      toast({ variant: 'success', title: 'Saved', description: 'Topic saved successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Save failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteTopic = (id: number) => {
    setConfirmTargetId(id)
    setConfirmAction('delete')
    setConfirmOpen(true)
  }

  const handleActivateTopic = (id: number) => {
    setConfirmTargetId(id)
    setConfirmAction('activate')
    setConfirmOpen(true)
  }

  // ── Subtopic create/edit ──
  const handleCreateSubtopic = () => {
    setEditing(false)
    setFormData({
      subjectId: 0,
      topicId: 0,
      topicName: '',
      topicDescription: '',
      subtopicName: '',
      subtopicDescription: '',
    })
    setModalOpen(true)
  }

  const handleEditSubtopic = (subtopic: Subtopic) => {
    setEditing(true)
    setFormData({
      subjectId: 0,
      topicId: subtopic.topicId,
      topicName: '',
      topicDescription: '',
      subtopicName: subtopic.subtopicName,
      subtopicDescription: subtopic.subtopicDescription,
    })
    setModalOpen(true)
  }

  const handleSubmitSubtopic = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing && formData.subtopicName) {
        const target = subtopics.find(
          (s) =>
            s.subtopicName === formData.subtopicName &&
            s.topicId === formData.topicId,
        )
        if (target) {
          await subtopicApi.updateSubtopic(target.id, formData)
        }
      } else {
        await subtopicApi.createSubtopic(formData)
      }
      setModalOpen(false)
      await loadData()
      toast({ variant: 'success', title: 'Saved', description: 'Subtopic saved successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Save failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteSubtopic = (id: number) => {
    setConfirmTargetId(id)
    setConfirmAction('delete')
    setConfirmOpen(true)
  }

  const handleActivateSubtopic = (id: number) => {
    setConfirmTargetId(id)
    setConfirmAction('activate')
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    if (!confirmTargetId || !confirmAction) return
    try {
      if (activeTab === 'topics') {
        if (confirmAction === 'delete') {
          await topicApi.deleteTopic(confirmTargetId)
          toast({ variant: 'success', title: 'Deleted', description: 'Topic deleted successfully.' })
        } else if (confirmAction === 'activate') {
          await topicApi.activateTopic(confirmTargetId)
          toast({ variant: 'success', title: 'Activated', description: 'Topic activated successfully.' })
        }
      } else {
        if (confirmAction === 'delete') {
          await subtopicApi.deleteSubtopic(confirmTargetId)
          toast({ variant: 'success', title: 'Deleted', description: 'Subtopic deleted successfully.' })
        } else if (confirmAction === 'activate') {
          await subtopicApi.activateSubtopic(confirmTargetId)
          toast({ variant: 'success', title: 'Activated', description: 'Subtopic activated successfully.' })
        }
      }
      setConfirmOpen(false)
      setConfirmTargetId(null)
      setConfirmAction(null)
      await loadData()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      setConfirmOpen(false)
    }
  }

  const statusColor = (status: CatalogStatus): string => {
    switch (status) {
      case 'ACTIVE': return 'text-success'
      case 'DRAFT': return 'text-warning'
      case 'ARCHIVED': return 'text-muted'
      default: return 'text-muted'
    }
  }

  return (
    <div className="page page--with-header">
      <header className="page__header">
        <div className="page__header-inner">
          <h1 className="page__title">Content Library</h1>
          <p className="page__subtitle">
            Manage academic topics and subtopics. Topics belong to subjects; subtopics belong to topics.
          </p>
        </div>
        <div className="page__actions">
          <div className="catalog-tabs">
            <Button
              variant={activeTab === 'topics' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('topics')}
            >
              Topics
            </Button>
            <Button
              variant={activeTab === 'subtopics' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('subtopics')}
            >
              Subtopics
            </Button>
          </div>
          {activeTab === 'topics' && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleCreateTopic}
              disabled={loading || saving}
            >
              {saving ? <RefreshCw size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}{' '}
              Add Topic
            </Button>
          )}
          {activeTab === 'subtopics' && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleCreateSubtopic}
              disabled={loading || saving}
            >
              {saving ? <RefreshCw size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}{' '}
              Add Subtopic
            </Button>
          )}
        </div>
      </header>

      <div className="page__body">
        {activeTab === 'topics' && (
          <>
            <div className="catalog-toolbar">
              <div className="catalog-search">
                <Search size={16} strokeWidth={2} aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Search topics by name or code…"
                  value={topicsSearchQuery}
                  onChange={(e) => {
                    setTopicsSearchQuery(e.target.value)
                    setTopicsPage(1)
                  }}
                  className="form-control"
                />
              </div>
              <div className="catalog-pagination">
                <span className="pagination-info">
                  Page {topicsPage} of {topicsTotalPages} &middot; {topics.length} topics
                </span>
                <div className="pagination-controls">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={topicsPage === 1 || loading}
                    onClick={() => setTopicsPage(topicsPage - 1)}
                  >
                    Prev
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={topicsPage >= topicsTotalPages || loading}
                    onClick={() => setTopicsPage(topicsPage + 1)}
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

            {!loading && !error && topics.length === 0 && (
              <div className="page page--centered" style={{ padding: '4rem 0' }}>
                <div className="empty-state">
                  <XCircle size={48} strokeWidth={2} className="empty-state__icon" />
                  <h3 className="empty-state__title">No topics found</h3>
                  <p className="empty-state__description">
                    {topicsSearchQuery.trim()
                      ? 'No topics match your search.'
                      : 'Get started by creating your first topic.'}
                  </p>
                  {!topicsSearchQuery.trim() && (
                    <Button variant="primary" size="sm" onClick={handleCreateTopic}>
                      <Plus size={16} strokeWidth={2} /> Add Topic
                    </Button>
                  )}
                </div>
              </div>
            )}

            {!loading && !error && topics.length > 0 && (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Name</th>
                      <th>Subject</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th className="table-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTopics.map((topic) => (
                      <tr key={topic.id}>
                        <td>{topic.topicCode}</td>
                        <td>{topic.topicName}</td>
                        <td>{getSubjectName(topic.subjectId)}</td>
                        <td>
                          <Badge variant={STATUS_BADGE[topic.status]} className={statusColor(topic.status)}>
                            {topic.status}
                          </Badge>
                        </td>
                        <td>{new Date(topic.createdAt).toLocaleDateString()}</td>
                        <td className="table-actions">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditTopic(topic)}
                            title="Edit"
                          >
                            <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                          </Button>
                          {topic.status === 'ACTIVE' ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleActivateTopic(topic.id)}
                              title="Deactivate"
                            >
                              <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleActivateTopic(topic.id)}
                              title="Activate"
                            >
                              <XCircle size={16} strokeWidth={2} aria-hidden="true" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteTopic(topic.id)}
                            title="Delete"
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

        {activeTab === 'subtopics' && (
          <>
            <div className="catalog-toolbar">
              <div className="catalog-search">
                <Search size={16} strokeWidth={2} aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Search subtopics by name or code…"
                  value={subtopicsSearchQuery}
                  onChange={(e) => {
                    setSubtopicsSearchQuery(e.target.value)
                    setSubtopicsPage(1)
                  }}
                  className="form-control"
                />
              </div>
              <div className="catalog-pagination">
                <span className="pagination-info">
                  Page {subtopicsPage} of {subtopicsTotalPages} &middot; {subtopics.length} subtopics
                </span>
                <div className="pagination-controls">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={subtopicsPage === 1 || loading}
                    onClick={() => setSubtopicsPage(subtopicsPage - 1)}
                  >
                    Prev
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={subtopicsPage >= subtopicsTotalPages || loading}
                    onClick={() => setSubtopicsPage(subtopicsPage + 1)}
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

            {!loading && !error && subtopics.length === 0 && (
              <div className="page page--centered" style={{ padding: '4rem 0' }}>
                <div className="empty-state">
                  <XCircle size={48} strokeWidth={2} className="empty-state__icon" />
                  <h3 className="empty-state__title">No subtopics found</h3>
                  <p className="empty-state__description">
                    {subtopicsSearchQuery.trim()
                      ? 'No subtopics match your search.'
                      : 'Get started by creating your first subtopic.'}
                  </p>
                  {!subtopicsSearchQuery.trim() && (
                    <Button variant="primary" size="sm" onClick={handleCreateSubtopic}>
                      <Plus size={16} strokeWidth={2} /> Add Subtopic
                    </Button>
                  )}
                </div>
              </div>
            )}

            {!loading && !error && subtopics.length > 0 && (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Name</th>
                      <th>Topic</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th className="table-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubtopics.map((subtopic) => (
                      <tr key={subtopic.id}>
                        <td>{subtopic.subtopicCode}</td>
                        <td>{subtopic.subtopicName}</td>
                        <td>{getTopicName(subtopic.topicId)}</td>
                        <td>
                          <Badge variant={STATUS_BADGE[subtopic.status]} className={statusColor(subtopic.status)}>
                            {subtopic.status}
                          </Badge>
                        </td>
                        <td>{new Date(subtopic.createdAt).toLocaleDateString()}</td>
                        <td className="table-actions">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditSubtopic(subtopic)}
                            title="Edit"
                          >
                            <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                          </Button>
                          {subtopic.status === 'ACTIVE' ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleActivateSubtopic(subtopic.id)}
                              title="Deactivate"
                            >
                              <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleActivateSubtopic(subtopic.id)}
                              title="Activate"
                            >
                              <XCircle size={16} strokeWidth={2} aria-hidden="true" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteSubtopic(subtopic.id)}
                            title="Delete"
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
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? (activeTab === 'topics' ? 'Edit Topic' : 'Edit Subtopic') : (activeTab === 'topics' ? 'Create Topic' : 'Create Subtopic')}
        subtitle={
          activeTab === 'topics'
            ? (editing ? 'Modify an existing topic' : 'Add a new topic')
            : (editing ? 'Modify an existing subtopic' : 'Add a new subtopic')
        }
      >
        <form onSubmit={activeTab === 'topics' ? handleSubmitTopic : handleSubmitSubtopic} className="modal-form">
          {activeTab === 'topics' ? (
            <>
              <FormField
                id="subjectId"
                label="Subject"
                required
                hint="Select the subject this topic belongs to"
              >
                {({ id }) => (
                  <select id={id} className="form-control form-control--select" value={formData.subjectId} onChange={(e) => setFormData({ ...formData, subjectId: parseInt(e.target.value) || 0 })}>
                    <option value="">Select a subject</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subjectName} ({s.subjectCode})
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
            </>
          ) : (
            <>
              <FormField
                id="topicId"
                label="Topic"
                required
                hint="Select the topic this subtopic belongs to"
              >
                {({ id }) => (
                  <select id={id} className="form-control form-control--select" value={formData.topicId} onChange={(e) => setFormData({ ...formData, topicId: parseInt(e.target.value) || 0 })}>
                    <option value="">Select a topic</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.topicName} ({t.topicCode})
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
            </>
          )}
          <FormField
            id={activeTab === 'topics' ? 'topicName' : 'subtopicName'}
            label={activeTab === 'topics' ? 'Topic Name' : 'Subtopic Name'}
            required
            hint={activeTab === 'topics'
              ? 'Full name, e.g. Algebra, Organic Chemistry'
              : 'Full name, e.g. Quadratic Equations, Chemical Bonding'}
          >
            {({ id }) => (
              <input
                id={id}
                type="text"
                className="form-control"
                value={formData.topicName || formData.subtopicName || ''}
                onChange={(e) => {
                  if (activeTab === 'topics') {
                    setFormData({ ...formData, topicName: e.target.value })
                  } else {
                    setFormData({ ...formData, subtopicName: e.target.value })
                  }
                }}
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
                value={formData.topicDescription || formData.subtopicDescription || ''}
                onChange={(e) => {
                  if (activeTab === 'topics') {
                    setFormData({ ...formData, topicDescription: e.target.value })
                  } else {
                    setFormData({ ...formData, subtopicDescription: e.target.value })
                  }
                }}
              />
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
        title={
          activeTab === 'topics'
            ? (confirmAction === 'delete' ? 'Delete Topic' : 'Activate Topic')
            : (confirmAction === 'delete' ? 'Delete Subtopic' : 'Activate Subtopic')
        }
        subtitle={
          activeTab === 'topics'
            ? (confirmAction === 'delete'
              ? 'This action cannot be undone.'
              : 'Activate this topic to make it available for selection.')
            : (confirmAction === 'delete'
              ? 'This action cannot be undone.'
              : 'Activate this subtopic to make it available for selection.')
        }
      >
        <div className="modal-form__actions">
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant={confirmAction === 'delete' ? 'danger' : 'primary'}
            size="sm"
            onClick={handleConfirm}
            disabled={saving}
          >
            {confirmAction === 'delete' ? 'Delete' : 'Activate'}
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
