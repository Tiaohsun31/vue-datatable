# Filter options (`filterOptions`)

Pass an array of conditions as `filterOptions`; only rows that match **all** of them are shown. Client-side mode only: in
server-side mode, send the conditions to your API. Write plain objects or build them with `createFilter`; both have the type
`FilterOption`.

```ts
import { createFilter } from '@tiaohsun/vue-datatable'
```

| Condition | Matches |
| --- | --- |
| `createFilter.string(field, '=' \| '!=', criteria)` | Strict equality. `criteria` is a string, number or boolean; `1` does not equal `'1'` |
| `createFilter.number(field, '>' \| '>=' \| '<' \| '<=', n)` | Numeric comparison. Numeric strings are parsed; values that are not numbers never match |
| `createFilter.number(field, 'between', [min, max])` | Inclusive range |
| `createFilter.array(field, values)` | The value is one of `values` (strict equality) |
| `createFilter.custom(field, (value, criteria) => boolean, criteria)` | Your own function returns `true` |

`field` supports dot paths (`'address.city'`).

**Find empty values with `criteria: ''`.** A field that is `null`, `undefined` or missing is compared as `''`, so `null` never
matches, and the type does not accept it. The other way round, `{ comparison: '!=', criteria: '' }` finds the rows that have a
value.

## Plain objects

In TypeScript, annotate the array as `FilterOption[]`. With `const list = []` followed by `push`, `comparison` is inferred as
a plain string and reported as an error, even if the computed is annotated as `computed<FilterOption[]>`:

```ts
import type { FilterOption } from '@tiaohsun/vue-datatable'

const filterOptions = computed(() => {
  const options: FilterOption[] = []
  if (filter.value.status !== 'all') {
    options.push({ field: 'status', comparison: '=', criteria: filter.value.status })
  }
  return options
})
```

## With `createFilter`

```ts
import { createFilter, type FilterOption } from '@tiaohsun/vue-datatable'

const filterOptions = computed(() => {
  const options: FilterOption[] = []
  if (filter.value.status !== 'all') options.push(createFilter.string('status', '=', filter.value.status))
  if (filter.value.minPrice != null) options.push(createFilter.number('price', '>=', filter.value.minPrice))
  if (filter.value.categories.length) options.push(createFilter.array('category', filter.value.categories))
  return options
})
```

```vue
<DataTable :headers="headers" :items="items" item-key="id" :filter-options="filterOptions" />
```

## Custom conditions

Define the function outside the template and outside the computed. A function created inline is new each time, so the table
treats the filter as changed and goes back to page 1.

```ts
// `value` is '' when the field is empty
const hasTag = (value: string[] | '', tag: string) => value.includes(tag)

const filterOptions = computed(() => (tag.value ? [createFilter.custom('tags', hasTag, tag.value)] : []))
```
