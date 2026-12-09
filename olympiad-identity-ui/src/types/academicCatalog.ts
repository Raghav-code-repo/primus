/**
 * Academic Catalog types.
 *
 * These types mirror the Academic Catalog microservice entities and DTOs.
 * Field names and validation rules are taken from the backend source code
 * (com.primus.catalog.dto and com.primus.catalog.entity).
 */

export type CatalogStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED'

export type ProgramCategory = 'BOARD' | 'COMPETITIVE' | 'CERTIFICATION'

export type GradeStage =
  | 'PRE_PRIMARY'
  | 'PRIMARY'
  | 'MIDDLE'
  | 'SECONDARY'
  | 'HIGHER_SECONDARY'
  | 'UNDERGRADUATE'

export type AcademicStream = 'STEM' | 'COMMERCE' | 'ARTS'

export interface Program {
  id: number
  programCode: string
  programCategory: ProgramCategory
  programAcronym: string
  programName: string
  programDescription?: string | null
  status: CatalogStatus
  createdAt: string
  updatedAt?: string | null
}

export interface CreateProgramRequest {
  programCategory: ProgramCategory
  programAcronym: string
  programName: string
  programDescription?: string
}

export interface UpdateProgramRequest {
  programCategory: ProgramCategory
  programAcronym: string
  programName: string
  programDescription?: string
}

export interface Grade {
  id: number
  gradeCode: string
  gradeNumber: number
  gradeName: string
  gradeStage: GradeStage
  status: CatalogStatus
  createdAt: string
  updatedAt?: string | null
}

export interface CreateGradeRequest {
  gradeNumber: number
  gradeName: string
  gradeStage: GradeStage
}

export interface Subject {
  id: number
  subjectCode: string
  subjectName: string
  subjectAcronym: string
  subjectStream: AcademicStream
  subjectDescription: string
  status: CatalogStatus
  createdAt: string
  updatedAt?: string | null
}

export interface CreateSubjectRequest {
  subjectName: string
  subjectAcronym: string
  subjectStream: AcademicStream
  subjectDescription: string
}

/**
 * DELETE endpoints of the Academic Catalog Service answer with a plain text
 * confirmation message (OpenAPI: `type: string`), not a JSON object.
 */
export type DeleteResponse = string

/**
 * Spring Data `Page<T>` envelope returned by the paginated curriculum topic
 * and curriculum subtopic endpoints (OpenAPI: PageCurriculumTopic,
 * PageCurriculumSubtopic).
 */
export interface PageResponse<T> {
  content: T[]
  totalPages: number
  totalElements: number
  size: number
  /** Zero-based index of the current page. */
  number: number
  numberOfElements: number
  first: boolean
  last: boolean
  empty: boolean
}

/** Spring `Pageable` query parameters (page is zero-based). */
export interface PageParams {
  page?: number
  size?: number
  /** e.g. `displayOrder,asc` */
  sort?: string | string[]
}

export interface Topic {
  id: number
  subjectId: number
  topicCode: string
  topicName: string
  topicDescription: string
  status: CatalogStatus
  createdAt: string
  updatedAt?: string | null
}

export interface CreateTopicRequest {
  subjectId: number
  topicName: string
  topicDescription: string
}

export interface Subtopic {
  id: number
  topicId: number
  subtopicCode: string
  subtopicName: string
  subtopicDescription: string
  status: CatalogStatus
  createdAt: string
  updatedAt?: string | null
}

export interface CreateSubtopicRequest {
  topicId: number
  subtopicName: string
  subtopicDescription: string
}

export type CurriculumVersionStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export interface CurriculumVersion {
  id: string
  programId: number
  gradeId: number
  subjectId: number
  versionNo: string
  versionName: string
  effectiveFrom: string
  effectiveTo?: string | null
  status: CurriculumVersionStatus
  createdAt: string
  updatedAt?: string | null
}

export interface CreateCurriculumVersionRequest {
  programId: number
  gradeId: number
  subjectId: number
  versionNo: string
  versionName: string
  effectiveFrom: string
  effectiveTo?: string
  status: CurriculumVersionStatus
}

export interface CurriculumTopic {
  id: string
  curriculumVersionId: string
  topicId: number
  displayOrder: number
  description?: string | null
  status?: CatalogStatus
  createdAt?: string
  updatedAt?: string | null
}

export interface CurriculumTopicRequest {
  curriculumVersionId: string
  topicId: number
  displayOrder: number
  description?: string
  status?: CatalogStatus
}

export interface CurriculumSubtopic {
  id: string
  curriculumTopicId: string
  subtopicId: number
  displayOrder: number
  description?: string | null
  status?: CatalogStatus
  createdAt?: string
  updatedAt?: string | null
}

export interface CurriculumSubtopicRequest {
  curriculumTopicId: string
  subtopicId: number
  displayOrder: number
  description?: string
  status?: CatalogStatus
}

export interface CurriculumTopicWithDetails extends CurriculumTopic {
  topicName?: string
  topicCode?: string
}

export interface CurriculumSubtopicWithDetails extends CurriculumSubtopic {
  subtopicName?: string
  subtopicCode?: string
}
