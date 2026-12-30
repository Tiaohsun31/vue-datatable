# Filter Options（`filterOptions`）

透過 `filterOptions` prop 傳入篩選條件陣列，**全部符合**的列才會顯示。只在 client 模式有效，server 模式請把條件送到 API。可直接寫物件，或用 `createFilter` 建立，兩者的型別都是 `FilterOption`。

```typescript
import { createFilter } from '@tiaohsun/vue-datatable'
```

`createFilter` 方法：`string(field, comparison, criteria)`、`number(field, comparison, criteria)`、`array(field, criteria)`、`custom(field, predicate, criteria)`。

`=` 與 `!=`（`createFilter.string`）是嚴格相等比對，條件可以是字串、數字或布林值，`1` 與 `'1'` 不相等。

**找空值用 `criteria: ''`**：欄位是 `null`、`undefined` 或不存在時，比對前會先轉成 `''`，所以 `null` 永遠不會符合，型別也不接受。反過來，`{ comparison: '!=', criteria: '' }` 找出有值的列。

## 直接寫物件

在 TypeScript 裡，陣列要標上 `FilterOption[]`。先寫 `const list = []` 再 `push`，`comparison` 會被推導成一般字串而報錯，只標 `computed<FilterOption[]>` 也一樣：

```typescript
import type { FilterOption } from '@tiaohsun/vue-datatable'

const filterOptions = computed(() => {
  const filterOptionsArray: FilterOption[] = []
  if (filter.value.status !== 'all') {
    filterOptionsArray.push({
      field: 'logisticsStatus',
      comparison: '=',
      criteria: filter.value.status,
    })
  }
  return filterOptionsArray
})
```

## 使用 createFilter 範例

```javascript
import { createFilter } from '@tiaohsun/vue-datatable'

const filterOptions = computed(() => {
  const filterOptionsArray = []

  if (filter.value.status !== 'all') {
    filterOptionsArray.push(createFilter.string('logisticsStatus', '=', filter.value.status))
  }

  if (filter.value.price) {
    filterOptionsArray.push(createFilter.number('price', '>=', filter.value.price))
  }

  if (filter.value.categories?.length) {
    filterOptionsArray.push(createFilter.array('category', filter.value.categories))
  }

  return filterOptionsArray
})
```

## 自定義複雜過濾 範例

```javascript
const filterOptions = computed(() => {
  const filterOptionsArray = []

  filterOptionsArray.push(
    createFilter.custom(
      'complexField',
      (value, criteria) => {
        // 自定義過濾邏輯
        return value.someProperty === criteria.expectedValue
      },
      { expectedValue: 'something' },
    ),
  )

  return filterOptionsArray
})
```
