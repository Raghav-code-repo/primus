/**
 * User Management page.
 *
 * Lists all users in the system and allows administrators to:
 *   - Create new user accounts
 *   - Edit user details
 *   - Activate/deactivate accounts
 *   - Assign and remove roles
 *
 * Backend integration:
 *   - Identity Service admin endpoints via adminApi
 *   - Route guard: ROLE_ADMIN
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Edit2, CheckCircle2, XCircle, Search, RefreshCw, User, Shield, Trash2 } from 'lucide-react'

import { Button } from '../components/ui/button'
import { Modal } from '../components/ui/modal'
import { Badge } from '../components/ui/badge'
import { Spinner } from '../components/ui/spinner'
import { useToast } from '../hooks/useToast'
import { PageHeader } from '../components/PageHeader'
import { FormField } from '../components/FormField'
import { EmptyState } from '../components/EmptyState'
import { Alert } from '../components/Alert'
import { adminApi } from '../api/adminApi'
import type { AdminUserResponse, RoleResponse } from '../types/auth'

export function AdminUsersPage() {
  const { toast } = useToast()
  const [users, setUsers] = useState<AdminUserResponse[]>([])
  const [roles, setRoles] = useState<RoleResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Create/Edit modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState<{
    id: string
    email: string
    password: string
    firstName: string
    lastName: string
  }>({
    id: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
  })
  const [saving, setSaving] = useState(false)

  // Role assignment state
  const [assignOpen, setAssignOpen] = useState(false)
  const [assignTargetId, setAssignTargetId] = useState<string | null>(null)
  const [assignRoleId, setAssignRoleId] = useState<string | ''>('')
  const [assignTargetName, setAssignTargetName] = useState<string>('')

  // Delete/deactivate state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'deactivate' | null>(null)
  const [confirmTargetId, setConfirmTargetId] = useState<string | null>(null)

  // Search/filter state
  const [searchQuery, setSearchQuery] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [userData, roleData] = await Promise.all([
        adminApi.listUsers(),
        adminApi.listRoles(),
      ])
      setUsers(userData)
      setRoles(roleData)
    } catch (err: any) {
      setError(err?.message || 'Failed to load users.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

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
    setEditing(false)
    setFormData({
      id: '',
      email: '',
      password: '',
      firstName: '',
      lastName: '',
    })
    setModalOpen(true)
  }

  const handleEdit = (user: AdminUserResponse) => {
    setEditing(true)
    setFormData({
      id: user.id,
      email: user.email,
      password: '',
      firstName: user.firstName,
      lastName: user.lastName,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing && formData.id) {
        await adminApi.updateUser(formData.id, {
          firstName: formData.firstName,
          lastName: formData.lastName,
        })
      } else {
        await adminApi.createUser({
          email: formData.email,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
        })
      }
      setModalOpen(false)
      await load()
      toast({ variant: 'success', title: 'Saved', description: 'User saved successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Save failed', description: err?.message || 'Unknown error' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = (id: string) => {
    setConfirmTargetId(id)
    setConfirmAction('deactivate')
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    if (!confirmTargetId || !confirmAction) return
    try {
      if (confirmAction === 'deactivate') {
        await adminApi.updateUserStatus(confirmTargetId, 'INACTIVE')
        toast({ variant: 'success', title: 'Deactivated', description: 'User account deactivated.' })
      }
      setConfirmOpen(false)
      setConfirmTargetId(null)
      setConfirmAction(null)
      await load()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Action failed', description: err?.message || 'Unknown error' })
      setConfirmOpen(false)
    }
  }

  const handleAssignRole = (user: AdminUserResponse) => {
    setAssignTargetId(user.id)
    setAssignTargetName(`${user.firstName} ${user.lastName}`)
    setAssignRoleId('')
    setAssignOpen(true)
  }

  const handleAssign = async () => {
    if (!assignTargetId || !assignRoleId) return
    try {
      await adminApi.assignRole(assignTargetId, assignRoleId)
      setAssignOpen(false)
      setAssignTargetId(null)
      setAssignRoleId('')
      await load()
      toast({ variant: 'success', title: 'Role assigned', description: 'Role assigned successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Assign failed', description: err?.message || 'Unknown error' })
    }
  }

  const handleRemoveRole = async (userId: string, roleId: string) => {
    if (!confirm(`Remove this role from the user?`)) return
    try {
      await adminApi.removeRole(userId, roleId)
      await load()
      toast({ variant: 'success', title: 'Role removed', description: 'Role removed successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Remove failed', description: err?.message || 'Unknown error' })
    }
  }

  const statusVariant = (status: string) => {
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
      Add User
    </Button>
  )

  return (
    <div className="page page--with-header">
      <PageHeader
        title="User Management"
        subtitle="Create and manage user accounts in Olympiad Learning Academy."
        backTo="/admin/dashboard"
        actions={headerActions}
      />

      <div className="page__body">
        <div className="admin-users-toolbar">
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
              {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}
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
              title="No users found"
              description={
                searchQuery.trim()
                  ? 'No users match your search criteria.'
                  : 'Get started by creating your first user account.'
              }
              action={
                !searchQuery.trim() && (
                  <Button variant="primary" size="sm" onClick={handleCreate}>
                    <Plus size={16} strokeWidth={2} /> Add User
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
                  <th>User</th>
                  <th>Email</th>
                  <th>Roles</th>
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
                        <User size={14} strokeWidth={2} className="text-muted" aria-hidden="true" />
                        <span className="font-medium">{user.firstName} {user.lastName}</span>
                      </div>
                    </td>
                    <td>{user.email}</td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((role) => (
                          <Badge key={role} variant="success" size="sm">
                            {role}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td>
                      <Badge variant={statusVariant(user.status)} size="sm">
                        {user.status}
                      </Badge>
                    </td>
                    <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                    <td className="table-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(user)}
                        title="Edit user"
                      >
                        <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleAssignRole(user)}
                        title="Manage roles"
                      >
                        <Shield size={16} strokeWidth={2} aria-hidden="true" />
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
                          onClick={() => handleDeactivate(user.id)}
                          title="Activate"
                        >
                          <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveRole(user.id, user.id)}
                        title="Delete user"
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
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit User' : 'Create User'}
        subtitle={editing ? 'Modify the user account details.' : 'Add a new user account.'}
      >
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="space-y-4">
            <FormField
              id="firstName"
              label="First Name"
              required
            >
                {({ id }: { id: string }) => (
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
                {({ id }: { id: string }) => (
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
              hint="The user's login email"
            >
              {({ id }: { id: string }) => (
                <input
                  id={id}
                  type="email"
                  className="form-control"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              )}
            </FormField>
            {!editing && (
              <FormField
                id="password"
                label="Password"
                required
                hint="Temporary password - user will change on first login"
              >
                {({ id }: { id: string }) => (
                  <input
                    id={id}
                    type="password"
                    className="form-control"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                )}
              </FormField>
            )}
          </div>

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
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign Role"
        subtitle={`Assign a role to ${assignTargetName}`}
      >
        <form onSubmit={(e) => { e.preventDefault(); handleAssign() }} className="modal-form">
          <FormField
            id="role"
            label="Role"
            required
            hint="Select a role to assign to this user"
          >
            {({ id }: { id: string }) => (
              <select id={id} className="form-control form-control--select" value={assignRoleId} onChange={(e) => setAssignRoleId(e.target.value)}>
                <option value="">Select a role</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <div className="modal-form__actions">
            <Button variant="ghost" size="sm" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={!assignRoleId}>
              Assign Role
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={confirmAction === 'deactivate' ? 'Deactivate User' : 'Activate User'}
        subtitle={
          confirmAction === 'deactivate'
            ? 'Deactivate this user account to prevent login.'
            : 'Activate this user account to allow login.'
        }
      >
        <div className="modal-form__actions">
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleConfirm} disabled={saving}>
            {confirmAction === 'deactivate' ? 'Deactivate' : 'Activate'}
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
