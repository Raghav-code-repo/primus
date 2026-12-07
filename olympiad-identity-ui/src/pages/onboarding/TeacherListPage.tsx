/**
 * Teacher Management page.
 *
 * Lists users with the TEACHER role and allows administrators to create new
 * teacher accounts.
 *
 * Backend integration:
 *   - Identity Service: create user account, assign TEACHER role, list users
 *   - Teacher Service: NO dedicated backend API exists. Teacher profile
 *     details (qualifications, subjects, experience) cannot be managed
 *     through the current backend APIs.
 *   - Academic Catalog: Programs, Grades, Subjects for dropdown reference
 *
 * NOTE: Teacher-specific profile fields are not supported by the existing
 * backend APIs. The onboarding flow creates the user account and assigns the
 * TEACHER role. Profile completion requires backend APIs that do not yet
 * exist.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, CheckCircle2, XCircle, Search, RefreshCw, Presentation } from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Modal } from '../../components/ui/modal'
import { Badge } from '../../components/ui/badge'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import { PageHeader } from '../../components/PageHeader'
import { FormField } from '../../components/FormField'
import { EmptyState } from '../../components/EmptyState'
import { Alert } from '../../components/Alert'
import {
  onboardingUserService,
} from '../../api/onboardingApi'
import type { OnboardingUser, OnboardingRole } from '../../types/onboarding'
import { ACCOUNT_STATUSES, ONBOARDING_ROLES } from '../../types/onboarding'

type AccountStatus = (typeof ACCOUNT_STATUSES)[number]['value']

export function TeacherListPage() {
  const { toast } = useToast()
  const [users, setUsers] = useState<OnboardingUser[]>([])
  const [roles, setRoles] = useState<OnboardingRole[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [formData, setFormData] = useState<{
    email: string
    password: string
    firstName: string
    lastName: string
    role: string
    status: AccountStatus
  }>({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    role: 'TEACHER',
    status: 'ACTIVE',
  })
  const [saving, setSaving] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'activate' | 'deactivate' | null>(null)
  const [confirmTargetId, setConfirmTargetId] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await onboardingUserService.listUsers()
      const teacherUsers = data.filter((u: OnboardingUser) =>
        u.roles.includes('TEACHER')
      )
      setUsers(teacherUsers)
    } catch (err: any) {
      setError(err?.message || 'Failed to load teachers.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  const loadRoles = useCallback(async () => {
    try {
      const data = await onboardingUserService.listRoles()
      setRoles(data)
    } catch (err: any) {
      console.warn('Failed to load roles:', err)
    }
  }, [])

  useEffect(() => {
    loadUsers()
    loadRoles()
  }, [loadUsers, loadRoles])

  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users
    const q = searchQuery.toLowerCase()
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.firstName.toLowerCase().includes(q) ||
        u.lastName.toLowerCase().includes(q),
    )
  }, [users, searchQuery])

  const handleCreate = () => {
    setEditingUserId(null)
    setFormData({
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      role: 'TEACHER',
      status: 'ACTIVE',
    })
    setModalOpen(true)
  }

  const handleEdit = (user: OnboardingUser) => {
    setEditingUserId(user.id)
    setFormData({
      email: user.email,
      password: '',
      firstName: user.firstName,
      lastName: user.lastName,
      role: (user.roles.find((r) => ['STUDENT', 'TEACHER', 'ADMIN'].includes(r)) || 'TEACHER') as string,
      status: user.status as AccountStatus,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editingUserId) {
        await onboardingUserService.updateUser(editingUserId, {
          firstName: formData.firstName,
          lastName: formData.lastName,
        })
      } else {
        const created = await onboardingUserService.createUser({
          email: formData.email,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
        })
        const teacherRole = roles.find((r) => r.name === 'TEACHER')
        if (teacherRole) {
          await onboardingUserService.assignRole(created.id, teacherRole.id)
        }
        toast({ variant: 'success', title: 'Created', description: 'Teacher account created successfully.' })
      }
      setModalOpen(false)
      await loadUsers()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Save failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleActivate = (id: string) => {
    setConfirmTargetId(id)
    setConfirmAction('activate')
    setConfirmOpen(true)
  }

  const handleDeactivate = (id: string) => {
    setConfirmTargetId(id)
    setConfirmAction('deactivate')
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    if (!confirmTargetId || !confirmAction) return
    try {
      if (confirmAction === 'activate') {
        await onboardingUserService.updateUserStatus(confirmTargetId, 'ACTIVE')
        toast({ variant: 'success', title: 'Activated', description: 'Teacher account activated.' })
      } else if (confirmAction === 'deactivate') {
        await onboardingUserService.updateUserStatus(confirmTargetId, 'INACTIVE')
        toast({ variant: 'success', title: 'Deactivated', description: 'Teacher account deactivated.' })
      }
      setConfirmOpen(false)
      setConfirmTargetId(null)
      setConfirmAction(null)
      await loadUsers()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      setConfirmOpen(false)
    }
  }

  const statusVariant = (status: AccountStatus) => {
    switch (status) {
      case 'ACTIVE': return 'success'
      case 'INACTIVE': return 'archived'
      default: return 'neutral'
    }
  }

  const headerActions = (
    <Button
      variant="primary"
      size="sm"
      onClick={handleCreate}
      disabled={loading || saving}
    >
      {saving ? <RefreshCw size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}{' '}
      Add Teacher
    </Button>
  )

  return (
    <div className="page page--with-header">
      <PageHeader
        title="Teacher Management"
        subtitle="Register and manage teachers and their academic assignments."
        backTo="/dashboard"
        actions={headerActions}
      />

      <Alert variant="info" title="Backend API notice">
        Teacher profile details (qualifications, subjects, experience) are
        not supported by the existing backend APIs. This screen creates the
        user account and assigns the TEACHER role. Profile completion
        requires backend APIs that do not yet exist.
      </Alert>

      <div className="page__body">
        <div className="onboarding-toolbar">
          <div className="toolbar-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by name or email…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control"
            />
          </div>
          <div className="toolbar-count">
            <span className="count-badge">
              {filteredUsers.length} teacher{filteredUsers.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {loading && (
          <div className="page--centered" style={{ padding: '4rem 0' }}>
            <Spinner size="lg" />
          </div>
        )}

        {!loading && error && (
          <Alert variant="error" title="Load failed">
            {error}
          </Alert>
        )}

        {!loading && !error && filteredUsers.length === 0 && (
          <div className="page page--centered" style={{ padding: '4rem 0' }}>
            <EmptyState
              title="No teachers found"
              description={
                searchQuery.trim()
                  ? 'No teachers match your search criteria.'
                  : 'Get started by creating your first teacher account.'
              }
              action={
                !searchQuery.trim() && (
                  <Button variant="primary" size="sm" onClick={handleCreate}>
                    <Plus size={16} strokeWidth={2} /> Add Teacher
                  </Button>
                )
              }
            />
          </div>
        )}

        {!loading && !error && filteredUsers.length > 0 && (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="table-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <Presentation size={14} strokeWidth={2} className="text-muted" aria-hidden="true" />
                        <span>{user.firstName} {user.lastName}</span>
                      </div>
                    </td>
                    <td>{user.email}</td>
                    <td>
                      <Badge variant="success" size="sm">Teacher</Badge>
                    </td>
                    <td>
                      <Badge variant={statusVariant(user.status as AccountStatus)} size="sm">
                        {user.status}
                      </Badge>
                    </td>
                    <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                    <td className="table-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(user)}
                        title="Edit"
                      >
                        <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      {user.status === 'ACTIVE' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeactivate(user.id)}
                          title="Deactivate"
                        >
                          <XCircle size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleActivate(user.id)}
                          title="Activate"
                        >
                          <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUserId ? 'Edit Teacher' : 'Create Teacher Account'}
        subtitle={
          editingUserId
            ? 'Modify the teacher account details.'
            : 'Create a new teacher account and assign the TEACHER role.'
        }
      >
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="space-y-4">
            <FormField
              id="firstName"
              label="First Name"
              required
            >
              {({ id }) => (
                <input
                  id={id}
                  type="text"
                  className="form-control"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                />
              )}
            </FormField>
            <FormField
              id="lastName"
              label="Last Name"
              required
            >
              {({ id }) => (
                <input
                  id={id}
                  type="text"
                  className="form-control"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                />
              )}
            </FormField>
            <FormField
              id="email"
              label="Email Address"
              required
              hint="The teacher's login email"
            >
              {({ id }) => (
                <input
                  id={id}
                  type="email"
                  className="form-control"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              )}
            </FormField>
            <FormField
              id="password"
              label="Password"
              required={!editingUserId}
              hint="Temporary password - teacher will change on first login"
            >
              {({ id }) => (
                <input
                  id={id}
                  type="password"
                  className="form-control"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              )}
            </FormField>
            <FormField
              id="role"
              label="Role"
              required
              hint="Assign the TEACHER role for teacher accounts"
            >
              {({ id }) => (
                <select id={id} className="form-control form-control--select" value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value as string })}>
                  {ONBOARDING_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField
              id="status"
              label="Account Status"
              required
            >
              {({ id }) => (
                <select id={id} className="form-control form-control--select" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as AccountStatus })}>
                  {ACCOUNT_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
          </div>

          <div className="modal-form__actions">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={saving}>
              {saving ? <RefreshCw size={16} strokeWidth={2} /> : <SaveIcon size={16} strokeWidth={2} />}{' '}
              {editingUserId ? 'Update' : 'Create Account'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={confirmAction === 'activate' ? 'Activate Teacher' : 'Deactivate Teacher'}
        subtitle={
          confirmAction === 'activate'
            ? 'Activate this teacher account to allow login.'
            : 'Deactivate this teacher account to prevent login.'
        }
      >
        <div className="modal-form__actions">
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant={confirmAction === 'activate' ? 'primary' : 'danger'}
            size="sm"
            onClick={handleConfirm}
            disabled={saving}
          >
            {confirmAction === 'activate' ? 'Activate' : 'Deactivate'}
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
