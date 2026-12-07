/**
 * Reports Students Page.
 *
 * Student data analytics with table view, search, and filtering.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search,
  GraduationCap,
  XCircle,
  CheckCircle2,
} from 'lucide-react'

import { Button } from '../../components/ui/button'
import { Spinner } from '../../components/ui/spinner'
import { useToast } from '../../hooks/useToast'
import { PageHeader } from '../../components/PageHeader'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/ui/badge'
import {
  onboardingUserService,
} from '../../api/onboardingApi'
import type { OnboardingUser } from '../../types/onboarding'

export function ReportsStudentsPage() {
  const { toast } = useToast()
  const [users, setUsers] = useState<OnboardingUser[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [page, setPage] = useState(1)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await onboardingUserService.listUsers()
      setUsers(data)
    } catch (err: any) {
      setError(err?.message || 'Failed to load students.')
      toast({ variant: 'error', title: 'Load failed', description: err?.message || 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const filteredUsers = useMemo(() => {
    let result = users
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(
        (u) =>
          u.email.toLowerCase().includes(q) ||
          u.firstName.toLowerCase().includes(q) ||
          u.lastName.toLowerCase().includes(q),
      )
    }
    if (statusFilter && statusFilter !== 'all') {
      result = result.filter((u) => u.status === statusFilter)
    }
    return result
  }, [users, searchQuery, statusFilter])

  const paginatedUsers = useMemo(() => {
    const pageSize = 10
    const start = (page - 1) * pageSize
    return filteredUsers.slice(start, start + pageSize)
  }, [filteredUsers, page])

  const totalPages = Math.ceil(filteredUsers.length / 10) || 1

  const handleActivate = async (id: string) => {
    try {
      await onboardingUserService.updateUserStatus(id, 'ACTIVE')
      toast({ variant: 'success', title: 'Activated', description: 'Student activated.' })
      await loadUsers()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Failed', description: err?.message || 'Unknown error' })
    }
  }

  const handleDeactivate = async (id: string) => {
    try {
      await onboardingUserService.updateUserStatus(id, 'INACTIVE')
      toast({ variant: 'success', title: 'Deactivated', description: 'Student deactivated.' })
      await loadUsers()
    } catch (err: any) {
      toast({ variant: 'error', title: 'Failed', description: err?.message || 'Unknown error' })
    }
  }

  const statusVariant = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'success'
      case 'INACTIVE': return 'archived'
      default: return 'neutral'
    }
  }

  if (loading) {
    return (
      <div className="page page--centered" style={{ padding: '4rem 0' }}>
        <PageHeader title="Student Reports" subtitle="Student data analytics" backTo="/admin/dashboard" />
        <Spinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="page page--centered" style={{ padding: '4rem 0' }}>
        <PageHeader title="Student Reports" subtitle="Student data analytics" backTo="/admin/dashboard" />
        <Alert variant="error" title="Load failed">{error}</Alert>
      </div>
    )
  }

  return (
    <div className="page page--with-header">
      <PageHeader
        title="Student Reports"
        subtitle="Student enrollment and activity analytics."
        backTo="/admin/dashboard"
      />

      <div className="page__body">
        <div className="reports-toolbar">
          <div className="toolbar-search">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by name or email…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              className="form-control"
            />
          </div>
          <div className="toolbar-filter">
            <select
              className="form-control form-control--select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="all">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
          <div className="toolbar-count">
            <span className="count-badge">
              {filteredUsers.length} student{filteredUsers.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Status</th>
                <th>Joined</th>
                <th className="table-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <GraduationCap size={14} strokeWidth={2} className="text-muted" aria-hidden="true" />
                      <span>{user.firstName} {user.lastName}</span>
                    </div>
                  </td>
                  <td>{user.email}</td>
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
                      onClick={() => (user.status === 'ACTIVE' ? handleDeactivate(user.id) : handleActivate(user.id))}
                      title={user.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                    >
                      {user.status === 'ACTIVE' ? (
                        <XCircle size={16} strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                      )}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="reports-pagination">
          <div className="pagination-info">
            Page {page} of {totalPages} &nbsp;|&nbsp; {filteredUsers.length} total
          </div>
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
    </div>
  )
}
