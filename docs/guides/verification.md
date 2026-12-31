# 驗證手冊

改完程式後怎麼證明它是對的。規則（什麼時候必須做哪一項）寫在 [AGENTS.md](../../AGENTS.md)〈測試與驗證〉；本檔是做法。

## 1. 自動檢查（每次）

```sh
pnpm format          # oxfmt，會改寫 src、tests、scripts、playground 與設定檔的格式
pnpm lint            # oxlint，只報告
pnpm test:unit --run
pnpm type-check
```

動到公開型別、`src/index.ts` 或建置設定時，再跑 `pnpm build`。

`pnpm type-check` 檢查 `src`、`playground`、`tests/` 與 vite、vitest 設定檔，包含第 2a 節的使用端型別測試。

## 2. 使用端型別探針（改到公開型別、泛型、slot、事件時）

目的：確認使用者在模板裡寫錯欄位會被擋下，且既有寫法仍通過。

### 2a. 固定的型別測試

`tests/types/` 由 `pnpm type-check` 檢查，不執行：

- `Consumer.vue`：模板裡的列型別推導（函式 prop、事件 payload、slot props）。
- `install.ts`：`app.component`、`app.use`、全域預設值與匯出型別。
- `exactOptional.ts`：使用端開啟 `exactOptionalPropertyTypes` 時的事件與 slot 型別，另由 `tsconfig.exact.json` 檢查。

**`DataTableProps` 的選填欄位不要寫 `| undefined`**：SFC 編譯器認不得 `undefined`，除了布林與函式，執行期型別會變成 `null`，開發時就不再提示型別錯誤的值。

新增或修改公開型別時，補上正確寫法，以及寫錯時必須報錯的寫法（前一行加 `@vue-expect-error` 或 `@ts-expect-error`）。推導失效變成 `any` 時，不再報錯的 expect-error 會讓檢查失敗。

### 2b. 打包後探針（發布前必做）

第 2a 節驗不到 `dist` 的宣告檔（3.2.0 就是在這裡抓到 `internal.d.ts` 沒被輸出）。

1. `pnpm build`，然後 `npm pack --pack-destination <暫存資料夾>/pack`。
2. **在 repo 外**建立使用端資料夾。不能放在 repo 內：套件 self-reference 會讓 `@tiaohsun/vue-datatable` 解析到 repo 自己的 `dist`。
3. 把 tarball 解到 `<使用端>/node_modules/@tiaohsun/vue-datatable`（`tar -xzf … --strip-components=1`），並把 `node_modules/vue` 連結到本 repo 的 `node_modules/vue`（macOS 用 `ln -s`，Windows 用 junction；不需連網安裝）。
4. `tsconfig.json` 設 `strict: true`、`skipLibCheck: false`、`moduleResolution: "bundler"`，放：
   - `main.ts`：`app.component('DataTable', DataTable)`、`app.use(DataTable)`、`InstanceType<typeof DataTable>`、各個匯出型別的使用。
   - `Probe.vue`：取自 `tests/types/Consumer.vue`，但 import 自 `'@tiaohsun/vue-datatable'`。
5. 用本 repo 的 vue-tsc 檢查：`node <repo>/node_modules/vue-tsc/bin/vue-tsc.js -p tsconfig.json`。

預期：只有故意寫錯的行報錯，**套件本身的 `.d.ts` 零錯誤**。

**最低版本另外測一次**，在暫存資料夾安裝以下組合，不要連結本 repo 的 `node_modules`：

| TypeScript | vue-tsc | Vue |
| --- | --- | --- |
| 5.4.5 | 2.2.12 | `peerDependencies` 的最低版本 |

TypeScript 5.4.5 不能搭配 vue-tsc 3.4.5：沒有使用本套件的元件也會出現 `isTypeAssertionExpression is not defined`，不代表套件有問題。

### 2c. 用其他 Vue 版本執行單元測試

調整最低版本，或確認某個版本是否受影響時使用。每個版本各複製一份 repo（不含 `node_modules`）到暫存資料夾，在 `pnpm-workspace.yaml` 以 `overrides` 指定 `vue` 後安裝並執行測試；共用同一份測試快取會得到錯誤的結果。

3.5.35 以前的版本，`body` 與 `footer-content` slot 的兩項測試會失敗，因為 Vue 會多傳一個 `key`，不影響使用。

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
