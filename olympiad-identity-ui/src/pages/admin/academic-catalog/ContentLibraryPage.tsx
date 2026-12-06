import { useCallback, useEffect, useState } from 'react'
import { Plus, Edit3, Trash2 } from 'lucide-react'

import { Button } from '../../../components/ui/button'
import { Alert } from '../../../components/Alert'
import { EmptyState } from '../../../components/EmptyState'
import { Spinner } from '../../../components/ui/spinner'
import { useToast } from '../../../hooks/useToast'

import { topicApi, subtopicApi, subjectApi } from '../../../api/academicCatalogApi'
import type { Subject, Topic, Subtopic } from '../../../types/academicCatalog'

import { TopicForm } from '../../../components/academic-catalog/TopicForm'
import { SubtopicForm } from '../../../components/academic-catalog/SubtopicForm'

export function ContentLibraryPage() {
  const { toast } = useToast()
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [subtopics, setSubtopics] = useState<Subtopic[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null)
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null)
  const [loading, setLoading] = useState({
    subjects: false,
    topics: false,
    subtopics: false,
  })
  const [error, setError] = useState<string | null>(null)
  const [topicFormOpen, setTopicFormOpen] = useState(false)
  const [subtopicFormOpen, setSubtopicFormOpen] = useState(false)
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null)
  const [editingSubtopic, setEditingSubtopic] = useState<Subtopic | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const loadSubjects = useCallback(async () => {
    setLoading((prev) => ({ ...prev, subjects: true }))
    setError(null)
    try {
      const data = await subjectApi.listSubjects()
      setSubjects(data)
    } catch (err) {
      setError('Failed to load subjects.')
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load subjects.' })
    } finally {
      setLoading((prev) => ({ ...prev, subjects: false }))
    }
  }, [toast])

  useEffect(() => {
    loadSubjects()
  }, [loadSubjects])

  const loadTopics = useCallback(async () => {
    setLoading((prev) => ({ ...prev, topics: true }))
    try {
      const data = await topicApi.listTopics()
      if (selectedSubjectId) {
        setTopics(data.filter((t) => t.subjectId === selectedSubjectId))
      } else {
        setTopics(data)
      }
      setSelectedTopicId(null)
      setSubtopics([])
    } catch (err) {
      setError('Failed to load topics.')
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load topics.' })
    } finally {
      setLoading((prev) => ({ ...prev, topics: false }))
    }
  }, [selectedSubjectId, toast])

  const loadSubtopics = useCallback(async () => {
    if (!selectedTopicId) {
      setSubtopics([])
      return
    }
    setLoading((prev) => ({ ...prev, subtopics: true }))
    try {
      const data = await subtopicApi.listSubtopics()
      setSubtopics(data.filter((s: Subtopic) => s.topicId === selectedTopicId))
    } catch (err) {
      setError('Failed to load subtopics.')
      toast({ variant: 'error', title: 'Load failed', description: 'Could not load subtopics.' })
    } finally {
      setLoading((prev) => ({ ...prev, subtopics: false }))
    }
  }, [selectedTopicId, toast])

  // Load topics on mount and whenever the selected subject changes
  useEffect(() => {
    loadTopics()
  }, [loadTopics])

  // Load subtopics whenever the selected topic changes
  useEffect(() => {
    loadSubtopics()
  }, [loadSubtopics])

  const handleDeleteTopic = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this topic?')) return
    setDeletingId(id)
    try {
      await topicApi.deleteTopic(id)
      toast({ variant: 'success', title: 'Topic deleted' })
      await loadTopics()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Delete failed', description: apiError.message ?? 'Could not delete topic.' })
    } finally {
      setDeletingId(null)
    }
  }

  const handleActivateTopic = async (id: number) => {
    try {
      await topicApi.activateTopic(id)
      toast({ variant: 'success', title: 'Topic activated' })
      await loadTopics()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Activate failed', description: apiError.message ?? 'Could not activate topic.' })
    }
  }

  const handleDeleteSubtopic = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this subtopic?')) return
    setDeletingId(id)
    try {
      await subtopicApi.deleteSubtopic(id)
      toast({ variant: 'success', title: 'Subtopic deleted' })
      await loadSubtopics()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Delete failed', description: apiError.message ?? 'Could not delete subtopic.' })
    } finally {
      setDeletingId(null)
    }
  }

  const handleActivateSubtopic = async (id: number) => {
    try {
      await subtopicApi.activateSubtopic(id)
      toast({ variant: 'success', title: 'Subtopic activated' })
      await loadSubtopics()
    } catch (err) {
      const apiError = err as any
      toast({ variant: 'error', title: 'Activate failed', description: apiError.message ?? 'Could not activate subtopic.' })
    }
  }

  const selectedTopic = topics.find((t: Topic) => t.id === selectedTopicId)

  const filteredTopics = selectedSubjectId
    ? topics.filter((t: Topic) => t.subjectId === selectedSubjectId)
    : topics
  const filteredSubtopics = selectedTopicId
    ? subtopics.filter((s: Subtopic) => s.topicId === selectedTopicId)
    : subtopics

  if (loading.subjects || loading.topics || loading.subtopics) {
    return (
      <div className="page">
        <Spinner label="Loading content library" />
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
    <div className="page content-library-page">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Academic Catalog</p>
          <h1 className="page__title">Content Library</h1>
          <p className="page__description">
            Manage topics and subtopics by subject. Select a topic on the left
            to view and manage its subtopics on the right.
          </p>
        </div>
      </header>

      <section className="content-workspace">
        <div className="workspace__toolbar">
          <div className="workspace__filter">
            <label className="filter__label">Filter by Subject:</label>
            <select
              className="filter__select"
              value={selectedSubjectId ?? ''}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                const val = e.target.value
                setSelectedSubjectId(val ? Number(val) : null)
                setSelectedTopicId(null)
                setSubtopics([])
              }}
            >
              <option value="">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={String(subject.id)}>
                  {subject.subjectName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="workspace__panels">
          {/* Master Topics - Left Panel */}
          <div className="panel panel--topics">
            <div className="panel__header">
              <span className="panel__title">Master Topics</span>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingTopic(null)
                  setTopicFormOpen(true)
                }}
                disabled={!selectedSubjectId}
              >
                <Plus size={14} strokeWidth={2} /> New Topic
              </Button>
            </div>
            <div className="panel__body">
              {subjects.length === 0 && !selectedSubjectId ? (
                <EmptyState
                  title="No subjects available"
                  description="Please create a subject first in Foundation Setup."
                />
              ) : filteredTopics.length === 0 ? (
                <EmptyState
                  title="No topics found"
                  description={
                    !selectedSubjectId
                      ? 'Select a subject from the filter above to view topics.'
                      : 'Create your first topic to get started.'
                  }
                  action={
                    selectedSubjectId ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setEditingTopic(null)
                          setTopicFormOpen(true)
                        }}
                      >
                        <Plus size={14} strokeWidth={2} /> New Topic
                      </Button>
                    ) : null
                  }
                />
              ) : (
                <ul className="topic-list">
                  {filteredTopics.map((topic: Topic) => {
                    const isSelected = topic.id === selectedTopicId
                    return (
                      <li
                        key={topic.id}
                        className={`topic-item${isSelected ? ' topic-item--selected' : ''}`}
                        onClick={() => {
                          setSelectedTopicId(topic.id)
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e: React.KeyboardEvent) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setSelectedTopicId(topic.id)
                          }
                        }}
                      >
                        <div className="topic-item__content">
                          <span className="topic-item__code">{topic.topicCode}</span>
                          <span className="topic-item__name">{topic.topicName}</span>
                        </div>
                        <div className="topic-item__actions">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e: React.MouseEvent) => {
                              e.stopPropagation()
                              setEditingTopic(topic)
                              setTopicFormOpen(true)
                            }}
                            title="Edit topic"
                          >
                            <Edit3 size={14} strokeWidth={2} />
                          </Button>
                          <button
                            type="button"
                            className={`status-toggle ${topic.status === 'ACTIVE' ? 'status-toggle--on' : 'status-toggle--off'}`}
                            onClick={(e: React.MouseEvent) => {
                              e.stopPropagation()
                              handleActivateTopic(topic.id)
                            }}
                            disabled={deletingId === topic.id}
                            aria-pressed={topic.status === 'ACTIVE'}
                            title={topic.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                          >
                            {topic.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                          </button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e: React.MouseEvent) => {
                              e.stopPropagation()
                              handleDeleteTopic(topic.id)
                            }}
                            disabled={deletingId === topic.id}
                            title="Delete topic"
                          >
                            <Trash2 size={14} strokeWidth={2} />
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Subtopics - Right Panel */}
          <div className="panel panel--subtopics">
            <div className="panel__header">
              <span className="panel__title">
                {selectedTopic ? `Subtopics for ${selectedTopic.topicName}` : 'Subtopics'}
              </span>
              {selectedTopic && (
                <span className="panel__subtitle">
                  ({selectedTopic.topicCode})
                </span>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingSubtopic(null)
                  setSubtopicFormOpen(true)
                }}
                disabled={!selectedTopicId}
              >
                <Plus size={14} strokeWidth={2} /> Add Subtopic
              </Button>
            </div>
            <div className="panel__body">
              {selectedTopicId === null ? (
                <EmptyState
                  title="No topic selected"
                  description="Select a topic from the left panel to view its subtopics."
                />
              ) : filteredSubtopics.length === 0 ? (
                <EmptyState
                  title="No subtopics found"
                  description={
                    selectedTopic
                      ? `Create your first subtopic for ${selectedTopic.topicName}.`
                      : 'No topics available.'
                  }
                  action={
                    selectedTopic ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setEditingSubtopic(null)
                          setSubtopicFormOpen(true)
                        }}
                      >
                        <Plus size={14} strokeWidth={2} /> Add Subtopic
                      </Button>
                    ) : null
                  }
                />
              ) : (
                <ul className="subtopic-list">
                  {filteredSubtopics.map((subtopic: Subtopic) => (
                    <li key={subtopic.id} className="subtopic-item">
                      <div className="subtopic-item__content">
                        <span className="subtopic-item__code">{subtopic.subtopicCode}</span>
                        <span className="subtopic-item__name">{subtopic.subtopicName}</span>
                      </div>
                      <div className="subtopic-item__actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e: React.MouseEvent) => {
                            e.stopPropagation()
                            setEditingSubtopic(subtopic)
                            setSubtopicFormOpen(true)
                          }}
                          title="Edit subtopic"
                        >
                          <Edit3 size={14} strokeWidth={2} />
                        </Button>
                        <button
                          type="button"
                          className={`status-toggle ${subtopic.status === 'ACTIVE' ? 'status-toggle--on' : 'status-toggle--off'}`}
                          onClick={(e: React.MouseEvent) => {
                            e.stopPropagation()
                            handleActivateSubtopic(subtopic.id)
                          }}
                          disabled={deletingId === subtopic.id}
                          aria-pressed={subtopic.status === 'ACTIVE'}
                          title={subtopic.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        >
                          {subtopic.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                        </button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e: React.MouseEvent) => {
                            e.stopPropagation()
                            handleDeleteSubtopic(subtopic.id)
                          }}
                          disabled={deletingId === subtopic.id}
                          title="Delete subtopic"
                        >
                          <Trash2 size={14} strokeWidth={2} />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {topicFormOpen && (
        <TopicForm
          open={topicFormOpen}
          onClose={() => setTopicFormOpen(false)}
          onSave={() => {
            setSelectedTopicId(null)
            setSubtopics([])
            loadTopics()
          }}
          subjectId={selectedSubjectId}
          editing={editingTopic}
        />
      )}

      {subtopicFormOpen && (
        <SubtopicForm
          open={subtopicFormOpen}
          onClose={() => setSubtopicFormOpen(false)}
          onSave={() => loadSubtopics()}
          topicId={selectedTopicId}
          editing={editingSubtopic}
        />
      )}
    </div>
  )
}
