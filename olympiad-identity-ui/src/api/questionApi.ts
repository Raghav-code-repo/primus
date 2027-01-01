import { contentClient } from './client'
import { adminApi } from './adminApi'
import { ApiError } from './errors'
import type {
  AssignReviewerRequest,
  MyReviewResponse,
  Question,
  QuestionStatus,
  QuestionVersionDetail,
  QuestionVersionSummary,
  ReviewerCandidate,
  VersionCommentsRequest,
  WorkflowHistoryEntry,
} from '../types/question'
import type { AdminUserResponse } from '../types/auth'

/** Backend DTO shapes (Content Service). Field names match the JSON payload. */
interface QuestionListItemBackend {
  questionId: number
  questionType: string
  status: string
  createdBy: number
  curriculumSubtopicIds: string[]
  latestVersion: {
    questionVersionId: number
    versionNo: number
    questionText: string
    difficulty: string | null
    status: string
    assignedReviewerUserId: number | null
  } | null
  createdAt: string
  updatedAt: string
}

interface QuestionPageBackend {
  content: QuestionListItemBackend[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

interface QuestionDetailBackend {
  questionId: number
  questionType: string
  createdBy: number
  status: string
  curriculumSubtopicIds: string[]
  sources: unknown[]
  versions: QuestionVersionBackend[]
  createdAt: string
  updatedAt: string
}

interface QuestionVersionBackend {
  questionVersionId: number
  questionId: number
  versionNo: number
  questionText: string
  questionType: string
  difficulty: string | null
  explanation: string | null
  status: string
  options: QuestionOptionBackend[]
  answers: QuestionAnswerBackend[]
  tagIds: number[]
  createdAt: string
  createdByUserId: number | null
  assignedReviewerUserId: number | null
}

interface QuestionOptionBackend {
  optionId: number
  optionText: string
  displayOrder: number | null
}

interface QuestionAnswerBackend {
  questionAnswerId: number
  answerData: string
  explanation: string | null
}

interface CreateQuestionBackendResponse {
  questionId: number
  questionVersionId: number | null
  questionType: string
  status: string
  curriculumSubtopicIds: string[]
}

interface MyReviewPageBackend {
  content: MyReviewBackend[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

interface MyReviewBackend {
  questionId: number
  questionVersionId: number | null
  versionNo: number | null
  questionText: string | null
  questionType: string
  difficulty: string | null
  workflowStatus: string
  assignmentType: string
  assignedReviewerUserId: number | null
  createdByUserId: number | null
  createdAt: string
  submittedAt: string | null
  assignedAt: string | null
}

interface CreateVersionBackendResponse {
  questionVersionId: number
  questionId: number
  versionNo: number
  questionText: string
  difficulty: string
  status: string
  createdAt: string
}

function requireQuestionId(questionId: string): string {
  if (!questionId || questionId.trim().length === 0) {
    throw new Error('A valid question ID is required.')
  }
  return questionId.trim()
}

function requireQuestionVersionId(questionVersionId: string): string {
  if (!questionVersionId || questionVersionId.trim().length === 0) {
    throw new Error('A valid question version ID is required.')
  }
  return questionVersionId.trim()
}

function toQuestion(item: QuestionListItemBackend): Question {
  return {
    id: String(item.questionId),
    questionType: item.questionType,
    status: item.status as QuestionStatus,
    latestVersionNumber: item.latestVersion?.versionNo ?? null,
    latestVersionStatus: item.latestVersion?.status as QuestionStatus | null,
    latestVersionDifficulty: item.latestVersion?.difficulty ?? null,
    latestVersionId: item.latestVersion
      ? String(item.latestVersion.questionVersionId)
      : null,
    latestVersionAssignedReviewerUserId: item.latestVersion
      ? item.latestVersion.assignedReviewerUserId != null
        ? String(item.latestVersion.assignedReviewerUserId)
        : null
      : null,
    createdAt: item.createdAt,
  }
}

function toQuestionFromDetail(d: QuestionDetailBackend): Question {
  let latest: QuestionVersionBackend | undefined
  for (const v of d.versions ?? []) {
    if (!latest || v.versionNo > latest.versionNo) latest = v
  }
  return {
    id: String(d.questionId),
    questionType: d.questionType,
    status: d.status as QuestionStatus,
    latestVersionNumber: latest?.versionNo ?? null,
    latestVersionStatus: latest?.status as QuestionStatus | null,
    latestVersionId: latest ? String(latest.questionVersionId) : null,
    latestVersionAssignedReviewerUserId: latest
      ? latest.assignedReviewerUserId != null
        ? String(latest.assignedReviewerUserId)
        : null
      : null,
    curriculumSubtopicIds: d.curriculumSubtopicIds ?? null,
    createdAt: d.createdAt,
  }
}

function toQuestionSummary(v: QuestionVersionBackend): QuestionVersionSummary {
  return {
    id: String(v.questionVersionId),
    questionId: String(v.questionId),
    versionNumber: v.versionNo,
    questionText: v.questionText,
    difficulty: v.difficulty,
    status: v.status as QuestionStatus,
    createdAt: v.createdAt,
    assignedReviewerUserId: v.assignedReviewerUserId ? String(v.assignedReviewerUserId) : null,
  }
}

function toMyReviewResponse(item: MyReviewBackend): MyReviewResponse {
  return {
    questionId: String(item.questionId),
    questionVersionId: item.questionVersionId != null
      ? String(item.questionVersionId)
      : null,
    versionNumber: item.versionNo ?? null,
    questionText: item.questionText ?? null,
    questionType: item.questionType,
    difficulty: item.difficulty ?? null,
    workflowStatus: item.workflowStatus as QuestionStatus,
    assignmentType: item.assignmentType as 'QUESTION' | 'VERSION',
    assignedReviewerUserId: item.assignedReviewerUserId != null
      ? String(item.assignedReviewerUserId)
      : null,
    createdByUserId: item.createdByUserId != null
      ? String(item.createdByUserId)
      : null,
    createdAt: item.createdAt,
    submittedAt: item.submittedAt ?? null,
    assignedAt: item.assignedAt ?? null,
  }
}

function toQuestionVersionDetail(v: QuestionVersionBackend): QuestionVersionDetail {
  let correctOptionIndex: number | null = null
  let correctAnswerText: string | null = null

  if (v.answers?.[0]?.answerData) {
    try {
      const parsed = JSON.parse(v.answers[0].answerData)
      const orders = parsed?.correctOptionOrders
      if (Array.isArray(orders) && orders.length > 0) {
        correctOptionIndex = Number(orders[0]) - 1
      }
    } catch {
      correctAnswerText = v.answers[0].answerData
    }
  }

  return {
    id: String(v.questionVersionId),
    questionId: String(v.questionId),
    versionNumber: v.versionNo,
    questionText: v.questionText,
    questionType: v.questionType ?? null,
    difficulty: v.difficulty,
    explanation: v.explanation,
    options: v.options.map((o, idx) => ({
      id: String(o.optionId),
      text: o.optionText,
      isCorrect: correctOptionIndex != null ? idx === correctOptionIndex : false,
      displayOrder: o.displayOrder,
    })),
    correctAnswer: correctAnswerText ?? v.answers?.[0]?.answerData ?? null,
    correctAnswerExplanation: v.answers?.[0]?.explanation ?? null,
    correctOptionId: correctOptionIndex != null
      ? String(v.options[correctOptionIndex]?.optionId)
      : null,
    status: v.status as QuestionStatus,
    tags: v.tagIds?.map(String) ?? null,
    createdAt: v.createdAt,
    createdByUserId: v.createdByUserId ? String(v.createdByUserId) : null,
    assignedReviewerUserId: v.assignedReviewerUserId ? String(v.assignedReviewerUserId) : null,
  }
}

/**
 * Question Bank version lifecycle API.
 *
 * All paths are relative to the Content Service base URL. The client is the
 * existing Content Service client (`contentClient`), which is configured to go
 * through the API gateway when `VITE_USE_API_GATEWAY` is enabled. No new Axios
 * client is created here.
 *
 * Lifecycle actions (submit, assign-reviewer, start-review, approve, reject,
 * request-revision, publish) return HTTP 204 No Content. Their methods resolve
 * to `void` and deliberately do not attempt to parse a response body.
 */

export interface QuestionApi {
  list(params?: {
    page?: number
    size?: number
    search?: string
    questionType?: string
    status?: QuestionStatus
    difficulty?: string
    sortBy?: string
    sortDir?: string
  }): Promise<{ questions: Question[]; totalElements: number; totalPages: number; page: number; size: number }>
  get(questionId: string): Promise<Question>
  listVersions(questionId: string): Promise<QuestionVersionSummary[]>
  getVersion(questionVersionId: string): Promise<QuestionVersionDetail>
  createQuestion(payload: {
    questionType: string
    curriculumSubtopicIds: string[]
    questionText?: string | null
    difficulty?: string | null
    explanation?: string | null
    options?: { optionText: string; displayOrder: number }[]
    answerData?: string | null
    answerExplanation?: string | null
    tagIds?: number[]
  }): Promise<{ questionId: string; questionVersionId: string | null }>
  createVersion(
    questionId: string,
    payload: {
      questionText: string
      difficulty: string
      explanation?: string | null
      options: { optionText: string; displayOrder: number }[]
      answerData: string
      answerExplanation?: string | null
      tagIds?: number[]
    },
  ): Promise<{ questionVersionId: string }>
  updateVersion(
    questionVersionId: string,
    payload: {
      questionText: string
      difficulty: string
      explanation?: string | null
      options: { optionText: string; displayOrder: number }[]
      answerData: string
      answerExplanation?: string | null
      tagIds?: number[]
    },
  ): Promise<QuestionVersionDetail>
  submit(questionVersionId: string): Promise<void>
  assignReviewer(
    questionVersionId: string,
    payload: AssignReviewerRequest,
  ): Promise<void>
  startReview(questionVersionId: string): Promise<void>
  approve(questionVersionId: string, payload: VersionCommentsRequest): Promise<void>
  reject(questionVersionId: string, payload: VersionCommentsRequest): Promise<void>
  requestRevision(
    questionVersionId: string,
    payload: VersionCommentsRequest,
  ): Promise<void>
  publish(questionVersionId: string, payload: VersionCommentsRequest): Promise<void>
  listWorkflow(questionVersionId: string): Promise<WorkflowHistoryEntry[]>
  /** Reviewer candidates for the assign-reviewer dialog. */
  listReviewerCandidates(): Promise<ReviewerCandidate[]>
  /** My Reviews: questions assigned to the current reviewer. */
  listMyReviews(params?: {
    page?: number
    size?: number
    search?: string
    questionType?: string
    difficulty?: string
    sortBy?: string
    sortDir?: string
  }): Promise<{ reviews: MyReviewResponse[]; totalElements: number; totalPages: number; page: number; size: number }>
}

export const questionApi: QuestionApi = {
  async list(params?: {
    page?: number
    size?: number
    search?: string
    questionType?: string
    status?: QuestionStatus
    difficulty?: string
    sortBy?: string
    sortDir?: string
  }): Promise<{ questions: Question[]; totalElements: number; totalPages: number; page: number; size: number }> {
    const response = await contentClient.get<QuestionPageBackend>(
      '/api/v1/questions',
      {
        params: {
          page: params?.page ?? 0,
          size: params?.size ?? 10,
          search: params?.search,
          questionType: params?.questionType,
          status: params?.status,
          difficulty: params?.difficulty,
          sortBy: params?.sortBy,
          sortDir: params?.sortDir,
        },
      },
    )
    return {
      questions: response.data.content.map(toQuestion),
      totalElements: response.data.totalElements,
      totalPages: response.data.totalPages,
      page: response.data.page,
      size: response.data.size,
    }
  },

  async get(questionId: string): Promise<Question> {
    requireQuestionId(questionId)
    const response = await contentClient.get<QuestionDetailBackend>(
      `/api/v1/questions/${questionId}`,
    )
    return toQuestionFromDetail(response.data)
  },

  async listVersions(questionId: string): Promise<QuestionVersionSummary[]> {
    requireQuestionId(questionId)
    const response = await contentClient.get<QuestionVersionBackend[]>(
      `/api/v1/questions/${questionId}/versions`,
    )
    return response.data.map(toQuestionSummary)
  },

  async getVersion(questionVersionId: string): Promise<QuestionVersionDetail> {
    const response = await contentClient.get<QuestionVersionBackend>(
      `/api/v1/question-versions/${questionVersionId}`,
    )
    return toQuestionVersionDetail(response.data)
  },

  async createQuestion(payload: {
    questionType: string
    curriculumSubtopicIds: string[]
    questionText?: string | null
    difficulty?: string | null
    explanation?: string | null
    options?: { optionText: string; displayOrder: number }[]
    answerData?: string | null
    answerExplanation?: string | null
    tagIds?: number[]
  }): Promise<{ questionId: string; questionVersionId: string | null }> {
    const response = await contentClient.post<CreateQuestionBackendResponse>(
      '/api/v1/questions',
      {
        questionType: payload.questionType,
        curriculumSubtopicIds: payload.curriculumSubtopicIds,
        questionText: payload.questionText ?? null,
        difficulty: payload.difficulty ?? null,
        explanation: payload.explanation ?? null,
        options: payload.options ?? [],
        answerData: payload.answerData ?? null,
        answerExplanation: payload.answerExplanation ?? null,
        tagIds: payload.tagIds ?? [],
      },
    )
    return {
      questionId: String(response.data.questionId),
      questionVersionId: response.data.questionVersionId != null
        ? String(response.data.questionVersionId)
        : null,
    }
  },

  async createVersion(
    questionId: string,
    payload: {
      questionText: string
      difficulty: string
      explanation?: string | null
      options: { optionText: string; displayOrder: number }[]
      answerData: string
      answerExplanation?: string | null
      tagIds?: number[]
    },
  ): Promise<{ questionVersionId: string }> {
    requireQuestionId(questionId)
    const response = await contentClient.post<CreateVersionBackendResponse>(
      `/api/v1/questions/${questionId}/versions`,
      {
        questionText: payload.questionText,
        difficulty: payload.difficulty,
        explanation: payload.explanation ?? null,
        options: payload.options,
        answerData: payload.answerData,
        answerExplanation: payload.answerExplanation ?? null,
        tagIds: payload.tagIds ?? [],
      },
    )
    return { questionVersionId: String(response.data.questionVersionId) }
  },

  async updateVersion(
    questionVersionId: string,
    payload: {
      questionText: string
      difficulty: string
      explanation?: string | null
      options: { optionText: string; displayOrder: number }[]
      answerData: string
      answerExplanation?: string | null
      tagIds?: number[]
    },
  ): Promise<QuestionVersionDetail> {
    requireQuestionVersionId(questionVersionId)
    const response = await contentClient.put<QuestionVersionBackend>(
      `/api/v1/question-versions/${questionVersionId}`,
      {
        questionText: payload.questionText,
        difficulty: payload.difficulty,
        explanation: payload.explanation ?? null,
        options: payload.options.map((o) => ({
          optionText: o.optionText,
          displayOrder: o.displayOrder,
        })),
        answerData: payload.answerData,
        answerExplanation: payload.answerExplanation ?? null,
        tagIds: payload.tagIds ?? [],
      },
    )
    return toQuestionVersionDetail(response.data)
  },

  async submit(questionVersionId: string): Promise<void> {
    requireQuestionVersionId(questionVersionId)
    await contentClient.post(
      `/api/v1/question-versions/${questionVersionId}/submit`,
    )
  },

  async assignReviewer(
    questionVersionId: string,
    payload: AssignReviewerRequest,
  ): Promise<void> {
    requireQuestionVersionId(questionVersionId)
    await contentClient.post(
      `/api/v1/question-versions/${questionVersionId}/assign-reviewer`,
      payload,
    )
  },

  async startReview(questionVersionId: string): Promise<void> {
    requireQuestionVersionId(questionVersionId)
    await contentClient.post(
      `/api/v1/question-versions/${questionVersionId}/start-review`,
    )
  },

  async approve(
    questionVersionId: string,
    payload: VersionCommentsRequest,
  ): Promise<void> {
    requireQuestionVersionId(questionVersionId)
    await contentClient.post(
      `/api/v1/question-versions/${questionVersionId}/approve`,
      payload,
    )
  },

  async reject(
    questionVersionId: string,
    payload: VersionCommentsRequest,
  ): Promise<void> {
    requireQuestionVersionId(questionVersionId)
    await contentClient.post(
      `/api/v1/question-versions/${questionVersionId}/reject`,
      payload,
    )
  },

  async requestRevision(
    questionVersionId: string,
    payload: VersionCommentsRequest,
  ): Promise<void> {
    requireQuestionVersionId(questionVersionId)
    await contentClient.post(
      `/api/v1/question-versions/${questionVersionId}/request-revision`,
      payload,
    )
  },

  async publish(
    questionVersionId: string,
    payload: VersionCommentsRequest,
  ): Promise<void> {
    requireQuestionVersionId(questionVersionId)
    await contentClient.post(
      `/api/v1/question-versions/${questionVersionId}/publish`,
      payload,
    )
  },

  async listWorkflow(
    questionVersionId: string,
  ): Promise<WorkflowHistoryEntry[]> {
    requireQuestionVersionId(questionVersionId)
    const response = await contentClient.get<WorkflowHistoryEntry[]>(
      `/api/v1/question-versions/${questionVersionId}/workflow`,
    )
    return response.data
  },

  async listReviewerCandidates(): Promise<ReviewerCandidate[]> {
    const toCandidates = (users: AdminUserResponse[]): ReviewerCandidate[] =>
      users.map((user: AdminUserResponse) => ({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roles: user.roles ?? [],
      }))

    try {
      return toCandidates(await adminApi.listReviewers())
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        // Administrators may hold USER_READ but not QUESTION_REVIEW; fall
        // back to the admin directory. If that is also forbidden (e.g. a
        // non-admin reviewer without USER_READ), return an empty directory
        // instead of propagating a 403 that would break page loading.
        try {
          return toCandidates(await adminApi.listUsers())
        } catch {
          return []
        }
      }
      throw error
    }
  },

  async listMyReviews(params?: {
    page?: number
    size?: number
    search?: string
    questionType?: string
    difficulty?: string
    sortBy?: string
    sortDir?: string
  }): Promise<{ reviews: MyReviewResponse[]; totalElements: number; totalPages: number; page: number; size: number }> {
    const response = await contentClient.get<MyReviewPageBackend>(
      '/api/v1/questions/my-reviews',
      {
        params: {
          page: params?.page ?? 0,
          size: params?.size ?? 10,
          search: params?.search,
          questionType: params?.questionType,
          difficulty: params?.difficulty,
          sortBy: params?.sortBy ?? 'createdAt',
          sortDir: params?.sortDir ?? 'desc',
        },
      },
    )
    return {
      reviews: response.data.content.map(toMyReviewResponse),
      totalElements: response.data.totalElements,
      totalPages: response.data.totalPages,
      page: response.data.page,
      size: response.data.size,
    }
  },
}

export type { QuestionStatus }
