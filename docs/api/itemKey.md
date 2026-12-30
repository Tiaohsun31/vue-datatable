# itemKey（列識別）

`itemKey` 指定資料列的**唯一識別欄位**，用於選取、展開與跨頁比對，每一列的值必須不同。表格**不會**修改你的資料物件，也不在上面加欄位。

## 用法

```vue
<DataTable :headers="headers" :items="items" item-key="id" v-model:items-selected="selected" />
```

## 解析優先序

`getItemKey(item, itemKey?)` 依序：

```
1. item[itemKey]   （有指定 itemKey 且該欄位非 null/undefined）
2. item.key        （Item 上的選用 key 欄位）
3. 內容比對         （退而求其次：以排序後的「鍵:值」字串組成，包含列的每一個欄位）
```

- **建議**：資料有穩定唯一欄位（如 `id`、`email`）時務必設定 `item-key`，效能最佳且最可靠。
- 未設定時若資料含 `item.key` 也可運作；兩者皆無則退回內容比對（多筆內容完全相同的列會被視為同一列）。
- **展開狀態**（3.3 起）只用前兩項，兩者皆無時改用列的位置：插入或移除其他列後，展開的會是同一個位置上的列，展開內容也沿用原本那一列的（例如輸入到一半的文字）。
- **`expandedKeys`**（4.0 起）存的就是前兩項的值。用 `v-model:expanded-keys` 綁定時，兩者皆無的列不能展開。

## `Item.key`

```ts
interface Item {
  [key: string]: any
  key?: string | number   // 未設定 itemKey prop 時，getItemKey 會優先採用此欄位
}
```

## 為什麼重要

- **跨頁選取持久**：以 key 查表，翻頁、搜尋與重新抓資料後都不會遺失選取狀態。表頭全選只影響目前範圍（client 模式是符合搜尋與篩選的列，server 模式是當頁），範圍外的選取會保留（4.0 起）。
- **不污染資料**：表格不會在你的列加上任何欄位。勾選狀態由 `selection-checkbox` slot 的 `isSelected` 取得，序號由 `item-index` slot 的 `index` 取得。
- **避免脆弱比對**：取代舊版 `JSON.stringify` 身分比對（順序敏感、大物件慢、會被 UI 欄位干擾）。

## 選取裡的列要用 id 比對

選取、slot 與事件交出的列，就是你傳入 `items` 的同一個物件（4.0 起；`clickRow`、`contextmenuRow` 與序號欄的 slot 是例外，會附上額外欄位，所以是複本）。因此：

- **比對要用 id，不要用 `===` 或 `includes`**。重新抓資料後 `items` 是新物件，選取裡仍是舊的：

  ```ts
  selected.value.some((row) => row.id === target.id) // 正確
  selected.value.includes(target)                    // 重新抓資料後是 false
  ```

- 選取裡的內容是勾選當時的物件，重新抓資料後可能過期；需要最新內容時，用 id 從 `items` 找。再按一次表頭全選時，範圍內的列會換成目前的物件。
- **修改選取裡的列，表格會跟著變**，因為是同一個物件。要放進表單編輯時，先複製一份：`const draft = { ...row }`。
