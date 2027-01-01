import { describe, expect, it, beforeEach } from 'vitest'
import type { AxiosRequestConfig } from 'axios'

import { academicCatalogClient } from '../client'
import {
  curriculumApi,
  curriculumSubtopicApi,
  curriculumTopicApi,
  topicApi,
} from '../academicCatalogApi'

interface Call {
  method?: string
  url?: string
  params?: Record<string, unknown>
}

let calls: Call[] = []

function respond(handler: (config: AxiosRequestConfig) => unknown) {
  academicCatalogClient.defaults.adapter = async (config) => {
    calls.push({ method: config.method, url: config.url, params: config.params })
    return {
      data: handler(config),
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    } as never
  }
}

function page<T>(content: T[], number: number, totalPages: number) {
  return {
    content,
    number,
    totalPages,
    totalElements: content.length,
    size: 2,
    numberOfElements: content.length,
    first: number === 0,
    last: number === totalPages - 1,
    empty: content.length === 0,
  }
}

describe('academic catalog API (curriculum endpoints)', () => {
  beforeEach(() => {
    calls = []
  })

  it('lists curriculum topics as a Spring page, sending page & size', async () => {
    respond(() => page([{ id: 'a' }], 0, 1))
    const result = await curriculumTopicApi.listCurriculumTopics({ page: 2, size: 5 })
    expect(result.content).toHaveLength(1)
    expect(calls[0]?.url).toBe('/api/v1/curriculum-topics')
    expect(calls[0]?.params).toEqual({ page: 2, size: 5 })
  })

  it('loads every page for a curriculum version', async () => {
    respond((config) => {
      const n = (config.params as { page: number }).page
      return page([{ id: `t${n}` }], n, 3)
    })
    const all = await curriculumTopicApi.listCurriculumTopicsByVersion('v-1')
    expect(all.map((t) => t.id)).toEqual(['t0', 't1', 't2'])
    expect(calls).toHaveLength(3)
    expect(calls[0]?.url).toBe('/api/v1/curriculum-topics/search')
    expect(calls[0]?.params).toMatchObject({ curriculumVersionId: 'v-1', page: 0, size: 100 })
  })

  it('also accepts a bare array from the server', async () => {
    respond(() => [{ id: 'x' }])
    const all = await curriculumSubtopicApi.listAllCurriculumSubtopics()
    expect(all).toEqual([{ id: 'x' }])
    expect(calls).toHaveLength(1)
  })

  it('searches curriculum subtopics by curriculumTopicId', async () => {
    respond(() => page([], 0, 1))
    await curriculumSubtopicApi.listCurriculumSubtopicsByTopic('ct-1')
    expect(calls[0]?.url).toBe('/api/v1/curriculum-subtopics/search')
    expect(calls[0]?.params).toMatchObject({ curriculumTopicId: 'ct-1' })
  })

  it('updates a curriculum topic with PUT /{id} and the full body', async () => {
    respond((config) => JSON.parse(config.data as string))
    const body = {
      curriculumVersionId: 'v',
      topicId: 3,
      displayOrder: 2,
      description: 'd',
      status: 'ACTIVE' as const,
    }
    const out = await curriculumTopicApi.updateCurriculumTopic('ct-9', body)
    expect(calls[0]?.method).toBe('put')
    expect(calls[0]?.url).toBe('/api/v1/curriculum-topics/ct-9')
    expect(out).toEqual(body)
  })

  it('activates a curriculum topic with PATCH /{id}/activate', async () => {
    respond(() => ({ id: 'ct-1', status: 'ACTIVE' }))
    await curriculumTopicApi.activateCurriculumTopic('ct-1')
    expect(calls[0]?.method).toBe('patch')
    expect(calls[0]?.url).toBe('/api/v1/curriculum-topics/ct-1/activate')
  })

  it('activates a curriculum subtopic with PATCH /{id}/activate', async () => {
    respond(() => ({ id: 'cs-1', status: 'ACTIVE' }))
    await curriculumSubtopicApi.activateCurriculumSubtopic('cs-1')
    expect(calls[0]?.method).toBe('patch')
    expect(calls[0]?.url).toBe('/api/v1/curriculum-subtopics/cs-1/activate')
  })

  it('publishes a curriculum with PATCH /{id}/publish', async () => {
    respond(() => ({ id: 'v-1', status: 'PUBLISHED' }))
    await curriculumApi.publishCurriculum('v-1')
    expect(calls[0]?.method).toBe('patch')
    expect(calls[0]?.url).toBe('/api/v1/curriculums/v-1/publish')
  })

  it('returns the plain-text delete message', async () => {
    respond(() => 'Curriculum topic deleted')
    await expect(curriculumTopicApi.deleteCurriculumTopic('ct-1')).resolves.toBe(
      'Curriculum topic deleted',
    )
    expect(calls[0]?.method).toBe('delete')
  })

  it('passes subjectId and status to GET /topics', async () => {
    respond(() => [])
    await topicApi.listTopics(7, 'ACTIVE')
    expect(calls[0]?.url).toBe('/api/v1/topics?subjectId=7&status=ACTIVE')
  })
})
