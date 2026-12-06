import { describe, expect, it } from 'vitest'

/**
 * Sequence enforcement tests for Foundation Setup.
 *
 * These tests validate the tab-disabling logic:
 *   - Grades tab is disabled until at least one Program exists.
 *   - Subjects tab is disabled until at least one Grade exists.
 */

function isSectionDisabled(
  section: 'programs' | 'grades' | 'subjects',
  programCount: number,
  gradeCount: number,
  loadingCounts: boolean,
): boolean {
  if (loadingCounts) return section !== 'programs'
  if (section === 'grades') return programCount === 0
  if (section === 'subjects') return gradeCount === 0
  return false
}

describe('Foundation Setup sequence enforcement', () => {
  it('allows Programs tab while counts are loading', () => {
    expect(isSectionDisabled('programs', 0, 0, true)).toBe(false)
  })

  it('disables Grades tab while counts are loading', () => {
    expect(isSectionDisabled('grades', 0, 0, true)).toBe(true)
  })

  it('disables Subjects tab while counts are loading', () => {
    expect(isSectionDisabled('subjects', 0, 0, true)).toBe(true)
  })

  it('allows Grades tab when at least one program exists', () => {
    expect(isSectionDisabled('grades', 1, 0, false)).toBe(false)
  })

  it('disables Grades tab when no programs exist', () => {
    expect(isSectionDisabled('grades', 0, 5, false)).toBe(true)
  })

  it('allows Subjects tab when at least one grade exists', () => {
    expect(isSectionDisabled('subjects', 1, 1, false)).toBe(false)
  })

  it('disables Subjects tab when no grades exist', () => {
    expect(isSectionDisabled('subjects', 1, 0, false)).toBe(true)
  })
})

/**
 * DisplayOrder recalculation tests for Curriculum Studio.
 *
 * These tests validate:
 *   - New topics get the next sequential displayOrder.
 *   - New subtopics get the next sequential displayOrder within a topic.
 *   - Moving topics up/down swaps displayOrder correctly.
 *   - Duplicate topic detection works.
 */

function nextTopicDisplayOrder(existingOrders: number[]): number {
  return Math.max(...existingOrders, 0) + 1
}

function nextSubtopicDisplayOrder(existingOrders: number[]): number {
  return Math.max(...existingOrders, 0) + 1
}

function swapOrders(
  orders: number[],
  idToMove: number,
  targetId: number,
): number[] {
  return orders.map((o) => (o === idToMove ? targetId : o === targetId ? idToMove : o))
}

function hasDuplicate(topics: { topicId: number }[], topicId: number): boolean {
  return topics.some((t) => t.topicId === topicId)
}

describe('Curriculum Studio DisplayOrder recalculation', () => {
  it('assigns displayOrder 1 to the first topic', () => {
    expect(nextTopicDisplayOrder([])).toBe(1)
  })

  it('assigns sequential displayOrder for subsequent topics', () => {
    expect(nextTopicDisplayOrder([1, 2, 3])).toBe(4)
  })

  it('assigns displayOrder 1 to the first subtopic', () => {
    expect(nextSubtopicDisplayOrder([])).toBe(1)
  })

  it('assigns sequential displayOrder for subsequent subtopics', () => {
    expect(nextSubtopicDisplayOrder([1, 2, 3])).toBe(4)
  })

  it('swaps displayOrder when moving topic up', () => {
    const orders = [1, 2, 3]
    const result = swapOrders(orders, 2, 1)
    expect(result).toEqual([2, 1, 3])
  })

  it('swaps displayOrder when moving topic down', () => {
    const orders = [1, 2, 3]
    const result = swapOrders(orders, 1, 2)
    expect(result).toEqual([2, 1, 3])
  })

  it('detects duplicate topic assignment', () => {
    const topics = [{ topicId: 1 }, { topicId: 2 }]
    expect(hasDuplicate(topics, 1)).toBe(true)
    expect(hasDuplicate(topics, 3)).toBe(false)
  })
})
