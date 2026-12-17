# 驗證手冊

改完程式後怎麼證明它是對的。規則（什麼時候必須做哪一項）寫在 [AGENTS.md](../../AGENTS.md)〈測試與驗證〉；本檔是做法。

## 1. 自動檢查（每次）

```sh
pnpm format          # oxfmt，會改寫 src/ 與 tests/ 的格式
pnpm lint            # oxlint，只報告
pnpm test:unit --run
pnpm type-check
```

動到公開型別、`src/index.ts` 或建置設定時，再跑 `pnpm build`。

`pnpm type-check` 只檢查根 `tsconfig.json`（`src`，`noImplicitAny: false`）與 `tests/e2e/`，**不含 playground 與單元測試**，也**驗不到使用端模板的型別推導**——所以有第 2 節。

## 2. 使用端型別探針（改到公開型別、泛型、slot、事件時）

目的：確認使用者在模板裡寫錯欄位會被擋下，且既有寫法仍通過。

### 2a. 原始碼探針（快）

在 `playground/` 放一個暫時的 `Probe.vue`，故意寫錯欄位：

```vue
<template>
  <DataTable :headers="headers" :items="users" item-key="id" @select-row="(u) => u.err0">
    <template #item-name="row">{{ row.err1 }}</template>
  </DataTable>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import DataTable, { type Header } from '../src/index'
interface User { id: number; name: string }
const headers: Header[] = [{ text: 'Name', value: 'name' }]
const users = ref<User[]>([])
const table = ref<InstanceType<typeof DataTable>>() // 既有寫法必須通過
</script>
```

```sh
node_modules/.bin/vue-tsc -p tsconfig.app.json --noEmit
```

預期：**只有**故意寫錯的那幾行報錯（例如 `Property 'err1' does not exist on type 'User'`）。驗完刪除 `Probe.vue`。

`tsconfig.app.json` 是 strict，目前 `src/core/DataTable.vue` 有 3 個既有的 TS7053（見 [todo.md](../todo.md)），忽略即可。

### 2b. 打包後探針（發布前必做）

原始碼探針驗不到 `dist` 的宣告檔（3.2.0 就是在這裡抓到 `internal.d.ts` 沒被輸出）。

1. `pnpm build`，然後 `npm pack --pack-destination <暫存資料夾>/pack`。
2. **在 repo 外**建立使用端資料夾。不能放在 repo 內：套件 self-reference 會讓 `@tiaohsun/vue-datatable` 解析到 repo 自己的 `dist`。
3. 把 tarball 解到 `<使用端>/node_modules/@tiaohsun/vue-datatable`（`tar -xzf … --strip-components=1`），並把 `node_modules/vue` 連結到本 repo 的 `node_modules/vue`（macOS 用 `ln -s`，Windows 用 junction；不需連網安裝）。
4. `tsconfig.json` 設 `strict: true`、`skipLibCheck: false`、`moduleResolution: "bundler"`，放：
   - `main.ts`：`app.component('DataTable', DataTable)`、`app.use(DataTable)`、`InstanceType<typeof DataTable>`、各個匯出型別的使用。
   - `Probe.vue`：同 2a，但 import 自 `'@tiaohsun/vue-datatable'`。
5. 用本 repo 的 vue-tsc 檢查：`node <repo>/node_modules/vue-tsc/bin/vue-tsc.js -p tsconfig.json`。

預期：只有故意寫錯的行報錯，**套件本身的 `.d.ts` 零錯誤**。

## 3. 執行期檢查

### 3a. 打包產物冒煙測試

暫時在 `tests/units/` 放一個測試，直接 import `../../dist/index.js` 掛載並操作（排序、勾選、slot props），跑完刪除。用來確認 build 後的 props 宣告與行為和原始碼一致。

### 3b. props 的執行期型別

改到 `DataTableProps` 後，到 playground 的瀏覽器 console 檢查 SFC 編譯器解析出的執行期型別：

```js
let inst = document.querySelector('.vdt-table-wrapper').__vueParentComponent
while (inst && inst.type.__name !== 'DataTable') inst = inst.parent
Object.fromEntries(Object.entries(inst.type.props).map(([k, v]) => [k, v.type]))
```

函式型 prop（`disabledRows`、`*ClassName`）必須包含 `Function`。若是 `null`，函式預設值會被當成工廠呼叫（3.2.0 開發中 `disabledRows` 因此變成 `false`）。

## 4. playground 實機（改到 UI、CSS、瀏覽器行為時）

`pnpm dev`（Claude Code：`.claude/launch.json` 的 `playground`）。jsdom 不排版、不算 `color-mix()`、沒有真實的 `ResizeObserver`，以下只有真實瀏覽器驗得到：

- [ ] 淺色 / 深色（`mode` 切換）、主色切換（色名與 hex）
- [ ] 選取：單列、全選、取消全選、半選狀態；有 `disabledRows` 與沒有時都要試
- [ ] 排序後 slot 內有狀態的元件（「備註」輸入框）跟著原本的列移動
- [ ] 固定欄（左、右）與陰影、橫向捲動、`scroll-region-label` 的 Tab 聚焦與方向鍵
- [ ] sticky header、放在固定高度 flex 版面中的捲動
- [ ] 手機寬度（< 640px）的頁尾
- [ ] 改到尺寸或版面時：在沒有 CSS reset 的 `/playground/bare.html` 再看一次（主 playground 有 Tailwind preflight，看不出對 reset 的依賴；3.2.1 的頁尾超出就是這樣漏掉的）
- [ ] console 沒有錯誤（注意分辨「from an earlier page load」的舊紀錄）

## 5. Code review

多 session 計畫的實作 session 結束前，用 `mattpocock-skills:code-review` 做 Standards／Spec 兩軸審查，分級方式見 [AGENTS.md](../../AGENTS.md)〈大型工作的多 session 流程〉。
