/**
 * Coordinator Management page.
 *
 * Lists users with the COURSE_MANAGER role and allows administrators to create
 * new coordinator (course manager) accounts.
 *
 * Backend integration:
 *   - Identity Service: create user account, assign roles, list users
 *   - Course Manager role: Must exist in the backend (created via Roles &
 *     Permissions). Manages courses in the Olympiad Learning Academy.
 *   - The COORDINATOR role does not exist in the seeded backend roles
 *     (only ADMIN, TEACHER, STUDENT, PARENT are seeded).
 *
 * NOTE: Before course managers can be onboarded, an administrator must create
 * the COURSE_MANAGER role via the Roles & Permissions page. Until then, this
 * screen can create user accounts but cannot assign the COURSE_MANAGER role.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, CheckCircle2, XCircle, Search, RefreshCw, UsersRound } from 'lucide-react'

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

export function CoordinatorListPage() {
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
    role: 'COURSE_MANAGER',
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
      const courseManagerUsers = data.filter((u: OnboardingUser) =>
        u.roles.includes('COURSE_MANAGER')
      )
      setUsers(courseManagerUsers)
    } catch (err: any) {
      setError(err?.message || 'Failed to load coordinators.')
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

  const courseManagerRoleExists = roles.some((r) => r.name === 'COURSE_MANAGER')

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
      role: 'COURSE_MANAGER',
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
      role: (user.roles.find((r) => ['STUDENT', 'TEACHER', 'ADMIN', 'COURSE_MANAGER'].includes(r)) || 'COURSE_MANAGER') as string,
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
        const courseManagerRole = roles.find((r) => r.name === 'COURSE_MANAGER')
        if (courseManagerRole) {
          await onboardingUserService.assignRole(created.id, courseManagerRole.id)
          toast({ variant: 'success', title: 'Created', description: 'Course manager account created successfully.' })
        } else {
          toast({
            variant: 'warning',
            title: 'Account created - role not assigned',
            description: 'The COURSE_MANAGER role does not exist. Create it via Roles & Permissions, then assign it to this user.',
          })
        }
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
        toast({ variant: 'success', title: 'Activated', description: 'Coordinator account activated.' })
      } else if (confirmAction === 'deactivate') {
        await onboardingUserService.updateUserStatus(confirmTargetId, 'INACTIVE')
        toast({ variant: 'success', title: 'Deactivated', description: 'Coordinator account deactivated.' })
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
      disabled={loading || saving || !courseManagerRoleExists}
    >
      {saving ? <RefreshCw size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}{' '}
      Add Course Manager
    </Button>
  )

  return (
    <div className="page page--with-header">
      <PageHeader
        title="Coordinator Management"
        subtitle="Register and manage course managers responsible for coordinating educational activities."
        backTo="/dashboard"
        actions={headerActions}
      />

      {!courseManagerRoleExists && (
        <Alert variant="warning" title="COURSE_MANAGER role not found">
          The COURSE_MANAGER role does not exist in the backend. Create it via
          Administration &gt; Roles &amp; Permissions before assigning it to users.
        </Alert>
      )}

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
              {filteredUsers.length} course manager{filteredUsers.length !== 1 ? 's' : ''}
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
              title="No course managers found"
              description={
                searchQuery.trim()
                  ? 'No course managers match your search criteria.'
                  : courseManagerRoleExists
                    ? 'Get started by creating your first course manager account.'
                    : 'Create the COURSE_MANAGER role first via Administration &gt; Roles &amp; Permissions.'
              }
              action={
                !searchQuery.trim() && courseManagerRoleExists && (
                  <Button variant="primary" size="sm" onClick={handleCreate}>
                    <Plus size={16} strokeWidth={2} /> Add Coordinator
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
                        <UsersRound size={14} strokeWidth={2} className="text-muted" aria-hidden="true" />
                        <span>{user.firstName} {user.lastName}</span>
                      </div>
                    </td>
                    <td>{user.email}</td>
                    <td>
                      <Badge variant="success" size="sm">Course Manager</Badge>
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
        title={editingUserId ? 'Edit Course Manager' : 'Create Course Manager Account'}
        subtitle={
          editingUserId
            ? 'Modify the course manager account details.'
            : 'Create a new course manager account and assign the COURSE_MANAGER role.'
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
              hint="The course manager's login email"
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
              hint="Temporary password - course manager will change on first login"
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
              hint="Assign the COURSE_MANAGER role for course manager accounts"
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
            <Button variant="primary" size="sm" type="submit" disabled={saving || !courseManagerRoleExists}>
              {saving ? <RefreshCw size={16} strokeWidth={2} /> : <SaveIcon size={16} strokeWidth={2} />}{' '}
              {editingUserId ? 'Update' : 'Create Account'}
            </Button>
            {!courseManagerRoleExists && (
              <span className="text-xs text-muted">Create COURSE_MANAGER role first</span>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={confirmAction === 'activate' ? 'Activate Course Manager' : 'Deactivate Course Manager'}
        subtitle={
          confirmAction === 'activate'
            ? 'Activate this course manager account to allow login.'
            : 'Deactivate this course manager account to prevent login.'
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
