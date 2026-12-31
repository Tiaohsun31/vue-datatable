# Row identity (`itemKey`)

`itemKey` names the field that identifies a row. Selection, expansion and matching across pages use it, so its value must be
unique for every row, and a string or a number: other types, such as `bigint`, are compared as text and `update:expandedKeys` sends
them as they are, which its type does not cover. The table does **not** modify your row objects or add fields to them.

```vue
<DataTable :headers="headers" :items="items" item-key="id" v-model:items-selected="selected" />
```

## How a row is identified

```
1. item[itemKey]   when itemKey is set and the value is not null / undefined
2. item.key        an optional `key` field on the row
3. the content     as a last resort: every field of the row, compared as text
```

- **Always set `item-key`** when the data has a stable unique field such as `id`. It is the fastest and the only reliable way.
- **Drawing rows** uses only 1 and 2; rows with neither are drawn by position.
- By content, rows whose fields are all the same count as one row, and a row whose data changed is no longer recognized.
- **Expanded rows** (since 3.3) use only 1 and 2. Rows with neither are remembered by position: after other rows are inserted
  or removed, the row now at that position is the expanded one, and it keeps the state of the previous row's expanded
  content, such as half-typed text.
- **`expandedKeys`** (since 4.0) contains the values of 1 or 2. When it is bound with `v-model:expanded-keys`, rows with
  neither cannot be expanded.

```ts
interface Item {
  [key: string]: any
  key?: string | number // used when `itemKey` is not set
}
```

## What it gives you

- **Selection survives** page changes, searches and reloads. The header checkbox only affects its own scope (client-side mode:
  the rows matching the search and filters; server-side mode: the current page) and keeps the selection outside it (since
  4.0).
- **Your data stays clean.** Read the checked state from `isSelected` in the `selection-checkbox` slot, and the row number from
  `index` in the `item-index` slot.

## Compare selected rows by id

Selection, slots and events give you the same objects you passed in `items` (since 4.0). Exceptions: `clickRow`,
`contextmenuRow` and the slot of the row-number column give a copy with extra fields. Therefore:

- **Compare by id, not with `===` or `includes`.** After a reload `items` contains new objects, while the selection still has
  the old ones:

  ```ts
  selected.value.some((row) => row.id === target.id) // correct
  selected.value.includes(target)                    // false after a reload
  ```

- The selection holds the objects from when they were selected, which can be outdated after a reload. For current data, look
  them up in `items` by id. Checking the header checkbox replaces the rows in its scope with the current objects; when all of
  them are already selected, pressing it clears them instead.
- **Changing a selected row changes the table**, because it is the same object. Copy it before editing it in a form:
  `const draft = { ...row }`.
