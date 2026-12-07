/**
 * Roles & Permissions page.
 *
 * Lists all roles and permissions in the system and allows administrators to:
 *   - Create new roles
 *   - Create new permissions
 *   - Assign permissions to roles
 *   - Remove permissions from roles
 *
 * Backend integration:
 *   - Identity Service admin endpoints via adminApi
 *   - Route guard: PERMISSION_MANAGE
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Search, RefreshCw, Shield, Key, Trash2, Edit2 } from 'lucide-react'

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
import type { PermissionResponse, RoleResponse } from '../types/auth'

export function AdminRolesPage() {
  const { toast } = useToast()
  const [roles, setRoles] = useState<RoleResponse[]>([])
  const [permissions, setPermissions] = useState<PermissionResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Create role modal state
  const [roleModalOpen, setRoleModalOpen] = useState(false)
  const [roleFormData, setRoleFormData] = useState<{
    name: string
    description: string
  }>({
    name: '',
    description: '',
  })
  const [roleSaving, setRoleSaving] = useState(false)

  // Create permission modal state
  const [permModalOpen, setPermModalOpen] = useState(false)
  const [permFormData, setPermFormData] = useState<{
    code: string
    description: string
  }>({
    code: '',
    description: '',
  })
  const [permSaving, setPermSaving] = useState(false)

  // Permission assignment state
  const [assignOpen, setAssignOpen] = useState(false)
  const [assignRoleId, setAssignRoleId] = useState<string | ''>('')
  const [assignPermissionId, setAssignPermissionId] = useState<string | ''>('')
  const [assignTargetName, setAssignTargetName] = useState<string>('')

  // Remove permission state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmRoleId, setConfirmRoleId] = useState<string | null>(null)
  const [confirmPermissionId, setConfirmPermissionId] = useState<string | null>(null)

  // Search/filter state
  const [searchQuery, setSearchQuery] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [roleData, permData] = await Promise.all([
        adminApi.listRoles(),
        adminApi.listPermissions(),
      ])
      setRoles(roleData)
      setPermissions(permData)
    } catch (err: any) {
      setError(err?.message || 'Failed to load roles and permissions.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  const filteredRoles = useMemo(() => {
    if (!searchQuery.trim()) return roles
    const q = searchQuery.toLowerCase()
    return roles.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q),
    )
  }, [roles, searchQuery])

  const filteredPermissions = useMemo(() => {
    if (!searchQuery.trim()) return permissions
    const q = searchQuery.toLowerCase()
    return permissions.filter(
      (p) =>
        p.code.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q),
    )
  }, [permissions, searchQuery])

  // ── Role actions ──
  const handleCreateRole = () => {
    setRoleFormData({ name: '', description: '' })
    setRoleModalOpen(true)
  }

  const handleCreateRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setRoleSaving(true)
    try {
      await adminApi.createRole({
        name: roleFormData.name,
        description: roleFormData.description,
      })
      setRoleModalOpen(false)
      await load()
      toast({ variant: 'success', title: 'Created', description: 'Role created successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Create failed', description: err?.message || 'Unknown error' })
    } finally {
      setRoleSaving(false)
    }
  }

  const handleRemoveRole = async (_roleId: string) => {
    if (!confirm('Delete this role? This cannot be undone.')) return
    try {
      toast({ variant: 'info', title: 'Not available', description: 'Role deletion is not available via the current API.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Delete failed', description: err?.message || 'Unknown error' })
    }
  }

  const handleAssignRole = (role: RoleResponse) => {
    setAssignRoleId(role.id)
    setAssignTargetName(role.name)
    setAssignPermissionId('')
    setAssignOpen(true)
  }

  // ── Permission actions ──
  const handleCreatePermission = () => {
    setPermFormData({ code: '', description: '' })
    setPermModalOpen(true)
  }

  const handleCreatePermissionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setPermSaving(true)
    try {
      await adminApi.createPermission({
        code: permFormData.code,
        description: permFormData.description,
      })
      setPermModalOpen(false)
      await load()
      toast({ variant: 'success', title: 'Created', description: 'Permission created successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Create failed', description: err?.message || 'Unknown error' })
    } finally {
      setPermSaving(false)
    }
  }

  const handleEditPermission = (perm: PermissionResponse) => {
    setPermFormData({
      code: perm.code,
      description: perm.description || '',
    })
    setPermModalOpen(true)
  }

  const handleAssignPermission = async () => {
    if (!assignRoleId || !assignPermissionId) return
    try {
      await adminApi.assignPermission(assignRoleId, assignPermissionId)
      setAssignOpen(false)
      setAssignRoleId('')
      setAssignPermissionId('')
      await load()
      toast({ variant: 'success', title: 'Permission assigned', description: 'Permission assigned to role successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Assign failed', description: err?.message || 'Unknown error' })
    }
  }

  const handleRemovePermission = (roleId: string, permissionId: string) => {
    if (!confirm('Remove this permission from the role?')) return
    try {
      adminApi.removePermission(roleId, permissionId)
      setConfirmOpen(false)
      setConfirmRoleId(null)
      setConfirmPermissionId(null)
      load()
      toast({ variant: 'success', title: 'Permission removed', description: 'Permission removed from role successfully.' })
    } catch (err: any) {
      toast({ variant: 'error', title: 'Remove failed', description: err?.message || 'Unknown error' })
    }
  }

  const headerActions = (
    <>
      <Button
        variant="primary"
        size="sm"
        onClick={handleCreateRole}
        disabled={loading || roleSaving}
      >
        {roleSaving ? <RefreshCw size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}{' '}
        Add Role
      </Button>
      <Button
        variant="primary"
        size="sm"
        onClick={handleCreatePermission}
        disabled={loading || permSaving}
      >
        {permSaving ? <RefreshCw size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}{' '}
        Add Permission
      </Button>
    </>
  )

  return (
    <div className="page page--with-header">
      <PageHeader
        title="Roles & Permissions"
        subtitle="Manage roles and permissions for system users."
        backTo="/admin/dashboard"
        actions={headerActions}
      />

      <div className="page__body">
        <div className="admin-roles-toolbar">
          <div className="toolbar-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search roles and permissions…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control"
            />
          </div>
          <div className="toolbar-count">
            <span className="count-badge">
              {roles.length} role{roles.length !== 1 ? 's' : ''}
              &nbsp;|&nbsp;
              {permissions.length} permission{permissions.length !== 1 ? 's' : ''}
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

        {/* Roles section */}
        <div className="admin-roles-section">
          <h3 className="section-title">Roles</h3>
          {!loading && filteredRoles.length === 0 && (
            <EmptyState
              title="No roles found"
              description={searchQuery.trim() ? 'No roles match your search criteria.' : 'Get started by creating your first role.'}
              action={
                !searchQuery.trim() && (
                  <Button variant="primary" size="sm" onClick={handleCreateRole}>
                    <Plus size={16} strokeWidth={2} /> Add Role
                  </Button>
                )
              }
            />
          )}
          {!loading && filteredRoles.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Role Name</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th className="table-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoles.map((role) => (
                    <tr key={role.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <Shield size={14} strokeWidth={2} className="text-muted" aria-hidden="true" />
                          <span className="font-medium">{role.name}</span>
                        </div>
                      </td>
                      <td>{role.description || '—'}</td>
                      <td>
                        <Badge variant={role.active ? 'success' : 'archived'} size="sm">
                          {role.active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="table-actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleAssignRole(role)}
                          title="Manage permissions"
                        >
                          <Key size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveRole(role.id)}
                          title="Delete role"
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

        {/* Permissions section */}
        <div className="admin-permissions-section">
          <h3 className="section-title">Permissions</h3>
          {!loading && filteredPermissions.length === 0 && (
            <EmptyState
              title="No permissions found"
              description={searchQuery.trim() ? 'No permissions match your search criteria.' : 'No permissions available.'}
              action={
                !searchQuery.trim() && (
                  <Button variant="primary" size="sm" onClick={handleCreatePermission}>
                    <Plus size={16} strokeWidth={2} /> Add Permission
                  </Button>
                )
              }
            />
          )}
          {!loading && filteredPermissions.length > 0 && (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Permission Code</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th className="table-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPermissions.map((perm) => (
                    <tr key={perm.id}>
                      <td>{perm.code}</td>
                      <td>{perm.description || '—'}</td>
                      <td>
                        <Badge variant={perm.active ? 'success' : 'archived'} size="sm">
                          {perm.active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="table-actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditPermission(perm)}
                          title="Edit permission"
                        >
                          <Edit2 size={16} strokeWidth={2} aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setConfirmRoleId(null)
                            setConfirmPermissionId(perm.id)
                            setConfirmOpen(true)
                          }}
                          title="Delete permission"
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
      </div>

      {/* Create Role Modal */}
      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title="Create Role"
        subtitle="Add a new role to the system."
      >
        <form onSubmit={handleCreateRoleSubmit} className="modal-form">
          <div className="space-y-4">
            <FormField
              id="name"
              label="Role Name"
              required
              hint="Unique name for the role (e.g., ADMIN, TEACHER, COURSE_MANAGER)"
            >
              {({ id }) => (
                <input
                  id={id}
                  type="text"
                  className="form-control"
                  value={roleFormData.name}
                  onChange={(e) => setRoleFormData({ ...roleFormData, name: e.target.value })}
                />
              )}
            </FormField>
            <FormField
              id="description"
              label="Description"
              hint="Optional description of the role"
            >
              {({ id }) => (
                <textarea
                  id={id}
                  className="form-control"
                  rows={3}
                  value={roleFormData.description}
                  onChange={(e) => setRoleFormData({ ...roleFormData, description: e.target.value })}
                />
              )}
            </FormField>
          </div>

          <div className="modal-form__actions">
            <Button variant="ghost" size="sm" onClick={() => setRoleModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={roleSaving || !roleFormData.name}>
              {roleSaving ? <RefreshCw size={16} strokeWidth={2} /> : <SaveIcon size={16} strokeWidth={2} />}{' '}
              Create Role
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Permission Modal */}
      <Modal
        open={permModalOpen}
        onClose={() => setPermModalOpen(false)}
        title="Create Permission"
        subtitle="Add a new permission to the system."
      >
        <form onSubmit={handleCreatePermissionSubmit} className="modal-form">
          <div className="space-y-4">
            <FormField
              id="code"
              label="Permission Code"
              required
              hint="Unique code for the permission (e.g., COURSE_READ, USER_CREATE)"
            >
              {({ id }) => (
                <input
                  id={id}
                  type="text"
                  className="form-control"
                  value={permFormData.code}
                  onChange={(e) => setPermFormData({ ...permFormData, code: e.target.value })}
                />
              )}
            </FormField>
            <FormField
              id="description"
              label="Description"
              hint="Optional description of what this permission allows"
            >
              {({ id }) => (
                <textarea
                  id={id}
                  className="form-control"
                  rows={3}
                  value={permFormData.description}
                  onChange={(e) => setPermFormData({ ...permFormData, description: e.target.value })}
                />
              )}
            </FormField>
          </div>

          <div className="modal-form__actions">
            <Button variant="ghost" size="sm" onClick={() => setPermModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={permSaving || !permFormData.code}>
              {permSaving ? <RefreshCw size={16} strokeWidth={2} /> : <SaveIcon size={16} strokeWidth={2} />}{' '}
              Create Permission
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Permission Modal */}
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign Permission"
        subtitle={`Assign a permission to ${assignTargetName}`}
      >
        <form onSubmit={(e) => { e.preventDefault(); handleAssignPermission() }} className="modal-form">
          <FormField
            id="permission"
            label="Permission"
            required
            hint="Select a permission to assign to this role"
          >
            {({ id }) => (
              <select id={id} className="form-control form-control--select" value={assignPermissionId} onChange={(e) => setAssignPermissionId(e.target.value)}>
                <option value="">Select a permission</option>
                {permissions.map((perm) => (
                  <option key={perm.id} value={perm.id}>
                    {perm.code} - {perm.description || ''}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <div className="modal-form__actions">
            <Button variant="ghost" size="sm" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={!assignPermissionId}>
              Assign Permission
            </Button>
          </div>
        </form>
      </Modal>

      {/* Remove Permission Modal */}
      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={confirmPermissionId ? 'Remove Permission from Role' : 'Remove Role Permission'}
        subtitle="Remove a permission from this role."
      >
        <div className="modal-form__actions">
          <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={() => handleRemovePermission(confirmRoleId!, confirmPermissionId!)} disabled={!confirmRoleId || !confirmPermissionId}>
            Remove Permission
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
