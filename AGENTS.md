# @tiaohsun/vue-datatable 開發指南

> 本套件 coding agent 指南的**單一事實來源**，Claude Code 與 Codex 共用。`CLAUDE.md` 只有一行 `@AGENTS.md` 引用本檔：**要改指南就直接改 `AGENTS.md`**，不要在 `CLAUDE.md` 加內容。
>
> 本 repo 是套件的唯一原始碼來源，宿主專案一律透過 npm 安裝使用。**請以「獨立、通用套件」的心態維護**：不得帶入任何宿主專案的業務或情境假設。

## 定位（初衷，改任何東西前先回到這裡）

**自包含的 Vue 3 資料表元件**：排序、分頁、搜尋／篩選、選取、展開列、固定欄、深淺模式、i18n。fork 自 [vue3-easy-data-table](https://github.com/HC200ok/vue3-easy-data-table)（MIT），v3 起出貨預編譯 CSS，**使用端不需要安裝 Tailwind**。

核心原則（優先序）：

1. **向後相容優先**：新功能一律 opt-in（新 prop 預設值 = 舊行為），破壞性變更集中到下一個 major 並附 migration 說明（見 `docs/ROADMAP.md` 的分級）。
2. **零基礎設施依賴**：唯一 peerDependency 是 `vue`；不假設宿主的 CSS 框架、後端或資料來源。server-side 模式只透過 `serverOptions` + 事件把分頁／排序狀態交給宿主，抓資料是宿主的事。
3. **不改動使用者的資料**：列識別走 `itemKey`，UI 狀態不寫回使用者的 item 物件（見「列識別」）。

## 依賴邊界（鐵律）

- `vue`（`^3.5.0`）是唯一 **peerDependency**；不新增 runtime dependencies。Tailwind 只是**開發／建置**工具（devDependencies），不得變回 peerDependency。
- **出貨 CSS 不可引用使用者 Tailwind theme 的變數**（`--spacing`、`--text-*`、`--color-*` 等）：只能用字面值或本套件的 `--vdt-*` / `--color-vdt-*` / `--tia-*` token。否則使用者沒裝 Tailwind 時樣式靜默失效。
- 模板只用 `.vdt-*` 語義 class，**不要撒 Tailwind utility**——那正是 v3 重構清掉的「CSS 混血」問題（見 `docs/REFACTOR_PLAN.md`）。現存唯一例外是 `components.css` 的三個橋接 class（`bg-vdt-surface` / `bg-vdt-surface-secondary` / `hover:bg-vdt-interactive-hover`，交替列與列 hover）與 `.group`（表頭 hover 顯示排序圖示），都由本套件 CSS 自行定義，不依賴使用者的 Tailwind。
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
    loadings/       Loading、LoadingLine
    icons/          自繪 SVG 元件 + index.ts
  composables/      useHeaders / useTotalItems / usePageItems / usePagination / useRows / useServerOptions /
                    useExpandableRow / useFixedColumn / useHorizontalScroll / useClickRow / useTheme
  utils/            filter.ts（createFilter）、itemKey.ts、itemValue.ts、tailwind4-color.ts（色名對照表）
  i18n/             index.ts（en / zh-TW / zh-CN 語系包）
  types/            public.ts（對外型別）、slot.ts（DataTableSlots）、internal.ts（emits / 內部型別；必須是 .ts 才會輸出到 dist）
  styles/           theme.css（token + 深淺模式）、components.css（.vdt-* 元件樣式）
  keys.ts           provide/inject key
  **/__tests__/     vitest 單元測試（jsdom），與被測程式放在一起，不進 build
playground/         本地實機測試頁（pnpm dev，由根目錄 index.html 載入），使用 Tailwind 排版控制列；不進 build、不隨 npm 發布
docs/api/           使用者 API 文件（README 連結進來，隨 npm 出貨）；reference.md 是完整 API 參考
docs/               ROADMAP.md（後續增強）、REFACTOR_PLAN.md（v3 決策紀錄）
```

## 公開 API（`src/index.ts`）

- default export `DataTable`（附 `DataTable.install`）、具名 `install`（`app.component('DataTable', …)`）。
- `DataTable` 是**泛型元件**（3.2.0，`generic="T extends Item = Item"`），列型別由 `items` 推導。預設匯出的型別 = 泛型簽章 ∩ `ComponentOptions` ∩ `abstract new () => …`：後兩者是相容層，讓 `app.component(...)` 與 `InstanceType<typeof DataTable>` 照舊可用。**不要改成一般 `new` 建構子或 `DefineComponent`**：vue-tsc 會改走建構子路徑，模板裡的 `T` 推導就消失（理由見 `src/index.ts` 註解）。
- 具名匯出：`createFilter`、`locales`。
- 型別：`DataTableProps<T>`、`DataTableInstance`、`DataTableSlots<T>`、`DataTableSlotFunctions<T>`、`DataTableEmits<T>`、`Footer*SlotProps`、`TailwindColor`、`DataTableLocale`、`LocaleName`、`Item`、`Header`、`ServerOptions`、`SortType`、`FilterOption` 家族、`TextDirection`、各種 `*ClassNameFunction` / `BodyRowDisabledFunction<T>`、`PaginationInfo`、`ClickRowArgument<T>`、`UpdateSortArgument`、`ServerOptionsComputed`。
- 樣式走 subpath：`@tiaohsun/vue-datatable/style.css`（`dist/vue-datatable.css`）。
- `.vdt-*` class 名稱與 `--color-vdt-*` / `--vdt-*` 變數名稱**也是公開 API**（README 宣傳為覆寫 hook）：改名或移除等同破壞性變更。

**新增對外型別時記得在 `src/index.ts` 匯出**；新增 prop / slot / 事件時同步更新 `types/public.ts`、`types/slot.ts`、`types/internal.ts`、README（中英兩份）與 `docs/api/`，**尤其是 `docs/api/reference.md`**。

### 文件是給 Agent 讀的（3.2.0 起的設計目標）

- 使用端的 coding agent 只讀得到 `node_modules` 裡的 README、`docs/api/` 與 `dist/**/*.d.ts`。`docs/api/reference.md` 必須**完整且自給自足**：每個 prop 的型別與預設值、事件、slot、實例成員、常見錯誤；不連到外部站。
- 公開型別的 JSDoc 用**英文**，prop 寫 `@default`；文件與型別要和**執行時行為**一致（3.2.0 修過 `pagination-info`、`body` slot「文件寫的欄位執行時沒有」的問題）。寫文件時對照原始碼核實，不要照舊文件抄。
- **props 介面裡帶 `T` 的函式型別要直接寫函式字面型別**（`(item: T) => boolean`），不要用泛型別名（`BodyRowDisabledFunction<T>`）：SFC 編譯器解析不到時執行期型別變成 `null`，函式預設值（如 `() => false`）會被當成工廠呼叫，prop 變成 `false`。3.2.0 開發中踩過：jsdom 測試有傳 prop 所以沒抓到，playground 實機才發現。改 props 型別後，到 playground 用 `__vueParentComponent` 檢查 `type.props` 的執行期型別。
- 列型別 `T` 要一路串到 slot props 與事件 payload；內部 composable 仍以 `Item` 運作，只在 `DataTable.vue` 邊界轉型（`slotPageItems`、`emits`、`disabledRows`）。
- slot 型別：`DataTableSlots<T>` 是「名稱 → props」對照（公開、可用來標註）；`defineSlots` 要用 `DataTableSlotFunctions<T>`（函式簽章），否則使用端模板的 slot props 會是 `any`。

## 核心設計要點

### 元件分層

`DataTable.vue` 只做協調：props → `toRefs` → 各 composable（**一律傳 options 物件**，不用長位置參數）→ 子元件。邏輯放 composable，UI 放 `components/`。純計算抽成可單獨測試的純函式（例如 `getHorizontalScrollState`、`getItemKey`）。

### 主題與顏色 token（`styles/theme.css`、`composables/useTheme.ts`）

- **單一主色模型**：唯一輸入是 `--color-vdt-primary`；`-hover` / `-strong` / `-subtle` / `-border` / `-ring` 由 `color-mix()` 衍生。不再有 50–950 色階，**不要加回顏色轉換程式**。
- `theme` prop：內建色名查 `utils/tailwind4-color.ts` 的 `tailwindBaseColors`（色名的單一事實來源，`TailwindColor` 由其鍵衍生），其餘任何 CSS 顏色原樣採用、不吸附色階。只有指定 `theme` 時才以 inline style 寫 `--color-vdt-primary`。
- **衍生色必須宣告在 `.vdt-table-wrapper`，不能放 `:root`**：`var()` 在 `:root` 就代換完成，子層只繼承結果，per-instance 的 inline 主色驅動不了衍生色（3.0.2 修過的 bug）。
- 三層 token：`--tia-*`（`@tiaohsun/vue-*` 家族共用基元，姊妹套件如 vue-datepicker 共用）→ `--vdt-*` / `--color-vdt-*`（本元件，引用 `--tia-*` 並帶字面 fallback，單獨安裝也能運作）。新增尺寸／顏色時沿用這個模式，**不要寫死顏色**。
- 深淺模式：`mode` prop 寫 `data-vdt-mode`；也認頁面全域 `.dark` 與家族屬性 `[data-tia-mode]`；未指定時跟隨 `prefers-color-scheme`（純 CSS，不用 JS）。**新增中性語義色時，`light`/`dark` 原始值、預設套用、`.dark`/`[data-vdt-mode="dark"]`、`[data-vdt-mode="light"]`、`@media (prefers-color-scheme: dark)` 五處都要補。**
- `resolvePrimaryColor` 的 dev 警告有 `import.meta.env.DEV` 與 `CSS.supports` 守衛，保持 SSR 安全。

### 列識別（`utils/itemKey.ts`）

- `getItemKey` 優先序：`itemKey` 欄位 → `item.key` → 內容 key（以 WeakMap 快取）。選取以 key 的 `Set` 管理。
- **禁止用 `JSON.stringify` 做身分比對、禁止 `delete` 使用者 item 上的欄位**。render 複本會注入暫時欄位 `checkbox` / `index`，回傳給使用者前一律經 `omitUiFields` 清掉（徹底解耦列在 ROADMAP）。

### 樣式（`styles/components.css`）

- `.vdt-*` 承載預設外觀，使用者可不加 `!important` 直接覆寫；所以選擇器權重保持低（單一 class 為主）。
- 固定欄的 `.fixed-column` 用 `background-color: inherit !important`：列一定要有明確底色（關閉 `alternating` 時也是 `bg-vdt-surface`），否則橫向捲動時會透出底下內容（3.0.3 修過的 bug）。
- `.vdt-table-wrapper` 是直向 flex：未限制高度時排版與 block 相同；宿主給 `min-h-0 flex-1` 時容器吃掉剩餘高度並自行捲動。改版面時兩種情境都要確認。

### 水平溢出與固定欄陰影（`composables/useHorizontalScroll.ts`）

- `ResizeObserver` **同時**觀察容器與 `<table>`（表格內容變寬時容器尺寸不一定會變），加上 items / headers / 分頁變動後的 `nextTick` 重量；不用 MutationObserver。SSR 不量測，沒有 `ResizeObserver` 時退回 `window` resize。
- 左右陰影分開計算：左 `scrollLeft > 0`、右 `scrollLeft + clientWidth < scrollWidth - 1`（1px 容許誤差）。`.show-shadow` / `.vdt-table-container--shadow` 保留「已離開最左側」的舊語義，別改。
- `scrollRegionLabel` 只在**真的溢出**時才加 `tabindex="0"` / `role="region"`，避免多一個沒用的 Tab 停留點；方向鍵捲動交給瀏覽器原生，**元件不攔截按鍵**。
- `hasHorizontalOverflow` 經 `defineExpose` 公開並 emit `update:hasHorizontalOverflow`；沒有對應 prop，文件不要寫成 `v-model`。
- 需要穩定 id 時用 Vue 3.5 的 `useId()`（SSR 與 hydration 一致），不要自己產生亂數 id。

### i18n（`i18n/index.ts`）

- 內建 `en`（預設）/ `zh-TW` / `zh-CN`。解析優先序：個別 message prop（`emptyMessage` 等，向後相容）＞ `localeOverrides` ＞ 內建語系包。
- **新增 UI 文字時：`DataTableLocale` 加 key，三個語系都要補**；為了不破壞「自建完整語系物件」的使用者，新 key 設為**選填**，並在使用處退回 `locales.en`（同 `horizontalScrollHint`）。文件 `docs/api/i18n.md` 的表格一併更新。

### Slots 與事件

- `DataTable.vue` 以 `v-for="(_, name) in $slots"` 把 slot 原樣轉發給 `TableHeader` / `TableBodyRow`；footer 相關 slot 由 `footerSlotNames` 過濾。新增 slot 要同步 `DataTableSlots` 型別與 `docs/api/slot.md`。
- server-side 模式（`serverOptions` 非 null）：元件不自行排序／分頁，改 emit `update:serverOptions`，`loading` 由 true 轉 false 時才同步頁碼。改分頁或排序邏輯時，client 與 server 兩種模式都要測。

### 無障礙

可排序表頭有 `aria-sort` 並支援 Enter / Space；展開鈕有 `aria-expanded`；全選有 `indeterminate`。新增互動元素時，動作要能用鍵盤觸發（不要只綁 `@mousedown`）。

## 建置與發布

- 套件管理器用 **pnpm**（`pnpm-lock.yaml`）。
- scripts：
  - `pnpm dev`：playground（Claude Code 用 `.claude/launch.json` 的 `playground` 預覽）。
  - `pnpm test:unit`：vitest + jsdom（預設 watch；agent 執行請用 `pnpm test:unit --run`）。
  - `pnpm type-check`：`vue-tsc --build --force`（**SFC 型別要用 `vue-tsc`**，純 `tsc` 不檢 SFC）。
  - `pnpm lint`：`eslint . --fix`（**會直接改檔**，跑完檢查 diff）。`pnpm format` 只格式化 `src/`（prettier：無分號、單引號、寬 100）。
  - `pnpm build`：`vite build`（lib 模式，ES + UMD，CSS 不拆分、固定輸出 `vue-datatable.css`）+ `build:types`（`vue-tsc -p tsconfig.build.json` 產生逐檔 `.d.ts`）。
- 改完至少跑 `pnpm lint`、`pnpm test:unit --run`、`pnpm type-check`；動到公開型別或建置設定時再跑 `pnpm build` 確認 `dist/` 輸出。
- 修 bug 先寫重現的測試；測試放對應目錄的 `__tests__/`。
- **改到 UI、CSS 或瀏覽器行為時，在 playground 實機確認**（深淺模式、主色切換、固定欄、橫向捲動、sticky header、手機寬度）。jsdom 不排版、不算 `color-mix()`、沒有真實的 `ResizeObserver`，這類行為只有真實瀏覽器驗得到。
- `package.json` 的 `files` 含 `dist`、`docs/api` 與 `CHANGELOG.md`：其餘 `docs/`、`playground/`、測試不隨 npm 發布。README 的相對連結（`docs/...`、`CHANGELOG.md`）在 npm 網站會自動改寫成 GitHub 連結，在 `node_modules` 內也能對到出貨的檔案，維持相對連結即可。發布前更新 `version` 與 `CHANGELOG.md`（格式：`## [x.y.z] - YYYY-MM-DD`，分 Breaking Changes / Features / Bug Fixes，寫清楚原因與相容性影響），`prepublishOnly` 會自動 build。
- README 有中英兩份（`README.md` / `README.zh-TW.md`），**改一份就同步另一份**。

## 待辦與文件（docs/）

### 待辦事項（docs/todo.md）

- 發現需要修改、但**不適合在當下 session 處理**的項目（超出範圍、需另行決策、風險較高），例如建議改善、文件錯誤、潛在缺陷，一律寫入 [docs/todo.md](docs/todo.md)，不要順手修改，並在回覆中告知使用者已記錄。
- 每項包含：發現日期與來源 session、問題、位置（檔案與段落）、建議做法；有暫時繞過方式時一併寫上。
- 寫入前先確認沒有重複項目。處理完成的項目從檔案移除，以 git 歷史封存。
- 中長期的功能規劃（非缺陷）放 `docs/ROADMAP.md`，標註是否破壞性與工作量。

### 文件放置

- 給使用者看的文件：根目錄 `README.md` / `README.zh-TW.md`、`CHANGELOG.md`，以及 `docs/api/`（README 連結進來的 API 說明）。
- 開發用的內部文件放 `docs/` 根層。新檔名用英文 kebab-case、不加日期，內文用中文；既有的 `ROADMAP.md`、`REFACTOR_PLAN.md` 維持原名（README 與彼此有連結）。
- 被取代或已無參考價值的文件直接刪除，以 git 歷史封存。`REFACTOR_PLAN.md` 是 v3 的歷史決策紀錄，保留，但不再當待辦清單更新。

## 修改本套件時的守則

- 加功能前先問：會不會改變既有使用者的預設行為？會不會帶入基礎設施依賴或情境假設？是否需要使用者裝 Tailwind 才能運作？任一為「會」就重新設計（例如改成 opt-in prop）。
- 新增 prop／slot／事件 → 型別（含英文 JSDoc 與 `@default`）、`docs/api/reference.md`、README 中英兩份、`docs/api/` 其他頁、`CHANGELOG.md` 一起補。
- 改到公開型別或泛型時，用暫時的探針 SFC（放 `playground/`，跑 `vue-tsc -p tsconfig.app.json --noEmit`，驗完刪除）確認使用端：slot props／事件 payload 寫錯欄位會報錯、`app.component(...)` 與 `InstanceType<typeof DataTable>` 仍通過。
- 新增 UI 文字 → `DataTableLocale`（選填）+ 三語系 + `docs/api/i18n.md` 一起補。
- 改樣式 → `.vdt-*` class + token，不在模板寫 utility、不寫死顏色、不混第三方 icon。
- 指南只改 `AGENTS.md`；`CLAUDE.md` 維持只有 `@AGENTS.md` 一行。
