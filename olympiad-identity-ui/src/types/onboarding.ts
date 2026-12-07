/**
 * Onboarding types.
 *
 * These types mirror the Identity Service and Student Service DTOs used by
 * the onboarding workflow. Field names are taken from the existing backend
 * DTOs (com.olympiad.identity.dto.*, com.olympiad.student.dto.*).
 */

/** Represents a user account managed through the Identity Service admin endpoints. */
export interface OnboardingUser {
  id: string
  email: string
  firstName: string
  lastName: string
  status: string
  emailVerified: boolean
  roles: string[]
  createdAt: string
}

/** Request to create a new user account via POST /api/admin/users. */
export interface CreateUserRequest {
  email: string
  password: string
  firstName: string
  lastName: string
}

/** Request to update a user via PUT /api/admin/users/{id}. */
export interface UpdateUserRequest {
  firstName: string
  lastName: string
}

/** Role returned by GET /api/admin/roles. */
export interface OnboardingRole {
  id: string
  name: string
  description: string | null
  active: boolean
}

/** Permission returned by GET /api/admin/permissions. */
export interface OnboardingPermission {
  id: string
  code: string
  description: string | null
  active: boolean
}

/**
 * Student profile returned by GET/POST/PUT /api/students/me.
 * This is a self-service endpoint - the signed-in student manages their own
 * profile. An admin cannot create a student profile for another user through
 * this endpoint.
 */
export interface StudentProfile {
  id: number
  identityUserId: string
  fullName: string | null
  grade: string | null
  schoolName: string | null
  phone: string | null
  createdAt: string | null
  updatedAt: string | null
}

/** Request to create a student profile via POST /api/students/me. */
export interface StudentProfileRequest {
  fullName: string
  grade?: string
  schoolName?: string
  phone?: string
}

/** Academic catalog master data used for dropdowns in onboarding forms. */
export interface ProgramOption {
  id: number
  programCode: string
  programName: string
  programCategory: string
}

export interface GradeOption {
  id: number
  gradeCode: string
  gradeNumber: number
  gradeName: string
  gradeStage: string
}

export interface SubjectOption {
  id: number
  subjectCode: string
  subjectName: string
  subjectStream: string
}

/** Combined onboarding record: user account + optional student profile. */
export interface OnboardingRecord {
  user: OnboardingUser
  studentProfile: StudentProfile | null
}

/** Filter options for the onboarding list. */
export interface OnboardingFilters {
  search?: string
  role?: string
  status?: string
  programId?: number
  gradeId?: number
}

/** Available onboarding roles that can be assigned through the backend. */
export const ONBOARDING_ROLES = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'TEACHER', label: 'Teacher' },
] as const

export type OnboardingRoleValue = (typeof ONBOARDING_ROLES)[number]['value']

/** Account status values used by the Identity Service. */
export const ACCOUNT_STATUSES = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
] as const

export type AccountStatusValue = (typeof ACCOUNT_STATUSES)[number]['value']
