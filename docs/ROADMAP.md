# Roadmap / 後續增強

> **還沒排程的增強項目與功能構想**，README 對外連結到這裡。決定要做且範圍大的，另寫 [計畫書](plans/README.md) 並在此連結；做完的移除，以 CHANGELOG 為準。現有功能的缺陷記在 [todo.md](todo.md)。每項標註是否破壞性與大致工作量（S / M / L）。
> 目前的方向與下一步見 [decisions/project-direction.md](decisions/project-direction.md)。
> 非破壞性項目可在 minor 版本逐步加入；破壞性項目集中到下一個 major。

## 下一個 major（v4）候選　—　破壞性

> 多數是從 vue3-easy-data-table 繼承、不讀文件就猜不到的慣例，3.2.0 已先用文件（`docs/api/reference.md` 的 Pitfalls）與型別說明。
> 2026-12-16 的使用端實驗**不支持 v4 大改**（見 [decisions/project-direction.md](decisions/project-direction.md)〈實驗結果〉）：以下逐項評估，2026-12-29 起在 [plans/v4-api.md](plans/v4-api.md) 分組裁決。標「實驗」的是實驗中實際遇到的摩擦點，優先考慮。

- **公開 API 已定案，待實作**（見 [plans/v4-api.md](plans/v4-api.md)）：`hideFooter` 顯示全部列 [D4]、排序後回第 1 頁 [D5]、表頭全選只影響目前範圍 [D6]、`mustSort` 預設改為 `false` [D7]、移除 14 個 props [D8]、`mode` 預設改為淺色 [D9]、移除 `item.expandLoading` [D10]、移除 `fixedIndex` 與 `fixedExpand` [D12]、第一次展開才渲染內容並移除 `expandTransition` [D13]、slot 與事件只交出原始資料 [D14]、移除 `selectAll` 與 `updateSort` [D15]、統一頁尾 slot 的參數 [D16]、移除 `prepend`／`append` [D17]、實例成員改名 [D18]、型別對齊 [D19]。頁碼、每頁筆數與排序的 `v-model` [D2]、表頭 `fixed: 'right'` [D11]、新增語系 [D20] 不破壞相容性，排在 3.4。
- **`Header` 擴充**：`align`、`format`（顯示格式化，排序仍用原值）、`class`。非破壞性部分可提前到 3.x。工作量 S–M。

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

### 選取渲染狀態徹底解耦　—　隨 v4 進行
- 已排入階段二 A。目前 render 複本仍注入 `checkbox` / `index` 暫時欄位；選取與 `clickRow` 事件交回原始資料，但 `item-{value}` 等 slot props、`expandRow` 與 `updatePageItems` 仍帶有這兩個欄位，已定案在 v4 移除（[plans/v4-api.md](plans/v4-api.md) 的 [D14]，細節見 [todo.md](todo.md)）。
- 可改為以 `getItemKey` 為鍵的獨立 render-state map，完全不碰使用者物件，邏輯更集中。順帶讓 `selection-checkbox` slot 的 `isSelected` 不再依賴 `item.checkbox`。工作量 M。
