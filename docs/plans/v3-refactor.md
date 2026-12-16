# v3 重構

> **狀態：現行**。〈零〉是主題系統、樣式出貨、列識別與選取、搜尋、i18n、水平溢出、型別宣告產出**目前的規則**；修改這些功能前先讀對應決策，要推翻時依 [plans/README.md](README.md)〈調整計畫書〉。
> 適用範圍：`src/styles/`、`src/composables/`、`src/utils/`、`src/i18n/`、`src/core/DataTable.vue`、`tsconfig.build.json`
> grilling：無（本計畫早於目前的流程）
> 歷程：v3.0.0 發布（2026-06-15）→ 3.0.2 補充 [D1] → 3.1.0 追加 [D9] → 3.2.0 變更 [D4]、補充 [D11] → 2026-12-16 逐項對照程式碼，5 項落差列在〈待決事項〉。
>
> 原檔名 `docs/REFACTOR_PLAN.md`，逐項勾選清單與各 Phase 細節見 commit `7f148f5` 的該檔案。

## 背景

（歷史背景：以下是 v2 當時的問題，v3 已解決。）重構範圍 2.3.2 → 3.0.0（允許合理破壞性變更）。來源是 fork 自 [vue3-easy-data-table](https://github.com/HC200ok/vue3-easy-data-table)（MIT）並改用 Tailwind 4 的 v2。要一次清掉三類問題：

1. 主題系統過度工程化（themeManager 單例 + setTimeout + DOM 偵測 + 280 行手刻顏色轉換）。
2. CSS 混血（模板撒 utility + 另外手刻 300 行假 utility CSS），導致 README 需要 `!important` workaround，且使用者必須裝 Tailwind。
3. 資料識別脆弱（全靠 `JSON.stringify` 比對，且會改動使用者的 item 物件）。

## 零、已拍板決定

### [D1] 主題顏色：單一主色 + `color-mix()` 衍生

- 唯一輸入 `--color-vdt-primary`；hover / strong / subtle / border / ring 以 `color-mix()` 在 CSS 衍生，不再有 50–950 色階與顏色轉換程式。
- 使用者傳什麼色就用什麼色，不吸附最近的 Tailwind 色。色名（`indigo`）只是「色名 → 單一基準色」對照。
- hover 用混黑加深（12%），不用透明度（彩色疊透明在不同底色會糊）。
- 前提：`color-mix()` 為 Baseline 2023，與 Tailwind 4 既有需求一致。
- 3.0.2 補充：衍生色宣告在 `.vdt-table-wrapper` 而非 `:root`，否則 per-instance 的 `theme` 驅動不了衍生色。

### [D2] CSS 出貨：預編譯、自包含，移除 tailwindcss peerDependency

- 使用者 `import '@tiaohsun/vue-datatable/style.css'` 即可，不需安裝 Tailwind。
- 出貨 CSS 不可引用使用者 Tailwind theme 的變數，只用字面值或本套件 token（見 [D12]）。

### [D2a] CSS 架構：語義 component class

- 樣式收進 `.vdt-*` class；模板只保留結構與狀態 class，不撒 utility。
- `.vdt-*` 是公開的覆寫 hook，使用者不需 `!important`。唯一例外是三個橋接 class（交替列與列 hover）與 `.group`，皆由本套件 CSS 定義。

### [D3] 列識別：`itemKey` prop

- `getItemKey` 優先序：`item[itemKey]` → `item.key` → 內容 key。選取以 `Set<key>` 管理。
- 不再 `delete` 使用者 item 的欄位，不再用 `JSON.stringify` 比對。

### [D4] 泛型 `DataTable<T>`：本輪延後 —— **已變更（2026-12-15）**

- 原決定：與其他項獨立，延後到 v3 之後。
- 變更：3.2.0 已實作為泛型元件，並保留 `app.component(...)` 與 `InstanceType<typeof DataTable>` 的型別相容層。理由與做法見 [CHANGELOG 3.2.0](../../CHANGELOG.md) 與 [decisions/project-direction.md](../decisions/project-direction.md)。

### [D5] composable 接線：options 物件，不做聚合器

- 所有 composable 改傳單一 options 物件（原 `useHeaders` 有 21 個位置參數）。唯一例外是只有兩個參數的 `useTheme(theme, mode)`。
- **不做** `useDataTable(props, emit)` 聚合器：高 churn、會藏起資料流，對此規模屬過度設計。`DataTable.vue` 是薄協調層。
- 重新考慮的時機：階段二 A 調整 `DataTable.vue`（約 660 行）的職責時，若拆分後協調程式仍難以閱讀或測試。

### [D6] 搜尋預設改為不分大小寫的子字串比對

- 純文字搜尋時 contains 與 regex 結果相同，差異只在輸入正則特殊字元；同時修掉特殊字元造成的 crash。
- 保留 `searchType: 'regex'` 作為逃生門。

### [D7] 移除批次選取

- `useBatchSelection`（178 行）+ 進度遮罩 + 雙路徑維護成本高，而 99% 使用者不會觸發。移除 `batchSelectionThreshold` prop 與 `updateSelectionStatus` 事件。

### [D8] 簡易 i18n

- 內建 `en` / `zh-TW` / `zh-CN`；`locale` 選內建、`localeOverrides` 覆寫個別字串或傳完整自訂語系。
- 解析優先序：個別 message prop（向後相容）＞ `localeOverrides` ＞ 內建語系包。
- 新增的 UI 文字 key 設為選填，未提供時退回 `en`（不破壞自建完整語系物件的使用者）。

### [D9] 水平溢出偵測改為正式 API（3.1.0 追加）

- 為什麼重新引入：v3.0.0 曾因「沒有使用者」刪除空轉的舊偵測；後來有實際使用端在 1024px 寬度遇到表格溢出，自行以 `querySelector('.vdt-table-container')` 依賴內部 DOM 量測。應由套件提供可測試的 API。
- `ResizeObserver` 同時觀察容器與 `<table>`，加上 items / headers / 分頁變動後 `nextTick` 重量；不用 `MutationObserver`。SSR 不量測，無 `ResizeObserver` 時退回 `window` resize。
- 對外：`hasHorizontalOverflow`（expose，唯讀）+ `update:hasHorizontalOverflow` 事件 + `scrollRegionLabel` / `showScrollHint` / `scroll-hint` slot，全部 opt-in。
- 可及性：只在真的溢出時才加 `tabindex="0"` / `role="region"`；方向鍵捲動交給瀏覽器原生，元件不攔截按鍵（Chromium 實測足夠；Firefox 未實測）。
- 左右固定欄陰影分開計算：左 `scrollLeft > 0`、右 `scrollLeft + clientWidth < scrollWidth - 1`。
- `.vdt-table-wrapper` 改為直向 flex，以便在固定高度 flex 版面中自行捲動；未限制高度時排版不變。
- 提示列 id 用 Vue 3.5 的 `useId()`，`vue` peer 因此提升為 `^3.5.0`（模組層計數器在 SSR 與 client 會各自累加）。

### [D10] 套件改名為 `@tiaohsun/vue-datatable`

- 與姊妹套件 `@tiaohsun/vue-datepicker` 形成 `@tiaohsun/vue-*` 家族；v3 不需 Tailwind，`-tailwind` 後綴名實不符；v3 發布前改名是乾淨切點。舊套件 `@tiaohsun/vue-datatable-tailwind` 停止維護。

### [D11] 型別宣告由 `vue-tsc` 逐檔產生（plugin-less）

- 移除 `vite-plugin-dts` 與 `@microsoft/api-extractor`（後者內建的 TS 版本落後於專案），改 `vue-tsc -p tsconfig.build.json` 產逐檔 `.d.ts`，與其他專案一致。
- 3.2.0 補充：會被公開型別 import 的型別檔必須是 `.ts`，不能是 `.d.ts`（tsc 不輸出 `.d.ts` 輸入檔）。

### [D12] 設計 token 使用自有 `--vdt-*` 命名空間

- 不用 Tailwind 的 `var(--text-sm)` / `--spacing()`：出貨 CSS 沒有這些變數。尺寸、字級、圓角定義為 `--vdt-*`，並引用家族共用層 `--tia-*`（帶字面 fallback）。

### [D13] 保留色名對照表 `tailwind4-color.ts`

- 它是色名 shorthand 唯一需要的查表；`TailwindColor` 由其鍵衍生（單一事實來源）。
- 未知色名不會 throw（CSS 變數無效、靜默失效），故 dev 模式對「既非內建色名、`CSS.supports('color', …)` 亦為 false」的輸入 `console.warn`。
- `SimpleFilterOption` 依使用者決定保留不收緊（向後相容），收緊列在 [ROADMAP](../ROADMAP.md)。

## 待決事項

### 實作與〈零〉不符（決策維持，待修程式碼）

2026-12-16 對照 3.2.0 程式碼發現，細節、位置與建議做法都在 [todo.md](../todo.md)：

| 決策 | 落差 |
| --- | --- |
| [D1] | `theme` 有預設值 `'indigo'`，每個實例都寫入 inline 主色，使用端在 `:root` 設的 `--color-vdt-primary`（以及 `--tia-theme-primary`）不會生效 |
| [D2] | 出貨 CSS 有一段套用到整個頁面的 `* { border-color }`，會影響使用端自己的元素 |
| [D2a] | 頁尾仍用 Tailwind 的 `shadow-sm`，出貨 CSS 沒有這個 class，陰影不會出現 |
| [D3] | 單列勾選會移除使用者自己的 `index`／`checkbox` 欄位；這兩個暫時欄位也會出現在部分 slot 與事件裡 |
| [D6] | 切換 `searchField` 後仍用舊欄位的快取比對 |

### 未排程

- [D9] 的方向鍵捲動只在 Chromium 實測過，Firefox 與 Safari 未驗證。
- v3 當時評估過、未執行的對外 props 調整（`mustSort`、`checkboxColumnWidth` 預設值、`selectable` 開關、頁尾 class props 命名），見 [ROADMAP](../ROADMAP.md)「下一個 major（v4）候選」。

## 實作紀錄

| Phase | 交付 |
| --- | --- |
| 0 清理與明確 bug | 監聽器洩漏、server 多欄排序就地改動 props、搜尋特殊字元 crash（[D6]）、死碼與註解碼清理、`sideEffects` |
| 1a 主題引擎 | [D1] token 模型、`useTheme` 宣告式重寫、刪 themeManager / colorUtils、移除 tailwindcss peer |
| 1b 語義 class | [D2a] 全元件 `.vdt-*` 結構化與深色模式校正；停用 playground 的 Tailwind 後截圖驗證 dist CSS 自包含（當時漏掉的 `shadow-sm` 見〈待決事項〉） |
| 1.5 i18n | [D8] |
| 2 列識別與選取解耦 | [D3]、[D7] |
| 3 composable 接線 | [D5]、多鍵排序改單次穩定比較、`provide` 改具型別 `InjectionKey` |
| 4 型別與 DX | typed `defineEmits` / `defineSlots`、型別收斂（泛型依 [D4] 延後） |
| 5 測試、文件、發布 | 27 個單元測試、a11y（`aria-sort`、`aria-expanded`、`indeterminate`）、CHANGELOG 3.0.0、[D10]、[D11]、`docs/api/` |
| 6 review 衍生優化 | [D12]、CSS 併為 `theme.css` + `components.css` 兩檔、型別匯出補齊與檔案改名（`types/public.ts`、`utils/itemValue.ts`、`core/DataTable.vue`）、[D13] |

後續版本：3.0.1～3.0.3 主題與交替列修正、3.1.0 [D9]、3.2.0 泛型與文件（見 [CHANGELOG](../../CHANGELOG.md)）。
