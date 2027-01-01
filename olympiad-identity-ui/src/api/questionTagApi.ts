import { contentClient } from './client'

export interface QuestionTag {
  id: string
  name: string
  description?: string | null
  createdAt: string
  updatedAt?: string | null
}

export interface CreateQuestionTagRequest {
  name: string
  description?: string
}

export interface QuestionTagApi {
  list(): Promise<QuestionTag[]>
  create(payload: CreateQuestionTagRequest): Promise<QuestionTag>
}

export const questionTagApi: QuestionTagApi = {
  async list(): Promise<QuestionTag[]> {
    const response = await contentClient.get<QuestionTag[]>(
      '/api/v1/question-tags',
    )
    return response.data
  },

  async create(payload: CreateQuestionTagRequest): Promise<QuestionTag> {
    const response = await contentClient.post<QuestionTag>(
      '/api/v1/question-tags',
      payload,
    )
    return response.data
  },
}
