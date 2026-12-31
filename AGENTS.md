# @tiaohsun/vue-datatable 開發指南

> 本套件 coding agent 指南的**單一事實來源**，Claude Code 與 Codex 共用。`CLAUDE.md` 只有一行 `@AGENTS.md` 引用本檔：**要改指南就直接改 `AGENTS.md`**，不要在 `CLAUDE.md` 加內容。
>
> 本 repo 是套件的唯一原始碼來源，宿主專案一律透過 npm 安裝使用。**請以「獨立、通用套件」的心態維護**：不得帶入任何宿主專案的業務或情境假設。

## 定位（初衷，改任何東西前先回到這裡）

**把一份列資料呈現成清單的 Vue 3 元件，並管理瀏覽它所需的狀態：排序、分頁、篩選、選取、展開。** 自包含，附固定欄、深淺模式與 i18n。fork 自 [vue3-easy-data-table](https://github.com/HC200ok/vue3-easy-data-table)（MIT），v3 起出貨預編譯 CSS，**使用端不需要安裝 Tailwind**。

核心原則（優先序）：

1. **向後相容優先**：新功能一律 opt-in（新 prop 預設值 = 舊行為），破壞性變更集中到下一個 major 並附 migration 說明（見 `docs/ROADMAP.md` 的分級）。
2. **零基礎設施依賴**：唯一 peerDependency 是 `vue`；不假設宿主的 CSS 框架、後端或資料來源。server-side 模式只透過 `serverOptions` + 事件把分頁／排序狀態交給宿主，抓資料是宿主的事。
3. **不改動使用者的資料**：列識別走 `itemKey`，UI 狀態不寫回使用者的 item 物件（見「列識別」）。

### 功能範圍（使用者定案，2026-12-29）

**不負責**：抓資料、編輯資料、匯出、試算表式操作（儲存格導覽、合併、樞紐）、版面編排（拖曳欄位、調寬）。

新功能要**五項都符合**才加入，缺一項就不加：

1. **屬於定義**：和呈現清單或瀏覽狀態有關。
2. **使用端做不好**：用 slot、CSS，或先處理 `headers`、`items` 幾行就能做到的，寫成範例，不加 API。判斷前先實際試過，不要只讀程式碼推測。
3. **需求通用**：至少兩種獨立來源支持，例如原套件的 issue、多數同類套件、不同專案。只有一個專案需要不算。
4. **符合核心原則**：不增加相依、不改使用者資料、預設不影響既有行為。
5. **成本合理**：client／server 模式、固定欄與展開列都能正常搭配，而且能測試。

提議新功能時逐項寫出依據，由使用者決定。已評估過的功能與不採納的理由見 [docs/decisions/package-scope.md](docs/decisions/package-scope.md)；沒有新證據就不重新提議。

## 依賴邊界（鐵律）

- `vue`（`^3.5.11`）是唯一 **peerDependency**；不新增 runtime dependencies。Tailwind 只是**開發／建置**工具（devDependencies），不得變回 peerDependency。
- **出貨 CSS 不可引用使用者 Tailwind theme 的變數**（`--spacing`、`--text-*`、`--color-*` 等）：只能用字面值或本套件的 `--vdt-*` / `--color-vdt-*` / `--tia-*` token。否則使用者沒裝 Tailwind 時樣式靜默失效。
- 模板只用 `.vdt-*` 語義 class，**不要撒 Tailwind utility**——那正是 v3 重構清掉的「CSS 混血」問題（見 `docs/plans/v3-refactor.md` 的 [D2a]）。現存例外是 `components.css` 的三個橋接 class（`bg-vdt-surface` / `bg-vdt-surface-secondary` / `hover:bg-vdt-interactive-hover`，交替列與列 hover），由本套件 CSS 自行定義，不依賴使用者的 Tailwind。表頭的 `group` class 只留給使用端在表頭 slot 裡使用，本套件的 CSS 不可以用 `.group` 選取：頁面的外層也可能有這個 class。
- Icons 是 `src/components/icons/` 內自繪 SVG 元件，**不混用第三方 icon set**。

## 目錄結構

```
src/
  index.ts          公開入口（default export DataTable + install + 型別），並 import styles/theme.css
  core/             DataTable.vue（薄協調層：組合 composables、轉發 slot、defineExpose）
  components/
    table/          TableHeader / TableHeaderCell / TableBodyRow / TableBodyCell / TableExpandRow / TableFooter /
                    PaginationInfo / RowsPerPageSelector
    buttons/        ButtonsPagination、PaginationArrows
    selections/     BaseCheckbox、SingleSelectCheckBox、MultipleSelectCheckBox
    loadings/       Loading
    icons/          自繪 SVG 元件 + index.ts
    SlotOutlet.ts   呼叫使用端的 slot，把列原樣交出去
  composables/      useHeaders / useTotalItems / usePageItems / usePagination / useRows / useServerOptions /
                    useExpandableRow / useFixedColumn / useHorizontalScroll / useClickRow / useTheme / useDefaults /
                    useClientSort / useIsBound / useLoadingOverlay / useSelection / useStableRows /
                    useConfigurationIssues（設定錯誤提示）
  utils/            filter.ts（createFilter）、itemKey.ts、itemValue.ts、sentValue.ts（分辨 v-model 存回與使用端改值）、
                    compareValues.ts（預設排序的比較規則）、pagination.ts（頁碼與筆數是否有效）、serverSort.ts（`serverOptions` 裡有效的排序）、toText.ts（轉成文字，失敗時不拋錯）、fixedSide.ts（固定欄在哪一側）、tailwind4-color.ts（色名對照表）、
                    removedApi.ts（v4 移除的名稱與替代寫法）
  i18n/             index.ts（en / en-US / zh-TW / zh-CN / ja-JP / ko-KR 語系包）
  types/            public.ts（對外型別）、slot.ts（DataTableSlots）、events.ts（DataTableEmits）、internal.ts（內部型別；必須是 .ts 才會輸出到 dist）
  styles/           theme.css（token + 深淺模式）、components.css（.vdt-* 元件樣式）
  keys.ts           provide/inject key
tests/units/        vitest 單元測試（jsdom），目錄對應 src/（core、composables、utils）；不進 build、不隨 npm 發布
tests/types/        使用端型別測試（@vue-expect-error），只由 pnpm type-check 檢查，不執行
tests/e2e/          Playwright 測試，只測 jsdom 測不到的瀏覽器行為；一律從 fixtures.ts 匯入 test（頁面有錯誤、Vue 警告或本套件的提示即失敗）
scripts/            建置用腳本：check-dist.mjs 在打包前檢查 dist 是否缺檔、型別檔的 import 能否解析（prepack）；
                    fix-dts.mjs 替型別檔的相對匯入補副檔名、處理 CSS 的型別宣告（build:types）；不隨 npm 發布
playground/         本地實機測試頁（pnpm dev，由根目錄 index.html 載入），使用 Tailwind 排版控制列；不進 build、不隨 npm 發布。
                    bare.html 是 e2e 的情境頁，沒有 Tailwind 與 CSS reset，對應只 import 套件樣式的使用端
docs/               分類與索引見 docs/README.md
  api/              使用者 API 文件（README 連結進來，隨 npm 出貨）；reference.md 是完整 API 參考
  plans/            計畫書（索引 plans/README.md）；decisions/ 跨計畫決策；guides/ 操作手冊
  ROADMAP.md        還沒排程的增強與功能構想；todo.md 待辦缺陷
```

## 公開 API（`src/index.ts`）

- default export `DataTable`（附 `DataTable.install`）、具名 `install`（`app.component('DataTable', …)`，並接受 `{ defaults }` 全域預設值）。
- `DataTable` 是**泛型元件**（3.2.0，`generic="T extends Item = Item"`），列型別由 `items` 推導。預設匯出的型別 = 泛型簽章 ∩ `ComponentOptions` ∩ `abstract new () => …`：後兩者是相容層，讓 `app.component(...)` 與 `InstanceType<typeof DataTable>` 照舊可用。**不要改成一般 `new` 建構子或 `DefineComponent`**：vue-tsc 會改走建構子路徑，模板裡的 `T` 推導就消失（理由見 `src/index.ts` 註解）。
- 具名匯出：`createFilter`、`locales`。
- 型別：`DataTableProps<T>`、`DataTableDefaults`、`DataTablePluginOptions`、`DataTableInstance`、`ConfigurationIssue`、`ConfigurationIssueCode`、`DataTableSlots<T>`、`DataTableSlotFunctions<T>`、`DataTableEmits<T>`、`FooterSlotProps<T>`（6 個頁尾 slot 共用）、`TailwindColor`、`DataTableLocale`、`LocaleName`、`Item`、`Header<T>`、`ServerOptions`、`SortType`、`FilterOption` 家族、各種 `*ClassNameFunction` / `BodyRowDisabledFunction<T>`、`PaginationInfo`、`ClickRowArgument<T>`。
- 樣式走 subpath：`@tiaohsun/vue-datatable/style.css`（`dist/vue-datatable.css`）。
- `.vdt-*` class 名稱與 `--color-vdt-*` / `--vdt-*` 變數名稱**也是公開 API**（README 宣傳為覆寫 hook）：改名或移除等同破壞性變更；新增 `--vdt-*` 變數時一併寫進 `docs/api/`。

**新增對外型別時記得在 `src/index.ts` 匯出**；新增 prop / slot / 事件時同步更新 `types/public.ts`、`types/slot.ts`、`types/events.ts`、README（中英兩份）與 `docs/api/`，**尤其是 `docs/api/reference.md`**。

### 文件是給 Agent 讀的（3.2.0 起的設計目標）

- 使用端的 coding agent 只讀得到 `node_modules` 裡的 README、`docs/api/` 與 `dist/**/*.d.ts`。`docs/api/reference.md` 必須**完整且自給自足**：每個 prop 的型別與預設值、事件、slot、實例成員、常見錯誤；不連到外部站。
- 公開型別的 JSDoc 用**英文**，prop 寫 `@default`；文件與型別要和**執行時行為**一致（3.2.0 修過 `pagination-info`、`body` slot「文件寫的欄位執行時沒有」的問題）。寫文件時對照原始碼核實，不要照舊文件抄。
- **props 介面裡帶 `T` 的函式型別要直接寫函式字面型別**（`(item: T) => boolean`），不要用泛型別名（`BodyRowDisabledFunction<T>`）：SFC 編譯器解析不到時執行期型別變成 `null`，函式預設值（如 `() => false`）會被當成工廠呼叫，prop 變成 `false`。3.2.0 開發中踩過：jsdom 測試有傳 prop 所以沒抓到，playground 實機才發現。改 props 型別後依 [docs/guides/verification.md](docs/guides/verification.md) 第 3b 節檢查執行期型別。
- 列型別 `T` 要一路串到 slot props 與事件 payload；內部 composable 仍以 `Item` 運作，只在 `DataTable.vue` 邊界轉型（`slotPageItems`、`emits`、`disabledRows`）。
- `Header.sort` 必須維持方法形式 `sort?(a: T, b: T): number`，`headers` 必須是 `Header<NoInfer<T>>[]`：改成函式屬性時 `Header<User>[]` 不能傳給參數是 `Header[]` 的函式；少了 `NoInfer`，列型別會被 `headers` 的標註帶偏。見 [docs/plans/v4-api.md](docs/plans/v4-api.md) 的 [D26]。
- slot 型別：`DataTableSlots<T>` 是「名稱 → props」對照（公開、可用來標註）；`defineSlots` 要用 `DataTableSlotFunctions<T>`（函式簽章），否則使用端模板的 slot props 會是 `any`。

## 核心設計要點

### 元件分層

`DataTable.vue` 只做協調：props → `toRefs` → 各 composable（**一律傳 options 物件**，不用長位置參數）→ 子元件。邏輯放 composable，UI 放 `components/`。純計算抽成可單獨測試的純函式（例如 `getHorizontalScrollState`、`getItemKey`）。

### 全域預設值（`composables/useDefaults.ts`，3.3.0）

- `app.use(DataTable, { defaults })`，優先序：元件的 prop ＞ 全域 ＞ 內建；只有 `mode` 在全域之前先看外層表格。設計見 [docs/plans/v4-api.md](docs/plans/v4-api.md) 的 [D1]、[D9]。
- 可設定的 prop 是**明確清單**（`DataTableDefaults`），新增 prop 不自動開放；資料、選取、server 相關的不開放。
- 清單內的 prop：內建預設值寫在 `useDefaults`；`DataTable.vue` 的 `withDefaults` 必須是 `undefined`（布林不寫會變成 `false`，全域設定就失效）；一律讀 `settings.<prop>.value`，**不要讀 `props`**。

### 設定錯誤提示（`composables/useConfigurationIssues.ts`，4.0）

- 實例方法 `getConfigurationIssues()`，開發時另以 `console.warn` 顯示。設計見 [docs/plans/v4-api.md](docs/plans/v4-api.md) 的 [D22]。
- **只在確定寫錯時提示**，誤報會讓使用端的測試變紅。新增或調整時，先列出容易誤報的正常寫法並寫成測試；種類由使用者決定。
- `code` 是公開 API，不改名；`message` 可以改。
- 移除 prop、事件或 slot 時，`utils/removedApi.ts`、遷移對照表與 CHANGELOG 三處一起改。

### 主題與顏色 token（`styles/theme.css`、`composables/useTheme.ts`）

- **單一主色模型**：唯一輸入是 `--color-vdt-primary`；`-hover` / `-strong` / `-subtle` / `-border` / `-ring` 由 `color-mix()` 衍生。不再有 50–950 色階，**不要加回顏色轉換程式**。
- `theme` prop：內建色名查 `utils/tailwind4-color.ts` 的 `tailwindBaseColors`（色名的單一事實來源，`TailwindColor` 由其鍵衍生），其餘任何 CSS 顏色原樣採用、不吸附色階。只有指定 `theme` 時才以 inline style 寫 `--color-vdt-primary`。
- **衍生色必須宣告在 `.vdt-table-wrapper`，不能放 `:root`**：`var()` 在 `:root` 就代換完成，子層只繼承結果，per-instance 的 inline 主色驅動不了衍生色（3.0.2 修過的 bug）。
- 三層 token：`--tia-*`（`@tiaohsun/vue-*` 家族共用基元，姊妹套件如 vue-datepicker 共用）→ `--vdt-*` / `--color-vdt-*`（本元件，引用 `--tia-*` 並帶字面 fallback，單獨安裝也能運作）。新增尺寸／顏色時沿用這個模式，**不要寫死顏色**。
- 深淺模式：`mode` prop 寫 `data-vdt-mode`；也認頁面全域 `.dark` 與家族屬性 `[data-tia-mode]`；未指定時是淺色，`'auto'` 才跟隨 `prefers-color-scheme`（純 CSS，不用 JS）。slot 裡的表格沒有指定時沿用外層表格的 `mode`（以 provide 傳遞，`Teleport` 出去的也適用）。**新增中性語義色時，`light`/`dark` 原始值、預設套用、`.dark`/`[data-vdt-mode="dark"]`、`[data-vdt-mode="light"]`、`@media (prefers-color-scheme: dark)` 五處都要補。** `--vdt-dark-weight`（捲軸與 `-strong` 用，淺色 0%、深色 100%）與 `--vdt-color-scheme` 也在這幾處設定；需要「深色時不同」的樣式沿用它，不要另外列出深色的選擇器，否則巢狀表格與外層深淺不同時會套錯。
- `theme` 是否合法由 `isValidTheme` 判斷，沒有 `CSS.supports` 時（SSR）視為合法；提示由 `useConfigurationIssues` 輸出。給使用端看的開發警告**不要用 `import.meta.env.DEV`**：建置本套件時就會被移除。

### 列識別（`utils/itemKey.ts`）

- `getItemKey` 優先序：`itemKey` 欄位 → `item.key` → 內容 key（不快取：使用端可能就地修改列）。選取以 key 的 `Set` 管理。
- 展開狀態：有 key 的列（`getExplicitKey`）記在 `expandedKeys`，以文字比對；沒有 key 的列另外記位置（client 模式是跨頁的位置，server 模式是頁內的位置），不進 `expandedKeys`，也不用內容 key，否則內容相同的兩列會一起展開。見 [docs/plans/v4-api.md](docs/plans/v4-api.md) 的 [D13]、[D25]。
- **禁止用 `JSON.stringify` 做身分比對、禁止在使用者的 item 上新增、修改或刪除欄位**。
- slot、事件與函式 prop 一律交出使用端傳入的同一個物件，不多帶欄位；勾選狀態與序號以 prop 傳給子元件。例外是 `clickRow`、`contextmenuRow` 與序號欄的 slot，它們是附上額外欄位的複本。見 [docs/plans/v4-api.md](docs/plans/v4-api.md) 的 [D14]。

### 樣式（`styles/components.css`）

- `.vdt-*` 承載預設外觀，使用者可不加 `!important` 直接覆寫；所以選擇器權重保持低（單一 class 為主）。
- **替既有元素新增樣式屬性時，放進 `components.css` 的 `@layer base` 並用 `:where()`**：Tailwind 4 的 utility 在 layer 裡，會輸給不在 layer 的樣式，使用端以 `*ClassName` 指定的 class 會因此失效（3.3 開發中踩過）。
- 固定欄的 `.fixed-column` 用 `background-color: inherit`，放在 `@layer base` 且零權重，讓使用端可以用 `bodyItemClassName` 改底色；不要加回 `!important` 或行內樣式。列一定要有明確底色（關閉 `alternating` 時也是 `bg-vdt-surface`），否則橫向捲動時會透出底下內容（3.0.3 修過的 bug）。
- 沒有 `vdt-` 開頭的 class（`fixed-column`、`fixed-left-shadow`、`fixed-right-shadow`）在 CSS 裡一律限定於 `.vdt-table-wrapper` 內，避免影響使用端頁面上的同名 class。
- 頁尾有兩種版面：螢幕不足 640px（`@media`）或表格不足 560px（`@container`）時用簡化頁尾。改頁尾內容時兩者都要確認。
- 只靠底色或陰影表達的狀態，要在檔案最後的 `forced-colors` 區塊補上；新增動畫時補進 `prefers-reduced-motion` 區塊。
- `.vdt-table-wrapper` 是直向 flex：未限制高度時排版與 block 相同；宿主給 `min-h-0 flex-1` 時容器吃掉剩餘高度並自行捲動。改版面時兩種情境都要確認。

### 水平溢出與固定欄陰影（`composables/useHorizontalScroll.ts`）

- `ResizeObserver` **同時**觀察容器與 `<table>`（表格內容變寬時容器尺寸不一定會變），加上 items / headers / 分頁變動後的 `nextTick` 重量；不用 MutationObserver。SSR 不量測，沒有 `ResizeObserver` 時退回 `window` resize。
- 左右陰影分開計算：左 `scrollLeft > 0`、右 `scrollLeft + clientWidth < scrollWidth - 1`（1px 容許誤差）。`.show-shadow` / `.vdt-table-container--shadow` 保留「已離開最左側」的舊語義，別改。
- `scrollRegionLabel` 只在**真的溢出**時才加 `tabindex="0"` / `role="region"`，避免多一個沒用的 Tab 停留點；方向鍵捲動交給瀏覽器原生，**元件不攔截按鍵**。
- `hasHorizontalOverflow` 經 `defineExpose` 公開並 emit `update:hasHorizontalOverflow`；沒有對應 prop，文件不要寫成 `v-model`。
- `useTemplateRef` 的變數不要與模板的 `ref` 同名（`inputRef = useTemplateRef('input')`）：Vue 3.5.18 以前的開發模式會出現唯讀警告，測試用的最新版看不到。
- 需要穩定 id 時用 Vue 3.5 的 `useId()`（SSR 與 hydration 一致），不要自己產生亂數 id。

### i18n（`i18n/index.ts`）

- 內建 `en`（預設）/ `en-US` / `zh-TW` / `zh-CN` / `ja-JP` / `ko-KR`；`en-US` 與 `en` 是同一個物件。解析優先序：`localeOverrides` ＞ 全域預設值的 `localeOverrides` ＞ 內建語系包 ＞ `en`。
- **新增 UI 文字時：`DataTableLocale` 加 key，每個內建語系都要補**；為了不破壞「自建完整語系物件」的使用者，新 key 設為**選填**；`useDefaults` 的 `localeMessages` 會補齊缺少的 key，使用處直接讀 `messages` 即可。文件 `docs/api/i18n.md` 的表格一併更新。

### Slots 與事件

- 表頭、表身與展開內容的 slot 以 `tableSlots` prop 往下傳，由 `components/SlotOutlet.ts` 直接呼叫；頁尾的 slot 由 `footerSlotNames` 過濾後轉發。**不要用 `<slot v-bind="item">` 交出使用端的列**：Vue 會改寫 `class`、`style`，並多帶 `ref_for`。新增 slot 要同步 `DataTableSlots` 型別與 `docs/api/slot.md`。判斷 slot 是否存在用 `hasSlot()`：`slots` 不是響應式的，在 `computed` 直接讀會停在第一次的結果。
- server-side 模式（`serverOptions` 非 null）：元件不自行排序／分頁，改 emit `update:serverOptions`，`loading` 由 true 轉 false 時才同步頁碼。改分頁或排序邏輯時，client 與 server 兩種模式都要測。

### 無障礙

可排序表頭有 `aria-sort` 並支援 Enter / Space；展開鈕有 `aria-expanded`；頁碼是 `role="button"` 的 `<div>`（不用 `<button>`，理由見 `ButtonsPagination.vue`），目前頁有 `aria-current="page"`；全選有 `indeterminate`；`aria-label` 一律走語系包，不寫死。新增互動元素時，動作要能用鍵盤觸發（不要只綁 `@mousedown`）。

## 建置與發布

- 套件管理器用 **pnpm**（`pnpm-lock.yaml`）。
- `vue` 同時列在 devDependencies（開發與測試跟著最新 3.5.x）與 peerDependencies（`^3.5.11`，對使用端的承諾）；升級 devDependencies 時一併更新。最低版本由單元測試決定（更早的 3.5.x 有響應式缺陷，見 [docs/plans/v4-api.md](docs/plans/v4-api.md) 的 [D33]），要調整時以該版本執行 `pnpm test:unit --run`。
- **TypeScript 維持 6.x**：TS 7 原生版不提供 vue-tsc 需要的 JS API。升級前先確認 vue-tsc 支援。
- scripts：
  - `pnpm dev`：playground（Claude Code 用 `.claude/launch.json` 的 `playground` 預覽）。
  - `pnpm test:unit`：vitest + jsdom（預設 watch；agent 執行請用 `pnpm test:unit --run`）。
  - `pnpm test:e2e`：Playwright，自動在專用埠 3218 啟動 playground。沒有安裝 Playwright 瀏覽器時，用本機 Chrome：`PW_CHANNEL=chrome pnpm test:e2e --project=chromium --project=mobile-chrome`。
  - `pnpm type-check`：`vue-tsc --build`，涵蓋 `src`、`playground`、`tests/` 與 vite、vitest 設定檔（**SFC 型別要用 `vue-tsc`**，純 `tsc` 不檢 SFC）。
  - `pnpm lint`：`oxlint .`（設定 `.oxlintrc.json`，只報告、不改檔）。`pnpm format`：`oxfmt`，涵蓋 `src`、`tests`、`scripts`、`playground` 與根目錄設定檔（`pnpm format:check` 只檢查，CI 使用；設定 `.oxfmtrc.json`：Tab 縮排、無分號、單引號、寬 150、排序 import；與姊妹套件 `@tiaohsun/vue-rich-text-editor` 相同）。**不使用 ESLint 與 Prettier**；既有的 `eslint-disable` 註解 oxlint 也認得，保留作為「刻意如此」的說明。
  - `pnpm build`：`vite build`（lib 模式，ES + UMD，CSS 不拆分、固定輸出 `vue-datatable.css`）+ `build:types`（`vue-tsc -p tsconfig.build.json` 產生逐檔 `.d.ts`）。UMD 有兩份內容相同的檔案：`index.umd.cjs` 給 `require`，`index.umd.js` 給 CDN（jsDelivr 送出的 `.cjs`，瀏覽器會拒絕執行）。
- `src/` 只放會發布的內容，且一律用相對路徑匯入（`@/` 會原樣留在 `.d.ts`，使用端無法解析；`scripts/check-dist.mjs` 會檢查）。
- `package.json` 的 `files` 含 `dist`、`docs/api` 與 `CHANGELOG.md`：其餘 `docs/`、`playground/`、測試不隨 npm 發布。README 的相對連結（`docs/...`、`CHANGELOG.md`）在 npm 網站會自動改寫成 GitHub 連結，在 `node_modules` 內也能對到出貨的檔案，維持相對連結即可；沒有出貨的檔案（例如 `docs/ROADMAP.md`）要寫完整的 GitHub 網址。發布前更新 `version` 與 `CHANGELOG.md`（格式：`## [x.y.z] - YYYY-MM-DD`，分 Breaking Changes / Features / Bug Fixes，寫清楚原因與相容性影響），`prepublishOnly` 會自動 build。發布步驟與檢查清單見 [docs/guides/release.md](docs/guides/release.md)；**`npm publish`、tag 與 push 都要使用者明確同意**。
- README 有中英兩份（`README.md` / `README.zh-TW.md`），**改一份就同步另一份**。

## 測試與驗證

各種驗證的做法（型別探針、打包後探針、執行期 props 檢查、playground 清單）見 [docs/guides/verification.md](docs/guides/verification.md)；本節規定什麼時候必須做。

- 每次改完至少跑 `pnpm format`、`pnpm lint`、`pnpm test:unit --run`、`pnpm type-check`。
- 改到公開型別、`src/index.ts` 或建置設定：再跑 `pnpm build` 確認 `dist/` 輸出。
- 改到公開型別或泛型：在 `tests/types/` 補上使用端寫法（驗證手冊第 2 節），slot props／事件 payload 寫錯欄位必須報錯、`app.component(...)` 與 `InstanceType<typeof DataTable>` 必須通過，由 `pnpm type-check` 檢查。發布前另做打包後探針（第 2b 節）。
- 改到 UI、CSS 或瀏覽器行為：跑 `pnpm test:e2e`，並在 playground 實機確認（深淺模式、主色切換、固定欄、橫向捲動、sticky header、手機寬度）。jsdom 不排版、不算 `color-mix()`、沒有真實的 `ResizeObserver`，這類行為只有真實瀏覽器驗得到。
- **行為有改動就要有測試**：
  - 修 bug 先寫重現的測試。
  - 寫完後故意改壞實作一次，確認測試真的會失敗。
  - 能用 vitest 測的不要寫成 e2e。
- 測試集中在 `tests/`，不放進 `src/`（位置與姊妹套件 `@tiaohsun/vue-datepicker` 相同）：

  | 位置 | 放什麼 |
  | --- | --- |
  | `tests/units/<對應 src 的目錄>/` | 邏輯與元件行為（vitest + jsdom），以 `@/` 匯入 `src` |
  | `tests/units/core/DataTable.<主題>.test.ts` | 掛載整個 `DataTable` 才測得到的行為 |
  | `tests/types/` | 使用端的型別推導：正確寫法必須通過，寫錯的以 `@vue-expect-error`／`@ts-expect-error` 標記 |
  | `tests/e2e/` | jsdom 測不到的版面、CSS、真實點擊順序與觸控（Playwright）。`test`、`expect` 從 `./fixtures` 匯入；手機尺寸的放 `mobile.spec.ts`；情境頁是 `playground/Bare.vue` |

- `tests/e2e/a11y.spec.ts` 以 axe 檢查無障礙。新增情境到 `playground/Bare.vue` 時，有新的互動元素就把它的 `data-testid` 加進檢查清單。
- e2e 遇到未捕捉的例外、`console.error`、Vue 警告或本套件的設定錯誤提示（`[vue-datatable]`）就會失敗。修正原因，不要過濾訊息。
- 已確認但還沒修的缺陷，測試照正確的預期行為寫，以 `test.fail`（vitest 為 `it.fails`）標記並註明 `docs/todo.md`，不要用 `skip`。修好後測試會變紅，提醒移除標記。
- CI（`.github/workflows/ci.yml`）在 push 到 `main` 與 PR 時執行格式、lint、單元測試、build、打包檢查，以及三種瀏覽器與手機尺寸的 e2e。CI 的 `PNPM_VERSION` 要與本機開發使用的 pnpm 版本一致。

## Git 與分支

- `main` 是**已發布或可發布**的狀態；npm 發布從 `main` 進行並打 tag `vX.Y.Z`（見 [docs/guides/release.md](docs/guides/release.md)）。
  - 例外：正式版之前的 beta 從該版本的 `feature/<主題>` 分支發布，npm 一律用 `--tag beta`，並打 tag `vX.Y.Z-beta.N`。
- 功能與重構在 `feature/<主題>`（從 `main` 開出）進行，**計畫書與程式碼放在同一個分支**，完成並驗證後合併回 `main`。小型文件修改可直接 commit 到 `main`。
- commit、合併、push 都要使用者明確要求或同意。

## 待辦與文件（docs/）

### 待辦事項（docs/todo.md）與功能構想（docs/ROADMAP.md）

- 發現需要修改、但**不適合在當下 session 處理**的項目（超出範圍、需另行決策、風險較高），例如建議改善、文件錯誤、潛在缺陷，一律寫入 [docs/todo.md](docs/todo.md)，不要順手修改，並在回覆中告知使用者已記錄。屬於某份「進行中」計畫書範圍的，改記在該計畫書的〈待決事項〉或驗證紀錄；「現行」計畫書的實作缺陷仍記在 todo.md，註明牴觸哪一項 [D#]，並在該計畫書〈待決事項〉留一行連結。
- 每項包含：發現日期與來源 session、問題、位置（檔案與段落）、建議做法；有暫時繞過方式時一併寫上。
- 寫入前先確認沒有重複項目。處理完成的項目從檔案移除，以 git 歷史封存。
- **功能構想與中長期規劃**（還沒決定要做、不是現有功能的缺陷）先對照〈定位〉的五項條件，再記在 [docs/ROADMAP.md](docs/ROADMAP.md)，標註是否破壞性與工作量（S / M / L）；README 對外連結到它，維持原名。決定要做且範圍大的，另寫計畫書並在 ROADMAP 該項連結過去。
- **處理 todo 或修 bug 時，也判斷功能本身是否合理**，不只讓程式碼符合現有行為。以〈定位〉為準：prop、公開方法或功能設計不合理、與其他功能重複、不符合套件的定位，或缺了該有的 API，就提出刪減、合併或新增，交給使用者決定，不自行移除。屬於破壞性變更的提案，寫進 ROADMAP〈下一個 major（v4）候選〉並標「提案，待決定」。

### 文件放置（docs/）

- 依**文件類型**分資料夾，索引與各文件狀態見 [docs/README.md](docs/README.md)，計畫書另有 [docs/plans/README.md](docs/plans/README.md)；新增、搬移、刪除文件或狀態改變時同步更新索引。
  - `api/`：使用者文件，**隨 npm 出貨，路徑是公開的**（README 與 `reference.md` 連結），英文。改名或搬動要同步所有連結。
  - `plans/`：計畫書，不論實作進度都放這裡、**不搬資料夾**：程式碼註解與文件以「見 docs/plans/<主題>.md 的 [D1]」引用決策，路徑必須固定。狀態只用「未開始／進行中／現行／已取代」，**不用「已完成」「封存」**（定義見 [docs/plans/README.md](docs/plans/README.md)〈狀態的意思〉）。
  - `decisions/`：不屬於單一計畫的決策（專案方向、選型、暫緩）。
  - `guides/`：開發時查的操作手冊（驗證、發布）。
  - `verifications/`：只在多 session 實作期間存在（見下節）。
- 給使用者看的文件：根目錄 `README.md` / `README.zh-TW.md`、`CHANGELOG.md`，以及 `docs/api/`。
- 開發文件的檔名用英文 kebab-case、不加日期，標題與內文用中文。既有的 `ROADMAP.md` 維持原名。
- 被取代或已無參考價值的文件直接刪除，以 git 歷史封存；仍被引用時，把連結改成「見 commit `<hash>` 的 `<路徑>`」。

## 大型工作的多 session 流程

範圍大到一個 session 做不完、或會改變公開 API（props／slot／事件／型別／`.vdt-*` class／CSS 變數）的工作，依下列流程進行。小修與單一 session 可完成的 bug 修正不需要。

1. **規劃 session**：與使用者逐題討論，一次只推進幾個決策；使用者覺得太複雜時，主動提出更簡單的替代方案。定案後依 [docs/plans/README.md](docs/plans/README.md)〈計畫書的結構〉寫成 `docs/plans/<主題>.md`（〈零、已拍板決定〉、設計、待決事項、測試重點、〈實作進度〉與各 session 的範圍和完成條件），並在索引加一列。
   - **grilling 依風險決定**，由規劃 session 提出建議、使用者決定：
     - **建議進行**：公開 API 的破壞性變更或重新設計（發布後不可逆）、影響既有使用者預設行為的改動，或規劃討論中有大量沒寫進文件的默契時。
     - **可以略過**：純內部重構、補測試，或討論已逐題涵蓋主要分支時。略過時在計畫書開頭註明「grilling：略過（日期，理由）」。
     - 進行時另開 session 用 `mattpocock-skills:grilling`：只讀 `AGENTS.md`、計畫書與相關程式碼；〈零〉不重新討論，只追問沒寫到的分支（client／server 模式、跨頁選取、停用列、空資料、SSR、型別相容、自建語系物件等既有使用者情境）。結果寫回計畫書並單獨 commit：定案的進〈零〉、未定案的進〈待決事項〉，各附理由並註明「grilling 補充（日期）」。回到規劃 session 讀該 commit 的 diff，衝突處列給使用者決定後才開實作 session。
2. **實作 session**（使用者另開；補修 session 也一樣，結果追加在同一份驗證紀錄）：
   - 開始時讀 `AGENTS.md` 與計畫書對應章節；**寫程式前先回報**現況、預計修改的檔案與計畫衝突，等使用者確認。
   - 不得自行修改〈零〉；遇到不可行先問使用者。使用者核准的偏離立即寫回〈零〉對應決策，註明「已變更（日期）」與理由；實作細節不寫進〈零〉，只記在驗證紀錄。
   - 範圍外的問題只記到 [docs/todo.md](docs/todo.md)、不順手修改。
   - 在 `feature/<主題>` 分支 commit，程式碼與文件同一分支；不合併、不 push。
   - 依 [docs/guides/verification.md](docs/guides/verification.md) 完成該 session 的完成條件（自動檢查；改到公開型別時做型別探針；改到 UI 時走 playground 清單）。
   - **Code review**：自動檢查與手動驗證通過後、寫驗證紀錄前，用 `mattpocock-skills:code-review` 做 Standards／Spec 兩軸審查，範圍只限這次要交付的變更（起點是上一次審查過的 commit）。逐項分級並寫進驗證紀錄：
     - **必須修正**：違反 `AGENTS.md` 明文規範或 `docs/decisions/`、計畫書〈零〉；Spec 缺漏或實作錯誤；**公開 API 或型別的非預期破壞**（含型別層面：既有寫法型別檢查失敗）；出貨 CSS 依賴使用者的 Tailwind；文件或型別與執行時行為不符；改動使用者的資料；client／server 任一模式行為錯誤；測試宣稱擋得住、實際擋不住。修正後只再審修正的部分。
     - **視成本修正**：code smell、可讀性、重複程式碼。只在本次範圍內、改動小、不必再補測試時才修；否則記為「不阻擋的觀察」。
     - **不處理**：範圍外、純偏好、與既有慣例衝突，或審查誤判。記錄理由即可。
     - 拿不準時列給使用者決定，不要預設修正。
   - 結束時寫 `docs/verifications/{YYYY-MM-DD}-<主題>-s{N}.md`（範圍與 commit、實作結果、與計畫的偏離、自動／手動驗證、Code Review、後續事項），並把〈實作進度〉改為「待驗證」。
3. **回到規劃 session 驗證**：親自重跑測試與探針、用 playground 重走情境，不只看驗證紀錄。讀〈零〉在這次實作期間的 diff，確認每項變更都經使用者核准。結果寫進同一份驗證紀錄的〈規劃 session 複驗〉，分「必須修正」與「不阻擋的觀察」；有必須修正時〈實作進度〉改「待修正」並提供補修用的提示詞，全部通過才改「已驗證」，下一個 session 才開始。對話很長時建議使用者開新的規劃 session，決定與進度都在 repo 的文件裡。
4. **收尾**：全部 session 驗證完成、合併回 `main` 前，把驗證紀錄收斂進計畫書的〈實作紀錄〉，刪除 `docs/verifications/`，計畫書開頭與索引的狀態改為「現行」。要發布時依 [docs/guides/release.md](docs/guides/release.md)。

**計畫完成之後**：計畫書是長期有效的規則，不是做完就結束的工作單，「現行」計畫書的〈零〉就是該範圍目前的規則。

- 修改功能前，先用[計畫書索引](docs/plans/README.md)的「對應程式碼」找到計畫書，讀〈零〉再動手。
- 程式碼與〈零〉不符、或想改變決策時，依 [docs/plans/README.md](docs/plans/README.md)〈調整計畫書〉判斷是缺陷、補充還是推翻，以及由誰決定。**推翻或新增決策一律由使用者決定**：先提出原決定的理由、現在有什麼不同（附證據）、選項與建議、相容性影響，核准後才改〈零〉，註明「已變更（日期）」並保留原決定。
- `docs/decisions/` 的決定用同一套做法調整。

## 修改本套件時的守則

- 加功能前先確認符合〈定位〉的五項條件，再問：會不會改變既有使用者的預設行為？會不會帶入基礎設施依賴或情境假設？是否需要使用者裝 Tailwind 才能運作？任一為「會」就重新設計（例如改成 opt-in prop）。
- 新增 prop／slot／事件 → 型別（含英文 JSDoc 與 `@default`）、`docs/api/reference.md`、README 中英兩份、`docs/api/` 其他頁、`CHANGELOG.md` 一起補。
- 新增 UI 文字 → `DataTableLocale`（選填）+ 每個內建語系 + `docs/api/i18n.md` 一起補。
- 改樣式 → `.vdt-*` class + token，不在模板寫 utility、不寫死顏色、不混第三方 icon。
- 指南只改 `AGENTS.md`；`CLAUDE.md` 維持只有 `@AGENTS.md` 一行。
