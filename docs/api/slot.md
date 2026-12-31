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
renders the row-number and expand columns, but not the checkbox column. `index` is the 0-based position among all displayed
columns, built-in ones included.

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
_Since 4.0_ the rows are no longer also passed as numeric keys (`slotProps[0]`): use `items`.

```vue
<template #body="{ items }">
  <tbody>
    <tr v-for="row in items" :key="row.id"><td>{{ row.name }}</td></tr>
  </tbody>
</template>
```

If you also replace or hide the header (`customize-headers`, `hideHeader`), set `width` on **every** header. Otherwise Safari
shrinks the other columns a little when the table is wider than its container.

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

A slot that renders nothing shows the default content, here the raw value. To leave the cell empty, put the `v-if` inside an
element. The same goes for the `item` and `header` slots.

```vue
<template #item-vip="row">
  <span><Badge v-if="row.vip" /></span>
</template>
```

Since 4.0 the slot props are the row object from `items` itself, with every field as you set it (also `class`, `style`, `key` or
`ref`) and none added. Passing the whole row on with `v-bind="item"` still lets Vue treat `class` and `style` specially: pass it
as one prop (`:row="item"`) if your rows have such fields.

### `item-index`

The row-number column (`show-index`). The slot receives a copy of the row plus `index`, the row number across pages; it replaces
an `index` field of your own, which the other slots still receive.

```vue
<template #item-index="{ index }">No. {{ index }}</template>
```

Without `show-index`, `#item-index` is the slot of a column of your own whose `value` is `index`, and `index` is your field. Do not name
a column without such a field `index` (e.g. one for buttons): the type still promises a number, but there is none.

## Selection Slots

### `selection-checkbox`

Customize the selection checkbox. The slot exposes `isSelected` (whether this row is currently selected, also for a disabled row), `isDisabled`, and `toggleSelectItem`.

```vue
<template #selection-checkbox="{ item, index, isSelected, isDisabled, toggleSelectItem }">
  <CustomCheckbox :checked="isSelected" :disabled="isDisabled" @change="toggleSelectItem" />
</template>
```

With `clickRowToSelect`, one click on your checkbox toggles the row once; no `@click.stop` needed (3.2.1+). `clickRow` still fires for that click.

## Expansion Slots

### `expand`

Customize the expanded row content. It is created when the row is first expanded (since 4.0), so a component in it can load its
data in `onMounted`. It is kept when the user collapses the row, and removed when rows collapse automatically. See
[Expandable rows](./reference.md#expandable-rows).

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

`toggle` works with or without the event (`@click="toggle"`, `@click="toggle()"`). One click toggles the row once, and does not
fire `clickRow` or select the row; no `@click.stop` needed. If `toggle` does not run in the click itself (the `change` of a native checkbox, or after an
`await`), add `@click.stop` to the element: `<input type="checkbox" :checked="expanded" @click.stop @change="toggle()" />`.
The slot is not rendered for rows that `rowExpandable` excludes.

## Footer Slots

Since 4.0 all six footer slots receive the same props, `FooterSlotProps<T>`: the pagination state and actions, `rowsPerPage`
and `rowsItems`, the texts of the current locale, and the rows (`items`, `selectedItems`). The full list is in the
[reference](./reference.md#slots). The instance members use the same names.

### `pagination`

Customize the pagination section.

```vue
<template #pagination="{ isFirstPage, isLastPage, currentPaginationNumber, maxPaginationNumber, nextPage, prevPage, updatePage }">
  <button :disabled="isFirstPage" @click="prevPage">Prev</button>
  <button :disabled="isFirstPage" @click="updatePage(1)">First</button>
  {{ currentPaginationNumber }} / {{ maxPaginationNumber }}
  <button :disabled="isLastPage" @click="nextPage">Next</button>
</template>
```

### `pagination-info`

Customize the pagination information display.

```vue
<template #pagination-info="{ currentPageFirstIndex, currentPageLastIndex, totalItemsLength }">
  <div>Showing {{ currentPageFirstIndex }}-{{ currentPageLastIndex }} of {{ totalItemsLength }}</div>
</template>
```

### `rows-per-page`

Customize the rows-per-page selector.

```vue
<template #rows-per-page="{ rowsPerPage, rowsItems, updateRowsPerPage }">
  <select :value="rowsPerPage" @change="updateRowsPerPage(Number(($event.target as HTMLSelectElement).value))">
    <option v-for="n in rowsItems" :key="n" :value="n">{{ n }}</option>
  </select>
</template>
```

### `footer-desktop` / `footer-mobile`

Replace one footer layout (mobile is shown when the viewport is below 640px, or the table itself below 560px).
Only the one that fits is shown, also when you replace both (since 4.0; before, your content was always visible).

### `footer-content`

Replace the whole footer.

```vue
<template #footer-content="{ currentPaginationNumber, maxPaginationNumber, isFirstPage, isLastPage, prevPage, nextPage, selectedItems }">
  <div class="my-footer">
    <span>{{ selectedItems.length }} selected</span>
    <button :disabled="isFirstPage" @click="prevPage">Prev</button>
    {{ currentPaginationNumber }} / {{ maxPaginationNumber }}
    <button :disabled="isLastPage" @click="nextPage">Next</button>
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
