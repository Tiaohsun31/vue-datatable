# @tiaohsun/vue-datatable

[English](README.md) | [繁體中文](README.zh-TW.md)

自包含的 Vue 3 資料表元件：排序、分頁、搜尋與篩選、列選取、展開列、固定欄、固定表頭、
server-side 模式、深淺模式與 i18n，slot 與事件皆有型別。出貨自己的樣式表：**不需要安裝
Tailwind 或任何 CSS 框架。**

- **完整 API 參考：[docs/api/reference.md](docs/api/reference.md)**（props、事件、slot、常見情境、常見錯誤；英文）
- 需要 Vue 3.5 以上（使用 TypeScript 時需 5.4 以上）

## 安裝

```bash
pnpm add @tiaohsun/vue-datatable
# 或：npm install @tiaohsun/vue-datatable
```

```ts
// main.ts
import DataTable from '@tiaohsun/vue-datatable'
import '@tiaohsun/vue-datatable/style.css'

app.component('DataTable', DataTable) // 或 app.use(DataTable)，或在使用處直接 import
```

每個表格的外觀都一樣時，可以只設定一次（3.3 起）。表格自己的 prop 仍然優先：

```ts
app.use(DataTable, { defaults: { theme: 'violet', mode: 'light', locale: 'zh-TW', fixedHeader: true } })
```

可以設定的項目見 [App-wide defaults](docs/api/reference.md#app-wide-defaults)。

## 快速開始

```vue
<script setup lang="ts">
import { ref } from 'vue'
import DataTable, { type Header } from '@tiaohsun/vue-datatable'

interface User { id: number; name: string; email: string; age: number }

const headers: Header[] = [
  { text: '姓名', value: 'name', sortable: true },
  { text: 'Email', value: 'email' },
  { text: '年齡', value: 'age', sortable: true },
  { text: '', value: 'actions', width: 100 },
]
const users = ref<User[]>([
  { id: 1, name: 'Alice', email: 'alice@example.com', age: 31 },
  { id: 2, name: 'Bob', email: 'bob@example.com', age: 27 },
])
const search = ref('')
const selected = ref<User[]>([]) // 傳陣列才會出現勾選欄

function edit(id: number) { /* 開啟編輯 */ }
</script>

<template>
  <input v-model="search" placeholder="搜尋…" />
  <DataTable
    v-model:items-selected="selected"
    :headers="headers" :items="users" item-key="id" locale="zh-TW"
    :search-value="search" :rows-per-page="10"
  >
    <!-- item-{value} 的 slot props 就是該列，型別為 User -->
    <template #item-actions="user">
      <button type="button" @click.stop="edit(user.id)">編輯</button>
    </template>
  </DataTable>
</template>
```

## 功能

| 需求 | 用法 |
| --- | --- |
| 排序 | header 設 `sortable: true`，自訂順序用 `sort`；多欄排序用 `multi-sort` |
| 分頁 | 內建；`rows-per-page`、`rows-items`、頁尾 slot |
| 控制頁碼與排序 | `v-model:current-page`、`v-model:rows-per-page`、`v-model:sort-by`、`v-model:sort-type` |
| 搜尋／篩選 | `search-value`、`search-field`、`filter-options` + `createFilter` |
| 選取 | `v-model:items-selected`、`disabled-rows`、`click-row-to-select` |
| 展開列 | `#expand` slot、`v-model:expanded-keys`、`row-expandable`、`click-row-to-expand`、`expand-column` |
| 自訂儲存格／表頭 | `#item-{value}`、`#header-{value}` slot |
| Server 端資料 | `v-model:server-options`、`server-items-length`、`loading` |
| 寬表格 | header 的 `fixed: 'left'` / `fixed: 'right'`、`fixed-header`、`scroll-region-label`、`show-scroll-hint` |
| 外觀 | `theme`、`mode`、`.vdt-*` class、`--color-vdt-*` / `--vdt-*` 變數 |
| 語系 | `locale`（`en`、`en-US`、`zh-TW`、`zh-CN`、`ja-JP`、`ko-KR`）、`locale-overrides` |
| 全域預設值 | `app.use(DataTable, { defaults })` |

所有 props、事件、slot 的預設值與範例：**[API 參考](docs/api/reference.md)**。
主題頁：[slot](docs/api/slot.md) · [篩選](docs/api/filterOptions.md) ·
[主題與顏色](docs/api/theme.md) · [i18n](docs/api/i18n.md) · [itemKey](docs/api/itemKey.md) ·
[Roadmap](docs/ROADMAP.md) · [CHANGELOG](CHANGELOG.md)

## 給 AI coding agent

專案已安裝本套件時，表格類的列表／後台頁面請使用 `<DataTable>`，不要自己手寫 `<table>`
再實作排序、分頁、選取。請先讀 `node_modules/@tiaohsun/vue-datatable/docs/api/reference.md`
（隨套件出貨），尤其是 **Pitfalls** 段落；型別在 `node_modules/@tiaohsun/vue-datatable/dist/types/`。

開發時表格會以 `console.warn` 提示設定錯誤（已移除的 prop、重複的 key、沒有作用的設定等）。
元件實例的 `getConfigurationIssues()` 會回傳同一份清單，可用在測試裡，見 [Configuration issues](docs/api/reference.md#configuration-issues)（英文）。

使用端專案可以把下面這段加進 `AGENTS.md` / `CLAUDE.md`：

```md
## Tables
- Build list / admin tables with `<DataTable>` from `@tiaohsun/vue-datatable`; don't hand-roll
  sorting, pagination or selection.
- API: node_modules/@tiaohsun/vue-datatable/docs/api/reference.md (read "Pitfalls" first).
- Always set `item-key`. Selection = `v-model:items-selected` with an array.
  Server data = `v-model:server-options` + `server-items-length` + `loading`.
- Tables are light by default; for a table that follows the OS set `mode="auto"`.
```

## 主題與樣式

```vue
<DataTable theme="emerald" mode="dark" … />          <!-- 內建色名 -->
<DataTable theme="#6366f1" … />                       <!-- 或任何 CSS 顏色 -->
```

```css
:root { --color-vdt-primary: oklch(0.65 0.25 130); } /* hover / subtle / ring 由主色衍生 */
.vdt-thead-th { text-transform: uppercase; }          /* .vdt-* class 可直接覆寫 */
```

- 內建色名：`slate gray zinc neutral stone taupe mauve mist olive red orange amber yellow lime green emerald teal cyan sky blue indigo violet purple fuchsia pink rose`。
- 未設定 `mode` 時是淺色，頁面有 `.dark` class 或 `[data-tia-mode="dark"]` 時變深。`mode="auto"` 另外跟隨系統的 `prefers-color-scheme`。表格裡的表格沒有自己指定時，使用外層表格的模式。
- 尺寸也是 token（`--vdt-text-sm`、`--vdt-space-3`、`--vdt-radius` …）。詳見 [主題與顏色](docs/api/theme.md)。
- 專案本身有用 Tailwind 的話，可以把 utility 傳給 class 類 props（`body-row-class-name` 等）；
  用 `!` modifier（`'!bg-blue-100'`）蓋過預設樣式。

## 水平溢出與無障礙

```vue
<!-- 放在滿高的 flex 直欄中：表格吃掉剩餘高度並在內部捲動 -->
<div class="flex h-screen flex-col">
  <header class="shrink-0">…</header>
  <DataTable class="min-h-0 flex-1" fixed-header :headers="headers" :items="items"
    scroll-region-label="商品清單" show-scroll-hint locale="zh-TW"
    @update:has-horizontal-overflow="onOverflow" />
</div>
```

- `scroll-region-label`：表格水平溢出時，捲動容器成為可聚焦、有名稱的 `role="region"`，鍵盤使用者可用方向鍵捲動。
- `show-scroll-hint`：溢出時在表格上方顯示提示列（文字來自 `localeOverrides.horizontalScrollHint` 或 `scroll-hint` slot）。
- `hasHorizontalOverflow` 公開在元件實例上，並以 `update:hasHorizontalOverflow` emit（唯讀，不要用 `v-model`）。
- 不使用 Tailwind 時：`.page { display: flex; flex-direction: column; height: 100vh }`、`.table { flex: 1 1 auto; min-height: 0 }`。

另外內建：可排序表頭有 `aria-sort` 並支援 Enter / Space、頁碼支援 Enter / Space 並標示 `aria-current`、展開鈕有 `aria-expanded`、全選框有半選狀態。

## 版本

- **v3**（目前）：`@tiaohsun/vue-datatable`，自包含 CSS，需 Vue 3.5+。3.2 起列資料有型別（泛型元件），3.3 新增全域預設值。
- **v2**：`@tiaohsun/vue-datatable-tailwind`，需要 Tailwind 4（已停止維護）。
- **v1**：Tailwind 3。

**從 3.3 升級到 4.0**：照[遷移對照表](docs/api/migration-v4.md)（英文）進行，裡面列出每個移除的名稱、替代寫法，以及升級前就能先改的項目。
更早版本的說明見 [CHANGELOG](CHANGELOG.md)。

### 從 vue3-easy-data-table 轉過來

本套件 fork 自 [vue3-easy-data-table](https://github.com/HC200ok/vue3-easy-data-table)，大部分
prop 與 slot 名稱沿用，差異如下：

- 要 import `@tiaohsun/vue-datatable/style.css`；樣式改用 `theme` / `mode`、`.vdt-*` class 與 CSS 變數，取代原本的 SCSS 與顏色 props。
- 移除大部分的 class prop：在 `<DataTable>` 寫 `class`，再用 CSS 的 `.vdt-*` 覆寫（例如 `tableClassName` → `.my-table .vdt-table`）。`headerTextDirection` / `bodyTextDirection` 也已移除，見[欄位對齊](docs/api/reference.md#align-columns)（預設靠左）。
- 文字 prop（`emptyMessage`、`rowsPerPageMessage`、`rowsOfPageSeparatorMessage`）改放進 `localeOverrides`；移除 `checkboxColumnWidth`、`expandColumnWidth`、`fixedIndex`、`fixedExpand` 與 `updateSort` 事件（改用 `v-model:sort-by`／`v-model:sort-type`）。
- 另外移除 `selectAll` 事件（改用 `update:itemsSelected`）與 `preventContextMenuRow`（在 `@contextmenu-row` 呼叫 `event.preventDefault()`）。實例成員改名：`clientItemsLength` → `totalItemsLength`、`rowsPerPageOptions` → `rowsItems`、`rowsPerPageActiveOption` → `rowsPerPage`、`updateRowsPerPageActiveOption` → `updateRowsPerPage`。
- 搜尋預設為不分大小寫的子字串比對（要用正規表達式請設 `search-type="regex"`）。
- 新增：`itemKey`、列型別推導、`expandColumn`、`expandedKeys`、`rowExpandable`、`clickRowToSelect`、`disabledRows`、`selection-checkbox` slot、`createFilter`、`locale` / `localeOverrides`、水平溢出相關 props。
- 手機版頁尾只有上一頁／下一頁。

## 致謝

本專案基於 HC 的 [vue3-easy-data-table](https://github.com/HC200ok/vue3-easy-data-table)（MIT），
感謝原作者打下的基礎。新功能與修改由 tiaohsun 開發。問題與建議請透過 GitHub Issues 或 Discussions 回報。

授權：[MIT](LICENSE)
