# Vue Frontend 實作規格

## 建議技術與結構

- Vue 3 + TypeScript + Vite
- Vue Router、Pinia（只保存跨頁狀態）
- VueUse 可用於 debounce／request cancellation
- Vitest、Vue Test Utils、Playwright E2E
- 預設語系 `zh-TW`

```text
frontend/
├── README.md
├── package.json
├── src/
│   ├── api/
│   ├── components/
│   ├── composables/
│   ├── pages/
│   ├── router/
│   ├── stores/
│   ├── types/
│   └── utils/
└── tests/
```

## 查詢介面

第一版提供：

- 日期模式：今天、明天、本週、日期區間
- 日期區間：起日與迄日，含起訖日
- 星期一至星期日：checkbox 多選，另有全選／清除
- 時間範圍：開始時間下限／上限，提供早上、晚上、整天快捷值
- 城市：可搜尋、多選
- 分店：依城市過濾、可搜尋、多選
- 課程分類：可搜尋、多選
- 課程：依分類或目前範圍載入選項；顯示名稱、保存並送出 `courseId`，可搜尋、多選
- 教室：依城市／分店載入選項；顯示名稱、保存並送出 `classroomId`，可搜尋、多選
- 老師：依城市／分店過濾、可搜尋、多選
- 查詢、清除條件

上述欄位涵蓋官方網站的城市、分店、課程分類、有氧課程及有氧老師，並加入參考站實用的日期、星期、時間與教室。

清除所有星期表示「不限制星期」，而不是無結果。城市清除或改變後，必須重新驗證分店、教室與老師，移除已不合法的選項並提示使用者。

## URL 狀態

所有查詢條件放在 URL query，重新整理、上一頁及分享連結都可還原：

```text
/sessions?startDate=2026-07-20&endDate=2026-07-26&cityId=1&cityId=2&courseId=1&courseId=2&classroomId=10&weekdays=1&weekdays=3
```

實作時必須使用 `URLSearchParams.append` 或等價標準 encoder。陣列一律序列化為重複 key，不使用逗號字串；例如兩個課程送出 `courseId=1&courseId=2`。

Filter component 的 option 建議使用 `{ value: id, label: name }`：

```ts
type SelectOption = {
  value: number // 本系統 API ID，例如 1；不是 World Gym source key
  label: string // 畫面顯示名稱，例如 BODYCOMBAT®
}
```

不要把名稱當作 option value，也不要從顯示名稱反查 ID。

前端不讀取、不保存也不送出 World Gym `source_key`。例如 metadata 回傳 `{ "id": 1, "name": "BODYCOMBAT®" }`，option value 與查詢參數都使用 `1`；World Gym 的外部 key `2` 只存在 crawler/database integration 層。

## 結果呈現

- 欄位：日期、星期、起訖時間、城市、分店、課程分類、課程名稱、教室、老師、獨家／收費／代課標記。
- Desktop 使用 table；mobile 使用 card/list，但資料內容一致。
- 支援 API pagination 與 allowlist sorting。
- 明確呈現 initial、loading、success、empty、error 狀態。
- 新 request 發出時取消舊 request，避免較慢舊結果覆蓋新查詢。
- text filter 做 debounce；多選 checkbox 可由「查詢」按鈕一次送出。
- 時間顯示依 `Asia/Taipei`，日期及星期使用台灣繁體中文。
- 可提供「加入常用查詢／我的最愛」作第二階段；第一版不需要帳號同步。

## 日期與驗證

- `endDate` 不可早於 `startDate`。
- 前端可查詢資料庫仍保存的歷史日期，不硬性限制今天以後。
- 日期選擇器的 min/max 來自 `/filters/date-availability`，來源不足時不可假造未發布日期。
- 今天／明天以瀏覽器取得的台北日期為準，不能直接使用使用者設備的其他時區日期。
- `startTimeTo` 不可早於 `startTimeFrom`。
- Backend field error 顯示在對應 control，非欄位錯誤顯示可重試提示。

## 台灣繁體中文與可用性

- HTML 設定 `lang="zh-Hant-TW"` 與 UTF-8。
- 建議 font stack：`"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`。
- 不以 `toLowerCase()` 或 ASCII regex 破壞中文搜尋；顯示原始文字。
- 控制項需有可見 label、鍵盤操作、focus state 及正確 ARIA selected／checked 狀態。
- loading／error 使用適當 live region；顏色不可是獨家、收費、代課的唯一識別。
- 長課名、長老師名、中英混合及 200% zoom 不可截斷關鍵操作。

## API 型別

由 OpenAPI 產生 TypeScript client/types，或以 CI contract test 防止手寫型別漂移。日期維持 `YYYY-MM-DD` string，時間維持 `HH:mm` string，不自動轉成 JavaScript UTC `Date`。

## 測試與驗收

- unit test：URL 重複參數序列化／反序列化、日期與時間驗證、台北日期計算。
- component test：所有多選、城市－分店相依、星期全選／清除、快捷日期與時間。
- Unicode test：繁體中文、全形字、罕見字、`BODYBALANCE®` 及中英混合名稱。
- request test：新查詢取消舊查詢、loading、empty、API validation error、server error。
- responsive test：desktop table 與 mobile card。
- accessibility test：鍵盤完成搜尋、label、focus、ARIA 與對比。
- E2E：選兩個城市、兩個課程、兩個教室、日期區間及週一／週三後，URL 與 API request 均使用重複 ID 參數且結果正確。
