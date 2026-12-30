# @tiaohsun/vue-datatable

[English](README.md) | [繁體中文](README.zh-TW.md)

A self-contained Vue 3 data table: sorting, pagination, search and filters, row selection,
expandable rows, pinned columns, sticky header, server-side mode, dark mode and i18n — with typed
slots and events. Ships its own stylesheet: **no Tailwind or other CSS framework required.**

- **Complete API reference: [docs/api/reference.md](docs/api/reference.md)** (props, events, slots, recipes, pitfalls)
- Requires Vue 3.5+ (with TypeScript: 5.4+)

## Install

```bash
pnpm add @tiaohsun/vue-datatable
# or: npm install @tiaohsun/vue-datatable
```

```ts
// main.ts
import DataTable from '@tiaohsun/vue-datatable'
import '@tiaohsun/vue-datatable/style.css'

app.component('DataTable', DataTable) // or app.use(DataTable), or import it where you use it
```

Same look on every table? Set it once (3.3+). A prop on a table still wins:

```ts
app.use(DataTable, { defaults: { theme: 'violet', mode: 'light', locale: 'en', fixedHeader: true } })
```

Available keys: [App-wide defaults](docs/api/reference.md#app-wide-defaults).

## Quick start

```vue
<script setup lang="ts">
import { ref } from 'vue'
import DataTable, { type Header } from '@tiaohsun/vue-datatable'

interface User { id: number; name: string; email: string; age: number }

const headers: Header[] = [
  { text: 'Name', value: 'name', sortable: true },
  { text: 'Email', value: 'email' },
  { text: 'Age', value: 'age', sortable: true },
  { text: '', value: 'actions', width: 100 },
]
const users = ref<User[]>([
  { id: 1, name: 'Alice', email: 'alice@example.com', age: 31 },
  { id: 2, name: 'Bob', email: 'bob@example.com', age: 27 },
])
const search = ref('')
const selected = ref<User[]>([]) // an array turns on the checkbox column

function edit(id: number) { /* open your editor */ }
</script>

<template>
  <input v-model="search" placeholder="Search…" />
  <DataTable
    v-model:items-selected="selected"
    :headers="headers" :items="users" item-key="id"
    :search-value="search" :rows-per-page="10"
  >
    <!-- slot props of item-{value} are the row, typed as User -->
    <template #item-actions="user">
      <button type="button" @click.stop="edit(user.id)">Edit</button>
    </template>
  </DataTable>
</template>
```

## Features

| Need | Use |
| --- | --- |
| Sort | `sortable: true` on a header, `sort` for a custom order; `multi-sort` for several columns |
| Paginate | built in; `rows-per-page`, `rows-items`, footer slots |
| Control page and sort | `v-model:current-page`, `v-model:rows-per-page`, `v-model:sort-by`, `v-model:sort-type` |
| Search / filter | `search-value`, `search-field`, `filter-options` + `createFilter` |
| Select rows | `v-model:items-selected`, `disabled-rows`, `click-row-to-select` |
| Expand rows | `#expand` slot, `v-model:expanded-keys`, `row-expandable`, `click-row-to-expand`, `expand-column` |
| Custom cells / headers | `#item-{value}`, `#header-{value}` slots |
| Server-side data | `v-model:server-options`, `server-items-length`, `loading` |
| Wide tables | `fixed: 'left'` / `fixed: 'right'` on headers, `fixed-header`, `scroll-region-label`, `show-scroll-hint` |
| Look and feel | `theme`, `mode`, `.vdt-*` CSS classes, `--color-vdt-*` / `--vdt-*` variables |
| Language | `locale` (`en`, `en-US`, `zh-TW`, `zh-CN`, `ja-JP`, `ko-KR`), `locale-overrides` |
| App-wide defaults | `app.use(DataTable, { defaults })` |

Every prop, event and slot, with defaults and examples: **[API reference](docs/api/reference.md)**.
Topic pages: [slots](docs/api/slot.md) · [filter options](docs/api/filterOptions.md) ·
[theme](docs/api/theme.md) · [i18n](docs/api/i18n.md) · [itemKey](docs/api/itemKey.md) ·
[roadmap](docs/ROADMAP.md) · [changelog](CHANGELOG.md)

## For AI coding agents

When this package is installed, use `<DataTable>` for tabular list / admin views instead of
hand-writing a `<table>` with your own sorting, paging and selection. Read
`node_modules/@tiaohsun/vue-datatable/docs/api/reference.md` (it is shipped in the package),
especially **Pitfalls**. Types live in `node_modules/@tiaohsun/vue-datatable/dist/types/`.

In development the table logs setup mistakes with `console.warn` (removed props, duplicate keys, options without effect, …).
`getConfigurationIssues()` on the instance returns the same list, e.g. for tests: see [Configuration issues](docs/api/reference.md#configuration-issues).

Projects can add this to their `AGENTS.md` / `CLAUDE.md`:

```md
## Tables
- Build list / admin tables with `<DataTable>` from `@tiaohsun/vue-datatable`; don't hand-roll
  sorting, pagination or selection.
- API: node_modules/@tiaohsun/vue-datatable/docs/api/reference.md (read "Pitfalls" first).
- Always set `item-key`. Selection = `v-model:items-selected` with an array.
  Server data = `v-model:server-options` + `server-items-length` + `loading`.
- Tables are light by default; for a table that follows the OS set `mode="auto"`.
```

## Theme and styling

```vue
<DataTable theme="emerald" mode="dark" … />          <!-- built-in color name -->
<DataTable theme="#6366f1" … />                       <!-- or any CSS color -->
```

```css
:root { --color-vdt-primary: oklch(0.65 0.25 130); } /* hover / subtle / ring derive from it */
.vdt-thead-th { text-transform: uppercase; }          /* .vdt-* classes are override hooks */
```

- Built-in color names: `slate gray zinc neutral stone taupe mauve mist olive red orange amber yellow lime green emerald teal cyan sky blue indigo violet purple fuchsia pink rose`.
- Without `mode` the table is light, and turns dark when the page has a `.dark` class or `[data-tia-mode="dark"]`. `mode="auto"` also follows the OS `prefers-color-scheme`. A table inside another table uses the outer table's mode unless it sets its own.
- Sizes are tokens too (`--vdt-text-sm`, `--vdt-space-3`, `--vdt-radius`, …). Details: [theme](docs/api/theme.md).
- Using Tailwind in your app? Pass utilities to the class props (`body-row-class-name`, …); the `!`
  modifier (`'!bg-blue-100'`) beats the defaults.

## Horizontal overflow and accessibility

```vue
<!-- In a full-height flex column: the table takes the remaining height and scrolls inside -->
<div class="flex h-screen flex-col">
  <header class="shrink-0">…</header>
  <DataTable class="min-h-0 flex-1" fixed-header :headers="headers" :items="items"
    scroll-region-label="Products" show-scroll-hint @update:has-horizontal-overflow="onOverflow" />
</div>
```

- `scroll-region-label`: while the table overflows, the scroll container becomes a focusable,
  labelled `role="region"` that keyboard users can scroll with the arrow keys.
- `show-scroll-hint`: a hint bar above the table while it overflows (text: `localeOverrides.horizontalScrollHint` or the `scroll-hint` slot).
- `hasHorizontalOverflow` is exposed on the instance and emitted as `update:hasHorizontalOverflow` (read-only; don't `v-model` it).
- Without Tailwind: `.page { display: flex; flex-direction: column; height: 100vh }` and `.table { flex: 1 1 auto; min-height: 0 }`.

Also built in: `aria-sort` and Enter / Space on sortable headers, Enter / Space and `aria-current` on page numbers, `aria-expanded` on expand
buttons, an indeterminate select-all checkbox.

## Versions

- **v3** (current): `@tiaohsun/vue-datatable`, self-contained CSS, Vue 3.5+. 3.2 adds typed rows (generic component), 3.3 adds app-wide defaults.
- **v2**: `@tiaohsun/vue-datatable-tailwind`, required Tailwind 4 (deprecated).
- **v1**: Tailwind 3.

**Upgrading from 3.3 to 4.0**: follow the [migration guide](docs/api/migration-v4.md), which lists every removed name, its replacement and what you can change before upgrading.
Notes for older versions are in the [CHANGELOG](CHANGELOG.md).

### Coming from vue3-easy-data-table

This package started as a fork of [vue3-easy-data-table](https://github.com/HC200ok/vue3-easy-data-table)
and keeps most of its prop and slot names, but differs in places:

- Import `@tiaohsun/vue-datatable/style.css`; styling uses `theme` / `mode`, `.vdt-*` classes and CSS variables instead of the original SCSS and color props.
- Most class props were removed: put a `class` on `<DataTable>` and use the `.vdt-*` classes in CSS (e.g. `tableClassName` → `.my-table .vdt-table`). `headerTextDirection` / `bodyTextDirection` were removed too: see [Align columns](docs/api/reference.md#align-columns) (default alignment is left).
- The text props (`emptyMessage`, `rowsPerPageMessage`, `rowsOfPageSeparatorMessage`) moved into `localeOverrides`; `checkboxColumnWidth`, `expandColumnWidth`, `fixedIndex`, `fixedExpand` and the `updateSort` event were removed (use `v-model:sort-by` / `v-model:sort-type`).
- Also removed: the `selectAll` event (use `update:itemsSelected`) and `preventContextMenuRow` (call `event.preventDefault()` in `@contextmenu-row`). Instance members were renamed: `clientItemsLength` → `totalItemsLength`, `rowsPerPageOptions` → `rowsItems`, `rowsPerPageActiveOption` → `rowsPerPage`, `updateRowsPerPageActiveOption` → `updateRowsPerPage`.
- Search is a case-insensitive substring match by default (`search-type="regex"` for regular expressions).
- Added: `itemKey`, typed rows, `expandColumn`, `expandedKeys`, `rowExpandable`, `clickRowToSelect`, `disabledRows`, `selection-checkbox` slot, `createFilter`, `locale` / `localeOverrides`, horizontal-overflow props.
- The mobile footer shows previous / next only.

## Acknowledgements

Based on [vue3-easy-data-table](https://github.com/HC200ok/vue3-easy-data-table) by HC (MIT).
Thanks to the original author for the foundation of this component. New features and
modifications by tiaohsun. Report bugs and ideas through GitHub Issues or Discussions.

License: [MIT](LICENSE)
