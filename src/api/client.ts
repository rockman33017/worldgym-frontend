import type { DateAvailability, OptionItem, OptionListResponse, PageResponse, SearchFilters, SessionItem } from '../types'
import { serializeFilters } from '../utils/query'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

export async function getOptions(path: string, params = new URLSearchParams()): Promise<OptionItem[]> {
  const response = await request<OptionListResponse>(`${API_BASE}/filters/${path}?${params}`)
  return response.items
}

export function getAvailability(): Promise<DateAvailability> {
  return request(`${API_BASE}/filters/date-availability`)
}

export function getSessions(filters: SearchFilters, signal: AbortSignal): Promise<PageResponse<SessionItem>> {
  return request(`${API_BASE}/sessions?${serializeFilters(filters)}`, signal)
}

export function repeatedParams(values: Record<string, number[]>): URLSearchParams {
  const params = new URLSearchParams()
  for (const [key, ids] of Object.entries(values)) {
    ids.forEach((id) => params.append(key, String(id)))
  }
  return params
}

async function request<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.message ?? `查詢失敗（HTTP ${response.status}）`)
  }
  return response.json() as Promise<T>
}

