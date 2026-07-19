<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import FilterMultiSelect from './components/FilterMultiSelect.vue'
import { getAvailability, getOptions, getSessions, repeatedParams } from './api/client'
import type { DateAvailability, OptionItem, PageResponse, SearchFilters, SessionItem } from './types'
import { addDays, taipeiToday, weekRange } from './utils/date'
import { emptyFilters, parseFilters, serializeFilters } from './utils/query'

const weekdayNames = ['一', '二', '三', '四', '五', '六', '日']
const filters = reactive<SearchFilters>(parseFilters(window.location.search))
const availability = ref<DateAvailability>({ minDate: null, maxDate: null })
const cities = ref<OptionItem[]>([])
const clubs = ref<OptionItem[]>([])
const categories = ref<OptionItem[]>([])
const courses = ref<OptionItem[]>([])
const classrooms = ref<OptionItem[]>([])
const instructors = ref<OptionItem[]>([])
const result = ref<PageResponse<SessionItem>>({ items: [], page: 0, size: 50, totalItems: 0, totalPages: 0 })
const loading = ref(false)
const metadataLoading = ref(true)
const error = ref('')
let activeRequest: AbortController | null = null

onMounted(async () => {
  try {
    const [cityData, categoryData, dateData] = await Promise.all([
      getOptions('cities'), getOptions('categories'), getAvailability(),
    ])
    cities.value = cityData
    categories.value = categoryData
    availability.value = dateData
    if (!filters.startDate) filters.startDate = taipeiToday()
    if (!filters.endDate) filters.endDate = dateData.maxDate && dateData.maxDate >= filters.startDate
      ? dateData.maxDate : filters.startDate
    await Promise.all([loadClubs(), loadCourses(), loadPeopleAndRooms()])
    await search(false)
  } catch (reason) {
    error.value = messageOf(reason)
  } finally {
    metadataLoading.value = false
  }
})

watch(() => [...filters.cityIds], async () => {
  await loadClubs()
  prune(filters.clubIds, clubs.value)
  await loadPeopleAndRooms()
  prune(filters.classroomIds, classrooms.value)
  prune(filters.instructorIds, instructors.value)
})

watch(() => [...filters.clubIds], async () => {
  await loadPeopleAndRooms()
  prune(filters.classroomIds, classrooms.value)
  prune(filters.instructorIds, instructors.value)
})

watch(() => [...filters.categoryIds], async () => {
  await loadCourses()
  prune(filters.courseIds, courses.value)
})

async function loadClubs() {
  clubs.value = await getOptions('clubs', repeatedParams({ cityId: filters.cityIds }))
}

async function loadCourses() {
  courses.value = await getOptions('courses', repeatedParams({ categoryId: filters.categoryIds }))
}

async function loadPeopleAndRooms() {
  const params = repeatedParams({ cityId: filters.cityIds, clubId: filters.clubIds })
  ;[classrooms.value, instructors.value] = await Promise.all([
    getOptions('classrooms', params), getOptions('instructors', params),
  ])
}

async function search(updateUrl = true) {
  error.value = validate()
  if (error.value) return
  activeRequest?.abort()
  activeRequest = new AbortController()
  loading.value = true
  if (updateUrl) {
    const query = serializeFilters(filters).toString()
    history.pushState(null, '', query ? `?${query}` : window.location.pathname)
  }
  try {
    result.value = await getSessions(filters, activeRequest.signal)
  } catch (reason) {
    if ((reason as Error).name !== 'AbortError') error.value = messageOf(reason)
  } finally {
    loading.value = false
  }
}

function validate() {
  if (!filters.startDate || !filters.endDate) return '請選擇完整日期範圍'
  if (filters.endDate < filters.startDate) return '結束日期不可早於開始日期'
  if (filters.startTimeFrom && filters.startTimeTo && filters.startTimeTo < filters.startTimeFrom) {
    return '結束時間不可早於開始時間'
  }
  return ''
}

function setDatePreset(type: 'today' | 'tomorrow' | 'week') {
  const today = taipeiToday()
  if (type === 'tomorrow') filters.startDate = filters.endDate = addDays(today, 1)
  else if (type === 'week') [filters.startDate, filters.endDate] = weekRange(today)
  else filters.startDate = filters.endDate = today
}

function setTimePreset(from: string, to: string) {
  filters.startTimeFrom = from
  filters.startTimeTo = to
}

function toggleWeekday(day: number) {
  filters.weekdays = filters.weekdays.includes(day)
    ? filters.weekdays.filter((value) => value !== day)
    : [...filters.weekdays, day].sort()
}

function reset() {
  Object.assign(filters, emptyFilters())
  filters.startDate = taipeiToday()
  filters.endDate = availability.value.maxDate && availability.value.maxDate >= filters.startDate
    ? availability.value.maxDate : filters.startDate
  void search()
}

function changePage(page: number) {
  filters.page = page
  void search()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function prune(selected: number[], options: OptionItem[]) {
  const allowed = new Set(options.map((item) => item.id))
  selected.splice(0, selected.length, ...selected.filter((id) => allowed.has(id)))
}

function messageOf(reason: unknown) {
  return reason instanceof Error ? reason.message : '發生未知錯誤'
}

function weekdayLabel(value: number) {
  return `週${weekdayNames[value - 1]}`
}
</script>

<template>
  <header class="hero">
    <div class="hero-inner">
      <p class="eyebrow">WORLD GYM TAIWAN</p>
      <h1>找到下一堂想上的課</h1>
      <p>一次搜尋不同城市、分店與課程，安排最適合你的訓練時段。</p>
    </div>
  </header>

  <main>
    <section class="search-panel" aria-labelledby="search-title">
      <div class="section-heading">
        <div><span class="step">01</span><h2 id="search-title">設定搜尋條件</h2></div>
        <button type="button" class="text-button" @click="reset">清除全部</button>
      </div>

      <div class="preset-row" aria-label="日期快捷選擇">
        <button type="button" @click="setDatePreset('today')">今天</button>
        <button type="button" @click="setDatePreset('tomorrow')">明天</button>
        <button type="button" @click="setDatePreset('week')">本週</button>
      </div>

      <div class="filter-grid">
        <label class="field"><span class="field-label">開始日期</span><input v-model="filters.startDate" type="date" :min="availability.minDate ?? undefined" :max="availability.maxDate ?? undefined" /></label>
        <label class="field"><span class="field-label">結束日期</span><input v-model="filters.endDate" type="date" :min="filters.startDate || availability.minDate || undefined" :max="availability.maxDate ?? undefined" /></label>
        <FilterMultiSelect v-model="filters.cityIds" label="城市" :options="cities" />
        <FilterMultiSelect v-model="filters.clubIds" label="分店" :options="clubs" />
        <FilterMultiSelect v-model="filters.categoryIds" label="課程分類" :options="categories" />
        <FilterMultiSelect v-model="filters.courseIds" label="課程" :options="courses" />
        <FilterMultiSelect v-model="filters.classroomIds" label="教室" :options="classrooms" />
        <FilterMultiSelect v-model="filters.instructorIds" label="老師" :options="instructors" />
      </div>

      <div class="subfilters">
        <div>
          <div class="field-label">星期</div>
          <div class="weekday-row">
            <button v-for="day in 7" :key="day" type="button" :class="{ active: filters.weekdays.includes(day) }" :aria-pressed="filters.weekdays.includes(day)" @click="toggleWeekday(day)">{{ weekdayNames[day - 1] }}</button>
            <button type="button" class="wide" @click="filters.weekdays = filters.weekdays.length === 7 ? [] : [1,2,3,4,5,6,7]">{{ filters.weekdays.length === 7 ? '清除' : '全選' }}</button>
          </div>
        </div>
        <div>
          <div class="field-label">開始時間</div>
          <div class="time-row">
            <input v-model="filters.startTimeFrom" type="time" aria-label="開始時間下限" />
            <span>至</span>
            <input v-model="filters.startTimeTo" type="time" aria-label="開始時間上限" />
          </div>
          <div class="time-presets">
            <button type="button" @click="setTimePreset('', '')">整天</button>
            <button type="button" @click="setTimePreset('06:00', '12:00')">早上</button>
            <button type="button" @click="setTimePreset('17:00', '23:59')">晚上</button>
          </div>
        </div>
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="button" class="primary-button" :disabled="loading || metadataLoading" @click="filters.page = 0; search()">
        {{ loading ? '搜尋中…' : '搜尋課程' }}
      </button>
    </section>

    <section class="results" aria-labelledby="results-title" aria-live="polite">
      <div class="section-heading">
        <div><span class="step">02</span><h2 id="results-title">課程結果</h2></div>
        <p>{{ loading ? '正在整理課表' : `共 ${result.totalItems} 堂課` }}</p>
      </div>

      <div v-if="loading" class="state-card">正在載入最新課表…</div>
      <div v-else-if="!result.items.length" class="state-card">這個條件目前沒有課程，試著放寬日期或分店條件。</div>
      <template v-else>
        <div class="desktop-table">
          <table>
            <thead><tr><th>日期</th><th>時間</th><th>城市／分店</th><th>課程</th><th>教室</th><th>老師</th><th>標記</th></tr></thead>
            <tbody>
              <tr v-for="session in result.items" :key="session.id">
                <td><strong>{{ session.sessionDate }}</strong><small>{{ weekdayLabel(session.weekday) }}</small></td>
                <td>{{ session.startTime }}<small>{{ session.endTime ? `–${session.endTime}` : '' }}</small></td>
                <td>{{ session.city.name }}<small>{{ session.club.name }}</small></td>
                <td><a :href="session.sourceUrl" target="_blank" rel="noopener">{{ session.course.name }}</a><small>{{ session.category?.name }}</small></td>
                <td>{{ session.classroom?.name ?? '—' }}</td>
                <td>{{ session.instructor?.name ?? '—' }}</td>
                <td><div class="badges"><span v-if="session.exclusive">獨家</span><span v-if="session.paid">收費</span><span v-if="session.substitute">代課</span><span v-if="!session.exclusive && !session.paid && !session.substitute" class="muted">一般</span></div></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mobile-cards">
          <article v-for="session in result.items" :key="session.id" class="session-card">
            <div class="card-time"><strong>{{ session.startTime }}</strong><span>{{ session.endTime ? `– ${session.endTime}` : '' }}</span></div>
            <div><p>{{ session.sessionDate }}・{{ weekdayLabel(session.weekday) }}</p><h3>{{ session.course.name }}</h3><p>{{ session.city.name }}・{{ session.club.name }}</p><p>{{ session.classroom?.name ?? '教室未定' }}／{{ session.instructor?.name ?? '老師未定' }}</p></div>
          </article>
        </div>

        <nav v-if="result.totalPages > 1" class="pagination" aria-label="搜尋結果分頁">
          <button type="button" :disabled="result.page === 0" @click="changePage(result.page - 1)">上一頁</button>
          <span>第 {{ result.page + 1 }}／{{ result.totalPages }} 頁</span>
          <button type="button" :disabled="result.page + 1 >= result.totalPages" @click="changePage(result.page + 1)">下一頁</button>
        </nav>
      </template>
    </section>
  </main>

  <footer>資料來源：World Gym Taiwan 官方網站・課表時間以台北時區顯示</footer>
</template>

