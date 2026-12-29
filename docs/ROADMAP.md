# Roadmap / 後續增強

> **還沒排程的增強項目與功能構想**，README 對外連結到這裡。決定要做且範圍大的，另寫 [計畫書](plans/README.md) 並在此連結；做完的移除，以 CHANGELOG 為準。現有功能的缺陷記在 [todo.md](todo.md)。每項標註是否破壞性與大致工作量（S / M / L）。
> 目前的方向與下一步見 [decisions/project-direction.md](decisions/project-direction.md)。
> 非破壞性項目可在 minor 版本逐步加入；破壞性項目集中到下一個 major。

## 下一個 major（v4）候選　—　破壞性

> 多數是從 vue3-easy-data-table 繼承、不讀文件就猜不到的慣例，3.2.0 已先用文件（`docs/api/reference.md` 的 Pitfalls）與型別說明。
> 2026-12-16 的使用端實驗**不支持 v4 大改**（見 [decisions/project-direction.md](decisions/project-direction.md)〈實驗結果〉）：以下逐項評估，2026-12-29 起在 [plans/v4-api.md](plans/v4-api.md) 分組裁決。標「實驗」的是實驗中實際遇到的摩擦點，優先考慮。

- **模式開關改為明確 prop**：`itemsSelected: null` 與 `[]` 意義不同、`serverOptions: null` 切換 client／server。可改為 `selectable` / `server` 之類明確 prop。工作量 M。
- **掛載後才改的 prop 不生效**：`currentPage`、`rowsPerPage`、`sortBy`、`sortType` 只在掛載時讀取。改為可受控（`v-model:page` 等）。工作量 M。
- **className props 收斂**：十幾個 `*ClassName` / `*Classes` 收斂為單一 class map，或只保留 `.vdt-*` hook。工作量 M。
  - v3 時已發現的命名不一致：`footerClassName` 與 `mobileFooterClasses` / `desktopFooterClasses`（單複數與後綴不同）。
- **預設值調整**（v3 重構時評估、未執行，見 [plans/v3-refactor.md](plans/v3-refactor.md)）：`mustSort` 預設 `true → false`（可排序欄位能回到不排序，符合慣例）；`checkboxColumnWidth` 預設 `null → 36`（移除內部 `?? 36`）。工作量 S。
- **（提案，待決定）移除 `checkboxColumnWidth`（一併檢討 `expandColumnWidth`）**，改由內容決定寬度。`checkboxColumnWidth` 的預設值 36 從未生效：checkbox 加上左右內距實際是 52px，傳小於 52 的值也沒有作用；3.2.3 起固定欄位置用實際寬度計算，不再需要這個值。若保留，至少讓預設值與實際寬度一致。取代上方 `checkboxColumnWidth` 預設值的調整。工作量 S。
- **`Header` 擴充**：`align`、`format`（顯示格式化，排序仍用原值）、`class`。非破壞性部分可提前到 3.x。工作量 S–M。
- **（實驗）深色模式預設改為不跟隨系統**（8/8 都手動加 `mode="light"`，見 [decisions/project-direction.md](decisions/project-direction.md)〈實驗結果〉）：未指定 `mode` 時目前跟隨 `prefers-color-scheme`，宿主沒有深色模式時表格會單獨變暗。可改為預設淺色、宿主以 `mode="auto"` 或 `.dark` / `[data-tia-mode]` 開啟。破壞性（改變預設外觀）。3.x 先在 `reference.md` Pitfalls 說明。工作量 S。
- **（實驗）server 模式排序時回到第 1 頁**：目前排序保留原頁碼（第 3 頁排序 emit 的仍是 `page: 3`），使用端 agent 多半自行補上。改變 `update:serverOptions` 的內容，屬行為變更。工作量 S。
- **（實驗）`ServerOptions` 型別與 `update:serverOptions` 的 payload 對齊**：清除排序後 emit 的 `sortBy` / `sortType` 是 `null`（`ServerOptionsComputed`），但 `ServerOptions` 宣告為 `sortBy?: string`；以 `ref<ServerOptions>` 接 `v-model:server-options` 時執行期會出現型別沒寫的 `null`（使用端實驗重測時 agent 為此改用 prop + 事件自行轉換）。可讓 `ServerOptions` 接受 `null`，或清除排序時 emit `undefined`。型別或行為層面的破壞性變更。工作量 S。
- **移除寫在使用者資料上的魔法欄位**：`item.expandLoading`（展開列 loading）改為 prop 或事件回呼。工作量 S。
- **`preventContextMenuRow`**：3.2.0 標為 deprecated（從未實作），v4 移除。工作量 S。
- **事件命名一致化**：`clickRow` / `update:itemsSelected` / `updatePageItems` 混用 camelCase 與 `update:` 前綴。工作量 S（但影響面廣，需 migration 說明）。

## 型別 / DX

### 收緊 `SimpleFilterOption`　—　破壞性（下個 major）
- `SimpleFilterOption`（`comparison: string`）過鬆，會弱化整個 `FilterOption` union 的型別檢查。v3 為相容刻意保留。
- 後續可移除或收緊，讓 `createFilter` / `filterOptions` 的型別更嚴謹。**破壞性**（影響以此型別標註自訂 filter 的使用者），留待下個 major + migration 說明。工作量 S。

## 功能

### 虛擬捲動（virtual scrolling）　—　非破壞性
- v3 已移除「批次選取」進度遮罩；大量資料（數千列以上）的**渲染**效能仍是缺口。
- 可加選用的 row 虛擬化（僅渲染可視範圍）。需與 fixed columns / 展開列 / sticky header 相容。工作量 L。

### 欄位互動：拖曳排序 / 寬度調整　—　非破壞性
- 目前 `Header` 有 `width` / `fixed`，但無欄位拖曳重排與互動式調寬。常見資料表需求。工作量 M–L。

### 依語系排序　—　非破壞性
- 排序以 `<` 比較原始值，中文依字元碼排序（使用端實驗回報「亞」排在「保」前）。可加 opt-in 的 `sortLocale`（`Intl.Collator`）或 `Header.sort` 自訂比較函式。工作量 S。

### 搜尋增強　—　非破壞性
- `searchValue` 加 debounce 選項；per-field `searchType`；命中文字 highlight。工作量 S–M。

### i18n 擴充　—　非破壞性
- 內建語系包易於擴充（目前 en / zh-TW / zh-CN）。可再加常見語系，或提供社群投稿機制。工作量 S。

## 無障礙（a11y）

- v3 已有：可排序表頭 `aria-sort` + 鍵盤、展開鈕 `aria-expanded`、全選 `indeterminate`、頁碼 `aria-current` + 鍵盤（3.3）。
- 後續：完整鍵盤**網格導覽**（roving tabindex / 方向鍵在儲存格間移動）、`role="grid"` 語義、選取與展開的 focus 管理。工作量 M。

## 設計系統 / 主題

### 中性語義色納入 `--tia-*` 共用層　—　非破壞性
- v3 已把**主色**與**尺寸 token** 接上家族共用層 `--tia-*`。
- 可進一步把中性語義色（`--color-vdt-surface` / `-content` / `-outline` / `-interactive`）也改為引用 `--tia-*`（帶字面 fallback），讓姊妹套件（vue-datepicker 等）整組外觀一次調整。工作量 S–M。

### 抽出共用 token 套件　—　非破壞性（新增）
- 若家族成員增多，可把 `--tia-*` 基元抽成獨立小套件（如 `@tiaohsun/design-tokens`），各元件相依之，單一事實來源。工作量 M。

### 開放 color-mix 比例為可調 token　—　非破壞性
- 目前 hover（mix black 12%）、subtle（mix surface 88%）等比例寫死在 CSS。可改為 `--vdt-mix-hover` 之類 token，讓使用者微調深淺。工作量 S。

## 測試 / 品質

- 主要缺口（分頁邊界、展開、`disabledRows`、固定欄、i18n；型別測試已於 3.3 建立，見 `tests/types/`）已排入階段二 A，見 [decisions/project-direction.md](decisions/project-direction.md)〈階段二 A 的範圍〉。
- 另可考慮：深淺模式 render 斷言、a11y 自動化（如 jest-axe）。工作量 S–M。

## 工具 / 文件

### 文件站 + live examples　—　非破壞性
- 以 VitePress 建文件站，內嵌可互動範例（補強目前的 playground）。工作量 M。

### SSR / Nuxt 相容性驗證　—　非破壞性
- `useTheme` 的 `import.meta.env.DEV` + `CSS.supports` 已加環境守衛，但尚未在 SSR / Nuxt 實測。補一個 SSR smoke test。工作量 S。

## 內部重構（可維護性）

### 選取渲染狀態徹底解耦　—　是否破壞性待決定
- 已排入階段二 A。目前 render 複本仍注入 `checkbox` / `index` 暫時欄位；選取與 `clickRow` 事件交回原始資料，但 `item-{value}` 等 slot props、`expandRow` 與 `updatePageItems` 仍帶有這兩個欄位，移除前要先決定是否視為公開行為（見 [todo.md](todo.md)）。
- 可改為以 `getItemKey` 為鍵的獨立 render-state map，完全不碰使用者物件，邏輯更集中。順帶讓 `selection-checkbox` slot 的 `isSelected` 不再依賴 `item.checkbox`。工作量 M。
