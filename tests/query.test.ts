import { describe, expect, it } from 'vitest'
import { emptyFilters, parseFilters, serializeFilters } from '../src/utils/query'
import { taipeiToday } from '../src/utils/date'

describe('query state', () => {
  it('serializes arrays as repeated query keys', () => {
    const filters = emptyFilters()
    filters.cityIds = [1, 2]
    filters.courseIds = [3, 4]
    filters.classroomIds = [10, 11]
    const query = serializeFilters(filters)
    expect(query.getAll('cityId')).toEqual(['1', '2'])
    expect(query.getAll('courseId')).toEqual(['3', '4'])
    expect(query.getAll('classroomId')).toEqual(['10', '11'])
  })

  it('restores repeated query keys', () => {
    const filters = parseFilters('?cityId=1&cityId=2&weekdays=1&weekdays=3')
    expect(filters.cityIds).toEqual([1, 2])
    expect(filters.weekdays).toEqual([1, 3])
  })

  it('calculates today in Taipei across UTC boundary', () => {
    expect(taipeiToday(new Date('2026-07-19T16:30:00Z'))).toBe('2026-07-20')
  })
})

