# Migrating from 3.3 to 4.0

Search your code for each name in the first column and apply the replacement. **On 3.3** says whether the replacement
already works on 3.3.1: do the "Yes" items first, on your current version, and the upgrade itself gets smaller.

Not on 3.3.1 yet? See [Coming from an older version](#coming-from-an-older-version) first. For the full v4 API see the
[reference](./reference.md).

- [Coming from an older version](#coming-from-an-older-version)
- [Find what is left](#find-what-is-left)
- [Removed props](#removed-props)
- [Removed events](#removed-events)
- [Slots](#slots)
- [Row data](#row-data)
- [Instance (template ref)](#instance-template-ref)
- [Types](#types)
- [CSS classes](#css-classes)
- [Changed defaults and behavior](#changed-defaults-and-behavior)

## Coming from an older version

4.0 needs Vue 3.5.11 or later (3.x allowed 3.5.0). Earlier 3.5 releases have reactivity bugs that make the table emit an event
twice, miss one, or show the wrong rows. Check the installed version with `npm ls vue` or `pnpm why vue`.

Also read every section of the [CHANGELOG](../../CHANGELOG.md) after your version, up to 3.3.1 (in Chinese; most start with
what to check before upgrading, 升級前請確認).

**From 3.1 or older, start at 3.2.0: `vue-tsc` can fail on templates that used to pass.** Slot props were `any` until 3.1. Since
3.2.0 they have the type of your rows, taken from `items`. Nothing changes at runtime. Most often a field that can be `null` is
passed to an attribute or a prop that does not accept `null`:

```vue
<!-- const rows: { id: string; note: string | null }[] -->

<!-- TS2322: Type 'string | null' is not assignable to type 'string | undefined' -->
<template #item-note="item"><span :title="item.note">…</span></template>

<!-- Fixed -->
<template #item-note="item"><span :title="item.note ?? undefined">…</span></template>
```

Misspelled fields, and rows passed to a function that expects another type, are reported too.

## Find what is left

**A removed prop, event or slot does not fail.** The prop becomes an HTML attribute on the root element, and the event or slot
does nothing. `vue-tsc` reports unknown props and events in templates only when your app turns on `strictTemplates`.

1. Search for the removed props, events and row fields:

   ```bash
   grep -rnEi --include='*.vue' --include='*.ts' --include='*.js' --include='*.tsx' --include='*.jsx' \
     'wrapper-?class-?name|container-?class-?name|table-?class-?name|header-?class-?name|body-?class-?name|footer-?class-?name|mobile-?footer-?classes|desktop-?footer-?classes|empty-?message|rows-?per-?page-?message|rows-?of-?page-?separator-?message|checkbox-?column-?width|expand-?column-?width|fixed-?index|fixed-?expand|expand-?transition|prevent-?context-?menu-?row|select-?all|update-?sort|expandLoading' src
   ```

   `emptyMessage`, `rowsPerPageMessage` and `rowsOfPageSeparatorMessage` are still valid inside `localeOverrides`, and
   `#empty-message` is still a slot.

2. After the upgrade, open each page in development. The table logs what it finds with `console.warn`, once per table:

   ```
   [vue-datatable] api.removed: The "emptyMessage" prop was removed in v4 and has no effect. Use :locale-overrides=…
   ```

   In a test, `table.value.getConfigurationIssues()` returns the same list. See
   [Configuration issues](./reference.md#configuration-issues). **Tests that fail on any console warning can start to fail**:
   fix what the message names.

3. Search for what still works, but may need a change. Neither the first search nor the table reports these:

   ```bash
   grep -rnEi --include='*.vue' --include='*.ts' --include='*.js' --include='*.tsx' --include='*.jsx' \
     'fixed-?position|[^a-z-]mode=|sortable|sort-?type|server-?options=|hide-?footer' src
   ```

   | Found | Check |
   | --- | --- |
   | `fixedPosition` | Deprecated: use `fixed: 'right'`, see [Removed props](#removed-props) |
   | `mode=` on a table | `mode="light"` can usually be deleted. Tables without `mode` no longer follow the OS, see [Appearance](#appearance) |
   | `sortable` | `mustSort` is now `false` for every sortable table, also where your code never mentions it, see [Sorting](#sorting) |
   | `sortType` | **Start with lists that begin with `'desc'`**: the first click on that column now clears the sort. Add `:must-sort="true"` to keep it sorted |
   | `serverOptions` | A sort also sends `page: 1`, and a cleared sort is `undefined` instead of `null`, see [Sorting](#sorting) |
   | `hideFooter` | Every row is shown, see [Paging](#paging) |

The table cannot notice the rest: slot props, row fields, instance members, types, CSS and changed behavior. Use the lists below.

## Removed props

| Search for | Replace with | On 3.3 |
| --- | --- | --- |
| `wrapperClassName` | `class` on `<DataTable>` | Yes |
| `containerClassName` | CSS: `.my-table .vdt-table-container`, with `<DataTable class="my-table">` | Yes |
| `tableClassName` | CSS: `.my-table .vdt-table` | Yes |
| `headerClassName` | CSS: `.my-table .vdt-thead` | Yes |
| `bodyClassName` | CSS: `.my-table .vdt-tbody` | Yes |
| `footerClassName` | CSS: `.my-table .vdt-footer` | Yes |
| `mobileFooterClasses` | CSS: `.my-table .vdt-footer-mobile` | Yes |
| `desktopFooterClasses` | CSS: `.my-table .vdt-footer-desktop` | Yes |
| `emptyMessage` | `:locale-overrides="{ emptyMessage: '…' }"`, or once for the app: `app.use(DataTable, { defaults: { localeOverrides } })` | Yes |
| `rowsPerPageMessage` | `:locale-overrides="{ rowsPerPageMessage: '…' }"`, or app-wide | Yes |
| `rowsOfPageSeparatorMessage` | `:locale-overrides="{ rowsOfPageSeparatorMessage: '…' }"`, or app-wide | Yes |
| `checkboxColumnWidth`, `expandColumnWidth` | Delete: the width follows the content. To widen the column, return a class with a `min-width` from `headerItemClassName` when `header.value` is `'checkbox'` or `'expand'` (with `hideHeader` or `customize-headers`, from `bodyItemClassName`) | Yes, with your own CSS class; a Tailwind 4 utility needs 4.0 |
| `fixedIndex`, `fixedExpand` | Delete: these columns are pinned automatically when any header is `fixed`. Pinning only the row-number or expand column is no longer possible | Yes, when a header is `fixed` |
| `expandTransition` | Delete. If you set it to `false` so that the content of every row is not created up front: 4.0 never does that. To turn the animation off: `.my-table { --vdt-expand-duration: 0s }` | **No.** On 3.3, deleting `:expand-transition="false"` creates the content of every row at once |
| `preventContextMenuRow` | Delete: it never had any effect. Call `event.preventDefault()` in `@contextmenu-row="(row, event) => …"` | Yes |

In `<style scoped>`, wrap `.vdt-*` selectors and classes you return in `:deep()`: `.my-table :deep(.vdt-thead)`.

Still works, but deprecated: `fixedPosition` on a header. Replace `fixed: true, fixedPosition: 'right'` with `fixed: 'right'`,
**only on 4.0**: 3.3 pins `fixed: 'right'` to the left.

## Removed events

| Search for | Replace with | On 3.3 |
| --- | --- | --- |
| `selectAll` (`@select-all`) | `@update:items-selected`, which also fires for single rows | Yes |
| `updateSort` (`@update-sort`) | `v-model:sort-by` and `v-model:sort-type`, or listen to `@update:sort-by` and `@update:sort-type` | No |

About `updateSort`:

- **If you pass `sort-by` or `sort-type` and listen to its `update:` event, store the new value**, or clicking a header does not sort.
- With `strictTemplates`, `v-model` needs refs of the full type: `ref<string | string[]>('')` and
  `ref<SortType | SortType[]>('asc')`. See [Controlling page and sort](./reference.md#controlling-page-and-sort).
- A cleared sort is `sortBy: ''` (it was `sortType: null`). With `multiSort` both events carry the complete array, `[]` when cleared.

## Slots

| Search for | Replace with | On 3.3 |
| --- | --- | --- |
| `prepend`, `append` (`#prepend`, `#append`: content added inside every row) | Add a column to `headers` and fill it with its `item-{value}` slot. `body-prepend` and `body-append` are not affected | Yes |
| `body` slot: `slotProps[0]` | `slotProps.items[0]` | Yes |
| `pagination-info` slot: `firstIndex`, `lastIndex`, `total`, `separator` | `currentPageFirstIndex`, `currentPageLastIndex`, `totalItemsLength`, `rowsOfPageSeparatorMessage` | Yes |
| `rows-per-page` slot: `current`, `options`, `message`, `update` | `rowsPerPage`, `rowsItems`, `rowsPerPageMessage`, `updateRowsPerPage` | No |
| `rawProps.xxx` (`pagination`, `pagination-info`, `rows-per-page` slots) | `xxx` | No |
| `rawProps.paginationInfo.xxx`, `rawProps.pagination.xxx`, `rawProps.rowsPerPage.xxx` (same slots) | Delete `rawProps.`, then apply the `footer-mobile` rows below to the rest: `rawProps.rowsPerPage.current` becomes `rowsPerPage`, `rawProps.paginationInfo.total` becomes `totalItemsLength` | No |
| `footer-mobile`, `footer-desktop` slots: `paginationInfo.xxx`, `pagination.xxx` | `xxx`, with the long names above | Yes |
| `footer-mobile`, `footer-desktop` slots: `rowsPerPage.options`, `.message`, `.update` | `rowsItems`, `rowsPerPageMessage`, `updateRowsPerPage` | Yes |
| `footer-mobile`, `footer-desktop` slots: `rowsPerPage.current` | `rowsPerPage`, now a number | No |
| `header.sortType`, `headers[].sortType` in slots and `headerItemClassName` | `sortType` of the `header` and `header-{value}` slots | No |

All six footer slots now receive the same [`FooterSlotProps<T>`](./reference.md#slots). Those of `footer-content` did not change.

## Row data

Slots, events and function props now hand out **the same object as in `items`**, not a copy with extra fields. Only `clickRow`,
`contextmenuRow` and the row-number column's slot still give a copy.

| Search for | Replace with | On 3.3 |
| --- | --- | --- |
| `checkbox` read from a row, also in `bodyRowClassName`, `bodyExpandRowClassName` and `disabledRows` | `isSelected` of the `selection-checkbox` slot or of `clickRow`, or look the id up in `itemsSelected` | Yes |
| `index` read from a row (with `showIndex`), also in the functions above | `index` of the `#item-index` slot, or the first argument of `expandRow` plus 1. `indexInCurrentPage` of `clickRow` starts at 1 on every page | Yes |
| Editing a row received from `itemsSelected`, `selectRow` or `deselectRow` | Copy it first: `{ ...row }`. It is the table's own row now, so edits show up in the table | Yes |
| `expandLoading` on a row | Show your own loading state in the `expand` slot | Yes |

- Compare rows by id: after a reload `items` holds new objects, while the selection holds the old ones. The header checkbox replaces those in range with the current ones.
- A row with its own `index` field: the row-number column and `#item-index` always show the row number now. Other slots receive the row's own `index` and `checkbox`.
- Without `itemKey`, the fields `checkbox` and `index` now count when rows are compared by content. Set `itemKey`.
- Columns whose `value` is `checkbox`, `index` or `expand` are ordinary columns unless the special column of that name is shown.

## Instance (template ref)

| Search for | Replace with | On 3.3 |
| --- | --- | --- |
| `clientItemsLength` | `totalItemsLength` | No |
| `rowsPerPageOptions` | `rowsItems` | No |
| `rowsPerPageActiveOption` | `rowsPerPage` | No |
| `updateRowsPerPageActiveOption(n)` | `updateRowsPerPage(n)` | No |
| `currentPaginationNumber = n` | `updatePage(n)` | Yes |
| `rowsPerPageActiveOption = n` | `updateRowsPerPage(n)` | On 3.3 call `updateRowsPerPageActiveOption(n)` |
| `props` | Delete: it never existed at runtime | Yes |

All state is read-only. Unlike the assignment, `updatePage` does nothing while `loading`, and emits `update:serverOptions` in
server-side mode.

## Types

**TypeScript 5.4 or later is required.**

| Search for | Replace with | On 3.3 |
| --- | --- | --- |
| `FooterContentSlotProps` | `FooterSlotProps<T>` | No |
| `FooterPaginationSlotProps`, `FooterPaginationInfoSlotProps`, `FooterRowsPerPageSlotProps` | `FooterSlotProps<T>` | No |
| `UpdateSortArgument` | Delete, with `updateSort` | No |
| `ServerOptionsComputed` | `ServerOptions` | No |
| `SimpleFilterOption` | `FilterOption`. A misspelled `comparison` is now an error | Yes |
| An untyped array of filters: `const list = []`, then `list.push(…)` | `const list: FilterOption[] = []`. Typing only the surrounding `computed<FilterOption[]>` is not enough | Yes |
| `criteria: null` | `criteria: ''` to find empty values. `null` never matched | Yes |
| `createFilter.number` or `NumberFilterOption` with `'between'` and a single number, with another comparison and a range, or with a comparison that can be either | `'between'` takes `[min, max]`, the others one number: see [Numbers](./filterOptions.md#numbers). `NumberFilterOption` is now a union: a wrapper with one `criteria: number \| [number, number]` parameter, `interface … extends NumberFilterOption`, and assigning a value of the wrong kind to `option.criteria` after checking `option.comparison`, fail. **Assigning to `option.criteria` without that check is not reported**: build a new filter with `createFilter.number` instead | Yes |
| `sortType` of `Header` | `sortType` of the `header` and `header-{value}` slots | No |
| `TextDirection` | Delete: nothing used it | Yes |
| The second parameter (`rowNumber`) of `disabledRows` and `BodyRowDisabledFunction` | Delete: it was never passed | Yes |

Types that accept more values, which can break code that lists or narrows them:

- `Header.fixed` can be `'left'` or `'right'`: assigning `header.fixed` to a `boolean` fails.
- `LocaleName` has `en-US`, `ja-JP` and `ko-KR`: a `Record<LocaleName, …>` needs them.
- `mode` can be `'auto'`: assigning `DataTableProps['mode']` to `'light' | 'dark'` fails.
- `StringFilterOption['criteria']` can be a number or a boolean: assigning it to a `string` fails.

## CSS classes

| Search for | Change |
| --- | --- |
| `.vdt-expand-row__loading`, `.vdt-loading-line`, `.vdt-loading-line__bar` | Removed, with `expandLoading` |
| `.vdt-loading-overlay > .vdt-loading-overlay__inner` | `.vdt-loading-overlay__viewport` is now between the two |
| `.vdt-footer > .vdt-footer-mobile`, `.vdt-footer > .vdt-footer-desktop` | A `<div>` is now between the two: use a space instead of `>`, e.g. `.my-table .vdt-footer-desktop` |

## Changed defaults and behavior

"Keep the old behavior" is what to write if you depend on it.

### Appearance

| Change in 4.0 | Keep the old behavior | On 3.3 |
| --- | --- | --- |
| The header of the expand column contains hidden text for screen readers, e.g. `Toggle row details`. Tests that compare the text of every header cell need it | `:locale-overrides="{ expandRowLabel: '…' }"` changes the text, also on the button | — |
| **Tables without `mode` are light**; they used to follow the OS. `.dark` and `[data-tia-mode]` on the page still switch them | `mode="auto"`, or `app.use(DataTable, { defaults: { mode: 'auto' } })` | No |
| A table inside a slot of another table, without its own `mode`, follows the outer table before the app-wide default | Set `mode` on the inner table | Yes (`'light'`, `'dark'`) |
| Sortable columns always show a faint sort icon; it used to appear on hover | `.vdt-sort-icon--inactive { opacity: 0 }` | — |
| A table narrower than 560px uses the simple footer (previous / next, no rows-per-page selector) on any screen; it used to be cut off. `#pagination`, `#rows-per-page` and `#footer-desktop` are not shown there | `#footer-content` replaces both layouts | — |
| Native inputs, selects and buttons inside the cells of a dark table are dark | `.vdt-table-wrapper { color-scheme: light }` | — |
| Background classes from `bodyItemClassName` now also work on fixed columns; they had no effect | Return no class for those columns | — |
| The expand animation takes 0.25 s instead of 0.2 s | `:root { --vdt-expand-duration: 0.2s }` | — |

`mode="light"` can now be deleted, unless the page adds `.dark` or `[data-tia-mode="dark"]`, the table is inside a dark table, or the
app-wide default is `'auto'` or `'dark'`.

### Sorting

| Change in 4.0 | Keep the old behavior | On 3.3 |
| --- | --- | --- |
| **`mustSort` defaults to `false`**: the third click on a header clears the sort. A column that starts descending is cleared by the first click | `:must-sort="true"` on each table (it cannot be an app-wide default). Recommended for lists that start descending, e.g. newest first | Yes |
| **Sorting goes back to page 1.** Server-side mode sends `page: 1` in the same `update:serverOptions`; client-side mode emits `update:currentPage` | Server-side: keep the old page number when you store the options. Client-side: bind `currentPage` and do not store the `1` that follows a sort | No |
| **Server-side mode clears the sort with `undefined`**, not `null`. `JSON.stringify` leaves such keys out | Send `sortBy ?? null` to your API, and test with `== null` instead of `=== null` | Yes |
| **Empty values always sort last**, in both directions: `null`, `undefined`, `''`, `NaN` and invalid dates. They used to compare as `''`, which equals `0` next to numbers | A custom order: [`Header.sort`](./reference.md#sorting) | No |
| Numbers sort before text that cannot be compared with them (`5` and `'N/A'`), reversed when descending. They used to count as equal | `Header.sort` | No |
| `multiSort` with `sortBy` or `sortType` that is not an array now sorts: a single direction applies to every column, missing ones are ascending, and a string `sortBy` becomes the first of several columns | Pass both as arrays of the same length | Yes |

### Paging

| Change in 4.0 | Keep the old behavior | On 3.3 |
| --- | --- | --- |
| **`hideFooter` shows every row** (client-side mode); it used to show the first 25 | `:rows-per-page="25"` on the table. **Required when you hide the footer and page with your own controls**; an app-wide default does not count | Yes |
| `rowsPerPage` that is `null`, `0`, negative, `NaN` or not a whole number counts as omitted. `Infinity` shows every row. Such numbers passed to `updateRowsPerPage` are ignored | — | — |
| `currentPage` or `serverOptions.page` below 1, `NaN` or not a whole number shows page 1 | — | — |
| `update:serverOptions` sends back the fields you added to `serverOptions`, such as `keyword`; it used to drop them | Take only the fields you need from the event | — |
| A `rowsPerPage` missing from `rowsItems` is added in order (25, **30**, 50) when your list is ascending; it used to be first | — | — |
| `#footer-mobile` and `#footer-desktop` are only shown in their own layout (see [Appearance](#appearance)); your content used to be visible at every width | `#footer-content` is shown at every width. Media queries of your own that hide them can be deleted | — |
| Changing `searchType` during a search goes back to page 1 and collapses expanded rows, like `searchField` | Bind `currentPage` and `expandedKeys` | — |
| Without rows the footer shows `0–0 of 0`: `currentPageFirstIndex` is 0, in the slots and on the instance too. It used to be 1, or 51 on page 3 | For an offset, use `Math.max(0, currentPageFirstIndex - 1)` | — |
| Changing `rowsPerPage` after mount (the unbound prop or the app-wide default) no longer adds the number to the selector | List it in `rowsItems` | Yes |
| Changing the rows per page with an instance method and then the page keeps that page; it used to go back to page 1 | Call `updatePage(1)` last | Yes |

### Searching and filters

| Change in 4.0 | Keep the old behavior | On 3.3 |
| --- | --- | --- |
| **Number filters (`>`, `>=`, `<`, `<=`, `between`) only match values that are a number as a whole.** They used to read the number at the start: `'12px'` as 12, `'1,234'` as 1, `'2026-12-31'` as 2026. Such rows are no longer found, without an error | `createFilter.custom(field, (value, min) => parseFloat(value) >= min, min)`, or convert the values properly | Yes |
| **Searching all fields (no `searchField`) skips empty values and nested objects.** Searching `null`, `undefined` or `object` used to find rows with such fields, as they compared as `'null'`, `'undefined'` and `'[object Object]'`. Nested objects are also skipped when `searchField` names one | Nested data: list the path, e.g. `searchField="address.city"`. Empty values: `createFilter.string(field, '=', '')` | Yes |

### Selection

| Change in 4.0 | Keep the old behavior | On 3.3 |
| --- | --- | --- |
| `clickRowToSelect` does nothing while `itemsSelected` is `null` or omitted; it used to emit `selectRow` and `update:itemsSelected` | Handle `clickRow` | Yes |
| **The header checkbox only changes the rows in range**: those matching the search and filters (client-side) or the current page (server-side). It used to replace or clear the whole selection | To clear everything, set `itemsSelected` to `[]` yourself | Yes |
| Rows disabled by `disabledRows` show whether they are selected, and the header checkbox neither adds nor removes them. They used to look unchecked and were dropped | Remove them from `itemsSelected` yourself | Yes |
| The state of the header checkbox depends only on the selectable rows in range | — | — |

### Expanding

| Change in 4.0 | Keep the old behavior | On 3.3 |
| --- | --- | --- |
| **The content of a row is created when the row is first expanded**; it used to be created for every row on mount. `onMounted` in the content now runs on expand, so it can load data | Load data that must be ready earlier outside the table | Yes |
| **Rows collapsed by the table lose their content** (paging, sorting, searching, filtering, or a server-side reload), without an animation. Rows collapsed by the user keep it | Keep the state outside the `expand` slot, or bind `v-model:expanded-keys`: bound rows never collapse automatically | The first: Yes |
| Without `itemKey` (or a `key` field), a collapsed row also loses its content when another row takes its place | Set `itemKey` | Yes |
| Server-side mode collapses the rows as soon as new rows arrive during `loading`, not when it ends. The first load no longer collapses anything | — | — |
| `expandColumn` does nothing without the `expand` slot: the column shows its data. It used to show a button and emit `expandRow` | For a button of your own, use the column's `item-{value}` slot | Yes |

### Events

| Change in 4.0 | Keep the old behavior | On 3.3 |
| --- | --- | --- |
| With `clickEventType="double"`, a double click fires `clickRow` only if a click there would: not on the checkbox or expand button, nor on an element with `@click.stop`. It used to fire on all of them. `@dblclick.stop` on such elements can be deleted | Handle `@dblclick` on the element yourself | — |
| `updatePageItems` and `updateTotalItems` fire only when the rows or their order change, not after selecting a row or passing a new array with the same rows. Editing a reactive row still fires them | For rows in a `shallowRef`, replace the edited row with a new object | Yes |
| `updateTotalItems` fires only in client-side mode | `updatePageItems` | Yes |
| A click on a column header now bubbles to your page, as a click on a row does, so menus that close on an outside click work. An element around the table with its own `@click` receives it too | In that handler, ignore clicks inside `.vdt-thead` | — |
| The rows passed to `updatePageItems` are your own objects. Writing a new value to them on every event never ends | Do not edit rows in these two events | Yes |
