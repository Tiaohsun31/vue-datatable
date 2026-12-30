# Migrating from vue3-easy-data-table

From `vue3-easy-data-table` 1.5.47 (its last release) to `@tiaohsun/vue-datatable` 4.0. This package started as a fork, so
`headers`, `items` and most names are the same. **Props, events and slots that are not listed here keep their name, default and
meaning.**

Already on `@tiaohsun/vue-datatable` 3.x? Use [Migrating from 3.3 to 4.0](./migration-v4.md) instead.

- [Find what to change](#find-what-to-change)
- [Install and import](#install-and-import)
- [Check these first](#check-these-first)
- [Props](#props)
- [Events](#events)
- [Slots](#slots)
- [Row data](#row-data)
- [Instance (template ref)](#instance-template-ref)
- [Types](#types)
- [CSS variables](#css-variables)
- [CSS classes](#css-classes)
- [Changed behavior](#changed-behavior)
- [Not available](#not-available)
- [What is new](#what-is-new)
- [Not tested](#not-tested)

## Find what to change

**A prop or event that does not exist does not fail.** The prop becomes an HTML attribute on the root element, and the event does
nothing. `vue-tsc` reports them in templates only when your app turns on `strictTemplates`.

1. Search for the names that are gone:

   ```bash
   grep -rnEi --include='*.vue' --include='*.ts' --include='*.js' --include='*.tsx' --include='*.jsx' --include='*.css' --include='*.scss' --include='*.html' \
     'vue3-easy-data-table|easy-data-table__|--easy-table-|theme-?color|table-?height|table-?min-?height|header-?text-?direction|body-?text-?direction|TextDirection|table-?class-?name|header-?class-?name|empty-?message|rows-?per-?page-?message|rows-?of-?page-?separator-?message|checkbox-?column-?width|expand-?column-?width|fixed-?index|fixed-?expand|prevent-?context-?menu-?row|select-?all|update-?sort|update-?filter|item-checkbox|item-expand|expandLoading|clientItemsLength|rowsPerPageOptions|rowsPerPageActiveOption|currentPaginationNumber *=|FilterComparison|<(vue3-?)?easy-?data-?table|easy-checkbox|even-row|expand-icon|sortType-icon|multi-sort__number|\.buttons-pagination|pagination__|page__click-button' src
   ```

   `#empty-message` is still a slot. Short class names such as `td.expand` and `th.sortable` are not in the pattern: see [CSS classes](#css-classes).

2. Search for the names that still exist but work differently, and compare them with [Check these first](#check-these-first) and [Slots](#slots):

   ```bash
   grep -rnEi --include='*.vue' --include='*.ts' --include='*.js' --include='*.tsx' --include='*.jsx' \
     'body-?row-?class-?name|body-?expand-?row-?class-?name|body-?item-?class-?name|header-|(#|v-slot:)(header|body|pagination|item|empty-message)|sortType|filter-?options|search-?value|contextmenu-?row|click-?row|server-?options|items-?selected|hide-?footer|multi-?sort' src
   ```

3. Open each page in development. The table logs some of the names that are gone with `console.warn`
   ([`api.removed`](./reference.md#configuration-issues)). It does **not** know `themeColor`, `tableHeight`, `tableMinHeight`,
   `headerTextDirection`, `bodyTextDirection`, `updateFilter`, `#item-checkbox` and `#item-expand`: only the search finds those.

## Install and import

| vue3-easy-data-table | `@tiaohsun/vue-datatable` |
| --- | --- |
| Vue 3.2+ | Vue 3.5+; with TypeScript, 5.4+ |
| `import Vue3EasyDataTable from 'vue3-easy-data-table'` | `import DataTable from '@tiaohsun/vue-datatable'` |
| `import 'vue3-easy-data-table/dist/style.css'` | `import '@tiaohsun/vue-datatable/style.css'` |
| `app.component('EasyDataTable', Vue3EasyDataTable)` | `app.use(DataTable)` registers `<DataTable>`. To keep your templates: `app.component('EasyDataTable', DataTable)` |
| `declare module 'vue3-easy-data-table'`, which you may have added because its types have no default export | Delete it. The component is typed, and the row type is inferred from `items` |
| Without a bundler: global `window['vue3-easy-data-table']` | `dist/index.js` as a module with an import map for `vue`, or `dist/index.umd.cjs` with the global `VueDataTable.default`. jsDelivr serves the `.cjs` file with a type that browsers refuse; unpkg works |

Also set [`item-key`](./reference.md#data) on every table, e.g. `item-key="id"`. It has no counterpart in the original, which
compared rows by content.

## Check these first

These do not fail or warn. The page renders, with a different result.

| Change | What to write |
| --- | --- |
| **`header` and `header-{value}` slots receive `{ header, index, sortable, sortType }`**; they used to receive the header itself | `#header-name="header"` → `#header-name="{ header }"`. `header.sortType` → `sortType` |
| **A slot that renders nothing shows the default content**: `#item-age` with only a false `v-if` in it shows the raw value, and `#header-age` the header text. The cell used to stay empty | Put the `v-if` inside an element: `<span><Badge v-if="row.vip" /></span>` |
| **Row numbers passed to `bodyRowClassName`, `bodyExpandRowClassName` and `bodyItemClassName` start at 0**; they used to start at 1. The column number of `headerItemClassName` still starts at 1 | Add 1: `(item, index) => rowClass(item, index + 1)` |
| **`searchValue` is plain text**; it used to be a regular expression | `search-type="regex"`. An invalid pattern now shows every row; it used to throw |
| **Filters on dates find nothing**: `>`, `>=`, `<`, `<=` on date text, and also `between` on `Date` objects. The same goes for other text, such as `'09:30'` | [`createFilter.custom`](#date-filters) |
| **`between` needs `[min, max]` in that order**; reversed, it finds nothing | Swap the two numbers |
| **Defaults**: `alternating` and `buttonsPagination` are now `true`, `fixedHeader` is now `false` | [Keep the original look](#keep-the-original-look) |
| **The right-click menu of the browser opens on rows**; it used to be blocked | Call `event.preventDefault()` in `@contextmenu-row="(row, event) => …"` |
| **`indexInCurrentPage` of `clickRow` starts at 1 on every page**; it used to be the number across pages | Add the rows of the previous pages: `(page - 1) * rowsPerPage + row.indexInCurrentPage` |
| **`hideFooter` shows every row** (client-side mode); it used to show the first page only | [`:rows-per-page="25"`](./reference.md#hide-the-footer) on the table |
| **Sorting goes back to page 1**, in both modes | See [Server-side mode](#server-side-mode) and [Sorting](#sorting) |
| **Server-side mode with `multiSort` emits `update:serverOptions`** with new arrays; it used to change your `sortBy` and `sortType` arrays in place, without that event | `v-model:server-options`, or store the value of the event |
| **`multiSort` sorts by several columns from the first click**, and `sortBy` and `sortType` are then arrays; the original did so only when you passed arrays, and otherwise sorted by one column | Remove `multi-sort` if you want one column. In server-side mode, let your API accept arrays |
| **Rows in slots and events are your own objects**; they used to be copies when the selection or `showIndex` was on | Copy a row before you edit it in a form: `{ ...row }` |
| **A page with a `.dark` class makes the table dark** | `mode="light"` |

### Date filters

In the original, `>`, `>=`, `<` and `<=` worked on date text such as `'2024-06-01'`, and on `Date` objects, where `between` worked
too. (`between` never worked on text.) Here these comparisons are for numbers, so such a filter finds **no rows**, without an error
or a warning. Compare the dates yourself:

```ts
import { createFilter } from '@tiaohsun/vue-datatable'

// Outside the template and outside `computed`: a new function on every change goes back to page 1.
// Works for ISO text ('2024-06-01') and for Date objects, as long as the rows and the criteria use the same one.
type DateValue = string | Date
const isAfter = (value: DateValue, date: DateValue) => value !== '' && value > date
const isBetween = (value: DateValue, [from, to]: [DateValue, DateValue]) => value !== '' && value >= from && value <= to

const filterOptions = [
  // was { field: 'createdAt', comparison: '>', criteria: '2024-03-01' }
  createFilter.custom('createdAt', isAfter, '2024-03-01'),
  // was { field: 'paidAt', comparison: 'between', criteria: [from, to] } with Date objects
  createFilter.custom<[DateValue, DateValue]>('paidAt', isBetween, [new Date('2024-03-01'), new Date('2024-12-31')]),
]
```

- An empty field (`null`, `undefined` or missing) arrives as `''`. The original did not exclude it, so `<` also found rows without a date.
- Timestamps (numbers) work with the built-in comparisons.
- `=`, `!=` and `in` work on date text as before. On `Date` objects they compare the object, not the date, in both packages: use a custom filter.

### Keep the original look

```ts
app.use(DataTable, { defaults: { theme: '#42b883', alternating: false, fixedHeader: true } })
```

`buttonsPagination` cannot be an app-wide default: add `:buttons-pagination="false"` to each table. Text is larger here (14px instead
of 12px) and header text is uppercase; see [CSS variables](#css-variables) to change it.

## Props

| Search for | Replace with |
| --- | --- |
| `themeColor` | `theme`. The default color is indigo; the original was `#42b883` |
| `tableHeight` | CSS: `.my-table .vdt-table-container { height: 300px }`, with `<DataTable class="my-table" fixed-header>`. To fill the page instead: [wide tables](./reference.md#wide-tables-pinned-columns-sticky-header-fill-the-page-height) |
| `tableMinHeight` | CSS: `.my-table .vdt-table-container { min-height: 0 }`. The default is still 180px |
| `headerTextDirection`, `bodyTextDirection` | CSS: `.my-table .vdt-thead-th { text-align: center }`, `.my-table .vdt-tbody-td { text-align: center }`. For single columns see [Align columns](./reference.md#align-columns) |
| `tableClassName` | `class` on `<DataTable>`: in the original this prop styled the root element too. (The console warning names `.vdt-table`, which is for users of 3.x) |
| `headerClassName` | CSS: `.my-table .vdt-thead` |
| `emptyMessage`, `rowsPerPageMessage`, `rowsOfPageSeparatorMessage` | `:locale-overrides="{ emptyMessage: '…' }"`, or [app-wide](./reference.md#app-wide-defaults), or a built-in [`locale`](./i18n.md) |
| `checkboxColumnWidth`, `expandColumnWidth` | Delete: the width follows the content. [To widen the column](./reference.md#extra-columns) |
| `fixedIndex`, `fixedExpand` | Delete: these columns are pinned automatically when any header is `fixed` |
| `preventContextMenuRow` | Delete. To block the browser menu, call `event.preventDefault()` in `@contextmenu-row` |

In `<style scoped>`, wrap `.vdt-*` selectors in `:deep()`: `.my-table :deep(.vdt-thead)`.

| Changed default | Original | Now |
| --- | --- | --- |
| `alternating` | `false` | `true` |
| `buttonsPagination` | `false` | `true` |
| `fixedHeader` | `true` | `false` |

`clickRowToExpand` now needs the `expand` slot; without it, a click no longer emits `expandRow`.

## Events

| Search for | Replace with |
| --- | --- |
| `selectAll` (`@select-all`) | `@update:items-selected`, which also fires for single rows |
| `updateSort` (`@update-sort`) | Client-side mode: `v-model:sort-by` and `v-model:sort-type`. **If the table has the `sort-by` prop, a listener that does not store the value stops sorting** ([why](./reference.md#controlling-page-and-sort)). Without `multiSort`, `update:sortType` fires only when the direction changes. Server-side mode: `@update:server-options` |
| `updateFilter` (`@update-filter`) | `@update-total-items`, which has the rows after search, filter and sort. It does not fire on mount (`updateFilter` did). For the number of rows only: `totalItemsLength` of the [instance](./reference.md#instance-template-ref) |

- A cleared sort is `update:sortBy` with `''` (with `multiSort`, `[]`); it was `sortType: null`.
- `updatePageItems` and `updateTotalItems` no longer fire when a row is selected or a new array holds the same rows, and `updateTotalItems` fires only in client-side mode.
- `contextmenuRow` has `isSelected` and `indexInCurrentPage` like `clickRow`; it had `checkbox` and `index`.
- A click on your own element with the class `checkbox` or `expand-button` does not fire `clickRow` (a double click with
  `clickEventType="double"` does), nor expand the row with `clickRowToExpand`: rename the class.

## Slots

| Search for | Replace with |
| --- | --- |
| `#header="header"`, `#header-name="header"` | `#header="{ header }"`, `#header-name="{ header }"` |
| `header.sortType` in these slots | `sortType`: `'asc'`, `'desc'` or `'none'` |
| `sortType` of a header in `headerItemClassName`, `body-prepend` and `body-append` | Gone: compare the header with your own `sortBy` and `sortType` |
| `#body="rows"` with `rows[0]` | `#body="{ items }"` with `items[0]` |
| `#item-checkbox` | [`#selection-checkbox="{ isSelected, toggleSelectItem }"`](./slot.md#selection-checkbox) |
| `#item-expand` | [`#expand-button="{ expanded, toggle }"`](./slot.md#expand-button) |
| `#pagination` | The same props, and more. **It replaces only the desktop pagination**: below 640px use `#footer-mobile`, or `#footer-content` for both |

`item`, `item-{value}`, `expand`, `body-prepend`, `body-append`, `customize-headers`, `loading` and `empty-message` work as before,
also with a lowercase name for a mixed-case `value`, except for the `sortType` above, [slots that render nothing](#check-these-first) and
what the [rows](#row-data) in them contain.

## Row data

| Search for | Replace with |
| --- | --- |
| `checkbox` read from a row | `isSelected` of the `selection-checkbox` slot or of `clickRow`, or look the id up in `itemsSelected` |
| `index` read from a row (with `showIndex`) | `index` of the [`#item-index`](./slot.md#item-index) slot |
| `expandLoading` on a row, which showed a loading line | Show it in the slot: `<template #expand="row"><p v-if="row.expandLoading">Loading…</p><Details v-else :row="row" /></template>` |

- Slots and events hand out the row objects from `items`. Editing one edits the table, also through `itemsSelected`.
  `clickRow`, `contextmenuRow` and the `item-index` slot still give a copy.
- The table no longer writes `sortType` into your `headers`, nor changes your `itemsSelected` array: it emits a new one.
- **Without `item-key`, a field named `key` on your rows is used as their identity.** If it is not unique, rows are selected
  together. Set `item-key`.
- With `showIndex`, the row-number column always shows the row number; it used to show the `index` field of rows that had one.

## Instance (template ref)

| Search for | Replace with |
| --- | --- |
| `clientItemsLength` | `totalItemsLength` |
| `rowsPerPageOptions` | `rowsItems` |
| `rowsPerPageActiveOption` | `rowsPerPage` |
| `updateRowsPerPageActiveOption(n)` | `updateRowsPerPage(n)` |
| `currentPaginationNumber = n` | `updatePage(n)`. The state is read-only now. Unlike the assignment, it does nothing while `loading`, and emits `update:serverOptions` in server-side mode |
| `rowsPerPageActiveOption = n` | `updateRowsPerPage(n)` |

`currentPageFirstIndex`, `currentPageLastIndex`, `maxPaginationNumber`, `currentPaginationNumber`, `isFirstPage`, `isLastPage`,
`nextPage`, `prevPage` and `updatePage` have the same names. Type the ref with `DataTableInstance`.

## Types

Import the types from `'@tiaohsun/vue-datatable'`. `Header`, `Item`, `ServerOptions`, `SortType`, `FilterOption`, `ClickRowArgument`
and the three `*ClassNameFunction` types have the same names.

| Search for | Replace with |
| --- | --- |
| `UpdateSortArgument` | Delete, with `updateSort` |
| `TextDirection` | Delete, with the props that used it |
| `FilterComparison` | Not exported: `FilterOption['comparison']` |

- `headers` and `items` can use your own row type: `Header<User>[]`, `User[]`. Slots and events are then typed as `User`.
- `Header.fixed` can also be `'left'` or `'right'`: assigning it to a `boolean` fails.
- An untyped array of filters (`const list = []`, then `list.push(…)`) fails: write `const list: FilterOption[] = []`.

## CSS variables

The `--easy-table-*` variables do nothing here. Most have a rule as their counterpart; `.my-table` is the `class` you put on
`<DataTable>`, and without it the rules apply to every table (load your CSS after `style.css`). To change colors in general, set the
[theme variables](./theme.md) instead.

| `--easy-table-…` | Replace with |
| --- | --- |
| `border` | `.my-table .vdt-table-container { border: … }` and `.my-table .vdt-footer { border: … }` |
| `row-border` | `.my-table .vdt-tbody-tr--border-row { border-bottom: … }`. None at all: `:border-row="false"` |
| `header-font-size`, `header-font-color` | `.my-table .vdt-thead { font-size: …; color: … }`, with `text-transform: none` for the original case |
| `header-height`, `header-background-color`, `header-item-padding` | `.my-table .vdt-thead-th { height: …; background-color: …; padding: … }` |
| `body-row-font-size` | `.my-table .vdt-tbody { font-size: … }` |
| `body-row-height`, `body-row-font-color`, `body-row-background-color` | `.my-table .vdt-tbody-tr { height: …; color: …; background-color: … }` |
| `body-even-row-font-color`, `body-even-row-background-color` | `.my-table .vdt-tbody-tr.bg-vdt-surface-secondary { color: …; background-color: … }` |
| `body-row-hover-font-color`, `body-row-hover-background-color` | `.my-table .vdt-tbody-tr:hover { color: …; background-color: … }`, after the rule for even rows |
| `body-item-padding` | `.my-table .vdt-tbody-td { padding: … }`. A row is only as low as this padding allows |
| `footer-background-color` | `.my-table .vdt-footer { background-color: … }` |
| `footer-font-color`, `footer-font-size` | `.my-table .vdt-footer { --color-vdt-content: …; --color-vdt-content-secondary: …; --vdt-text-sm: … }` |
| `footer-height`, `footer-padding` | `.my-table .vdt-footer-desktop { height: …; padding: … }` |
| `rows-per-page-selector-width` | `.my-table .vdt-rows-select-wrap { width: … }` |
| `rows-per-page-selector-option-padding` | `.my-table .vdt-rows-option { padding: … }` |
| `rows-per-page-selector-z-index` | `.my-table .vdt-rows-menu { z-index: … }` |
| `message-font-color`, `message-font-size`, `message-padding` | `.my-table .vdt-empty { color: …; font-size: …; padding: … }` |
| `loading-mask-background-color`, `loading-mask-opacity` | `.my-table .vdt-loading-overlay { background-color: rgb(255 255 255 / 0.5) }` |
| `scrollbar-thumb-color`, `scrollbar-track-color`, `scrollbar-color`, `scrollbar-corner-color` | `.my-table .vdt-table-container { scrollbar-color: <thumb> <track> }` |
| `buttons-pagination-border` | `.my-table .vdt-pagination-item { border: … }` |

Set row colors on `.vdt-tbody-tr`, not on `.vdt-tbody-td`: pinned cells always take the color of their row.

## CSS classes

| Search for | Replace with |
| --- | --- |
| `.vue3-easy-data-table` | `.vdt-table-wrapper` |
| `.vue3-easy-data-table__main` | `.vdt-table-container` |
| `.vue3-easy-data-table__header`, `th` in it | `.vdt-thead`, `.vdt-thead-th` |
| `th.sortable`, `.sortType-icon`, `.multi-sort__number` | `.vdt-thead-th--sortable`, `.vdt-sort-icon`, `.vdt-sort-badge` |
| `.vue3-easy-data-table__body`, `tr` and `td` in it | `.vdt-tbody`, `.vdt-tbody-tr`, `.vdt-tbody-td` |
| `tr.even-row` | `.vdt-tbody-tr.bg-vdt-surface-secondary` (only with `alternating`) |
| `td.expand`, `.expand-icon` | `.vdt-expand-row__cell`, `.vdt-expand-btn` |
| `.easy-checkbox` | `.vdt-checkbox` |
| `.vue3-easy-data-table__message` | `.vdt-empty` |
| `.vue3-easy-data-table__loading`, `.vue3-easy-data-table__loading-mask` | `.vdt-loading-overlay` |
| `.vue3-easy-data-table__footer` | `.vdt-footer` |
| `.pagination__rows-per-page`, `.easy-data-table__rows-selector` | `.vdt-rows-per-page`, `.vdt-rows-select-wrap` |
| `.pagination__items-index` | `.vdt-pagination-info` |
| `.buttons-pagination`, `.item.active` in it | `.vdt-pagination-buttons`, `.vdt-pagination-item--active` |
| `.previous-page__click-button`, `.next-page__click-button` | `.vdt-pagination-arrow` |

With the `expand` slot, every row has a second `<tr class="vdt-expand-row">`, also while it is collapsed. Selectors such as
`tbody tr:nth-child(2)`, and tests that count `tbody tr`, need `.vdt-tbody-tr`.

## Changed behavior

Only what [Check these first](#check-these-first) does not cover.

### Sorting

- **Empty values sort last in both directions.** They used to come first when ascending, and count as `0` next to numbers.
- Numbers and text that is not a number in one column: numbers come first when ascending. They used to count as equal, which left the column unsorted.
- `sortBy` and `sortType` arrays need `multi-sort`; the original also sorted by them without it.
- Client-side mode: sorting emits `update:currentPage` with `1`. [To stay on the page](./migration-v4.md#sorting), bind `currentPage` and do not store that `1`.
- A faint icon marks sortable columns all the time; it used to appear on hover.

### Search and filters

- With several fields, their values are joined with a space. They used to be joined without one, so text could match across two fields.
- Without `searchField`, a field that holds `null` or `undefined` is searched as that word: searching `null` finds rows with a `null` field. Set `searchField` to avoid it.
- `>`, `>=`, `<`, `<=` and `between` skip rows with an empty value. An empty value used to count as `0`.
- Text that starts with a number is compared as that number: `'12 kg'` is above `9`.
- A new `filterOptions` array with the same content stays on the page; it used to go back to page 1.

### Paging

- A `currentPage` that does not exist shows the last page; it used to show an empty table.
- Below 640px the footer shows only previous / next and the page number, without the rows-per-page selector.

### Selection

- **The header checkbox changes only the rows in range**: those matching the search and filters, or the current page in
  server-side mode. It used to replace or clear the whole selection, so rows selected on other server pages were lost.
- With `item-key`, a selected row stays selected when its other fields change after a reload.

### Expanding

- **Collapsing a row keeps its content**, so typed text is still there and `onMounted` in it does not run again. It used to be
  removed. `expandRow` still fires each time the user expands a row. [Details](./reference.md#expandable-rows).
- With `item-key`, a row stays expanded when rows are added or moved; it used to be the position that stayed expanded.
- As before, paging, sorting, searching and filtering collapse all rows. To keep them, bind [`expandedKeys`](./reference.md#controlling-the-expanded-rows).

### Pinned columns and widths

- `width` is a minimum: longer content widens the column, with and without pinned columns. With pinned columns, the original
  used the exact width and let long content overflow. To get exact widths back: `.my-table .vdt-table { table-layout: fixed }`.
- Pinned columns still move to the front. New: `fixed: 'right'` pins to the right side and moves to the end.

### Server-side mode

- Clicking a header sends `page: 1` with the new sort. It used to keep the page.
- A cleared sort is `sortBy: undefined, sortType: undefined`, not `null` (with `multiSort`, both are `[]`). If your API needs the keys, send `sortBy ?? null`.
- Changing `serverOptions.rowsPerPage` yourself updates the footer; it used to be read once. A value missing from `rowsItems` is added to the selector.
- As before, the page number in the footer changes when `loading` goes from `true` to `false`, and nothing is emitted on mount.

## Not available

| In the original | Instead |
| --- | --- |
| Pinning only the row-number or expand column (`fixedIndex`, `fixedExpand`) | Pin a header as well: then both are pinned |
| Exact width of the checkbox and expand columns | [A minimum width](./reference.md#extra-columns) |
| Built-in loading line in an expanded row (`expandLoading`) | Your own, see [Row data](#row-data) |
| `updateFilter` rows before sorting | `updateTotalItems`: the same rows, sorted |

Neither package has virtual scrolling, column resizing or export: see [Not supported](./reference.md#not-supported).

## What is new

Details are in the [reference](./reference.md).

- **Rows**: `itemKey`, typed rows, [`disabledRows`, `clickRowToSelect`](./reference.md#selection), a `selection-checkbox` slot.
- **Expanding**: [`expandedKeys`, `rowExpandable`](./reference.md#controlling-the-expanded-rows), `expandColumn`, an `expand-button` slot.
- **State**: [`v-model`](./reference.md#controlling-page-and-sort) for `currentPage`, `rowsPerPage`, `sortBy` and `sortType`.
- **Sorting and filters**: [`Header.sort`](./reference.md#sorting) for a custom order, [`createFilter`](./reference.md#exports).
- **Look**: [`theme`, `mode`](./reference.md#theme-dark-mode-language) with dark mode, `borderRow`, columns pinned to the right.
- **Language**: [`locale`, `localeOverrides`](./i18n.md), six built-in locales.
- **App-wide defaults**: [`app.use(DataTable, { defaults })`](./reference.md#app-wide-defaults).
- **Footer**: `hidePaginationInfo`, and the `pagination-info`, `rows-per-page`, `footer-desktop`, `footer-mobile` and `footer-content` [slots](./slot.md#footer-slots).
- **Accessibility**: keyboard sorting, paging and selection, labels for screen readers, `scrollRegionLabel` and `showScrollHint` for wide tables.
- **Finding mistakes**: [`getConfigurationIssues()`](./reference.md#configuration-issues) and warnings in development.

## Not tested

Both packages were run side by side on Vue 3.5, in jsdom and in Chrome. Not compared: Safari and Firefox, server-side
rendering, the original on Vue 3.2 to 3.4, and speed with large data.
