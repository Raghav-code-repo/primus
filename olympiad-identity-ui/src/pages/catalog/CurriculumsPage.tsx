import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, Trash2, Search, RefreshCw } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import {
  curriculumApi,
} from '../../api/academicCatalogApi'
import type { CurriculumVersion } from '../../types/academicCatalog'
import { FormField } from '../../components/FormField'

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

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(false)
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

  useEffect(() => {
    loadCurriculums()
  }, [loadCurriculums])

  const filteredCurriculums = useMemo(() => {
    const start = (page - 1) * 10
    return curriculums.slice(start, start + 10)
  }, [curriculums, page])

  const totalPages = Math.ceil(curriculums.length / 10) || 1

  const handleCreate = () => {
    setEditing(false)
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

  const handleEdit = (curriculum: CurriculumVersion) => {
    setEditing(true)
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
      if (editing && formData.versionNo) {
        await curriculumApi.updateCurriculum(formData.versionNo, formData as any)
      } else {
        await curriculumApi.createCurriculum(formData as any)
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
                        <td>#{c.programId}</td>
                        <td>#{c.gradeId}</td>
                        <td>#{c.subjectId}</td>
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
                            title="Edit"
                          >
                            <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(c.id)}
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
                          className={`panel-item ${c.status === 'PUBLISHED' ? 'panel-item--published' : ''}`}
                        >
                          <div className="panel-item-info">
                            <div className="panel-item-name">{c.versionName}</div>
                            <div className="panel-item-version">{c.versionNo}</div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setActiveTab('syllabus')
                            }}
                            title="Edit curriculum"
                          >
                            <Edit2 size={14} strokeWidth={2} aria-hidden="true" />
                          </Button>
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
                  <div className="panel-list">
                    <div className="panel-empty">
                      Select a curriculum version to manage topics.
                    </div>
                  </div>
                </div>
                <div className="syllabus-builder-panel">
                  <h3 className="panel-title">Curriculum Subtopics</h3>
                  <div className="panel-list">
                    <div className="panel-empty">
                      Select a curriculum topic to manage subtopics.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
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
            label="Program"
            required
            hint="Select the program this curriculum belongs to"
          >
            {({ id }) => (
              <input
                id={id}
                type="number"
                className="form-control"
                placeholder="Program ID"
                value={formData.programId}
                onChange={(e) => setFormData({ ...formData, programId: parseInt(e.target.value) || 0 })}
              />
            )}
          </FormField>
          <FormField
            id="gradeId"
            label="Grade"
            required
            hint="Select the grade this curriculum belongs to"
          >
            {({ id }) => (
              <input
                id={id}
                type="number"
                className="form-control"
                placeholder="Grade ID"
                value={formData.gradeId}
                onChange={(e) => setFormData({ ...formData, gradeId: parseInt(e.target.value) || 0 })}
              />
            )}
          </FormField>
          <FormField
            id="subjectId"
            label="Subject"
            required
            hint="Select the subject this curriculum belongs to"
          >
            {({ id }) => (
              <input
                id={id}
                type="number"
                className="form-control"
                placeholder="Subject ID"
                value={formData.subjectId}
                onChange={(e) => setFormData({ ...formData, subjectId: parseInt(e.target.value) || 0 })}
              />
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
          <Button variant="danger" size="sm" onClick={handleConfirm} disabled={saving}>
            Delete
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
