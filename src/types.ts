export type OptionItem = { id: number; name: string }
export type OptionListResponse = { items: OptionItem[] }
export type DateAvailability = { minDate: string | null; maxDate: string | null }

export type NamedItem = { id: number; name: string }

export type SessionItem = {
  id: number
  sessionDate: string
  weekday: number
  startTime: string
  endTime: string | null
  city: NamedItem
  club: NamedItem
  category: NamedItem | null
  course: NamedItem
  classroom: NamedItem | null
  instructor: NamedItem | null
  exclusive: boolean
  paid: boolean
  substitute: boolean
  sourceUrl: string
}

export type PageResponse<T> = {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export type SearchFilters = {
  startDate: string
  endDate: string
  weekdays: number[]
  startTimeFrom: string
  startTimeTo: string
  cityIds: number[]
  clubIds: number[]
  categoryIds: number[]
  courseIds: number[]
  classroomIds: number[]
  instructorIds: number[]
  sort: string
  page: number
  size: number
}

