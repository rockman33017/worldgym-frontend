import type { SearchFilters } from '../types'

const arrayKeys = {
  weekdays: 'weekdays',
  cityIds: 'cityId',
  clubIds: 'clubId',
  categoryIds: 'categoryId',
  courseIds: 'courseId',
  classroomIds: 'classroomId',
  instructorIds: 'instructorId',
} as const

export function emptyFilters(): SearchFilters {
  return {
    startDate: '', endDate: '', weekdays: [], startTimeFrom: '', startTimeTo: '',
    cityIds: [], clubIds: [], categoryIds: [], courseIds: [], classroomIds: [], instructorIds: [],
    sort: 'sessionDate,asc', page: 0, size: 50,
  }
}

export function parseFilters(search: string): SearchFilters {
  const params = new URLSearchParams(search)
  const filters = emptyFilters()
  filters.startDate = params.get('startDate') ?? ''
  filters.endDate = params.get('endDate') ?? ''
  filters.startTimeFrom = params.get('startTimeFrom') ?? ''
  filters.startTimeTo = params.get('startTimeTo') ?? ''
  filters.sort = params.get('sort') ?? filters.sort
  filters.page = nonNegative(params.get('page'), 0)
  filters.size = positive(params.get('size'), 50)
  for (const [property, key] of Object.entries(arrayKeys)) {
    ;(filters[property as keyof typeof arrayKeys] as number[]) = params.getAll(key)
      .map(Number).filter((value) => Number.isInteger(value) && value > 0)
  }
  return filters
}

export function serializeFilters(filters: SearchFilters): URLSearchParams {
  const params = new URLSearchParams()
  appendValue(params, 'startDate', filters.startDate)
  appendValue(params, 'endDate', filters.endDate)
  appendValue(params, 'startTimeFrom', filters.startTimeFrom)
  appendValue(params, 'startTimeTo', filters.startTimeTo)
  for (const [property, key] of Object.entries(arrayKeys)) {
    for (const value of filters[property as keyof typeof arrayKeys] as number[]) {
      params.append(key, String(value))
    }
  }
  if (filters.sort !== 'sessionDate,asc') params.set('sort', filters.sort)
  if (filters.page > 0) params.set('page', String(filters.page))
  if (filters.size !== 50) params.set('size', String(filters.size))
  return params
}

function appendValue(params: URLSearchParams, key: string, value: string) {
  if (value) params.set(key, value)
}

function nonNegative(value: string | null, fallback: number) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback
}

function positive(value: string | null, fallback: number) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

