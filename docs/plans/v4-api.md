# 公開 API 收攏（3.3 全域預設值與 v4）

> **狀態：進行中**（[D1] 已隨 3.3.0 發布；v4 其餘項目討論中，下一步是第 2 組）
> 適用範圍：props、事件、slot、實例成員與公開型別。內部結構不在此檔。
> grilling：3.3 全域預設值略過（2026-12-29，屬 opt-in，且對齊姊妹套件已定案的設計）；v4 其餘項目定案後再決定。
> 歷程：2026-12-29 完成盤點，[D1] 定案。

## 背景

v4 要收攏 props，但規模（收攏或重新設計）未定。先盤點全部公開 API，再分組裁決，由結果決定規模。[project-direction.md](../decisions/project-direction.md) 決定 3「v4 不做整體重新設計」目前仍有效。

### 討論規則

- 只決定公開 API 與行為；內部型別、訊息文字等細節留到實作。
- 一次談一組，定案寫進〈零〉就停，不保存逐輪對話。
- **沒有證據就不改**：證據是使用端用法、實測、實驗或程式碼缺陷。
- 每組定案後，用使用端的表格試改（原型），不等全部談完。
- 〈零〉超過約 30 條時，拆到 v4.1 之後。
- 規模的判斷：使用端大多只要刪改 props 名稱就是收攏；模板結構要重寫才算重新設計。

### 依據

- **使用端**：一個後台專案（以下稱 CMS，安裝 3.1.0），10 個檔案、11 個表格，以 Vue 編譯器解析模板統計。只有一個專案，「沒用到」不等於沒人用。
- **實測**：2026-12-29 以 3.2.3 掛載元件確認，下文標「實測」。
- **實驗**：2026-12-16 使用端實驗，見 [project-direction.md](../decisions/project-direction.md)〈實驗結果〉。

### 盤點結果

| | 目前 | CMS 用到 | 建議移除或合併 |
| --- | --- | --- | --- |
| props | 65 | 22 | 18（剩 47） |
| 事件 | 12 | 2（只透過 `v-model`） | 2 |
| slot | 20 | 3（`item-*` 60 次、`empty-message` 9、`expand` 2） | 待第 6 組 |
| 實例成員 | 14 | 0 | 0（改名 4） |

照下表的建議，CMS 要改的只有刪掉 3 處 `fixedCheckbox` 與 8 處 `rowsPerPageMessage`，模板結構不變。**目前的證據支持收攏，不支持重新設計。**

## 零、已拍板決定

### [D1] 全域預設值在 3.3 先提供（2026-12-29）

- `app.use(DataTable, { defaults })`。不設定時行為與現在完全相同，屬 opt-in，不必等 v4。
- 理由：CMS 的列表頁重複同一組設定 8～10 次，是盤點中最明顯的摩擦。
- 細節見〈設計：全域預設值〉，2026-12-29 使用者核准，包含開放的 12 個 prop，以及不做 `ConfigProvider` 與 `null` 重設。

## 設計：全域預設值（3.3）

```ts
app.use(DataTable, {
  defaults: { theme: 'violet', mode: 'light', locale: 'zh-TW', alternating: false, fixedHeader: true },
})
```

- **優先序**：元件的 prop ＞ 全域預設值 ＞ 內建預設值。沒傳或 `undefined` 才繼承；明確傳 `false` 有效。`null` 不繼承，沿用 3.2 的行為（型別不允許，但未使用 TypeScript 的使用端可能傳入）。
- **開放的 prop**（12 個，明確清單，新增 prop 不自動開放）：

  | 類別 | prop |
  | --- | --- |
  | 外觀 | `theme`、`mode`、`alternating`、`noHover`、`borderRow`、`borderCell`、`fixedHeader`、`showScrollHint` |
  | 文字 | `locale`、`localeOverrides` |
  | 分頁 | `rowsPerPage`、`rowsItems`（CMS 有 6 個表格設 `:rows-per-page="20"`） |

- **不開放**：資料、選取、排序、搜尋、server 模式、class props，以及會被 v4 移除的 prop。
- **`localeOverrides` 逐鍵合併**：元件的鍵蓋過全域的同一鍵。元件的 `locale` 與全域不同時，不套用全域的 `localeOverrides`，否則英文表格會出現中文。
- **傳遞方式**：`app.provide`，各頁自行 import 元件也有效（CMS 的用法），多個 app 與 SSR 互不影響。保留傳入的 reactive 物件，切換 `mode`、`locale` 會即時反映；`rowsPerPage` 仍只在掛載時讀取。
- **型別**：匯出 `DataTableDefaults`，由 `DataTableProps` 挑選，不另寫一份。

與 vue-datepicker v3 的對照（該專案 v3 計畫書 D323～D354，已實作於 `feat/v3`）：

| 項目 | vue-datepicker | 本套件 3.3 |
| --- | --- | --- |
| 入口 `app.use(plugin, { defaults })`、優先序、`undefined` 繼承、reactive、語系不同時不沿用文字 | 有 | 相同 |
| 子樹 `ConfigProvider` 與 `inherit` | 有 | 不做：CMS 沒有分區設定的需求，日後新增不破壞相容 |
| `null` 重設為內建值 | 有 | 不做：直接傳想要的值即可。例外是 `mode` 無法改回「跟隨系統」，v4 討論 `mode` 預設值時一起處理 |

實作重點：

- 可繼承的布林 prop，`withDefaults` 改為 `undefined`，再由 composable 解析成內建值。已確認 Vue 能分辨「沒傳」與「明確 `false`」（暫時測試）。
- `footer-content` slot 的 `theme` 要改傳解析後的值。

## 盤點

「CMS」欄是使用該項目的表格數（共 11 個）。建議都待使用者裁決。

### 第 1 組　全域預設值（[D1]，3.3 提供）

CMS 每個列表頁重複同一組設定：`theme="violet"` 10 次，`mode="light"`、`:alternating="false"`、`locale="zh-TW"`、`fixedHeader` 各 9 次，`showScrollHint`、`rowsPerPageMessage="每頁顯示"` 各 8 次。

設計見〈設計：全域預設值〉。

### 第 2 組　分頁與狀態

| 項目 | CMS | 建議 | 理由 |
| --- | --- | --- | --- |
| `hideFooter` | 3 | **改行為** | 隱藏頁尾後仍以 25 筆分頁，第 26 筆起看不到也沒有提示（實測）。CMS 有一個表格每次抓 50 筆，已受影響；`reference.md` 的 Pitfalls 已說明（3.3），繞過方式是同時傳足夠大的 `rowsPerPage`。建議 v4 隱藏頁尾時顯示全部列；自製頁尾改用 `footer-content` slot |
| `currentPage`、`rowsPerPage` | 0、6 | **改受控** | 只在掛載時讀取。改為 `v-model:page`、`v-model:rows-per-page`，不綁定時仍是初始值 |
| `sortBy`、`sortType` | 0 | **改受控** | 同上，取代 `updateSort` 事件 |
| `mustSort` | 0 | **改預設** `true → false` | 排序後無法回到原順序，不符合慣例 |
| `itemsSelected`、`serverOptions` 以 `null` 切換模式 | 3、2 | 保留 | ROADMAP 提案改為 `selectable`／`server`。實驗與 CMS 都沒有用錯，改了只增加 prop |
| `serverItemsLength`、`loading`、`rowsItems`、`multiSort`、`disabledRows` | 2、8、0、0、1 | 保留 | |
| `hideRowsPerPage`、`hidePaginationInfo`、`buttonsPagination` | 0 | 保留 | |
| `searchValue`、`searchField`、`searchType`、`filterOptions` | 1、1、0、0 | 保留 | |
| `items`、`headers`、`itemKey` | 11、11、9 | 保留 | |

### 第 3 組　外觀

| 項目 | CMS | 建議 | 理由 |
| --- | --- | --- | --- |
| `wrapperClassName` | 0 | **移除** | 根元素已接受 `class`，CMS 就是這樣用（9 次） |
| `containerClassName`、`tableClassName`、`headerClassName`、`bodyClassName`、`footerClassName`、`mobileFooterClasses`、`desktopFooterClasses` | 0 | **移除** | 都有固定的 `.vdt-*` class 可覆寫 |
| `headerItemClassName`、`bodyRowClassName`、`bodyItemClassName`、`bodyExpandRowClassName` | 0、0、0、2 | 保留 | 可傳函式，依資料決定樣式，CSS 做不到 |
| `mode` | 9 | **改預設** | 未指定時改為淺色，不跟隨系統。實驗 8/8、CMS 9/11 都手動加 `mode="light"` |
| `alternating` | 9 | 待決 | CMS 全部設為 `false`，但只有一個專案；有了全域預設值就不急著改 |
| `theme`、`fixedHeader`、`noHover`、`borderCell`、`borderRow`、`hideHeader`、`tableNodeId`、`scrollRegionLabel`、`showScrollHint` | 10、9、0、0、0、0、0、8、8 | 保留 | |

### 第 4 組　文字

| 項目 | CMS | 建議 | 理由 |
| --- | --- | --- | --- |
| `rowsPerPageMessage`、`rowsOfPageSeparatorMessage`、`emptyMessage` | 8、0、0 | **移除** | `localeOverrides` 已涵蓋；文件早已寫「prefer `localeOverrides`」 |
| `locale`、`localeOverrides` | 9、0 | 保留 | |

### 第 5 組　特殊欄位與展開

| 項目 | CMS | 建議 | 理由 |
| --- | --- | --- | --- |
| `fixedCheckbox`、`fixedIndex`、`fixedExpand` | 3、0、0 | **移除** | 有任何固定欄時就會自動固定（實測）。CMS 的 3 處都另有固定欄，傳了沒有作用。代價：不能只固定 checkbox 欄 |
| `checkboxColumnWidth`、`expandColumnWidth` | 0 | **移除** | checkbox 欄的預設 36 從未生效（實際 52px）；固定位置已改用實際寬度 |
| `expandTransition` | 0 | **移除** | 有 `expand` slot 時，未展開的列也會先渲染內容（實測 3 列渲染 3 份），這個 prop 是唯一的關閉方式。改為第一次展開時才渲染，就不需要它 |
| `preventContextMenuRow` | 0 | **移除** | 已標 deprecated，從未實作 |
| `item.expandLoading` | 0 | 待決 | 寫在使用者資料上的魔法欄位；可由使用端在 `expand` slot 自行顯示 |
| `showIndex`、`showIndexSymbol`、`indexColumnWidth`、`expandColumn` | 0 | 保留 | |
| `clickEventType`、`clickRowToExpand`、`clickRowToSelect` | 0 | 保留 | |

### 第 6 組　事件、slot、實例與型別

| 項目 | 建議 | 理由 |
| --- | --- | --- |
| `selectAll` | **移除** | 只在全選時觸發、取消時沒有（實測）；`update:itemsSelected` 已涵蓋 |
| `updateSort` | **移除** | 只在 client 模式觸發；由第 2 組的受控排序取代 |
| `expandRow` | **改行為** | 只在展開時觸發，收合沒有。payload 加上是否展開（展開列已在 3.3 改以 `itemKey` 記錄） |
| `updatePageItems`、`updateTotalItems` | 保留，**改 payload** | 列帶有暫時欄位 `checkbox`／`index`（實測），與〈選取渲染狀態徹底解耦〉一起處理 |
| `clickRow`、`contextmenuRow`、`selectRow`、`deselectRow`、`update:itemsSelected`、`update:serverOptions`、`update:hasHorizontalOverflow` | 保留 | 事件名稱全面改名（ROADMAP）沒有用錯的證據，建議不做 |
| server 模式排序 | **改行為** | 排序後回第 1 頁（實驗中 agent 多半自行補上） |
| server 模式全選 | **改行為** | 改為合併當頁，不覆蓋其他頁（見 [todo.md](../todo.md)） |
| `clientItemsLength`、`rowsPerPageOptions`、`rowsPerPageActiveOption`、`updateRowsPerPageActiveOption` | **改名** | 與 footer slot 的 `totalItemsLength`、`rowsItems`、`rowsPerPage`、`updateRowsPerPage` 是同一個值，卻有兩套名稱 |
| `body` slot 的數字鍵 | **移除** | 只為相容 3.2.0 以前的寫法 |
| footer 的 6 個 slot | 待決 | slot props 有重複（長短名稱並存、`rawProps`）；沒有使用證據，先確認有沒有人用再決定是否合併 |
| 未記載的 `prepend`／`append` slot | **移除** | 會在每一列前後插入內容（實測），未寫進文件與型別 |
| 其餘 slot | 保留 | |
| `ServerOptions` 與事件 payload | **對齊** | 清除排序時送出 `null`，型別卻沒有寫 |
| `Header.sortType`、`TextDirection`、`SimpleFilterOption` | **移除／收緊** | 內部狀態外露；沒有任何地方使用；過鬆而弱化整個 `FilterOption` |
| `Header` 加 `align`、`format` | 另案 | 非破壞性，可在 3.x 提供 |

## 待決事項

依序討論，每組一次：

1. 第 2 組：`hideFooter` 是否改為顯示全部列；受控狀態的命名。
2. 第 3～5 組：18 個 props 的移除清單。
3. 第 6 組：事件、slot、實例與型別。

盤點時發現的既有缺陷已在 3.3 修正（見 [CHANGELOG](../../CHANGELOG.md)）；未修正的在 [todo.md](../todo.md)。

## 測試重點

全域預設值（3.3）：

- 不設定時，現有測試全部不變。
- 優先序三層；布林 prop 沒傳、`false`、`true`、`undefined`；屬性簡寫。
- 直接 import 與全域註冊兩種用法；兩個 app 互不影響；reactive 物件切換 `mode`、`locale`。
- `localeOverrides` 逐鍵合併，以及語系不同時不沿用；舊的三個文字 prop 仍最優先。
- 展開列裡的巢狀表格也會繼承。
- 型別探針：`app.use` 的選項寫錯欄位會報錯；泛型推導不變。

v4 其餘項目定案後補上。型別測試與 playground 已於 3.3 納入 type-check，改動公開型別時同步更新 `tests/types/`。

## 實作進度

| Session | 範圍 | 完成條件 | 狀態 | 驗證紀錄 |
| --- | --- | --- | --- | --- |
| S1 | 全域預設值（3.3） | 上方測試、型別探針、文件（reference、README 中英、CHANGELOG） | 已驗證 | 見〈實作紀錄〉 |
| S2 | 修正盤點與審查發現的缺陷（3.3） | 每項有測試、五個 e2e 專案、打包後探針 | 已驗證 | 見〈實作紀錄〉 |
| 待排程 | v4 其餘項目，定案後拆分 | — | 未開始 | — |

## 實作紀錄

### S1　全域預設值（2026-12-29）

- 實作在 `useDefaults.ts`，以 `app.provide` 傳遞；`DataTable.vue` 改讀解析後的 `settings`。
- 驗證：
  - 單元測試（139 個）與五個 e2e 專案（79 個）全過；故意改壞實作的每一種方式都有測試擋住。
  - 打包後型別探針：設定寫錯會報錯，泛型推導不變，套件的 `.d.ts` 零錯誤。
- Code review 後修正：內建的 `rowsItems` 曾變成所有表格共用同一個陣列；`localeOverrides` 傳 `null` 曾仍繼承全域文字。
- 不阻擋的觀察：
  - reactive 的 `defaults.rowsPerPage` 改變時，目前筆數不變，但下拉選項會換成新值。直接改 prop 時本來就如此，在第 2 組改受控時一起處理。
  - 新增可設定的 prop 要改五處（型別、內建值、回傳、`withDefaults`、讀取處），規則寫在 `AGENTS.md`〈全域預設值〉。

### S2　修正盤點與審查發現的缺陷（2026-12-29）

- 範圍見 [CHANGELOG](../../CHANGELOG.md) 3.3.0 的 Bug Fixes。沒有改變〈零〉的決定。
- Code review 後修正：`sortBy: ''` 曾被當成真的排序；slot 掛載後才出現時 `clickRowToExpand` 沒有作用；使用端自行加進 `locales` 的語系曾缺少標籤；同時改 `page` 與 `rowsPerPage` 時頁尾範圍不正確。
- 審查後追加：頁碼可用鍵盤操作、展開列使用表格的文字色。以 Chromium、Firefox、WebKit 在有無 Tailwind 的頁面比對，頁碼外觀與修正前相同。
- 再追加 todo 的四項：Safari 欄寬、自訂頁尾文字色、交回資料時保留使用者的 `index`／`checkbox`、`pnpm type-check` 涵蓋 playground 與測試（並新增 `tests/types/`）。
- 追加項目的 code review 後修正：沒有 `itemKey` 時，資料原地修改後無法取消勾選；頁碼用 `<button>` 時，Tailwind 3 的重置樣式會讓目前頁看不見，改用 `role="button"`；新增的顏色與寬度會蓋過使用端的 Tailwind 4 class，改放進 `@layer base`。
- 不阻擋的觀察：使用端以自己的 `declare module '*.css'` 對 `style.css` 使用 default import 時會報型別錯誤，這種寫法沒有實際用途，不處理。
