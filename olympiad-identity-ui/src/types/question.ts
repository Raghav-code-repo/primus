/**
 * Question Bank version lifecycle types.
 *
 * These types mirror the Question Bank DTOs of the Content Service
 * (com.olympiad.content.dto.*). The backend remains the source of truth for
 * field names and the DRAFT / SUBMITTED / IN_REVIEW / APPROVED / REJECTED /
 * PUBLISHED lifecycle.
 */

export type QuestionStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'PUBLISHED'

export const QUESTION_STATUSES: QuestionStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'IN_REVIEW',
  'APPROVED',
  'REJECTED',
  'PUBLISHED',
]

/** A question as returned by the question list endpoint. */
export interface Question {
  id: string
  questionType: string
  status: QuestionStatus
  latestVersionNumber?: number | null
  latestVersionStatus?: QuestionStatus | null
  latestVersionDifficulty?: string | null
  latestVersionId?: string | null
  latestVersionAssignedReviewerUserId?: string | null
  curriculumSubtopicIds?: string[]
  createdAt: string
}

/** A lightweight version summary shown on the question version list. */
export interface QuestionVersionSummary {
  id: string
  questionId: string
  versionNumber: number
  questionText: string
  difficulty: string | null
  status: QuestionStatus
  createdAt: string
  assignedReviewerUserId?: string | null
}

/** A single answer option of a question version. */
export interface QuestionVersionOption {
  id: string
  text: string
  isCorrect: boolean
  displayOrder?: number | null
}

/** The full detail of a single question version. */
export interface QuestionVersionDetail {
  id: string
  questionId: string
  versionNumber: number
  questionText: string
  questionType?: string | null
  difficulty: string | null
  explanation?: string | null
  options: QuestionVersionOption[]
  correctAnswer?: string | null
  correctAnswerExplanation?: string | null
  correctOptionId?: string | null
  status: QuestionStatus
  tags?: string[] | null
  createdAt: string
  updatedAt?: string | null
  createdByUserId?: string | null
  assignedReviewerUserId?: string | null
}

/** One entry of the workflow review history. */
export interface WorkflowHistoryEntry {
  versionReviewHistoryId: string
  questionVersionId: string
  previousStatus: QuestionStatus | null
  newStatus: QuestionStatus | null
  action: string
  performedByUserId: string | null
  assignedReviewerUserId: string | null
  comments?: string | null
  createdAt: string
}

/** A user eligible to be picked as a reviewer (from the user-management API). */
export interface ReviewerCandidate {
  id: string
  email: string
  firstName: string
  lastName: string
  roles: string[]
}

/** A review assignment shown on the My Reviews page. */
export interface MyReviewResponse {
  questionId: string
  questionVersionId?: string | null
  versionNumber?: number | null
  questionText?: string | null
  questionType: string
  difficulty?: string | null
  workflowStatus: QuestionStatus
  assignmentType: 'QUESTION' | 'VERSION'
  assignedReviewerUserId?: string | null
  createdByUserId?: string | null
  createdAt: string
  submittedAt?: string | null
  assignedAt?: string | null
}

export interface AssignReviewerRequest {
  reviewerUserId: string
}

export interface VersionCommentsRequest {
  comments: string
}

/** Lifecycle actions that can be performed on a question version. */
export type ActionKind =
  | 'submit'
  | 'startReview'
  | 'approve'
  | 'reject'
  | 'requestRevision'
  | 'publish'

/** Human-friendly label for each lifecycle status. */
export const QUESTION_STATUS_LABELS: Record<QuestionStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  IN_REVIEW: 'In Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  PUBLISHED: 'Published',
}

/** Badge variant mapped to each lifecycle status. */
export const QUESTION_STATUS_BADGE: Record<
  QuestionStatus,
  'draft' | 'success' | 'warning' | 'danger' | 'info' | 'published'
> = {
  DRAFT: 'draft',
  SUBMITTED: 'info',
  IN_REVIEW: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  PUBLISHED: 'published',
}
