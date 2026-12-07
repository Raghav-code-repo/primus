/**
 * Onboarding API services.
 *
 * These services wrap the existing Identity Service and Student Service APIs.
 * All requests go through the existing Axios client with JWT authorization
 * headers and interceptors.
 *
 * Backend API discovery notes:
 * - Identity Service (localhost:8080): Full user management via adminApi
 *   - POST /api/admin/users - Create user
 *   - GET /api/admin/users - List users
 *   - PUT /api/admin/users/{id} - Update user
 *   - PATCH /api/admin/users/{id}/status - Update status
 *   - POST /api/admin/users/{userId}/roles/{roleId} - Assign role
 * - Student Service (localhost:8082): Self-service profile only (/me endpoints)
 *   - POST /api/students/me - Create student profile (signed-in user only)
 *   - GET /api/students/me - Get student profile
 * - Teacher/Coordinator: NO backend APIs exist. These are reported as missing
 *   capabilities in the implementation report.
 * - Catalog: GET /api/v1/programs, /api/v1/grades, /api/v1/subjects for dropdowns
 */

import {
  adminApi,
} from './adminApi'
import {
  studentApi,
} from './studentApi'
import type {
  CreateUserRequest,
  OnboardingPermission,
  OnboardingRole,
  OnboardingUser,
  StudentProfile,
  StudentProfileRequest,
  UpdateUserRequest,
} from '../types/onboarding'
import type { ProgramOption, GradeOption, SubjectOption } from '../types/onboarding'

/**
 * User management service - wraps the Identity Service admin endpoints.
 * These endpoints require authentication and appropriate permissions.
 */
export const onboardingUserService = {
  /** GET /api/admin/users - List all users. */
  async listUsers(): Promise<OnboardingUser[]> {
    const response = await adminApi.listUsers()
    return response
  },

  /** GET /api/admin/users/{id} - Get a single user. */
  async getUser(id: string): Promise<OnboardingUser> {
    const response = await adminApi.getUser(id)
    return response
  },

  /** POST /api/admin/users - Create a new user account. */
  async createUser(request: CreateUserRequest): Promise<OnboardingUser> {
    const response = await adminApi.createUser(request)
    return response
  },

  /** PUT /api/admin/users/{id} - Update user name fields. */
  async updateUser(id: string, request: UpdateUserRequest): Promise<OnboardingUser> {
    const response = await adminApi.updateUser(id, request)
    return response
  },

  /** PATCH /api/admin/users/{id}/status - Activate/deactivate user. */
  async updateUserStatus(id: string, status: string): Promise<OnboardingUser> {
    const response = await adminApi.updateUserStatus(id, status)
    return response
  },

  /** POST /api/admin/users/{userId}/roles/{roleId} - Assign a role to a user. */
  async assignRole(userId: string, roleId: string): Promise<void> {
    await adminApi.assignRole(userId, roleId)
  },

  /** DELETE /api/admin/users/{userId}/roles/{roleId} - Remove a role from a user. */
  async removeRole(userId: string, roleId: string): Promise<void> {
    await adminApi.removeRole(userId, roleId)
  },

  /** GET /api/admin/roles - List all roles. */
  async listRoles(): Promise<OnboardingRole[]> {
    const response = await adminApi.listRoles()
    return response
  },

  /** GET /api/admin/permissions - List all permissions. */
  async listPermissions(): Promise<OnboardingPermission[]> {
    const response = await adminApi.listPermissions()
    return response
  },
}

/**
 * Student profile service - wraps the Student Service /me endpoints.
 *
 * NOTE: These are self-service endpoints. The signed-in student manages their
 * own profile. An admin cannot create a student profile for another user
 * through this endpoint. After an admin creates a user account and assigns
 * the STUDENT role, the student must log in and complete their profile
 * through their own session.
 */
export const onboardingStudentService = {
  /** GET /api/students/me - Get the signed-in student's profile. */
  async getMyProfile(): Promise<StudentProfile> {
    const response = await studentApi.getMyProfile()
    return response
  },

  /** POST /api/students/me - Create the signed-in student's profile. */
  async createMyProfile(payload: StudentProfileRequest): Promise<StudentProfile> {
    const response = await studentApi.createMyProfile(payload)
    return response
  },

  /** PUT /api/students/me - Update the signed-in student's profile. */
  async updateMyProfile(payload: StudentProfileRequest): Promise<StudentProfile> {
    const response = await studentApi.updateMyProfile(payload)
    return response
  },
}

/**
 * Catalog master data service - wraps the Academic Catalog API for dropdowns.
 * Loads Programs, Grades and Subjects dynamically from the backend.
 */
export const onboardingCatalogService = {
  /** GET /api/v1/programs - List all programs. */
  async listPrograms(): Promise<ProgramOption[]> {
    const { programApi } = await import('./academicCatalogApi')
    const response = await programApi.listPrograms()
    return response.map((p: any) => ({
      id: p.id,
      programCode: p.programCode,
      programName: p.programName,
      programCategory: p.programCategory,
    }))
  },

  /** GET /api/v1/grades - List all grades. */
  async listGrades(): Promise<GradeOption[]> {
    const { gradeApi } = await import('./academicCatalogApi')
    const response = await gradeApi.listGrades()
    return response.map((g: any) => ({
      id: g.id,
      gradeCode: g.gradeCode,
      gradeNumber: g.gradeNumber,
      gradeName: g.gradeName,
      gradeStage: g.gradeStage,
    }))
  },

  /** GET /api/v1/subjects - List all subjects. */
  async listSubjects(): Promise<SubjectOption[]> {
    const { subjectApi } = await import('./academicCatalogApi')
    const response = await subjectApi.listSubjects()
    return response.map((s: any) => ({
      id: s.id,
      subjectCode: s.subjectCode,
      subjectName: s.subjectName,
      subjectStream: s.subjectStream,
    }))
  },
}
