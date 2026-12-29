# Roadmap / 後續增強

> **還沒排程的增強項目與功能構想**，README 對外連結到這裡。決定要做且範圍大的，另寫 [計畫書](plans/README.md) 並在此連結；做完的移除，以 CHANGELOG 為準。現有功能的缺陷記在 [todo.md](todo.md)。每項標註是否破壞性與大致工作量（S / M / L）。
> 新構想先對照 [AGENTS.md](../AGENTS.md)〈定位〉的五項條件。評估過但不採納的功能與理由見 [decisions/package-scope.md](decisions/package-scope.md)。
> 目前的方向與下一步見 [decisions/project-direction.md](decisions/project-direction.md)。
> 非破壞性項目可在 minor 版本逐步加入；破壞性項目集中到下一個 major。

## 下一個 major（v4）候選　—　破壞性

> 多數是從 vue3-easy-data-table 繼承、不讀文件就猜不到的慣例，3.2.0 已先用文件（`docs/api/reference.md` 的 Pitfalls）與型別說明。
> 2026-12-16 的使用端實驗**不支持 v4 大改**（見 [decisions/project-direction.md](decisions/project-direction.md)〈實驗結果〉）：以下逐項評估，2026-12-29 起在 [plans/v4-api.md](plans/v4-api.md) 分組裁決。

- **公開 API 已定案，待實作**（見 [plans/v4-api.md](plans/v4-api.md)）：`hideFooter` 顯示全部列 [D4]、排序後回第 1 頁 [D5]、表頭全選只影響目前範圍 [D6]、`mustSort` 預設改為 `false` [D7]、移除 14 個 props [D8]、`mode` 預設改為淺色 [D9]、移除 `item.expandLoading` [D10]、移除 `fixedIndex` 與 `fixedExpand` [D12]、第一次展開才渲染內容並移除 `expandTransition` [D13]、slot 與事件只交出原始資料 [D14]、移除 `selectAll` 與 `updateSort` [D15]、統一頁尾 slot 的參數 [D16]、移除 `prepend`／`append` [D17]、實例成員改名 [D18]、型別對齊 [D19]。頁碼、每頁筆數與排序的 `v-model` [D2]、表頭 `fixed: 'right'` [D11]、新增語系 [D20] 不破壞相容性，一併在 v4 提供（不另發布 3.4，見 [D24]）。

## v4 新增功能　—　設計已定案，待實作

> 依據見 [decisions/package-scope.md](decisions/package-scope.md)。設計見 [plans/v4-api.md](plans/v4-api.md)。

- **展開控制**（[D25]）：`v-model:expanded-keys` 從外部展開或收合、預設展開；`rowExpandable` 指定哪些列可展開。非破壞性，工作量 M。
- **欄位自訂排序**（[D26]）：`Header.sort` 比較函式，也用來處理中文排序。只影響 client 模式。非破壞性，工作量 S。
- **排序圖示常駐**（[D28]）：未排序時一直顯示淡色的上下雙箭頭，不新增 prop。會改變預設外觀，工作量 S。
- **預設排序的空值排最後**（[D27]）：目前空值會夾在數字中間。會改變排序結果，工作量 S。

## 候選　—　4.1 之後再評估

- **單選列**：先確認現有的 `clickRow` 與 `bodyRowClassName` 是否已經足夠。工作量 S–M。
- **手機卡片**：窄螢幕改用卡片呈現，共用分頁、排序、搜尋與載入狀態。先寫設計再決定。工作量 M–L。

## 設計系統 / 主題

### 中性語義色納入 `--tia-*` 共用層　—　非破壞性
- v3 已把**主色**與**尺寸 token** 接上家族共用層 `--tia-*`。
- 可進一步把中性語義色（`--color-vdt-surface` / `-content` / `-outline` / `-interactive`）也改為引用 `--tia-*`（帶字面 fallback），讓姊妹套件（vue-datepicker 等）整組外觀一次調整。等 vue-datepicker v3 穩定後再對齊。工作量 S–M。

## 測試 / 品質

- 主要缺口（分頁邊界、展開、`disabledRows`、固定欄、i18n；型別測試已於 3.3 建立，見 `tests/types/`）已排入階段二 A，見 [decisions/project-direction.md](decisions/project-direction.md)〈階段二 A 的範圍〉。
- 無障礙自動檢查：在 e2e 加入 axe，擋下缺少名稱這類問題。工作量 S。

## 工具 / 文件

### 範例網站　—　隨 v4 進行
- 已定案，見 [plans/v4-api.md](plans/v4-api.md) 的 [D23]。工作量 M。

### SSR / Nuxt 相容性驗證　—　非破壞性
- `useTheme` 的 `import.meta.env.DEV` + `CSS.supports` 已加環境守衛，但尚未在 SSR / Nuxt 實測。SSR 渲染測試隨 v4 的 S4 進行，之後只剩 Nuxt 實測。工作量 S。

## 內部重構（可維護性）

### 選取渲染狀態徹底解耦　—　隨 v4 進行
- 已排入階段二 A。目前 render 複本仍注入 `checkbox` / `index` 暫時欄位；選取與 `clickRow` 事件交回原始資料，但 `item-{value}` 等 slot props、`expandRow` 與 `updatePageItems` 仍帶有這兩個欄位，已定案在 v4 移除（[plans/v4-api.md](plans/v4-api.md) 的 [D14]，細節見 [todo.md](todo.md)）。
- 可改為以 `getItemKey` 為鍵的獨立 render-state map，完全不碰使用者物件，邏輯更集中。順帶讓 `selection-checkbox` slot 的 `isSelected` 不再依賴 `item.checkbox`。工作量 M。
