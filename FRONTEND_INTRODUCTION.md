# World Gym Frontend 介紹

## 功能目的

Frontend 使用 Vue 3、TypeScript、Vite 與 Nginx，讓使用者以繁體中文搜尋不同城市、分店與日期的 World Gym 課程。

主要功能：

- 今天、明天、本週及自訂日期範圍。
- 週一至週日多選與全選／清除。
- 整天、早上、晚上及自訂開始時間範圍。
- 城市、分店、分類、課程、教室及老師的可搜尋多選。
- URL 保存所有條件，支援重新整理、上一頁及分享。
- 桌面表格與手機卡片版面。
- Loading、空結果、錯誤與分頁狀態。
- 新搜尋會取消舊 HTTP request，避免舊資料覆蓋新結果。

前端只使用 backend 回傳的本系統 ID，不讀取 World Gym `source_key`。

## 執行流程

```mermaid
flowchart LR
    URL["URL query"] --> Parse["parseFilters"]
    Parse --> UI["Vue filters"]
    UI --> Metadata["載入相依選項"]
    UI --> Serialize["serializeFilters"]
    Serialize --> API["GET /api/v1/sessions"]
    API --> Results["桌面表格／手機卡片"]
```

## 模組與函式說明

### `main.ts`

呼叫 `createApp(App).mount('#app')`，建立 Vue application 並掛載全域樣式。

### `App.vue`

#### `onMounted(...)`

平行載入城市、分類與可查日期，還原 URL 條件，補上預設日期，載入相依選項後執行第一次搜尋。

#### 三組 `watch(...)`

- 城市改變：重載分店、教室及老師，移除不再合法的選項。
- 分店改變：重載教室及老師。
- 分類改變：重載課程並移除不屬於目前分類的課程 ID。

#### `loadClubs()`／`loadCourses()`

依已選城市或分類，以重複 query key 呼叫 metadata API。

#### `loadPeopleAndRooms()`

平行取得目前城市／分店範圍內的教室與老師，降低等待時間。

#### `search(updateUrl)`

驗證條件、取消舊 request、同步 URL、取得課程分頁並處理 loading／error。`updateUrl=false` 用於初始載入，避免重複新增瀏覽歷史。

#### `validate()`

確認日期完整、結束日不早於開始日，以及時間上限不早於下限。

#### `setDatePreset(type)`

以台北時區計算今天、明天或本週一至週日，更新日期欄位。

#### `setTimePreset(from, to)`

設定整天、早上或晚上的時間快捷值。

#### `toggleWeekday(day)`

切換 ISO weekday 1～7，並維持排序，讓 URL 與 API request 穩定。

#### `reset()`

清除全部條件，重新套用今天至資料庫最大日期，並立即查詢。

#### `changePage(page)`

更新 0-based 頁碼、重新查詢並捲回頁面上方。

#### `prune(selected, options)`

父條件改變後，只保留仍存在於新選項集合的 ID。

#### `messageOf(reason)`／`weekdayLabel(value)`

前者將未知例外安全轉成顯示訊息；後者將 ISO weekday 轉成台灣使用者熟悉的週一至週日。

### `FilterMultiSelect.vue`

#### `filtered`

依使用者輸入篩選選項，使用 `toLocaleLowerCase('zh-TW')` 處理中英文，不修改原始顯示內容。

#### `toggle(id)`

新增或移除一個本系統 ID，再以 `update:modelValue` 回傳父元件。名稱只供顯示，不作為 value。

### `api/client.ts`

#### `getOptions(path, params)`

呼叫指定 metadata endpoint 並取出 `{id, name}` 選項。

#### `getAvailability()`

取得資料庫可查的最小與最大課表日期。

#### `getSessions(filters, signal)`

序列化所有搜尋條件並查詢課程；接收 `AbortSignal` 以取消過時 request。

#### `repeatedParams(values)`

使用 `URLSearchParams.append` 產生 `cityId=1&cityId=2` 格式，不使用逗號字串。

#### `request(url, signal)`

集中處理 JSON fetch 與 API 錯誤訊息。

### `utils/query.ts`

#### `emptyFilters()`

建立完整且一致的初始搜尋狀態。

#### `parseFilters(search)`

從瀏覽器 query string 還原日期、時間、分頁與所有重複 ID；忽略非正整數值。

#### `serializeFilters(filters)`

將狀態轉成標準 URL query。多值一律使用重複 key，預設值不寫入 URL，保持分享網址簡潔。

#### `appendValue(...)`、`nonNegative(...)`、`positive(...)`

處理選填文字、頁碼與每頁筆數的安全解析。

### `utils/date.ts`

#### `taipeiToday(now)`

以 `Intl.DateTimeFormat` 明確指定 `Asia/Taipei`，避免使用者設備位於其他時區時日期錯一天。

#### `addDays(isoDate, days)`

以 UTC 日期運算 ISO date-only 字串，避免夏令時間改變日期。

#### `weekRange(today)`

計算包含指定日期的週一至週日。

### `nginx.conf`

- `/api/`：代理至 Compose network 中的 `backend:8080`。
- `/`：提供 Vue 靜態檔，未知路徑 fallback 至 `index.html`。
- 傳遞 Host、client IP 與 forwarding protocol headers。

## UI 與無障礙

- HTML 使用 `lang="zh-Hant-TW"` 與 UTF-8。
- 所有輸入都有可見 label 或 `aria-label`。
- 星期按鈕使用 `aria-pressed`，loading／error 結果區使用 live region。
- Focus 有明顯外框；狀態標記同時有文字，不只依靠顏色。
- 900px 以下切換為課程卡片，600px 以下改成單欄篩選。

## 測試與建置

```bash
npm install
npm run test
npm run build
```

測試涵蓋重複 ID query、URL 還原及台北跨日邊界。容器建置：

```bash
docker compose build frontend
```
