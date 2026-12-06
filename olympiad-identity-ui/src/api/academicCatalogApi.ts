import { academicCatalogClient } from './client'
import type {
  CreateCurriculumVersionRequest,
  CreateGradeRequest,
  CreateProgramRequest,
  CreateSubjectRequest,
  CreateSubtopicRequest,
  CreateTopicRequest,
  CurriculumSubtopic,
  CurriculumSubtopicRequest,
  CurriculumTopic,
  CurriculumTopicRequest,
  CurriculumVersion,
  DeleteResponse,
  Grade,
  Program,
  Subject,
  Subtopic,
  Topic,
  UpdateProgramRequest,
} from '../types/academicCatalog'

/**
 * Endpoints of the Academic Catalog microservice, accessed through the API
 * Gateway at localhost:8088. All paths are relative to the gateway base URL,
 * which routes /api/v1/** to the Academic Catalog Service at localhost:8085.
 *
 * Source: com.primus.catalog.controller.ProgramController,
 * com.primus.catalog.controller.GradeController,
 * com.primus.catalog.controller.SubjectController
 */

export interface ProgramApi {
  listPrograms(): Promise<Program[]>
  getProgram(id: number): Promise<Program>
  createProgram(request: CreateProgramRequest): Promise<Program>
  updateProgram(id: number, request: UpdateProgramRequest): Promise<Program>
  activateProgram(id: number): Promise<Program>
  deleteProgram(id: number): Promise<DeleteResponse>
  searchProgramByCode(programCode: string): Promise<Program>
}

export interface GradeApi {
  listGrades(): Promise<Grade[]>
  getGrade(id: number): Promise<Grade>
  createGrade(request: CreateGradeRequest): Promise<Grade>
  updateGrade(id: number, request: CreateGradeRequest): Promise<Grade>
  activateGrade(id: number): Promise<Grade>
  deleteGrade(id: number): Promise<DeleteResponse>
}

export interface SubjectApi {
  listSubjects(): Promise<Subject[]>
  getSubject(id: number): Promise<Subject>
  createSubject(request: CreateSubjectRequest): Promise<Subject>
  updateSubject(id: number, request: CreateSubjectRequest): Promise<Subject>
  activateSubject(id: number): Promise<Subject>
  deleteSubject(id: number): Promise<DeleteResponse>
  searchSubjectByName(subjectName: string): Promise<Subject>
}

export interface TopicApi {
  listTopics(): Promise<Topic[]>
  getTopic(id: number): Promise<Topic>
  createTopic(request: CreateTopicRequest): Promise<Topic>
  updateTopic(id: number, request: CreateTopicRequest): Promise<Topic>
  activateTopic(id: number): Promise<Topic>
  deleteTopic(id: number): Promise<DeleteResponse>
  searchTopicByCode(topicCode: string): Promise<Topic>
}

export interface SubtopicApi {
  listSubtopics(): Promise<Subtopic[]>
  getSubtopic(id: number): Promise<Subtopic>
  createSubtopic(request: CreateSubtopicRequest): Promise<Subtopic>
  updateSubtopic(id: number, request: CreateSubtopicRequest): Promise<Subtopic>
  activateSubtopic(id: number): Promise<Subtopic>
  deleteSubtopic(id: number): Promise<DeleteResponse>
  searchSubtopicByCode(subtopicCode: string): Promise<Subtopic>
}

export interface CurriculumApi {
  listCurriculums(): Promise<CurriculumVersion[]>
  getCurriculum(id: string): Promise<CurriculumVersion>
  createCurriculum(request: CreateCurriculumVersionRequest): Promise<CurriculumVersion>
  updateCurriculum(id: string, request: CreateCurriculumVersionRequest): Promise<CurriculumVersion>
  deleteCurriculum(id: string): Promise<DeleteResponse>
  searchCurriculum(programId: number, gradeId: number, subjectId: number, versionNo: string): Promise<CurriculumVersion>
}

export interface CurriculumTopicApi {
  listCurriculumTopics(): Promise<CurriculumTopic[]>
  getCurriculumTopic(id: string): Promise<CurriculumTopic>
  createCurriculumTopic(request: CurriculumTopicRequest): Promise<CurriculumTopic>
  updateCurriculumTopic(id: string, request: CurriculumTopicRequest): Promise<CurriculumTopic>
  deleteCurriculumTopic(id: string): Promise<DeleteResponse>
  listCurriculumTopicsByVersion(versionId: string): Promise<CurriculumTopic[]>
}

export interface CurriculumSubtopicApi {
  listCurriculumSubtopics(): Promise<CurriculumSubtopic[]>
  getCurriculumSubtopic(id: string): Promise<CurriculumSubtopic>
  createCurriculumSubtopic(request: CurriculumSubtopicRequest): Promise<CurriculumSubtopic>
  updateCurriculumSubtopic(id: string, request: CurriculumSubtopicRequest): Promise<CurriculumSubtopic>
  deleteCurriculumSubtopic(id: string): Promise<DeleteResponse>
  listCurriculumSubtopicsByTopic(topicId: string): Promise<CurriculumSubtopic[]>
}

export interface AcademicCatalogApi
  extends ProgramApi,
    GradeApi,
    SubjectApi,
    TopicApi,
    SubtopicApi,
    CurriculumApi,
    CurriculumTopicApi,
    CurriculumSubtopicApi {}

export const programApi: ProgramApi = {
  async listPrograms() {
    const response = await academicCatalogClient.get<Program[]>('/api/v1/programs')
    return response.data
  },
  async getProgram(id) {
    const response = await academicCatalogClient.get<Program>(`/api/v1/programs/${id}`)
    return response.data
  },
  async createProgram(request) {
    const response = await academicCatalogClient.post<Program>('/api/v1/programs', request)
    return response.data
  },
  async updateProgram(id, request) {
    const response = await academicCatalogClient.put<Program>(
      `/api/v1/programs/${id}`,
      request,
    )
    return response.data
  },
  async activateProgram(id) {
    const response = await academicCatalogClient.patch<Program>(
      `/api/v1/programs/${id}/activate`,
    )
    return response.data
  },
  async deleteProgram(id) {
    const response = await academicCatalogClient.delete<DeleteResponse>(
      `/api/v1/programs/${id}`,
    )
    return response.data
  },
  async searchProgramByCode(programCode) {
    const response = await academicCatalogClient.get<Program>(
      `/api/v1/programs/search?programCode=${encodeURIComponent(programCode)}`,
    )
    return response.data
  },
}

export const gradeApi: GradeApi = {
  async listGrades() {
    const response = await academicCatalogClient.get<Grade[]>('/api/v1/grades')
    return response.data
  },
  async getGrade(id) {
    const response = await academicCatalogClient.get<Grade>(`/api/v1/grades/${id}`)
    return response.data
  },
  async createGrade(request) {
    const response = await academicCatalogClient.post<Grade>(
      '/api/v1/grades',
      request,
    )
    return response.data
  },
  async updateGrade(id, request) {
    const response = await academicCatalogClient.put<Grade>(
      `/api/v1/grades/${id}`,
      request,
    )
    return response.data
  },
  async activateGrade(id) {
    const response = await academicCatalogClient.patch<Grade>(
      `/api/v1/grades/${id}/activate`,
    )
    return response.data
  },
  async deleteGrade(id) {
    const response = await academicCatalogClient.delete<DeleteResponse>(
      `/api/v1/grades/${id}`,
    )
    return response.data
  },
}

export const subjectApi: SubjectApi = {
  async listSubjects() {
    const response = await academicCatalogClient.get<Subject[]>('/api/v1/subjects')
    return response.data
  },
  async getSubject(id) {
    const response = await academicCatalogClient.get<Subject>(
      `/api/v1/subjects/${id}`,
    )
    return response.data
  },
  async createSubject(request) {
    const response = await academicCatalogClient.post<Subject>(
      '/api/v1/subjects',
      request,
    )
    return response.data
  },
  async updateSubject(id, request) {
    const response = await academicCatalogClient.put<Subject>(
      `/api/v1/subjects/${id}`,
      request,
    )
    return response.data
  },
  async activateSubject(id) {
    const response = await academicCatalogClient.patch<Subject>(
      `/api/v1/subjects/${id}/activate`,
    )
    return response.data
  },
  async deleteSubject(id) {
    const response = await academicCatalogClient.delete<DeleteResponse>(
      `/api/v1/subjects/${id}`,
    )
    return response.data
  },
  async searchSubjectByName(subjectName) {
    const response = await academicCatalogClient.get<Subject>(
      `/api/v1/subjects/search?subjectName=${encodeURIComponent(subjectName)}`,
    )
    return response.data
  },
}

export const topicApi: TopicApi = {
  async listTopics() {
    const response = await academicCatalogClient.get<Topic[]>('/api/v1/topics')
    return response.data
  },
  async getTopic(id) {
    const response = await academicCatalogClient.get<Topic>(
      `/api/v1/topics/${id}`,
    )
    return response.data
  },
  async createTopic(request) {
    const response = await academicCatalogClient.post<Topic>(
      '/api/v1/topics',
      request,
    )
    return response.data
  },
  async updateTopic(id, request) {
    const response = await academicCatalogClient.put<Topic>(
      `/api/v1/topics/${id}`,
      request,
    )
    return response.data
  },
  async activateTopic(id) {
    const response = await academicCatalogClient.patch<Topic>(
      `/api/v1/topics/${id}/activate`,
    )
    return response.data
  },
  async deleteTopic(id) {
    const response = await academicCatalogClient.delete<DeleteResponse>(
      `/api/v1/topics/${id}`,
    )
    return response.data
  },
  async searchTopicByCode(topicCode) {
    const response = await academicCatalogClient.get<Topic>(
      `/api/v1/topics/search?topicCode=${encodeURIComponent(topicCode)}`,
    )
    return response.data
  },
}

export const subtopicApi: SubtopicApi = {
  async listSubtopics() {
    const response = await academicCatalogClient.get<Subtopic[]>(
      '/api/v1/subtopics',
    )
    return response.data
  },
  async getSubtopic(id) {
    const response = await academicCatalogClient.get<Subtopic>(
      `/api/v1/subtopics/${id}`,
    )
    return response.data
  },
  async createSubtopic(request) {
    const response = await academicCatalogClient.post<Subtopic>(
      '/api/v1/subtopics',
      request,
    )
    return response.data
  },
  async updateSubtopic(id, request) {
    const response = await academicCatalogClient.put<Subtopic>(
      `/api/v1/subtopics/${id}`,
      request,
    )
    return response.data
  },
  async activateSubtopic(id) {
    const response = await academicCatalogClient.patch<Subtopic>(
      `/api/v1/subtopics/${id}/activate`,
    )
    return response.data
  },
  async deleteSubtopic(id) {
    const response = await academicCatalogClient.delete<DeleteResponse>(
      `/api/v1/subtopics/${id}`,
    )
    return response.data
  },
  async searchSubtopicByCode(subtopicCode) {
    const response = await academicCatalogClient.get<Subtopic>(
      `/api/v1/subtopics/search?subtopicCode=${encodeURIComponent(
        subtopicCode,
      )}`,
    )
    return response.data
  },
}

export const curriculumApi: CurriculumApi = {
  async listCurriculums() {
    const response = await academicCatalogClient.get<CurriculumVersion[]>(
      '/api/v1/curriculums',
    )
    return response.data
  },
  async getCurriculum(id) {
    const response = await academicCatalogClient.get<CurriculumVersion>(
      `/api/v1/curriculums/${id}`,
    )
    return response.data
  },
  async createCurriculum(request) {
    const response = await academicCatalogClient.post<CurriculumVersion>(
      '/api/v1/curriculums',
      request,
    )
    return response.data
  },
  async updateCurriculum(id, request) {
    const response = await academicCatalogClient.put<CurriculumVersion>(
      `/api/v1/curriculums/${id}`,
      request,
    )
    return response.data
  },
  async deleteCurriculum(id) {
    const response = await academicCatalogClient.delete<DeleteResponse>(
      `/api/v1/curriculums/${id}`,
    )
    return response.data
  },
  async searchCurriculum(programId, gradeId, subjectId, versionNo) {
    const response = await academicCatalogClient.get<CurriculumVersion>(
      `/api/v1/curriculums/search?programId=${programId}&gradeId=${gradeId}&subjectId=${subjectId}&versionNo=${encodeURIComponent(versionNo)}`,
    )
    return response.data
  },
}

export const curriculumTopicApi: CurriculumTopicApi = {
  async listCurriculumTopics() {
    const response = await academicCatalogClient.get<CurriculumTopic[]>(
      '/api/v1/curriculum-topics',
    )
    return response.data
  },
  async getCurriculumTopic(id) {
    const response = await academicCatalogClient.get<CurriculumTopic>(
      `/api/v1/curriculum-topics/${id}`,
    )
    return response.data
  },
  async createCurriculumTopic(request) {
    const response = await academicCatalogClient.post<CurriculumTopic>(
      '/api/v1/curriculum-topics',
      request,
    )
    return response.data
  },
  async updateCurriculumTopic(id, request) {
    const response = await academicCatalogClient.put<CurriculumTopic>(
      `/api/v1/curriculum-topics/${id}`,
      request,
    )
    return response.data
  },
  async deleteCurriculumTopic(id) {
    const response = await academicCatalogClient.delete<DeleteResponse>(
      `/api/v1/curriculum-topics/${id}`,
    )
    return response.data
  },
  async listCurriculumTopicsByVersion(versionId) {
    const response = await academicCatalogClient.get<CurriculumTopic[]>(
      `/api/v1/curriculum-topics/search?curriculumVersionId=${versionId}`,
    )
    return response.data
  },
}

export const curriculumSubtopicApi: CurriculumSubtopicApi = {
  async listCurriculumSubtopics() {
    const response = await academicCatalogClient.get<CurriculumSubtopic[]>(
      '/api/v1/curriculum-subtopics',
    )
    return response.data
  },
  async getCurriculumSubtopic(id) {
    const response = await academicCatalogClient.get<CurriculumSubtopic>(
      `/api/v1/curriculum-subtopics/${id}`,
    )
    return response.data
  },
  async createCurriculumSubtopic(request) {
    const response = await academicCatalogClient.post<CurriculumSubtopic>(
      '/api/v1/curriculum-subtopics',
      request,
    )
    return response.data
  },
  async updateCurriculumSubtopic(id, request) {
    const response = await academicCatalogClient.put<CurriculumSubtopic>(
      `/api/v1/curriculum-subtopics/${id}`,
      request,
    )
    return response.data
  },
  async deleteCurriculumSubtopic(id) {
    const response = await academicCatalogClient.delete<DeleteResponse>(
      `/api/v1/curriculum-subtopics/${id}`,
    )
    return response.data
  },
  async listCurriculumSubtopicsByTopic(topicId) {
    const response = await academicCatalogClient.get<CurriculumSubtopic[]>(
      `/api/v1/curriculum-subtopics/search?curriculumTopicId=${topicId}`,
    )
    return response.data
  },
}

export const academicCatalogApi: AcademicCatalogApi = {
  ...programApi,
  ...gradeApi,
  ...subjectApi,
  ...topicApi,
  ...subtopicApi,
  ...curriculumApi,
  ...curriculumTopicApi,
  ...curriculumSubtopicApi,
}
