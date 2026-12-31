# `@tiaohsun/vue-datatable` API reference

Complete, self-contained reference for `<DataTable>` (v4.0). It ships inside the npm package at
`node_modules/@tiaohsun/vue-datatable/docs/api/reference.md`, so it can be read without network access.
Everything here is also in the type declarations (`dist/types/public.d.ts`, `dist/types/slot.d.ts`).
Upgrading from 3.3? See [Migrating from 3.3 to 4.0](./migration-v4.md).
Coming from vue3-easy-data-table? See [Migrating from vue3-easy-data-table](./migration-from-vue3-easy-data-table.md).

- [When to use it](#when-to-use-it)
- [Setup](#setup)
- [App-wide defaults](#app-wide-defaults)
- [Recipes](#recipes)
- [Props](#props)
- [`Header`](#header)
- [Events](#events)
- [Slots](#slots)
- [Instance (template ref)](#instance-template-ref)
- [Configuration issues](#configuration-issues)
- [Exports](#exports)
- [Styling](#styling)
- [Pitfalls](#pitfalls)
- [Not supported](#not-supported)

## When to use it

Use `<DataTable>` for list / admin pages that need any of: sorting, pagination, search, filters,
row selection (with disabled rows), expandable rows, pinned columns, sticky header, server-side
paging, dark mode, i18n. It renders a styled, accessible `<table>`; you supply `headers` and `items`
and customize cells through slots.

Two props switch modes — get these right first:

| Mode | Turn on by | Turn off by |
| --- | --- | --- |
| Row selection (checkbox column) | `v-model:items-selected="selected"` with an **array** (`[]` is fine) | leave `itemsSelected` unset / `null` |
| Server-side paging & sorting | `v-model:server-options="options"` with an **object** | leave `serverOptions` unset / `null` |

## Setup

```bash
pnpm add @tiaohsun/vue-datatable   # peer dependency: vue ^3.5.11
```

```ts
// main.ts — register globally (or import the component locally where used)
import DataTable from '@tiaohsun/vue-datatable'
import '@tiaohsun/vue-datatable/style.css' // required; Tailwind is NOT needed

app.component('DataTable', DataTable) // or: app.use(DataTable)
```

With TypeScript, 5.4 or later is required (since 4.0).

Registered globally, `<DataTable>` is not type-checked in templates until you declare it once:

```ts
// src/global.d.ts (any .d.ts or .ts file included by your tsconfig)
import type DataTable from '@tiaohsun/vue-datatable'

declare module 'vue' {
  interface GlobalComponents {
    DataTable: typeof DataTable
  }
}
```

Importing the component where you use it needs no declaration.

```vue
<script setup lang="ts">
import DataTable, { type Header } from '@tiaohsun/vue-datatable'

interface User { id: number; name: string; email: string; age: number }

const headers: Header[] = [
  { text: 'Name', value: 'name', sortable: true },
  { text: 'Email', value: 'email' },
  { text: 'Age', value: 'age', sortable: true },
]
const users: User[] = [/* … */]
</script>

<template>
  <DataTable :headers="headers" :items="users" item-key="id" />
</template>
```

The row type is inferred from `items`: slot props and event payloads are typed as `User`, so
`vue-tsc` catches typos such as `row.nmae`.

### Without a bundler

Since 4.0 the package can be loaded from jsDelivr or unpkg. The component is `VueDataTable.default`; the other exports are
`VueDataTable.createFilter` and `VueDataTable.locales`. Pin the exact versions in production.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tiaohsun/vue-datatable@4/dist/vue-datatable.css" />
<div id="app"><data-table :headers="headers" :items="items" item-key="id"></data-table></div>

<script src="https://cdn.jsdelivr.net/npm/vue@3/dist/vue.global.prod.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@tiaohsun/vue-datatable@4"></script>
<script>
  Vue.createApp({
    setup: () => ({ headers: [{ text: 'Name', value: 'name' }], items: [{ id: 1, name: 'Alice' }] }),
  }).use(VueDataTable.default).mount('#app')
</script>
```

## App-wide defaults

Since 3.3. Set the look and language once instead of repeating the props on every table:

```ts
// main.ts
app.use(DataTable, {
  defaults: { theme: 'violet', mode: 'light', locale: 'zh-TW', alternating: false, fixedHeader: true, rowsPerPage: 20 },
})
```

- Order: prop on the table > `defaults` > built-in default. Leaving a prop out (or passing `undefined`)
  inherits; an explicit value wins, including `false`: `<DataTable :fixed-header="false" … />`. Only `mode` has one more step: a table inside
  another table's slot uses the outer table's `mode` before `defaults`.
- Only these props: `theme`, `mode`, `alternating`, `noHover`, `borderRow`, `borderCell`, `fixedHeader`,
  `showScrollHint`, `locale`, `localeOverrides`, `rowsPerPage`, `rowsItems` (type `DataTableDefaults`).
- Works for every `<DataTable>` in the app, also when the component is imported locally.
- `localeOverrides` merges key by key with the table's own. A table whose `locale` differs from the
  app-wide one (`'en'` when unset) ignores the app-wide `localeOverrides`. `'en'` and `'en-US'` count as the same locale.
- Pass a `reactive()` object to change the defaults later. `rowsPerPage` is still read once on mount.
- Once `defaults.mode` is set, a single table follows the OS with `mode="auto"` (since 4.0).

## Recipes

### Search, filter and custom cells

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import DataTable, { createFilter, type Header } from '@tiaohsun/vue-datatable'

const search = ref('')
const minAge = ref<number | null>(null)
const filterOptions = computed(() =>
  minAge.value == null ? [] : [createFilter.number('age', '>=', minAge.value)],
)
const headers: Header[] = [
  { text: 'Name', value: 'name', sortable: true },
  { text: 'City', value: 'address.city' },            // dot path into nested data
  { text: 'Status', value: 'status' },
  { text: 'Actions', value: 'actions', width: 120 },        // column with no data field, filled by a slot
]
</script>

<template>
  <input v-model="search" placeholder="Search name or email" />
  <DataTable
    :headers="headers" :items="users" item-key="id"
    :search-value="search" :search-field="['name', 'email']"
    :filter-options="filterOptions"
  >
    <!-- slot props of item-{value} ARE the row -->
    <template #item-status="row">
      <span :class="row.active ? 'badge-on' : 'badge-off'">{{ row.active ? 'Active' : 'Disabled' }}</span>
    </template>
    <template #item-actions="row">
      <button type="button" @click.stop="edit(row.id)">Edit</button>
    </template>
  </DataTable>
</template>
```

Use `@click.stop` on buttons inside cells when you also listen to `@click-row` or use
`clickRowToSelect` / `clickRowToExpand`. For a nested `value` such as `address.city`, `#item-address.city`
does not work (Vue reads `.city` as a modifier): use a dynamic slot name, e.g.
`const cityCell = 'item-address.city'` and `<template #[cityCell]="row">`.

### Selection

```vue
<script setup lang="ts">
const selected = ref<User[]>([]) // [] (not null) turns the checkbox column on
</script>

<template>
  <DataTable
    v-model:items-selected="selected"
    :headers="headers" :items="users" item-key="id"
    :disabled-rows="(u) => u.locked"
    click-row-to-select
  />
  <p>{{ selected.length }} selected</p>
</template>
```

- Always set `item-key` when selecting; without it rows are matched by content.
- Client-side mode: the header checkbox selects every selectable row across **all pages** (after
  search / filter). Server-side mode: it selects the selectable rows of the **current page** only
  (the rows you passed in `items`). Rows outside that range stay selected, and only the range counts for its state:
  indeterminate when some of the range is selected, disabled when no row in it can be selected (since 4.0).
- Checking it puts the current objects from `items` in the selection, also for rows of the range that were already selected.
- Rows locked with `disabled-rows` keep their state: put required rows in `selected` yourself and they stay checked.
- Checkboxes are named for screen readers (since 4.0): "Select all", and "Select row" followed by the content of the row's
  first displayed data column, e.g. "Select row Alice" (columns pinned left come first; `expandColumn` is skipped). Put a column that identifies the row first; the words come from `selectAllLabel` / `selectRowLabel` in
  `localeOverrides`. A `selection-checkbox` slot needs its own `aria-label`.
- `selected` holds the very objects from `items` (since 4.0), and the table never changes them. **Compare by id**: after a
  reload `items` holds new objects while `selected` keeps the old ones, so `selected.includes(row)` is `false`.
  Editing a selected row edits the table's row; copy it first (`{ ...row }`) for a form.

#### Select a single row

There is no option for it: keep one id, and add a column of radio buttons so that the keyboard works too.

```vue
<script setup lang="ts">
const picked = ref<number>()
const headers: Header[] = [{ text: 'Pick', value: 'pick', width: 60 }, { text: 'Name', value: 'name' }]
</script>

<template>
  <DataTable
    :headers="headers" :items="users" item-key="id"
    :body-row-class-name="(u) => (u.id === picked ? 'is-picked' : '')"
    @click-row="(u) => (picked = u.id)"
  >
    <template #item-pick="{ id, name }">
      <input v-model="picked" type="radio" name="picked-user" :value="id" :aria-label="`Pick ${name}`" />
    </template>
  </DataTable>
</template>

<style>
.is-picked { background-color: #fef3c7; }
</style>
```

- Leave out `@click-row` to select with the radio button only. To block a row, set `:disabled` on its radio button and return
  early in `@click-row`.
- The id is kept when the page, sort or search changes, in both modes. Use a different `name` for each table on the page.

### Expandable rows

```vue
<DataTable :headers="headers" :items="orders" item-key="id">
  <template #expand="order">
    <OrderLines :order-id="order.id" />
  </template>
</DataTable>
```

Using the `expand` slot adds a leading expand-button column. `expand-column="name"` puts the button
inside an existing column instead; `click-row-to-expand` toggles on row click. Always set `item-key`.

**Load on expand**: fetch in the component of the slot (`onMounted` in `OrderLines` above). Since 4.0 the content is created
when its row is first expanded, however that happens. `expandRow` (`(index, item)`) only reports a row the user expanded.

**What happens to the content**:

- The user collapses the row, or you do with a bound `expandedKeys`: kept, so typed text is still there and nothing is fetched
  again. Without a key, it is removed when the row object is replaced (also by an edited copy of the same row).
- Rows collapse automatically: removed, and created anew the next time.
- The row leaves the screen (page, filter, …): removed.

Expanded rows **collapse automatically** when the page, sort, search or filters change, and in server-side mode on each reload
(once per load: when the rows are replaced while `loading`, otherwise when `loading` goes `true → false`). The first load that
brings rows is an exception, so rows expanded from the start stay open. Bind `expandedKeys` to decide yourself.

With `item-key` (or a `key` field on the row), a row stays expanded when `items` changes around it. Otherwise the expanded
**position** stays, whatever row is there, along with the content that was created for the previous row.

#### Controlling the expanded rows

Since 4.0, in client-side and server-side mode. `expandedKeys` holds the `item-key` values of the expanded rows:

```vue
<script setup lang="ts">
const expanded = ref<(string | number)[]>([1]) // order 1 starts expanded
</script>

<template>
  <button type="button" @click="expanded = orders.map((order) => order.id)">Expand all</button>
  <button type="button" @click="expanded = []">Collapse all</button>
  <DataTable
    v-model:expanded-keys="expanded"
    :headers="headers" :items="orders" item-key="id"
    :row-expandable="(order) => order.lineCount > 0"
  >
    <template #expand="order"><OrderLines :order-id="order.id" /></template>
  </DataTable>
</template>
```

- **Bound** means both the prop and its `update:expandedKeys` listener (what `v-model` does). The table then shows your value:
  it never collapses rows automatically, and not storing the event refuses the change.
- **Only the prop** (`:expanded-keys="[1]"`) is the initial value: rows start expanded and collapse automatically as usual.
  The event is sent either way, also `[]` after an automatic collapse.
- Keys are compared as text, so keys restored from the URL match numeric ids. The event keeps your values as they are and
  sends new keys as they are in the row.
- When bound, rows without a key (`null` or missing) cannot be expanded.
- Changing the value yourself does not fire `expandRow`.
- If you store the value later (e.g. after a navigation), a second row expanded in the meantime replaces the first.

`rowExpandable` returns `false` for rows without details: no expand button (the `expand-button` slot is not rendered either;
with `expandColumn` the cell is empty), and clicking them does not expand them. Their keys stay in `expandedKeys`.
Rows locked with `disabled-rows` can still be expanded.

One row at a time (new keys come last):

```vue
<DataTable
  :expanded-keys="expanded" @update:expanded-keys="(keys) => (expanded = keys.slice(-1))"
  :headers="headers" :items="orders" item-key="id"
>
```

`expanded` is a `ref<(string | number)[]>([])`, the type of the event. With `v-model`, a `ref<number[]>` works too unless your app turns on
`strictTemplates`.

Collapse on page change while bound: add `@update:current-page="expanded = []"`, or in server-side mode
`@update:server-options="expanded = []"` (also fires for the sort and rows per page).

### Server-side paging and sorting

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'
import DataTable, { type Header, type ServerOptions } from '@tiaohsun/vue-datatable'

const serverOptions = ref<ServerOptions>({ page: 1, rowsPerPage: 20, sortBy: 'createdAt', sortType: 'desc' })
const items = ref<Order[]>([])
const total = ref(0)
const loading = ref(false)
const keyword = ref('')
const selected = ref<Order[]>([])

let latest = 0
async function load() {
  const requestId = ++latest
  loading.value = true
  try {
    const { page, rowsPerPage, sortBy, sortType } = serverOptions.value
    const res = await api.orders({ page, pageSize: rowsPerPage, sortBy, sortType, keyword: keyword.value })
    if (requestId !== latest) return // a newer request is on its way
    items.value = res.rows
    total.value = res.total
  } finally {
    if (requestId === latest) loading.value = false // the page number in the footer syncs on true → false
  }
}

// The table never emits on mount: `immediate` makes the first request.
watch(serverOptions, () => { selected.value = []; load() }, { immediate: true, deep: true })
// Search is yours to send. Going back to page 1 triggers the watcher above; on page 1, load directly.
watch(keyword, () => {
  if (serverOptions.value.page === 1) load()
  else serverOptions.value = { ...serverOptions.value, page: 1 }
})
</script>

<template>
  <input v-model.lazy="keyword" type="search" />
  <DataTable
    v-model:server-options="serverOptions"
    v-model:items-selected="selected"
    :server-items-length="total"
    :items="items" :loading="loading"
    :rows-items="[20, 50, 100]"
    :headers="headers" item-key="id"
  />
</template>
```

What the table does in server-side mode (it never fetches; it only changes `serverOptions`):

| User action | `update:serverOptions` emits | Notes |
| --- | --- | --- |
| Mount | nothing | Make the first request yourself (`immediate: true` above). |
| Next / previous / page button | `page` ± 1 / that page | Blocked while `loading` is `true`. |
| Change rows per page | `{ page: 1, rowsPerPage: n }` | Back to page 1. |
| Click a sortable header | `{ page: 1, sortBy, sortType }` | Back to page 1 (since 4.0). The column cycles asc → desc → cleared; clearing sends `sortBy: undefined, sortType: undefined`. With `mustSort: true` it cycles asc ↔ desc. |

Also in server-side mode:

- Fields you add to `serverOptions` yourself, such as `keyword`, are sent back unchanged in every event (since 4.0). Make them optional
  in your type (`ServerOptions & { keyword?: string }`), or `v-model` reports a type error.
- An invalid `page` (below 1, `NaN` or not a whole number) counts as page 1, and an invalid `rowsPerPage` (missing, `0`, negative,
  `NaN` or not a whole number) as the app-wide default, then 25; events then send that number, and the `rowsPerPage` prop is not used. Strings such as `'2'`, for example from the URL, are converted.
- A `serverOptions.rowsPerPage` missing from `rowsItems` is added to the selector, as in client-side mode, and stays available after the user picks another size (since 3.3.1; list it in `rowsItems` yourself on older versions).
- `searchValue`, `searchField`, `filterOptions`, `currentPage`, `rowsPerPage`, `sortBy` and `sortType` are ignored, also with `v-model`, and their `update:` events are not emitted: send search and filters to your API, and set the page, size and sort in `serverOptions`.
- The header checkbox selects the current page only. `itemsSelected` is **not** cleared when the page changes (clear it yourself, as the watcher above does); rows of other pages stay selected when the header checkbox is used (since 4.0).
- The page number shown in the footer updates when `loading` goes from `true` to `false`. If you change `serverOptions.page` yourself (for example, back to 1 after a search), toggle `loading` around the request.
- With `multiSort`, clicking a header always emits `sortBy` / `sortType` as arrays, and a cleared sort is `[]` instead of `undefined`. Paging events pass on the current value unchanged, so start with `sortBy: []`, `sortType: []` if your API needs arrays every time. A column without a direction in
  `sortType` is not sorted, and is left out of the next sort that is emitted.
- Changing `serverOptions.rowsPerPage` yourself updates the footer, including the page number, at once and without emitting an event. Set `page` in the same change if the old page may no longer exist.
- The table never changes `serverOptions.page` on its own. When it is beyond the last page (for example, after deleting rows), the footer
  lists only the pages that exist, `isLastPage` is `true` and `prevPage()` goes to the last page. Set a valid `page` yourself after deleting.
- After the user clears a sort (without `multiSort`), `sortBy` and `sortType` are both `undefined` (`null` before 4.0). The keys are still there, but `JSON.stringify` leaves them out: if your API needs an explicit value, send `sortBy ?? null`.
- `Header.sort` is ignored: the order of the rows is up to your API.
- **Without `serverItemsLength` the built-in footer cannot change pages.** If your API returns no total, replace the footer
  (`footer-content`, or both `footer-desktop` and `footer-mobile`) and call `updatePage(currentPaginationNumber + 1)`: while the
  total is 0, `nextPage()` and `prevPage()` do nothing, `isLastPage` is always `true` and `maxPaginationNumber` is 0.

### Wide tables: pinned columns, sticky header, fill the page height

```vue
<div class="page"> <!-- display:flex; flex-direction:column; height:100vh -->
  <header>…</header>
  <DataTable
    class="table-fill"                   
    fixed-header
    :headers="[
      { text: 'Name', value: 'name', fixed: 'left', width: 160 },
      { text: 'Email', value: 'email', width: 240 },
      /* … many columns … */
      { text: 'Actions', value: 'actions', fixed: 'right', width: 120 },
    ]"
    :items="users" item-key="id"
    scroll-region-label="Users" show-scroll-hint
  />
</div>
```

`.table-fill { flex: 1 1 auto; min-height: 0 }` (Tailwind: `class="min-h-0 flex-1"`) makes the table
take the remaining height and scroll inside, keeping the footer visible. Give every `fixed` column a
`width`. When any header is `fixed`, the checkbox / index / expand columns are pinned too, so `fixed-checkbox` is
only needed when no header is `fixed`. Before 4.0, write `fixed: true, fixedPosition: 'right'` for the right side.

### Align columns

There is no `align` option on headers: return a class for the header cell and for the body cells, and set `text-align`.
To use the same alignment in several tables, share one function:

```ts
// alignColumns.ts
import type { Header } from '@tiaohsun/vue-datatable'

export const alignColumns = (columns: Record<string, 'center' | 'right'>) => {
  const className = (column: string) => (columns[column] ? `cell-${columns[column]}` : '')
  return {
    headerItemClassName: (header: Header) => className(header.value),
    bodyItemClassName: (column: string) => className(column),
  }
}
```

```css
/* global CSS; inside <style scoped> write :deep(.cell-right), because the cells belong to the table */
.cell-center { text-align: center; }
.cell-right { text-align: right; }
```

```vue
<script setup lang="ts">
const align = alignColumns({ amount: 'right', status: 'center', actions: 'right' })
</script>

<template>
  <DataTable v-bind="align" :headers="headers" :items="orders" item-key="id">
    <!-- text-align does not move the children of a flex container: align those with justify-content -->
    <template #item-actions="row">
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <button type="button" @click.stop="edit(row.id)">Edit</button>
      </div>
    </template>
  </DataTable>
</template>
```

For one table, pass the two functions directly: `:header-item-class-name="(h) => (h.value === 'amount' ? 'cell-right' : '')"`
and `:body-item-class-name="(column) => (column === 'amount' ? 'cell-right' : '')"`.

### Show and hide columns

The table shows the `headers` you pass, so hide a column by filtering them:

```vue
<script setup lang="ts">
const allHeaders: Header[] = [
  { text: 'Name', value: 'name', sortable: true },
  { text: 'Email', value: 'email' },
  { text: 'City', value: 'city' },
]
const hidden = ref<string[]>(['city'])
const headers = computed(() => allHeaders.filter((header) => !hidden.value.includes(header.value)))
</script>

<template>
  <label v-for="header in allHeaders" :key="header.value">
    <input v-model="hidden" type="checkbox" :value="header.value" /> Hide {{ header.text }}
  </label>
  <DataTable :headers="headers" :items="users" item-key="id" />
</template>
```

Hiding a column does not clear its sort: the rows are still sorted by it, but a header with its own
[`sort`](#sorting) falls back to the default order while it is hidden (clear the sort when you hide such a column). With
the default `searchField` its field is still searched (list the visible fields in `searchField` to avoid that). Keep the `expandColumn` visible, since it holds the expand button.

### Theme, dark mode, language

```vue
<DataTable theme="emerald" mode="light" locale="zh-TW" :locale-overrides="{ emptyMessage: 'No orders yet' }" … />
```

Since 4.0 the table is **light unless you say otherwise**; before that it followed the operating system.

| `mode` | Result |
| --- | --- |
| not set | Light. Dark inside a page (or any parent) with a `.dark` class or `[data-tia-mode="dark"]`. |
| `'auto'` | Same, and also dark when the OS is in dark mode (`prefers-color-scheme`), unless a parent has `[data-tia-mode="light"]`. |
| `'light'` / `'dark'` | Always that mode. |

- If your app has its own dark theme without a `.dark` class, bind it: `:mode="isDark ? 'dark' : 'light'"`. For an app that
  follows the OS, set `mode: 'auto'` once in the [app-wide defaults](#app-wide-defaults).
- **Tables inside another table** (in any slot, also in a dialog opened from a cell and teleported elsewhere): own `mode` >
  the outer table's `mode` > app-wide default > light. Inside an outer table with `mode="light"` or `"dark"`, a table
  with `mode="auto"` follows the outer table, not the OS; one teleported out of it follows the page and the OS.

## Props

All props are optional except `headers` and `items`. Names are camelCase in TS and kebab-case in
templates (`itemKey` ↔ `item-key`). The defaults below are the built-in ones; some can be
changed for the whole app, see [App-wide defaults](#app-wide-defaults).

### Data

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `items` | `T[]` | `[]` | Rows. Server-side mode: the current page only. `null` shows no rows. With tens of thousands of rows, keep them in a `shallowRef`: mounting, sorting and searching are several times faster than with `ref`. Edits to a row then only show after you replace the array. |
| `headers` | `Header<T>[]` | `[]` | Columns, in display order; a plain `Header[]` works too. See [`Header`](#header). |
| `itemKey` | `string` | — | Unique top-level field with a string or number, e.g. `'id'`. Used for selection, expansion and row rendering. **Recommended.** Without a value there, `item.key` is used; rows with neither are selected by content, and rendered and expanded by position. See [Row identity](./itemKey.md). |

### Pagination

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `currentPage` | `number` | `1` | 1-based. `v-model:current-page`, see [below](#controlling-page-and-sort). When the page does not exist (fewer rows), the table goes to the last page; below 1, `NaN` or a fraction means page 1. It keeps the page while `items` is empty. |
| `rowsPerPage` | `number` | `25` | `v-model:rows-per-page`, see [below](#controlling-page-and-sort). Client-side: added to `rowsItems` if missing; `null`, `0`, negative numbers, fractions and `NaN` count as omitted; `Infinity` shows every row. Server-side: ignored, use `serverOptions.rowsPerPage`. |
| `rowsItems` | `number[]` | `[25, 50, 100]` | Rows-per-page choices. A missing `rowsPerPage` (or `serverOptions.rowsPerPage`) is added: in order when your list is ascending, otherwise first. |
| `buttonsPagination` | `boolean` | `true` | Numbered page buttons (desktop). The simple footer (viewport < 640px, or table < 560px since 4.0) always shows prev / next with "page / total". |
| `hideFooter` | `boolean` | `false` | Client-side: shows every row (since 4.0), unless you page yourself: see [Hide the footer](#hide-the-footer). Server-side: `serverOptions` still decides. |
| `hideRowsPerPage` | `boolean` | `false` | |
| `hidePaginationInfo` | `boolean` | `false` | Hides "1–25 of 100". |

#### Hide the footer

With `hide-footer` there is no control to change pages, so client-side mode shows every row (since 4.0). The rows are paged
again when either of these is true:

- **This table gets a `rowsPerPage`** (`:rows-per-page="25"`, or `v-model:rows-per-page`). An app-wide default does not
  count. Pass it when you page with your own controls (`v-model:current-page`, or the [instance](#instance-template-ref)).
- `updateRowsPerPage(n)` is called while the footer is hidden.

A size the user picked in the footer does not count while it is hidden, and is back when the footer is shown again.
Every row is rendered: with thousands of rows, keep the paging. While every row is shown, `rowsPerPage` in the slots and on the
instance is `Infinity`.

`:rows-per-page="Infinity"` shows every row with the footer visible. The rows-per-page selector then lists `Infinity`;
replace the label with the [`rows-per-page` slot](./slot.md).

### Sorting

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `sortBy` | `string \| string[]` | `''` | Sorted field; an array when `multiSort`. `v-model:sort-by`, see [below](#controlling-page-and-sort). |
| `sortType` | `'asc' \| 'desc' \| SortType[]` | `'asc'` | `v-model:sort-type`. With `multiSort`, a single value applies to every column, and missing directions are `'asc'`. |
| `multiSort` | `boolean` | `false` | Sort by several columns; set `sortBy` / `sortType` to arrays (`[]` for none). |
| `mustSort` | `boolean` | `false` (`true` before 4.0) | `false`: none → asc → desc → none. `true`: a sorted column toggles asc ↔ desc and never returns to unsorted. |

Only headers with `sortable: true` are clickable. An unsorted one shows a faint double arrow, which darkens on hover and
keyboard focus (since 4.0). To show it only then, as before 4.0: `.vdt-sort-icon--inactive { opacity: 0 }`.

**A list that starts descending** (newest first): the first click on that column clears the sort, because clearing comes after
descending. Set `:must-sort="true"` on such a list; the first click then sorts ascending.

Client-side order (since 4.0):

- Values are compared with `<`: numbers by size, `Date` by time, text by character code. A number and a numeric string
  compare by value.
- **Empty values come last in both directions**: `null`, `undefined`, `''`, `NaN` and invalid dates. `0` and `false` are not empty.
- Values that cannot be compared, such as `5` and `'N/A'`: numbers (also booleans and dates) before text; descending puts
  the text first.
- Equal rows keep the order of `items`; with `multiSort` the next column decides.

For any other order, give the header a `sort`. Character codes do not suit names, for example:

```ts
const collator = new Intl.Collator('zh-Hant-u-co-stroke')
const levels = ['low', 'medium', 'high']

const headers: Header<User>[] = [
  // Chinese by stroke count; use 'zh-Hant-u-co-zhuyin' for zhuyin, or your own locale
  { text: 'Name', value: 'name', sortable: true, sort: (a, b) => collator.compare(a.name, b.name) },
  { text: 'Level', value: 'level', sortable: true, sort: (a, b) => levels.indexOf(a.level) - levels.indexOf(b.level) },
]
```

`sort` gets **two whole rows, not two values**, and returns a number like the callback of `Array.prototype.sort`:

- Write the ascending order only; descending reverses it, empty values included. Where they go is up to your function.
- `0` or `NaN` means equal.
- It does not make the header clickable: set `sortable: true` too. It also applies to a sort you set with `sortBy`, as
  long as the column is in `headers`; a hidden column falls back to the default order.
- Define `headers` outside the template.
- Client-side mode only.

Sort a formatted column by keeping a raw field in `value` and formatting in the slot.

### Controlling page and sort

Since 4.0, client-side mode only. `currentPage`, `rowsPerPage`, `sortBy` and `sortType` each work with `v-model`;
bind any of them (server-side mode uses `serverOptions` instead):

```vue
<script setup lang="ts">
const page = ref(1)
const size = ref(25)
const sortBy = ref('') // '' = not sorted; ref<string[]>([]) with multi-sort
const sortType = ref<SortType>('asc') // ref<SortType[]>([]) with multi-sort
</script>

<template>
  <DataTable
    :headers="headers" :items="users" item-key="id"
    v-model:current-page="page" v-model:rows-per-page="size"
    v-model:sort-by="sortBy" v-model:sort-type="sortType"
  />
</template>
```

- **Bound = the prop and its `update:` listener are both present** (that is what `v-model` does). The prop alone is only
  the initial value: changing it later does nothing. The listener alone is fine for just observing.
- **Your value wins.** The table asks through the event and waits. To veto or replace a change, do not store the emitted
  value: `:current-page="page" @update:current-page="(p) => { if (!dirty) page = p }"`. Storing it later
  (e.g. after `router.push`) works too.
  After a veto the table may emit its current value once more, so that a store still pending ends on the right value.
- **Back to page 1**, with an `update:currentPage` event, when the sort, rows per page, `searchValue`, `filterOptions` or (during a search) `searchField` or `searchType` change, also
  while `loading`. This includes a sort or size you set yourself through the binding. If you change `currentPage` in the same update (restoring all of them from a URL), your page is used.
- **Corrected pages are emitted**: see `currentPage` above. On mount this happens after mounting, never during SSR; while
  there are no rows, nothing is emitted, so you can mount first and load later.
- `loading` blocks only the user's paging; changing the bound `currentPage` still works.
- **Events of one action are emitted together**, only for what changed: `update:rowsPerPage` then `update:currentPage`;
  `update:sortBy`, `update:sortType`, then `update:currentPage`. So `watch([page, size], …)` runs once. If you veto
  only the sort or the rows per page while `currentPage` is bound too, page 1 is still stored; veto both to stay on the page.
  If `currentPage` is **not** bound, `update:currentPage` is still emitted but the table stays on its page until you store
  the sort or the rows per page, so a listener should ignore it after a veto. The same goes for `sortBy` bound without `sortType`.
- Values you set yourself are not emitted back, unless corrected.
- A bound `rowsPerPage` of `undefined` uses the app-wide default, then 25, and is not written back. If your app turns on
  `exactOptionalPropertyTypes`, TypeScript rejects `undefined` for this and every other optional prop: start with a number.
- Clearing a sort emits `sortBy: ''` and keeps `sortType`; with `multiSort` both are always arrays, `[]` when empty.
- With only `sortBy` bound, changing it yourself returns to the direction of the `sortType` prop (emitted if it changed); the user's clicks keep their own direction.
- The `sortBy` payload is typed `string | string[]` like the prop. `v-model` accepts a `ref<string>` directly; in your own
  handler narrow it first: `(v) => { if (typeof v === 'string') sortBy = v }`. The same goes for `sortType`.
- If your app turns on `strictTemplates`, `v-model:sort-by` and `v-model:sort-type` need refs of the full type:
  `ref<string | string[]>('')` and `ref<SortType | SortType[]>('asc')`.

### Search and filters (client-side mode only)

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `searchValue` | `string` | `''` | Rows not matching are hidden; resets to page 1. `null` counts as `''`. |
| `searchField` | `string \| string[]` | `''` | Fields searched; `''` = all top-level fields. Dot paths allowed. Nested objects are not searched: list the path, e.g. `'address.city'`. |
| `searchType` | `'contains' \| 'regex'` | `'contains'` | `contains`: case-insensitive substring. `regex`: `searchValue` is a case-insensitive RegExp; an invalid pattern shows all rows. The texts of all searched fields are joined with spaces first, so `^` and `$` match a single field only when `searchField` names just that one. |
| `filterOptions` | `FilterOption[] \| null` | `null` | All must match; resets to page 1 when the content changes. Build with [`createFilter`](#exports). Define custom comparison functions outside the template: an inline function is new on every render and resets the page. |

Order: search → filter → sort → paginate.

### Server-side mode

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `serverOptions` | `ServerOptions \| null` | `null` | An object enables server-side mode. Use `v-model:server-options`. See [Server-side paging and sorting](#server-side-paging-and-sorting) for what it emits. |
| `serverItemsLength` | `number` | `0` | Total rows on the server. Needed by the built-in footer. |
| `loading` | `boolean` | `false` | Loading overlay; the user cannot change the page while `true`. The overlay covers the visible rows, pinned columns included; a sticky header stays usable. It blocks the mouse only: focus is left where it is, so **buttons and inputs in the rows still work with the keyboard**. Add `:disabled="loading"` to a button that must not run twice. In client-side mode, changing the bound `currentPage`, the rows per page, the search or the filters still works. |

`ServerOptions = { page: number /* 1-based */; rowsPerPage: number; sortBy?: string | string[] | undefined; sortType?: 'asc' | 'desc' | SortType[] | undefined }`

### Selection

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `itemsSelected` | `T[] \| null` | `null` | An array adds the checkbox column. Use `v-model:items-selected`. Not cleared on page change, search or reload. The header checkbox changes only the rows in range: matching rows of all pages (client-side) or the current page (server-side). |
| `clickRowToSelect` | `boolean` | `false` | Row click toggles selection. No effect while `itemsSelected` is `null` or omitted. |
| `disabledRows` | `(item: T) => boolean` | `() => false` | `true` = the row's selection cannot change. A row already in `itemsSelected` stays checked. |

### Row click and expansion

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `clickEventType` | `'single' \| 'double'` | `'single'` | Which click fires `clickRow`. |
| `clickRowToExpand` | `boolean` | `false` | Needs the `expand` slot. |
| `expandColumn` | `string` | `''` | A header `value`; the expand button replaces the content of that column. Needs the `expand` slot (since 4.0). |
| `expandedKeys` | `(string \| number)[]` | — | `item-key` values of the expanded rows. `v-model:expanded-keys`, or only the initial value; see [Controlling the expanded rows](#controlling-the-expanded-rows). |
| `rowExpandable` | `(item: T) => boolean` | — (every row) | `false` = the row has no expand button and does not expand. |

Expanding and collapsing a row is animated, except when the OS asks for reduced motion. The content of rows
that appear already expanded or collapse automatically changes at once. Set the duration (default `0.25s`) with
the CSS variable `--vdt-expand-duration`, globally in `:root` (load your CSS after `style.css`) or per table.
`0s` (with the unit) turns the animation off: `.my-table { --vdt-expand-duration: 0s }`.

### Extra columns

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `showIndex` | `boolean` | `false` | Leading row-number column (numbers continue across pages), also when your rows have their own `index` field. |
| `showIndexSymbol` | `string` | `'#'` | Its header text. |
| `indexColumnWidth` | `number` | `60` | px |

The checkbox and expand-button columns are as wide as their content. To widen them, return a class with a `min-width`
for the header `value` `checkbox` or `expand` (pinned columns next to them stay aligned). Without the built-in header
(`hideHeader` or the `customize-headers` slot), use `bodyItemClassName` instead:

```vue
<DataTable :header-item-class-name="(h) => (h.value === 'checkbox' ? 'wide' : '')" … />
<!-- global CSS: .wide { min-width: 80px }; in <style scoped>: :deep(.wide). Or a Tailwind class: 'min-w-20' -->
```

### Fixed / sticky

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `fixedHeader` | `boolean` | `false` | Sticky header while the table scrolls vertically (constrain its height). |
| `fixedCheckbox` | `boolean` | `false` | Pin the checkbox column. Only needed when no header is `fixed`: otherwise the checkbox, row-number and expand-button columns are all pinned automatically. |

### Appearance

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `theme` | built-in color name \| any CSS color | `undefined` (indigo, from CSS) | Overrides `--color-vdt-primary` for this table only. Names: `slate gray zinc neutral stone taupe mauve mist olive red orange amber yellow lime green emerald teal cyan sky blue indigo violet purple fuchsia pink rose`. Or `'#6366f1'`, `'oklch(…)'`. |
| `mode` | `'light' \| 'dark' \| 'auto'` | — (light) | Unset: light, or dark if the page has `.dark` / `[data-tia-mode="dark"]`. `'auto'` also follows the OS. A table inside another table uses the outer one's mode unless it sets its own. See [Theme, dark mode, language](#theme-dark-mode-language). |
| `alternating` | `boolean` | `true` | Zebra rows. |
| `noHover` | `boolean` | `false` | |
| `borderRow` | `boolean` | `true` | |
| `borderCell` | `boolean` | `false` | |
| `hideHeader` | `boolean` | `false` | |
| `tableNodeId` | `string` | `''` | `id` of `<table>`. |

### Text and i18n

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `locale` | `'en' \| 'en-US' \| 'zh-TW' \| 'zh-CN' \| 'ja-JP' \| 'ko-KR'` | `'en'` | `'en-US'` is another name for `'en'`. `en-US`, `ja-JP`, `ko-KR`: since 4.0. |
| `localeOverrides` | `Partial<DataTableLocale>` | — | Override strings, e.g. `{ emptyMessage: 'No orders yet' }`, or pass a full locale for another language. See [i18n](./i18n.md). |

### Accessibility and horizontal overflow

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `scrollRegionLabel` | `string` | — | While the table overflows horizontally, the scroll container becomes a focusable `role="region"` with this label (arrow keys scroll it). |
| `showScrollHint` | `boolean` | `false` | Hint bar above the table while it overflows. |

### Class hooks

`headerItemClassName` (`(header, columnNumber1Based) => string`), `bodyRowClassName` /
`bodyExpandRowClassName` (`(item, rowIndex0Based) => string`), `bodyItemClassName`
(`(columnValue, rowIndex0Based) => string`): a string or a function. Use these for per-row / per-cell conditions.
For everything else put a `class` on `<DataTable>` (it lands on the root element) and use the `.vdt-*` classes in CSS, e.g.
`.orders .vdt-thead { … }` for `<DataTable class="orders">` (inside `<style scoped>`: `.orders :deep(.vdt-thead)`); see [Styling](#styling).

## `Header`

```ts
interface Header<T extends Item = Item> { // T = row type, only used by `sort`
  text: string                       // header label
  value: string                      // row field; dot path allowed ('address.city'); also names slots item-{value} / header-{value}
  sortable?: boolean                 // default false
  sort?(a: T, b: T): number          // custom ascending order, gets two rows; client-side mode only (since 4.0), see Sorting
  fixed?: boolean | 'left' | 'right' // pin while scrolling horizontally; true = 'left'; give it a width ('left' / 'right': since 4.0)
  fixedPosition?: 'left' | 'right'   // deprecated, still works: the side of a column with fixed: true; no effect without `fixed`, ignored when `fixed` is a side
  width?: number                     // px, minimum; longer content still widens the column
}
```

A column's `value` does not have to exist on the row (e.g. `'actions'`): fill it with a slot.
Without a slot a cell shows the raw value (arrays are joined with `,`; missing values render empty).
Avoid the values `checkbox`, `index` and `expand` while the built-in column of that name is on (selection, `showIndex`, the
`expand` slot); otherwise they are ordinary columns (since 4.0).

## Events

Listen in templates with kebab-case: `@click-row`, `@update:items-selected`, …

| Event | Payload | When |
| --- | --- | --- |
| `clickRow` | `(row: T & { isSelected?, indexInCurrentPage? }, event: MouseEvent)` | Row click (double click with `clickEventType="double"`). Not fired for clicks that do not reach the row: on the checkbox or expand button, on an element with `@click.stop`, or inside [an element with the class `checkbox` or `expand-button`](#pitfalls). Since 4.0 the same applies to double clicks. `isSelected` is present when selection is on; `indexInCurrentPage` (1-based) when `showIndex`. |
| `contextmenuRow` | same as `clickRow` | Right click. |
| `selectRow` / `deselectRow` | `(row: T)` | One row selected / deselected, by its checkbox or `clickRowToSelect`. Not fired by the header checkbox. |
| `update:currentPage` | `(page: number)` | Page changed (or, when bound, requested) or corrected — **client-side mode only**, like the next three. See [Controlling page and sort](#controlling-page-and-sort). |
| `update:rowsPerPage` | `(rowsPerPage: number)` | Rows per page changed by the user, or requested when bound. |
| `update:sortBy` | `(sortBy: string \| string[])` | Sorted field changed, or requested when bound; `''` = cleared, an array when `multiSort`. |
| `update:sortType` | `(sortType: 'asc' \| 'desc' \| SortType[])` | Sort direction changed, or requested when bound. |
| `update:itemsSelected` | `(rows: T[])` | Selection changed (`v-model:items-selected`). |
| `update:expandedKeys` | `(keys: (string \| number)[])` | The user expanded (new key last) or collapsed a row, or requested it when bound. Without a binding also `[]` when rows collapse automatically. Not sent for rows without a key. |
| `expandRow` | `(index: number, row: T)` | The user expanded a row, after `update:expandedKeys`; also when you refuse that change. Not fired when you change `expandedKeys`. `index` is 0-based across all pages. |
| `update:serverOptions` | `(options: { page, rowsPerPage, sortBy, sortType })` | Server-side mode: page, rows per page (→ page 1) or sort (→ page 1) changed. The payload is a `ServerOptions`, plus any fields you added to it. Not emitted on mount. |
| `updatePageItems` | `(rows: T[])` | The rows on the current page or their order changed, or a reactive row was edited in place. Not on mount or selection. |
| `updateTotalItems` | `(rows: T[])` | The same for the rows of all pages after search / filter / sort — **client-side mode only**. |
| `update:hasHorizontalOverflow` | `(value: boolean)` | Overflow state changed. Read-only: listen, do not `v-model`. |

Since 4.0 events, slots and function props hand out **the row objects you passed in `items`**, with no extra fields. Two
exceptions are copies: the payload of `clickRow` / `contextmenuRow` (adds `isSelected`, `indexInCurrentPage`), and the row in the
slots of the row-number column (adds `index`). Still compare by your id: a reload creates new objects.

`updatePageItems` / `updateTotalItems` compare row objects, not content:

- A new array with the same row objects in the same order (`:items="rows.filter(…)"`) does not fire them.
- New objects do, even with equal content. So do not create rows in the template (`:items="rows.map((r) => ({ ...r }))"`) when
  the handler updates state that the template uses: every render makes new rows, which never ends. Use a `computed`.
- Do not write to the rows in the handler: they are your reactive objects, so a write that changes a value every time
  (`row.meta = {}`) fires the event again without end. Keep derived data in your own state, by id.
- Rows in a `shallowRef` that you edit in place are not noticed. Replacing the array redraws the table without firing the
  events; to fire them, replace the edited row with a new object.

## Slots

Slot names use the header `value`. Slot props in **bold** are the row itself (typed `T`), the same object as in `items`.

| Slot | Props | Replaces |
| --- | --- | --- |
| `item-{value}` | **row** | One column's cell content. `#item-name="row"`. |
| `item-index` | row copy + `index` | The row-number column (`showIndex`): `index` is the row number, typed `T & { index: number }`. If your row type has an `index` that is not a number, the type becomes `never`: annotate it yourself. |
| `item` | `{ column, item }` | Every cell without a column-specific slot, except the checkbox and expand-button cells. In the row-number column `item` is a copy with `index`, so `item[column]` works. |
| `header-{value}` | `{ header, index, sortable, sortType }` | One header label (sort icon still shown). `sortType` (since 4.0): `'asc'`, `'desc'` or `'none'`, also `'none'` when not sortable. |
| `header` | `{ header, index, sortable, sortType }` | Every header label without a column-specific slot, including the row-number and expand columns but not the checkbox column. `index` is the 0-based position among all displayed columns, built-in ones included. |
| `expand` | **row** | Expand area content, created when the row is first expanded. Using it enables expansion. |
| `expand-button` | `{ item, expanded, toggle }` | The expand button. `@click="toggle"` or `@click="toggle()"`: one click toggles once and does not fire `clickRow`. Not rendered for rows that cannot be expanded. |
| `selection-checkbox` | `{ item, index, isSelected, isDisabled, toggleSelectItem }` | A row checkbox. `index` is 0-based on the current page. |
| `body-prepend` / `body-append` | `{ items, pagination, headers }` | Extra `<tr>`s before / after the rows (e.g. a totals row). `pagination` = `{ isFirstPage, isLastPage, currentPaginationNumber, maxPaginationNumber, nextPage, prevPage, updatePage }`. |
| `body` | `{ items }` | The whole `<tbody>` (render your own `<tbody>`). |
| `customize-headers` | — | The whole `<thead>` (render your own `<thead>`), including sorting and the select-all checkbox. |
| `empty-message` | — | Empty state. |
| `loading` | — | Loading overlay content. |
| `scroll-hint` | `{ hasHorizontalOverflow }` | Overflow hint text (`showScrollHint`). |
| `pagination` | `FooterSlotProps<T>` | Desktop pagination controls. |
| `pagination-info` | `FooterSlotProps<T>` | "1–25 of 100". |
| `rows-per-page` | `FooterSlotProps<T>` | Rows-per-page selector. |
| `footer-desktop` / `footer-mobile` | `FooterSlotProps<T>` | One footer layout. Mobile is shown when the viewport is below 640px, or the table itself below 560px. |
| `footer-content` | `FooterSlotProps<T>` | The whole footer. |

All six footer slots receive the same props (since 4.0):

| `FooterSlotProps<T>` | Type |
| --- | --- |
| `currentPaginationNumber`, `maxPaginationNumber` | `number` (1-based; `maxPaginationNumber` is 0 while the total is 0) |
| `isFirstPage`, `isLastPage` | `boolean` |
| `currentPageFirstIndex`, `currentPageLastIndex` | `number` (1-based; both 0 without rows when the total is 0 or, server-side, the page is beyond the last one) |
| `totalItemsLength` | `number` — rows after search / filter (or `serverItemsLength`) |
| `rowsPerPage`, `rowsItems` | `number`, `number[]` — `rowsPerPage` can be `Infinity` |
| `nextPage()`, `prevPage()`, `updatePage(page)`, `updateRowsPerPage(n)` | actions |
| `items`, `selectedItems` | `T[]` — rows on this page, selected rows |
| `multipleSelectStatus` | `'allSelected' \| 'partSelected' \| 'noneSelected'` |
| `headers` | `Header[]` — displayed columns, built-in ones included |
| `rowsPerPageMessage`, `rowsOfPageSeparatorMessage` | `string` — text of the current locale |
| `hideRowsPerPage`, `hidePaginationInfo`, `buttonsPagination` | `boolean` — the props of the same name |
| `theme` | `string \| undefined` |

More examples: [slots](./slot.md).

## Instance (template ref)

```ts
import type { DataTableInstance } from '@tiaohsun/vue-datatable'
const table = ref<DataTableInstance>()
table.value?.updatePage(1)
```

The members have the same names as the footer slot props. **The state is read-only** (since 4.0): assigning, e.g.
`table.value.currentPaginationNumber = 2`, does nothing and logs a Vue warning in development. Use the methods.

| Member | Type |
| --- | --- |
| `currentPaginationNumber`, `maxPaginationNumber` | `number` (1-based; `maxPaginationNumber` is 0 while the total is 0) |
| `isFirstPage`, `isLastPage` | `boolean` |
| `currentPageFirstIndex`, `currentPageLastIndex` | `number` (1-based; both 0 without rows when the total is 0 or, server-side, the page is beyond the last one) |
| `totalItemsLength` | `number` — rows after search / filter (or `serverItemsLength`) |
| `nextPage()`, `prevPage()`, `updatePage(page)` | page navigation; nothing happens while `loading` |
| `rowsItems`, `rowsPerPage` | `number[]`, `number` — `Infinity` while every row is shown ([`hideFooter`](#hide-the-footer)) |
| `updateRowsPerPage(n)` | change rows per page and go to page 1 (values that are not above 0 are ignored) |
| `hasHorizontalOverflow` | `boolean` |
| `getConfigurationIssues()` | `ConfigurationIssue[]` — mistakes in how the table is set up, see [Configuration issues](#configuration-issues) |

When `currentPage` or `rowsPerPage` is bound, these methods emit the event and wait for your value, like the footer does.

## Configuration issues

Since 4.0, the table reports setups that have no effect or work wrongly. In development each one is logged once per table with
`console.warn`, prefixed with `[vue-datatable]` and its code. In production nothing is checked or logged on its own, but
`getConfigurationIssues()` still works. It checks the current state on every call and returns `[]` when nothing is wrong:

```ts
table.value?.getConfigurationIssues()
// [{ code: 'itemKey.missing', message: '10 of 10 rows on this page have no "uid" value (itemKey), so …' }]
```

`message` is English text for developers and may change; check `code` instead.

| `code` | Reported when | Fix |
| --- | --- | --- |
| `api.removed` | A prop, event or slot that 4.0 removed is used. One issue per name | The message names the replacement; see [the migration guide](./migration-v4.md) |
| `header.missingValue` | A header has no `value`; its column stays empty | Set `value` to a row field, or to any unique name for a column you fill with a slot. `''` is not reported |
| `fixedPosition.withoutFixed` | A header has `fixedPosition` but no `fixed` | `fixed: 'left'` or `fixed: 'right'` |
| `itemKey.duplicate` | Rows on the current page have the same key (`itemKey`, or their `key` field) | Use a unique field |
| `itemKey.missing` | `itemKey` is set, but rows on the current page have neither that field nor a `key` | Check the field name; nested paths are not supported |
| `expandedKeys.withoutItemKey` | `expandedKeys` is bound without `itemKey`, and rows on the current page have no `key` | Set `itemKey` |
| `serverMode.clientOnlyOption` | `searchValue` or `filterOptions` has a value in server-side mode | Send it to your API |
| `serverItemsLength.missing` | `serverItemsLength` is not passed in server-side mode, and the built-in footer is shown | Pass the total row count |
| `option.missingRequirement` | `clickRowToSelect` without `itemsSelected`; `clickRowToExpand`, `expandedKeys` or `rowExpandable` without the `expand` slot; `currentPage` bound with `hideFooter` but without `rowsPerPage`, once there are more than 25 rows | Add what is missing |
| `locale.unavailable` | `locale` is not in `locales` | Use a built-in locale, or remove `locale` and pass `localeOverrides`, or add yours to `locales` |
| `theme.invalid` | `theme` is neither a built-in color name nor a color this browser supports | See [`theme`](./theme.md) |

- A prop counts as passed when it is `null` or `undefined`, so `:items-selected="canSelect ? selected : null"` is not reported.
- Rows are not checked while `loading`, and only those of the current page are checked.
- An `expand` slot that only appears later through `v-if` can be reported once before it appears.
- App-wide `locale` and `theme` are checked by every table. Other names in `defaults` are not.

## Exports

```ts
import DataTable, { install, createFilter, locales } from '@tiaohsun/vue-datatable'
import '@tiaohsun/vue-datatable/style.css'
```

`app.use(DataTable, options?)` (same as `app.use(install, options?)`) registers `<DataTable>` globally and
accepts [`{ defaults }`](#app-wide-defaults).

`createFilter` builds typed `filterOptions` entries:

| Call | Matches |
| --- | --- |
| `createFilter.string(field, '=' \| '!=', value)` | strict equality; `value` is a string, number or boolean (`1` does not match `'1'`). Find empty fields with `''`: `null`, `undefined` and missing values are compared as `''`, so `null` never matches |
| `createFilter.number(field, '>' \| '>=' \| '<' \| '<=', n)` | numeric compare. Text such as `'12.5'` is converted; values that are not a number as a whole (`'12px'`, `'1,234'`, dates, empty) never match (since 4.0, see [Filter options](./filterOptions.md#numbers)) |
| `createFilter.number(field, 'between', [min, max])` | inclusive range |
| `createFilter.array(field, [a, b])` | value is one of |
| `createFilter.custom(field, (value, criteria) => boolean, criteria)` | your predicate |

Types: `DataTableProps<T>`, `DataTableDefaults`, `DataTablePluginOptions`, `DataTableInstance`, `ConfigurationIssue`, `ConfigurationIssueCode`, `DataTableSlots<T>`, `DataTableEmits<T>`, `Item`,
`Header<T>`, `ServerOptions`, `SortType`, `FilterOption` (+ `NumberFilterOption`,
`StringFilterOption`, `ArrayFilterOption`, `CustomFilterOption`),
`ClickRowArgument<T>`, `PaginationInfo`, `DataTableLocale`, `LocaleName`,
`TailwindColor`, `HeaderItemClassNameFunction`, `BodyRowClassNameFunction<T>`,
`BodyItemClassNameFunction`, `BodyRowDisabledFunction<T>`, `FooterSlotProps<T>`, `DataTableSlotFunctions<T>`.

## Styling

- Every part has a stable `.vdt-*` class you can override in plain CSS without `!important`:
  `.vdt-table-wrapper` (root) › `.vdt-table-container` (scroll box) › `.vdt-table` › `.vdt-thead`,
  `.vdt-thead-th`, `.vdt-tbody`, `.vdt-tbody-tr`, `.vdt-tbody-td`, `.vdt-expand-row`; `.vdt-empty`,
  `.vdt-loading-overlay` › `.vdt-loading` (spinner), `.vdt-footer`, `.vdt-pagination-*`, `.vdt-rows-*`, `.vdt-checkbox`.
- Colors: set one `--color-vdt-primary` on `:root` (hover / subtle / ring states derive from it). Load
  your CSS after the package's `style.css`, or its `:root` default wins. The `theme` prop overrides it. Neutral
  colors have a light and a dark value: `--color-vdt-light-surface` / `--color-vdt-dark-surface`, and the same for `content`,
  `outline`, … Do not set `--color-vdt-surface` itself on `:root`: it does not work in every mode.
  Sizes: `--vdt-text-sm`, `--vdt-space-3`, `--vdt-radius`, … Expand animation: `--vdt-expand-duration`.
  See [theme](./theme.md).
- The `@tiaohsun/vue-*` family shares `--tia-*` tokens (`--tia-theme-primary`, `[data-tia-mode]`).
- With Tailwind in your app you can pass utilities to `class` and the class props; use the `!` modifier
  (`'!bg-red-50'`) to beat the defaults.

## Pitfalls

1. **`itemsSelected` must be an array to show checkboxes.** `null` (the default) means "no selection".
2. **Set `item-key`.** Without it, rows are identified by their content: two identical rows are
   treated as one, and a row whose data changed after a reload is no longer selected.
3. **The table does not follow the OS dark mode by itself** (since 4.0). Set `mode="auto"`, or use a `.dark` class
   on the page; see [Theme, dark mode, language](#theme-dark-mode-language).
4. **`currentPage`, `rowsPerPage`, `sortBy`, `sortType`, `expandedKeys` are only initial values unless bound with `v-model`**
   (since 4.0; see [Controlling page and sort](#controlling-page-and-sort) and
   [Controlling the expanded rows](#controlling-the-expanded-rows)).
5. **Server-side mode** ([details](#server-side-paging-and-sorting)): the table never fetches and
   does not emit on mount (make the first request yourself);
   `searchValue` / `filterOptions` are ignored; `loading` must go `true → false` after each fetch, or the page indicator will not update.
6. **Selection is not cleared on page change, search or reload.** Clear `itemsSelected` yourself after
   a batch action, or on page change if selection should be per page (server-side mode).
7. **`item-{value}` slot props are the row**, not `{ item }`: `#item-name="row"` → `row.name`.
   The generic `item` slot is the one with `{ column, item }`.
8. **Clicks inside cells bubble to the row.** Add `@click.stop` to buttons when using `@click-row`,
   `click-row-to-select` or `click-row-to-expand`. Clicks inside your own element with the class `checkbox` or `expand-button`
   are ignored by all three: rename the class if you want them. With `click-event-type="double"` the same `@click.stop` is
   enough (since 4.0), no `@dblclick.stop` needed.
9. **Compare rows by id, not with `===` or `includes`.** Rows are your own objects, but a reload creates new ones and
   `clickRow` gives a copy.
10. **Unknown props and events are not reported in templates** by `vue-tsc` unless your app turns on `strictTemplates`.
    A prop that does not exist ends up as an HTML attribute on the root element. Check names against this page. Names removed in 4.0 are
    [logged in development](#configuration-issues).
11. **Import the stylesheet** (`@tiaohsun/vue-datatable/style.css`) once; without it the table is unstyled.
12. **`hideFooter` shows every row** (client-side mode, since 4.0). If you page with your own controls, pass
    `rowsPerPage` to this table; an app-wide default does not count. See [Hide the footer](#hide-the-footer).
13. **`Header.sort` gets two rows, not two values**: `(a, b) => a.price - b.price`. See [Sorting](#sorting).
14. **An `item-*` or `header-*` slot that renders nothing shows the default content**: with only a false `v-if` in it, the cell
    shows the raw value. To leave it empty, put the `v-if` inside an element: `<span><Badge v-if="row.vip" /></span>`.

## Not supported

Virtual scrolling (render thousands of rows per page at your own risk; prefer pagination or
server-side mode), column resizing / reordering, a built-in column picker (see [Show and hide columns](#show-and-hide-columns)), inline editing helpers,
row grouping, export. Build these around the table with slots and your own state.
