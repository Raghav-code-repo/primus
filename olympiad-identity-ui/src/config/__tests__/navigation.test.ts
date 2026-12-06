import { describe, expect, it } from 'vitest'

import {
  buildNavigation,
  dashboardRouteForRoles,
} from '../navigation'
import {
  PERMISSION_COURSE_CREATE,
  PERMISSION_COURSE_READ,
} from '../../auth/permissions'

function labels(roles: string[], authorities: string[] = []): string[] {
  return buildNavigation({
    roles,
    hasPermission: (permission) => authorities.includes(permission),
  }).map((item) => item.label)
}

function allLabels(roles: string[], authorities: string[] = []): string[] {
  const items = buildNavigation({
    roles,
    hasPermission: (permission) => authorities.includes(permission),
  })
  const result: string[] = []
  for (const item of items) {
    result.push(item.label)
    if (item.children) {
      for (const child of item.children) {
        result.push(child.label)
      }
    }
  }
  return result
}

describe('the navigation of the academy', () => {
  it('shows the student features for a student', () => {
    expect(labels(['STUDENT'])).toEqual([
      'Dashboard',
      'My Profile',
      'My Courses',
    ])
    expect(allLabels(['STUDENT'])).not.toContain('Foundation Setup')
    expect(allLabels(['STUDENT'])).not.toContain('Content Library')
    expect(allLabels(['STUDENT'])).not.toContain('Curriculum Studio')
  })

  it('does not show the student features for a teacher', () => {
    const items = labels(['TEACHER'])

    expect(items).not.toContain('My Profile')
    expect(items).not.toContain('My Courses')
    expect(allLabels(['TEACHER'])).not.toContain('Foundation Setup')
    expect(allLabels(['TEACHER'])).not.toContain('Content Library')
    expect(allLabels(['TEACHER'])).not.toContain('Curriculum Studio')
  })

  it('shows Foundation Setup for admins only', () => {
    expect(allLabels(['ADMIN'])).toContain('Foundation Setup')
    expect(allLabels(['TEACHER'])).not.toContain('Foundation Setup')
    expect(allLabels(['STUDENT'])).not.toContain('Foundation Setup')
  })

  it('shows Content Library for admins only', () => {
    expect(allLabels(['ADMIN'])).toContain('Content Library')
    expect(allLabels(['TEACHER'])).not.toContain('Content Library')
    expect(allLabels(['STUDENT'])).not.toContain('Content Library')
  })

  it('shows Curriculum Studio under admins only', () => {
    expect(allLabels(['ADMIN'])).toContain('Curriculum Studio')
    expect(allLabels(['TEACHER'])).not.toContain('Curriculum Studio')
    expect(allLabels(['STUDENT'])).not.toContain('Curriculum Studio')
  })

  it('shows Foundation Setup children Programs, Grades, Subjects', () => {
    const items = buildNavigation({
      roles: ['ADMIN'],
      hasPermission: () => true,
    })
    const foundation = items.find((i) => i.label === 'Foundation Setup')
    expect(foundation).toBeDefined()
    expect(foundation!.children!.map((c) => c.label)).toEqual([
      'Programs',
      'Grades',
      'Subjects',
    ])
  })

  it('shows Curriculum Studio children Syllabus Directory, Syllabus Builder', () => {
    const items = buildNavigation({
      roles: ['ADMIN'],
      hasPermission: () => true,
    })
    const studio = items.find((i) => i.label === 'Curriculum Studio')
    expect(studio).toBeDefined()
    expect(studio!.children!.map((c) => c.label)).toEqual([
      'Syllabus Directory',
      'Syllabus Builder',
    ])
  })

  it('shows the course management only with a course permission', () => {
    expect(allLabels(['TEACHER'], [PERMISSION_COURSE_READ])).toContain(
      'Course Management',
    )
    expect(allLabels(['TEACHER'], [PERMISSION_COURSE_CREATE])).toContain(
      'Course Management',
    )
    expect(allLabels(['TEACHER'])).not.toContain('Course Management')
  })

  it('never shows the student features for a parent account', () => {
    const items = labels(['PARENT'])

    expect(items).not.toContain('My Profile')
    expect(items).not.toContain('My Courses')
  })

  it('resolves the dashboard of the roles of the account', () => {
    expect(dashboardRouteForRoles(['STUDENT'])).toBe('/student/dashboard')
    expect(dashboardRouteForRoles(['TEACHER'])).toBe('/faculty/dashboard')
    expect(dashboardRouteForRoles(['ADMIN'])).toBe('/admin/dashboard')
    expect(dashboardRouteForRoles(['PARENT'])).toBe('/parent/dashboard')
    expect(dashboardRouteForRoles([])).toBeNull()
  })

  it('prefers the most privileged dashboard when several roles are held', () => {
    expect(dashboardRouteForRoles(['STUDENT', 'ADMIN'])).toBe(
      '/admin/dashboard',
    )
    expect(dashboardRouteForRoles(['STUDENT', 'TEACHER'])).toBe(
      '/faculty/dashboard',
    )
  })
})
