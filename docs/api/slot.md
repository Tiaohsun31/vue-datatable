# DataTable Slots Documentation

The DataTable component provides various slots for customization. Slot props are typed: with typed `items`, the row in `item-{column}`, `expand` and friends is your row type. A one-table summary is in the [API reference](./reference.md#slots).

## Header Slots

### `customize-headers`

Replace the entire headers section with custom content. The built-in header is not rendered, so sorting and the select-all checkbox are up to you.

```vue
<template #customize-headers>
  <thead>
    <!-- Custom header content -->
  </thead>
</template>
```

### `header`

Customize the content of each header cell.

```vue
<template #header="{ header, index, sortable, sortType }">
  <div class="custom-header">{{ header.text }}</div>
</template>
```

`sortType` (since 4.0) is `'asc'`, `'desc'` or `'none'`; columns that are not sortable always get `'none'`. The slot also
renders the row-number and expand columns.

### `header-{column}`

Customize a specific column's header cell. Replace {column} with the column's value.

```vue
<template #header-name="{ header, sortType }">
  <div class="name-header" :class="{ active: sortType !== 'none' }">{{ header.text }}</div>
</template>
```

## Body Slots

### `body`

Replace the entire table body with custom content. `items` are the rows of the current page.
_Since 3.2.0_ `items` is provided; earlier versions passed the rows as numeric keys (`slotProps[0]`), which still works.

```vue
<template #body="{ items }">
  <tbody>
    <tr v-for="row in items" :key="row.id"><td>{{ row.name }}</td></tr>
  </tbody>
</template>
```

### `body-prepend`

Add content before the table body.

```vue
<template #body-prepend="{ items, pagination, headers }">
  <!-- Content to prepend -->
</template>
```

### `body-append`

Add content after the table body.

```vue
<template #body-append="{ items, pagination, headers }">
  <!-- Content to append -->
</template>
```

## Cell Content Slots

### `item`

Customize the content of each cell.

```vue
<template #item="{ column, item }">
  <div class="custom-cell">{{ item[column] }}</div>
</template>
```

### `item-{column}`

Customize a specific column's cell content.

```vue
<template #item-name="item">
  <div class="name-cell">{{ item.name }}</div>
</template>
```

## Selection Slots

### `selection-checkbox`

Customize the selection checkbox. The slot exposes `isSelected` (whether this row is currently selected), `isDisabled`, and `toggleSelectItem`.

```vue
<template #selection-checkbox="{ item, index, isSelected, isDisabled, toggleSelectItem }">
  <CustomCheckbox :checked="isSelected" :disabled="isDisabled" @change="toggleSelectItem" />
</template>
```

With `clickRowToSelect`, one click on your checkbox toggles the row once; no `@click.stop` needed (3.2.1+). `clickRow` still fires for that click.

## Expansion Slots

### `expand`

Customize the expanded row content.

```vue
<template #expand="item">
  <div class="expanded-content">
    <!-- Expanded row content -->
  </div>
</template>
```

### `expand-button`

Customize the expand button.

```vue
<template #expand-button="{ item, expanded, toggle }">
  <button @click="toggle">
    {{ expanded ? 'Collapse' : 'Expand' }}
  </button>
</template>
```

## Pagination Slots

### `pagination`

Customize the pagination section.

```vue
<template
  #pagination="{
    isFirstPage,
    isLastPage,
    currentPaginationNumber,
    maxPaginationNumber,
    nextPage,
    prevPage,
    updatePage,
  }"
>
  <button :disabled="isFirstPage" @click="prevPage">Prev</button>
  <button :disabled="currentPaginationNumber === 1" @click="updatePage(1)">First</button>
  {{ currentPaginationNumber }} / {{ maxPaginationNumber }}
  <button :disabled="isLastPage" @click="nextPage">Next</button>
</template>
```

### `pagination-info`

Customize the pagination information display.
_Since 3.2.0_ `firstIndex` / `lastIndex` / `total` / `separator` are actually provided (earlier versions only passed `currentPageFirstIndex` / `currentPageLastIndex` / `totalItemsLength` / `rowsOfPageSeparatorMessage`, which still work).

```vue
<template #pagination-info="{ firstIndex, lastIndex, total, separator }">
  <div>Showing {{ firstIndex }}-{{ lastIndex }} of {{ total }}</div>
</template>
```

### `rows-per-page`

Customize the rows-per-page selector. Slot props: `{ current, options, message, update, rawProps }`.

```vue
<template #rows-per-page="{ current, options, update }">
  <select :value="current" @change="update(Number(($event.target as HTMLSelectElement).value))">
    <option v-for="n in options" :key="n" :value="n">{{ n }}</option>
  </select>
</template>
```

`pagination`, `pagination-info` and `rows-per-page` also receive `rawProps`: the full footer state (`FooterSlotProps`).

### `footer-desktop` / `footer-mobile`

Replace one footer layout (mobile is shown below 640px). Slot props: `FooterSlotProps`
(`currentPaginationNumber`, `maxPaginationNumber`, `isFirstPage`, `isLastPage`, `nextPage`, `prevPage`,
`updatePage`, `rowsPerPage: { current, options, message, update }`, `paginationInfo`, `pagination`, …).

### `footer-content`

Replace the whole footer. Slot props: `FooterContentSlotProps` — pagination state and actions,
`rowsPerPage` (a number here), `rowsItems`, `updateRowsPerPage`, plus `items` (current page),
`selectedItems`, `headers`.

```vue
<template #footer-content="{ currentPaginationNumber, maxPaginationNumber, prevPage, nextPage, selectedItems }">
  <div class="my-footer">
    <span>{{ selectedItems.length }} selected</span>
    <button :disabled="currentPaginationNumber === 1" @click="prevPage">Prev</button>
    {{ currentPaginationNumber }} / {{ maxPaginationNumber }}
    <button :disabled="currentPaginationNumber === maxPaginationNumber" @click="nextPage">Next</button>
  </div>
</template>
```

## Other Slots

### `loading`

Customize the loading state display.

```vue
<template #loading>
  <CustomSpinner />
</template>
```

### `empty-message`

Customize the empty state message.

```vue
<template #empty-message>
  <div>No data available</div>
</template>
```

### `scroll-hint`

_Since 3.1.0._ Customize the hint bar shown above the table while it overflows horizontally.

The bar is rendered only when `show-scroll-hint` is enabled **and** the table actually overflows. Your content is placed inside the `.vdt-scroll-hint` element, which keeps its `id`, so the scroll container's `aria-describedby` still points at it.

Slot props: `{ hasHorizontalOverflow: boolean }`.

```vue
<DataTable show-scroll-hint scroll-region-label="Products" :headers="headers" :items="items">
  <template #scroll-hint="{ hasHorizontalOverflow }">
    <span v-if="hasHorizontalOverflow">← Swipe or use the arrow keys to see more columns →</span>
  </template>
</DataTable>
```

To only change the text, prefer `:locale-overrides="{ horizontalScrollHint: '…' }"` (see [i18n](./i18n.md)).
