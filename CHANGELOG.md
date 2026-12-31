# Changelog

## [4.0.0] - 未發布（目前 beta：4.0.0-beta.3，2026-12-31）

### 與 4.0.0-beta.2 的差異

- **`clickEventType="double"` 時，雙擊勾選框、展開鈕或有 `@click.stop` 的元素不再送出 `clickRow`**，與單擊一致。
- 展開鈕欄的表頭加上只給螢幕報讀器的文字，畫面不變。測試比對每一欄表頭的文字時要更新。
- 可以從 jsDelivr 與 unpkg 直接載入。
- 執行中切換 client 與 server 模式時，改用新模式指定的頁碼、筆數與排序。先前切到 server 模式會停在第 1 頁，隱藏頁尾時還會把 `serverOptions` 的頁碼改成 1。
- `serverOptions` 的 `page`、`rowsPerPage` 是字串（例如直接取自網址）時，序號、範圍與下一頁不再出錯。
- 全域的 `rowsPerPage` 大於 25、資料少時隱藏頁尾，不再誤報 `option.missingRequirement`。
- **表格寬度不足 560px 時改用簡化頁尾**（與手機版相同，沒有每頁筆數選單）。先前只看螢幕寬度，表格放在窄的位置時頁尾會被切掉，按不到下一頁。
- **深色表格裡的原生輸入框、下拉選單與按鈕改為深色**。要維持淺色：`.vdt-table-wrapper { color-scheme: light }`。
- **固定欄可以用 `bodyItemClassName` 改底色**。先前寫了沒有作用，升級後會生效；請用不透明的顏色。
- 深色模式的每頁筆數選單，已選的選項看得清楚：`--color-vdt-primary-strong` 在深色時改為調亮。
- 展開鈕可點的範圍加大到 24px，外觀與列高不變。
- 頁面上同名的 `.fixed-column` 不再被清掉底色；表格外層有 `group` class 時，滑過不再讓所有排序圖示變深。
- Windows 高對比模式看得出已勾選的列、目前頁碼與焦點；系統設定減少動態效果時，捲動不再有動畫。
- **點表頭時，頁面也收得到點擊**，與點資料列相同。包住表格的元素有自己的 `@click` 時，會開始收到。
- 增減或移動欄位時，儲存格裡輸入到一半的內容留在原本的欄位，不再跑到別欄。這是 4.0 beta 才有的問題。
- 欄位的 `value` 與勾選、序號、展開鈕欄同名（例如 `index`）時，不再一起被固定。
- 每頁筆數選單依實際高度決定往上或往下開，不再被視窗底部切掉。
- server 模式的頁碼超出總頁數時（例如刪除資料後），不再列出不存在的頁碼，下一頁不能按，上一頁回到最後一頁。
- 螢幕報讀器不再讀到收合的展開列與圖示。
- `.vdt-loading` 等載入圖示的 class 可以直接覆寫。
- 橫向捲動離開或回到最左側時，不再重繪每一列。
- **最低 Vue 版本改為 3.5.11**（beta.2 是 3.5.0）。3.5.18 以前的版本，開發時不再出現 `target is readonly` 警告。這是 4.0 beta 才有的問題。
- `items`、`headers`、`searchValue`、`serverItemsLength` 是 `null` 時不再拋出錯誤或顯示異常。
- 同一個 id 在多頁重複出現時，換頁不再留下上一頁的列。
- **`update:serverOptions` 保留使用端自己加的欄位**，例如 `keyword`；頁碼與筆數一律是有效的數字。
- server 模式多欄排序，`sortBy` 與 `sortType` 長度不同時，方向不再錯位。
- 表格放在有 `checkbox` 或 `expand-button` class 的元素裡時，點列照常有作用。
- 搜尋不再比對到巢狀物件的 `[object Object]`。
- 自動補進每頁筆數選單的筆數依大小排列，例如 25、30、50、100。
- **`headers` 有欄位漏寫 `value` 時，只有該欄留白**，並提示 `header.missingValue`。先前整個表格不顯示。
- **TypeScript 的 `moduleResolution` 是 `node16` 或 `nodenext` 時，型別不再變成 `any`**。升級後可能出現先前沒有發現的型別錯誤。
- 工具可以讀取 `@tiaohsun/vue-datatable/package.json`。
- **`footer-mobile`、`footer-desktop` slot 只在各自的版面顯示**。先前自訂的內容在任何寬度都看得到，兩個都自訂時會同時出現。
- **沒有開啟選取（`itemsSelected` 是 `null` 或沒傳）時，`clickRowToSelect` 不再送出事件**。先前點列後 `v-model` 存回陣列，勾選欄就自己出現。
- 每頁筆數是小數時當成沒傳，先前會出現空白頁與小數序號。
- server 模式的 `rowsPerPage` 無效或沒給時，畫面與 `update:serverOptions` 都用預設筆數，不再採用 `rowsPerPage` prop。
- 搜尋中切換 `searchType` 時回到第 1 頁並收合展開列，與切換 `searchField` 一致；沒有搜尋時切換這兩者不再收合。server 模式改變搜尋、篩選與排序的 prop 也不再收合。
- 由 server 切到 client 模式時，沒有綁定的排序沿用畫面上的。
- server 模式多欄排序，`sortBy` 與 `sortType` 對不上時，表頭的方向、順位、slot 與下一次送出的內容一致。
- 頁碼還沒存回時，點原本的頁碼可以撤回換頁。
- 沒有識別欄位的列：欄位無法轉成文字時不再拋錯，內容相近的列不再被當成同一列。
- 只剩固定欄時不再多出捲動範圍；展開內容裡的表格不再跟著外層顯示固定欄陰影。
- 每頁筆數選單一定列出目前的筆數；選單開著時選項改變，Enter 仍會選到移到的那一項。
- **數字篩選只接受整個值是數字的資料**，`between` 與其他條件的型別也分開檢查，見下方〈Breaking Changes〉。
- 使用端開啟 `exactOptionalPropertyTypes` 時，`ServerOptions` 與實際送出的事件相符：清除排序後 `sortBy`、`sortType` 是 `undefined`。
- 自建語系的文字是 `undefined` 時改用英文；`theme="constructor"` 這類名稱會提示 `theme.invalid`。
- 文件：全域註冊時，模板要有型別檢查的[宣告方式](docs/api/reference.md#setup)。型別說明補齊篩選條件、`createFilter`、實例成員與頁尾 slot。
- 文件：覆寫底色、文字與框線的範例有誤，改用 `--color-vdt-light-*` 與 `--color-vdt-dark-*`，見 [theme.md](docs/api/theme.md#neutral-colors)。篩選、主題、語系與列識別四頁改為英文。亮色主色（例如 `yellow`）的白字看不清楚時，調整方式見 [theme.md](docs/api/theme.md#white-text-on-a-bright-color)。

### Breaking Changes

**最低 Vue 版本改為 3.5.11**，先前是 3.5.0。更早的 3.5.x 有響應式的缺陷：3.5.0、3.5.1 會讓表格重複送出事件，甚至無限重繪；3.5.9、3.5.10 在執行中切換 client 與 server 模式時，可能漏送事件或顯示錯誤的列。

升級時請照[遷移對照表](docs/api/migration-v4.md)（英文）逐項搜尋，裡面標示哪些在 3.3 就能先改。本節說明每項變更的原因與細節。

移除的名稱不會保留別名。**模板裡寫了不存在的 prop 或事件時，`vue-tsc` 預設不會報錯**（使用端開啟 `strictTemplates` 才會），請以下列名稱搜尋；移除的 slot、型別與實例成員會報錯。

**移除的 props**：

| 移除 | 改用 |
| --- | --- |
| `wrapperClassName` | 直接在 `<DataTable>` 寫 `class` |
| `containerClassName` | CSS：`.my-table .vdt-table-container`（`<DataTable class="my-table">`，以下相同） |
| `tableClassName` | `.my-table .vdt-table` |
| `headerClassName` | `.my-table .vdt-thead` |
| `bodyClassName` | `.my-table .vdt-tbody` |
| `footerClassName` | `.my-table .vdt-footer` |
| `mobileFooterClasses`、`desktopFooterClasses` | `.my-table .vdt-footer-mobile`、`.my-table .vdt-footer-desktop` |
| `emptyMessage`、`rowsPerPageMessage`、`rowsOfPageSeparatorMessage` | `:locale-overrides="{ emptyMessage: '…' }"`，可設為全域預設值 |
| `checkboxColumnWidth`、`expandColumnWidth` | 由內容決定寬度。要加寬時，以 `headerItemClassName` 對 `checkbox`、`expand` 欄回傳有 `min-width` 的 class；使用 `hideHeader` 或 `customize-headers` 時改用 `bodyItemClassName` |
| `fixedIndex`、`fixedExpand` | 刪除即可：有任何固定欄時，勾選、序號與展開鈕欄會自動固定。只固定序號或展開鈕欄的用法不再支援 |
| `expandTransition` | 刪除即可。設為 `false` 是為了不預先建立每一列的內容時，現在一律在第一次展開才建立；要關閉動畫時改用 CSS：`.my-table { --vdt-expand-duration: 0s }` |
| `preventContextMenuRow` | 刪除即可，從來沒有作用。在 `@contextmenu-row` 呼叫 `event.preventDefault()` |

上表的 CSS 寫在 `<style scoped>` 時，`.vdt-*` 與回傳的 class 要加 `:deep()`，例如 `.my-table :deep(.vdt-thead)`。

**`mode` 沒有指定時改為淺色**，先前跟隨作業系統的深淺模式。頁面的 `.dark` 與 `[data-tia-mode]` 仍會切換。

- 要維持先前的行為，設定 `mode="auto"`，或全域設定 `app.use(DataTable, { defaults: { mode: 'auto' } })`。
- 已經寫 `mode="light"` 的可以刪除，除非頁面會加上 `.dark` 或 `[data-tia-mode="dark"]`、表格放在深色的表格裡，或全域預設值設為 `'auto'`、`'dark'`。
- 放在其他表格 slot 裡的表格（包含展開內容與從儲存格開啟的對話框），沒有指定 `mode` 時先跟著外層表格，再看全域預設值。

**移除的事件**：

| 移除 | 改用 |
| --- | --- |
| `selectAll` | `update:itemsSelected` |
| `updateSort` | `v-model:sort-by`、`v-model:sort-type`。沒有傳 `sort-by`、`sort-type` 時，也可以只監聽 `update:sortBy`、`update:sortType`；**有傳時，監聽後一定要把新值存回去**，否則點表頭不會排序。清除排序時 `sortBy` 是 `''`，先前是 `sortType: null`；`multiSort` 時兩個事件都是完整的陣列，全部清除時是 `[]` |

**slot**：

- 6 個頁尾 slot（`pagination`、`pagination-info`、`rows-per-page`、`footer-mobile`、`footer-desktop`、`footer-content`）改為收到相同的參數 `FooterSlotProps<T>`。`footer-content` 的參數不變，其餘依下表修改：

  | 移除 | 改用 |
  | --- | --- |
  | `pagination-info` 的 `firstIndex`、`lastIndex`、`total`、`separator` | `currentPageFirstIndex`、`currentPageLastIndex`、`totalItemsLength`、`rowsOfPageSeparatorMessage` |
  | `rows-per-page` 的 `current`、`options`、`message`、`update` | `rowsPerPage`、`rowsItems`、`rowsPerPageMessage`、`updateRowsPerPage` |
  | `rawProps.xxx` | 直接取用 `xxx`。`rawProps.paginationInfo`、`rawProps.pagination`、`rawProps.rowsPerPage` 底下的欄位再依本表改名，例如 `rawProps.rowsPerPage.current` 改為 `rowsPerPage` |
  | `footer-mobile`、`footer-desktop` 的 `rowsPerPage` 物件（`rowsPerPage.current` 等） | `rowsPerPage` 改為數字，其餘同上 |
  | `footer-mobile`、`footer-desktop` 的 `paginationInfo`、`pagination` 物件 | 直接取用裡面的欄位，短名稱同上 |

- 移除 `prepend`、`append` slot（插在每一列的 `<tr>` 內，沒有寫進文件）：多定義一欄，用 `item-{value}` 顯示內容。`body-prepend`、`body-append` 不受影響。
- `body` slot 只提供 `items`，移除數字鍵：`slotProps[0]` 改為 `slotProps.items[0]`。

**slot、事件與函式 prop 改為交出 `items` 裡的同一個物件**，不再是多帶欄位的複本：

| 移除 | 改用 |
| --- | --- |
| 列的 `checkbox` | `selection-checkbox` slot 的 `isSelected`、`clickRow` 的 `isSelected`，或以 id 查 `itemsSelected` |
| 列的 `index`（開啟 `showIndex` 時） | 跨頁的序號用 `#item-index` 的 `index`，或 `expandRow` 的第一個參數加 1。`clickRow` 的 `indexInCurrentPage` 每一頁都從 1 起算，跨頁序號要自己加上前面的筆數 |
| slot 與 `headerItemClassName` 收到的 `header.sortType`、`headers[].sortType` | `header`、`header-{value}` slot 的 `sortType` |

- **單選交出的列也是原本的物件**，先前是複本。修改 `itemsSelected`、`selectRow`、`deselectRow` 收到的列時，表格會跟著變；要放進表單編輯，先複製一份 `{ ...row }`。`clickRow` 與 `contextmenuRow` 仍是複本。
- 比對仍要用 id：重新抓資料後 `items` 是新物件，選取裡的仍是舊物件。
- 列自己有 `index` 欄位時，序號欄與 `#item-index` 一律是序號，先前會顯示列自己的值；其他 slot 收到列自己的 `index`、`checkbox`。
- 沒有 `itemKey` 而以內容識別時，`checkbox`、`index` 欄位也列入比對，先前會忽略。
- 沒有開啟對應的特殊欄時，`value` 是 `checkbox`、`index`、`expand` 的欄位當成一般欄位。

**表頭全選只影響目前範圍**：client 模式是符合搜尋與篩選的列，server 模式是當頁。

- 全選時，範圍外的選取會保留，先前整個被取代。範圍內已選的列換成 `items` 裡目前的物件，位置不變，其餘接在後面。
- 取消全選只移除範圍內的列，先前清空整個選取。要全部清空時，把 `itemsSelected` 設為 `[]`。
- `disabledRows` 停用的列不受全選與取消全選影響，並照實顯示勾選，`isSelected` 也一樣；先前按全選會移除事先選取的停用列，而且一律顯示成沒勾。
- 表頭的勾選狀態與能不能按，只看範圍內可以選的列。範圍外的選取不再讓表頭變成半選；client 模式只有目前這一頁全部停用時，表頭仍可以按。

**`updatePageItems`、`updateTotalItems` 只在列或順序改變時觸發**：

- 勾選、停用、顯示序號，以及換成新陣列但列與順序相同時，不再觸發。直接修改響應式的列照舊會觸發。
- `items` 是 `shallowRef`、直接修改列之後換成新陣列時，畫面會更新，但不再觸發。需要觸發時，把修改的列換成新物件。
- `updateTotalItems` 只在 client 模式觸發，server 模式改用 `updatePageItems`。
- 不要在這兩個事件裡修改收到的列。收到的是原本的物件，每次都寫入新值（例如 `row.meta = {}`）會不斷觸發。先前開啟選取或序號時，`updatePageItems` 收到的是複本，不會發生。

**元件實例（template ref）**：

| 移除 | 改用 |
| --- | --- |
| `clientItemsLength` | `totalItemsLength` |
| `rowsPerPageOptions` | `rowsItems` |
| `rowsPerPageActiveOption` | `rowsPerPage` |
| `updateRowsPerPageActiveOption(n)` | `updateRowsPerPage(n)` |
| 直接指定 `currentPaginationNumber`、`rowsPerPageActiveOption` | `updatePage(n)`、`updateRowsPerPage(n)`。狀態全部唯讀，直接指定沒有作用。`updatePage` 在 `loading` 時不會換頁，server 模式會送出 `update:serverOptions`；先前直接指定不受 `loading` 限制，server 模式只改畫面 |
| 型別上的 `props` | 執行時從來沒有這個成員 |

**排序與分頁**：

- **`mustSort` 預設改為 `false`**：第三次點擊表頭清除排序，回到 `items` 的順序；先前只在升冪與降冪之間切換。原因是使用端常依自己的順序預先排好資料，點過表頭就回不去。
  - 要維持先前的行為，在表格設定 `:must-sort="true"`。它不能設為全域預設值。
  - **一開始就是降冪的清單（例如最新的在前）建議加上 `:must-sort="true"`**：清除排在降冪之後，所以第一次點擊會直接清除排序。加上後第一次點擊變成升冪。
- **排序後回到第 1 頁**，與搜尋、篩選、改每頁筆數一致；先前停在原頁。
  - server 模式在同一次 `update:serverOptions` 送出 `page: 1`，自己補 `page: 1` 的程式可以刪除。
  - client 模式會送出 `update:currentPage`。
  - 要停在原頁：server 模式存回時改用原本的頁碼；client 模式綁定 `currentPage`，不存回排序後的 `update:currentPage`。
- **`hideFooter` 顯示全部列**（client 模式），先前只顯示前 25 列，而且沒有換頁方式。
  - **隱藏頁尾、自己做分頁的，要明確傳 `:rows-per-page="25"`**。全域預設值的 `rowsPerPage` 不算。
  - 資料很多時會一次全部渲染，請傳 `rowsPerPage`。
- **server 模式清除排序時送出 `undefined`**，先前是 `null`。`sortBy`、`sortType` 兩個欄位都還在，但 `JSON.stringify` 會略過它們；API 需要明確的值時，送出前寫 `sortBy ?? null`。判斷 `=== null` 的程式要改成 `== null`。`multiSort` 時仍是 `[]`。
- **預設排序的空值一律排最後**，升冪與降冪都一樣，包含 `null`、`undefined`、空字串、`NaN` 與無效的日期。先前空值當成空字串，和數字比較時等於 0，會夾在數字中間。
- **數字與文字混在同一欄時，無法比較的（例如 `5` 與 `'N/A'`）數字在前、文字在後**，降冪相反。先前視為相等，會連其他數字的順序也打亂。
- 需要其他順序時使用 `Header.sort`（見 Features）。
- **可排序但未排序的欄位，一直顯示淡色的上下箭頭**，滑過或以鍵盤移到表頭時變深；先前滑過才出現，觸控裝置看不出哪些欄位可以排序。欄寬不變。要恢復先前的外觀：`.vdt-sort-icon--inactive { opacity: 0 }`。

**展開內容改為第一次展開才建立**，先前每一列在表格掛載時就全部建立：

- 內容元件的 `onMounted` 在展開時才執行，可以直接在裡面抓資料。原本靠它預先載入的，要移到表格外面。
- 使用者收合後保留內容；**換頁、排序、搜尋、篩選或 server 模式重新載入造成的自動收合會移除內容**，再展開時重新建立，先前會保留。自動收合也不再播放收合動畫。
- 沒有 `itemKey`（也沒有 `key` 欄位）時，收合的位置換成另一列後，也會移除保留的內容。
- server 模式在 `loading` 期間換成新的列時立即收合，先前等 `loading` 結束。
- 第一次載入到資料時不再自動收合。

**`clickEventType="double"` 時，雙擊與單擊的條件一致**：

- 雙擊內建的勾選框、展開鈕、`expand-button` slot，或有 `@click.stop` 的元素，不再送出 `clickRow`；先前單擊不會送出，雙擊卻會。
- 為此加上的 `@dblclick.stop` 可以刪除。需要在這些元素上處理雙擊時，自行監聽 `@dblclick`。

**`expandColumn` 需要 `expand` slot 才會作用**，沒有時照一般欄位顯示資料。先前仍會顯示展開鈕、蓋掉那一欄的資料，並送出 `expandRow`。只想用按鈕觸發自己的動作時，改用該欄的 `item-{value}` slot。

**列資料的 `expandLoading` 欄位不再有作用**：在 `expand` slot 自行顯示載入狀態。`.vdt-expand-row__loading`、`.vdt-loading-line`、`.vdt-loading-line__bar` 隨之移除。

**數字篩選只接受整個值是數字的資料**（`>`、`>=`、`<`、`<=`、`between`）：

- 先前只取開頭的數字：`'1,234'` 當成 1、`'50%'` 當成 50、`'2026-12-31'` 當成 2026，篩選結果可能是錯的。現在一律不符合，與文件一致。`12`、`'12.5'` 這類資料不受影響。
- 需要篩選這類資料時，用 `createFilter.custom` 自己轉換，見 [filterOptions.md](docs/api/filterOptions.md#numbers)。

**型別**：

- `between` 的條件必須是 `[最小, 最大]`，其他必須是單一數字，寫錯會報錯；先前 `createFilter.number('price', 'between', 10)` 可以通過檢查，執行時找不到任何列。`NumberFilterOption` 因此改為聯集，自己包裝的函式若以同一個參數接受兩種條件，要分開處理。
- 移除 `FooterContentSlotProps`（改用 `FooterSlotProps<T>`）、`FooterPaginationSlotProps`、`FooterPaginationInfoSlotProps`、`FooterRowsPerPageSlotProps`、`UpdateSortArgument`、`TextDirection`。
- **需要 TypeScript 5.4 以上**（使用 TypeScript 時）。
- 移除 `ServerOptionsComputed`，改用 `ServerOptions`。`update:serverOptions` 的 `sortBy`、`sortType` 不再包含 `null`。
- 移除 `Header.sortType`：要顯示排序方向，使用 `header`、`header-{value}` slot 的 `sortType`。
- 移除 `SimpleFilterOption`，`comparison` 寫錯（例如把 `>=` 寫成 `=>`）時會報錯。下列寫法也會開始報錯：
  - 先建立沒有型別的陣列再 `push`：`const list = []` 改為 `const list: FilterOption[] = []`。只在外面寫 `computed<FilterOption[]>` 不夠。也可以直接回傳陣列，或使用 `createFilter`。
  - `criteria: null`：找空值用 `criteria: ''`。`null` 在執行時從來不會符合，因為空值比對前會轉成 `''`。
- `disabledRows` 與 `BodyRowDisabledFunction` 移除第二個參數 `rowNumber`，執行時從來沒有傳入。

沒有使用 `v-model` 綁定時也會改變的行為：

- 使用 `multiSort` 而 `sortBy`、`sortType` 沒有都給陣列時，現在會套用排序：
  - `:sort-by="['age']"` 沒給 `sortType` 時，先前完全不排序，現在以升冪排序。單一方向套用到每一欄，陣列中缺少的方向當成升冪。
  - `sort-by="age"`（字串）時，先前點其他欄會取代它，現在會追加成多欄排序。
- `rowsPerPage` 是 `null`、0、負數或 `NaN` 時當成沒傳，使用全域預設值或 25；先前顯示空白或少幾列。`Infinity` 仍可顯示全部列。client 模式下，使用者操作或實例方法給的無效筆數會被忽略。
- `currentPage` 小於 1、`NaN` 或不是整數時顯示第 1 頁，先前顯示空白或從一頁的中間開始。
- 沒有資料時，頁尾 slot 與元件實例的 `currentPageFirstIndex` 是 0，先前是 1（停在第 3 頁時是 51）。用它減 1 計算位移的，請用 `Math.max(0, currentPageFirstIndex - 1)`。後端不提供總筆數但有資料時不變。
- `rowsPerPage` 的全域預設值或沒有綁定的 prop 在掛載後改變時，筆數選單不再多出新的數字；筆數本身原本就不會變。
- 以實例方法改每頁筆數後立刻換頁時，會保留指定的頁碼，先前會回到第 1 頁。

型別放寬，執行結果不變，但下列寫法會出現型別錯誤：

- `Header.fixed` 新增 `'left'`、`'right'`：把 `header.fixed` 指定給 `boolean` 變數。
- `LocaleName` 新增 `en-US`、`ja-JP`、`ko-KR`：以 `Record<LocaleName, …>` 列出每個語系。
- `mode` 新增 `'auto'`：把 `DataTableProps['mode']` 指定給只有 `'light' | 'dark'` 的變數。
- `StringFilterOption` 的 `criteria` 新增 `number`、`boolean`：把它指定給 `string` 變數。

### Features

- **設定錯誤會提示**：開發時以 `console.warn` 顯示，同一個表格的同一個問題只出現一次；正式環境不檢查也不顯示。包含用了 v4 移除的 prop、事件與 slot、`itemKey` 重複或不存在、server 模式沒有 `serverItemsLength`、缺少搭配的設定（例如 `clickRowToSelect` 沒有 `itemsSelected`），以及不存在的 `locale`、`theme`，共 10 種代碼。
  - 實例方法 `getConfigurationIssues()` 回傳 `{ code, message }` 的陣列，正式環境也能呼叫。新增型別 `ConfigurationIssue`、`ConfigurationIssueCode`。
  - **測試遇到 console 警告就失敗的專案，升級後可能變紅**，請依訊息修正。
  - 先前 `theme` 傳錯顏色的警告沒有隨套件出貨，使用端看不到，現在一併包含。
  - 完整清單見 [reference.md](docs/api/reference.md#configuration-issues)。
- **欄位可以自訂排序**：`Header` 新增 `sort`，收到兩整列，用來依語言排序中文、依等級排序，或排序由多個欄位組成的欄位，例如 `sort: (a, b) => collator.compare(a.name, b.name)`。只寫升冪，降冪由表格反轉；只適用於 client 模式。
  - `Header` 可以標註列型別 `Header<User>[]`，既有的 `Header[]` 不用改。
  - 完整規則見 [reference.md](docs/api/reference.md#sorting)。
- **頁碼、每頁筆數與排序可以用 `v-model` 控制**：`v-model:current-page`、`v-model:rows-per-page`、`v-model:sort-by`、`v-model:sort-type`，適合把狀態存進網址或從外部重設。只適用於 client 模式，server 模式仍使用 `serverOptions`。
  - 同時傳 prop 並接上對應的 `update:` 事件才算綁定，四個各自判斷。只傳 prop 時與先前相同，只當初始值。
  - 以使用端的值為準：收到事件不更新值，就可以擋下或改寫這次操作。
  - 排序、搜尋、篩選或改每頁筆數時回到第 1 頁並通知；同一次更新也改了 `currentPage` 時，以使用端給的為準。頁碼不存在時會修正並通知。
  - 新增事件 `update:currentPage`、`update:rowsPerPage`、`update:sortBy`、`update:sortType`，沒有綁定時也會送出，可以只監聽。
  - 完整規則見 [reference.md](docs/api/reference.md#controlling-page-and-sort)。
- **展開的列可以從外部控制**：`v-model:expanded-keys` 是展開中的列的 `itemKey` 值，例如 `[1, 5]`，可以做到預設展開、全部展開、一次只展開一列，或把狀態存進網址。client 與 server 模式都適用。
  - 綁定時表格不會自動收合，由使用端決定；收到事件不更新值，就可以擋下展開或收合。只傳 prop 時當初始值，之後照常自動收合。
  - 新增事件 `update:expandedKeys`，沒有綁定時也會送出。`expandRow` 仍只在使用者展開時觸發，從外部展開不會。
  - 完整規則與範例見 [reference.md](docs/api/reference.md#controlling-the-expanded-rows)。
- **`rowExpandable` 指定哪些列可以展開**：回傳 `false` 的列不顯示展開鈕，點列也不展開。先前無法隱藏個別列的展開鈕。
- **展開與收合的動畫時間可以調整**：CSS 變數 `--vdt-expand-duration`，可設在 `:root` 或單一表格，設成 `0s` 關閉動畫。預設由 0.2 秒改為 0.25 秒。
- **表頭的 `fixed` 可以直接寫方向**：`fixed: 'right'` 取代 `fixed: true, fixedPosition: 'right'`，`fixed: true` 仍等於左側。`fixed` 寫了方向時忽略 `fixedPosition`。`fixedPosition` 標記為棄用，仍然有效。
- **內建語系加入 `en-US`、`ja-JP`、`ko-KR`**：可以與 `@tiaohsun/vue-datepicker` 共用同一個語系值。`en-US` 與 `en` 是同一個語系。日文與韓文沒有經過母語者確認。
- **`mode="auto"`**：跟隨系統的深淺模式，也跟隨頁面的 `.dark` 與 `[data-tia-mode]`。可以設為全域預設值，或只用在單一表格。
- **`=`、`!=` 篩選條件的型別接受數字與布林值**，包含 `createFilter.string`；執行時原本就可用。
- **Tailwind 4 的 class 可以加寬欄位**：`headerItemClassName`、`bodyItemClassName` 回傳 `min-w-20` 這類 class 時，先前會被元件自己的欄寬規則蓋過。
- **`header`、`header-{value}` slot 新增 `sortType`**：`'asc'`、`'desc'` 或 `'none'`，不可排序的欄位也是 `'none'`。
- **可以從 CDN 直接載入**：新增 `dist/index.umd.js`，全域變數是 `VueDataTable`，元件是 `VueDataTable.default`，用法見 [reference.md](docs/api/reference.md#without-a-bundler)。先前的 `.cjs` 在 jsDelivr 會被瀏覽器拒絕執行。`import` 與 `require` 不變。
- **勾選框有名稱**：螢幕報讀器會唸出「全選」，以及「選取此列」加上該列第一個資料欄的內容（依畫面順序，左側固定欄在前，並略過 `expandColumn`）。先前只會唸「核取方塊」。`DataTableLocale` 新增選填的 `selectAllLabel`、`selectRowLabel`。
- `reference.md` 新增[欄位對齊](docs/api/reference.md#align-columns)與[顯示、隱藏欄位](docs/api/reference.md#show-and-hide-columns)的範例，並說明有任何固定欄時不需要 `fixedCheckbox`。

### Bug Fixes

- **表格改寫使用端的資料**：列有 `class`、`style` 欄位、使用 `item-{value}` 或 `expand` slot，而且沒有開啟選取與序號時，`items` 裡的物件會直接被改寫。其他情況下，slot 收到的值也不對，例如 `style: 'modern'` 變成 `{}`。
- **沒有 `itemKey` 時，展開內容可能是別列的**：換頁後再展開，或 server 模式的新資料比 `loading` 先到時，看到的是先前那一列的內容狀態，例如輸入到一半的文字。
- **`expand-button` slot 的 `toggle()` 拋出錯誤**：不帶參數時拋出錯誤，搭配 `expandColumn` 時無法展開。現在 `toggle`、`toggle($event)`、`toggle()` 都是點一下切換一次，也不會觸發 `clickRow`。
- **`value` 是空字串的欄位變成展開鈕欄**：現在當成一般欄位。
- **`expand` slot 消失後留下空白的展開列**。
- **`rowsPerPage` 是 `Infinity` 時顯示錯誤**：序號與資料範圍顯示 `NaN`，手機版頁數顯示 `1 / 0`，展開一列會全部展開。
- **沒有資料時，頁尾顯示 `1–0 of 0`**：現在是 `0–0 of 0`，包含搜尋或篩選後沒有結果，client 與 server 模式都一樣。自訂頁尾拿到的 `currentPageFirstIndex` 也一併修正。
- **沒有資料時，手機版頁數顯示 `1 / 0`**：總頁數是 0 時只顯示目前的頁碼。`maxPaginationNumber` 仍是 0。
- **預設排序遇到 `NaN` 或無效的日期時，其他列的順序也被打亂**：例如 `3, NaN, 1, 2` 排不出 `1, 2, 3`。
- **多欄排序遇到時間相同的日期，不會比較下一欄**：先前把兩個時間相同的 `Date` 當成不同。
- **`v-model:server-options` 存回 `ref<ServerOptions>` 有型別錯誤**：使用端開啟 `strictTemplates`，或在自己的處理函式裡指定時會發生。
- **凍結的列拋出錯誤**：以 `Object.freeze()` 凍結的列有 `class`（陣列或物件）、`style` 欄位時，使用上述 slot 會讓表格無法顯示。
- **slot 多帶 Vue 內部的 `ref_for`**：`item-*`、`header-*`、`expand`、`selection-checkbox`、`expand-button` 不再帶有。
- **在 `updatePageItems`、`updateTotalItems` 裡更新狀態造成無限迴圈**：模板寫 `:items="rows.filter(…)"` 這類每次重繪都產生新陣列的寫法，現在可以正常使用。每次都建立新物件的寫法（`rows.map((r) => ({ ...r }))`）仍會無限迴圈，請改用 `computed`。
- **沒有設定 `searchField` 時，搜尋 `null`、`undefined` 會找到空的欄位**：`null` 與 `undefined` 現在當成空白，與設定 `searchField` 時一致。
- **表頭文字是 `checkbox` 的欄位變成全選勾選框**：現在照常顯示文字。
- **server 模式多欄排序，`sortType` 比 `sortBy` 短時，缺少的欄位點了沒有反應**：現在當成未排序，可以點擊。
- **`loading` 期間搜尋、篩選或改每頁筆數不會回到第 1 頁**：現在 `loading` 只擋使用者換頁。
- **使用者改每頁筆數時，`updatePageItems` 多送出一次**：先前會先送出舊頁碼的列，再送出第 1 頁的列，現在只送出第 1 頁的。
- **每頁筆數選單無法用鍵盤選擇**：現在可用上下鍵、Home、End 移動，Enter 或空白鍵選取，Esc 或 Tab 關閉。按鈕的名稱包含「每頁筆數」文字，先前只有數字。外觀與既有的 class 不變，新增 `.vdt-rows-option--active` 標示目前移到的選項。
- **載入遮罩蓋不住固定欄，捲動後會離開畫面**：現在固定欄與展開內容裡的表格也會蓋住，載入圖示留在可視範圍的中央。先前往下捲之後看不到遮罩，固定欄的按鈕也點得到。sticky 表頭維持原樣，載入中仍可操作。
  - `.vdt-loading-overlay` 與 `.vdt-loading-overlay__inner` 之間多了一層 `.vdt-loading-overlay__viewport`，用 `>` 選取內層的樣式要跟著改；載入中的容器新增 `.vdt-table-container--loading`。
  - 遮罩只擋滑鼠，鍵盤仍可操作表身的按鈕；需要防止重複送出時，請在按鈕加上 `:disabled="loading"`。
- **`fixedPosition` 寫了 `'left'`、`'right'` 以外的值時，整欄消失**：現在當成左側。
- **深色模式的捲軸顏色**：跟隨系統或 `[data-tia-mode="dark"]` 變深的表格，現在與 `mode="dark"` 使用相同的捲軸顏色；深色頁面或深色表格裡的淺色表格改用淺色捲軸。
- **展開鈕欄的表頭沒有名稱**：加上只給螢幕報讀器的文字，與展開鈕相同，跟著 `locale`，可用 `localeOverrides.expandRowLabel` 覆寫。畫面不變，但比對表頭文字的測試要更新。
- **執行中由 client 切到 server 模式時，頁碼沒有採用 `serverOptions.page`**：現在立即顯示指定的頁碼。反過來切到 client 模式時，採用綁定的 `currentPage`、`rowsPerPage`、`sortBy`、`sortType`。
- **`serverOptions` 的 `page`、`rowsPerPage` 是字串時，按下一頁得到錯誤的頁碼**，例如第 2 頁變成 21：現在先轉成數字。
- **表格放在窄的位置時，頁尾被切掉**：先前只看螢幕寬度。現在表格不足 560px 時也改用簡化頁尾，`pagination`、`rows-per-page`、`footer-desktop` slot 在這個寬度不顯示。
- **固定欄無法用 `bodyItemClassName` 改底色**。請用不透明的顏色，否則會透出底下捲動的內容。
- **深色表格裡的原生輸入框、下拉選單與按鈕是淺色**：現在跟著表格的深淺。要維持淺色：`.vdt-table-wrapper { color-scheme: light }`。
- **深色模式的每頁筆數選單看不清楚已選的選項**：`--color-vdt-primary-strong` 在深色時改為調亮。
- **樣式與頁面互相影響**：頁面上同名的 `.fixed-column` 會被清掉底色；表格外層有 `group` class 時，滑過就讓所有排序圖示變深。
- **Windows 高對比模式看不出已勾選的列、目前頁碼與焦點**。
- **展開鈕不好點**：可點的範圍由 16px 加大到 24px，外觀與列高不變。
- **系統設定減少動態效果時，捲動仍有動畫**。
- **點表頭時，頁面收不到點擊**：使用端「點外面就關閉」的選單不會關閉。現在與點資料列相同。包住表格的元素有自己的 `@click` 時，會開始收到，不需要時在該處忽略 `.vdt-thead` 裡的點擊。
- **欄位的 `value` 與勾選（`checkbox`）、序號（`index`）、展開鈕（`expand`）欄同名時，跟著一起被固定**，固定的位置也會錯。`value` 相同的兩欄也是。
- **每頁筆數選單被視窗底部切掉**：先前固定以表格下方不足 100px 判斷，選項多時會切掉一部分。現在依選單的實際高度與上下的空間決定。
- **server 模式的頁碼超出總頁數時，列出不存在的頁碼**：例如刪除資料後，共 8 頁而 `page` 是 12 時顯示 `1 … 11 12 13 … 8`。現在只列出存在的頁碼，`isLastPage` 是 `true`，`prevPage()` 回到最後一頁；沒有列時範圍顯示 `0–0`，先前是 `111–80`。`page` 仍由使用端決定，元件不會自動修正。
- **螢幕報讀器把每個收合的展開列讀成空白的列**，圖示也被當成圖片。
- **載入圖示的樣式無法直接覆寫**：`.vdt-loading`、`.vdt-loading__ring` 現在與其他 class 相同，不需要提高權重。動畫名稱由 `ring` 改為 `vdt-loading-ring`。
- **橫向捲動離開或回到最左側時，每一列都重繪**：一頁 1000 列、12 欄時約 76ms，現在約 1ms。
- 沒有設定 `tableNodeId` 時，`<table>` 不再帶有空的 `id`。
- **`items`、`headers` 或 `searchValue` 是 `null` 時拋出錯誤**：例如 API 還沒回傳，或搜尋框清除後變成 `null`。現在當成沒有資料、沒有搜尋；`searchValue` 是數字時當成文字。`serverItemsLength` 是 `null` 時當成 0。
- **同一個 id 在多頁重複出現時，換頁後留下上一頁的列**：每頁 4 列的表格可能變成 6 列。現在畫面一律正確，`itemKey.duplicate` 的提示照舊；重複的列仍會一起勾選、一起展開。
- **`serverOptions` 裡自己加的欄位在換頁、排序後消失**：例如 `keyword`。現在 `update:serverOptions` 原樣送回。
- **server 模式多欄排序，`sortBy` 與 `sortType` 長度不同時方向錯位**：新加入的方向會記到別的欄位。現在先移除沒有方向的欄位。
- **server 模式送出無效的頁碼與筆數**：`page` 是 0 時，上一頁會送出 -1；自訂頁尾傳入字串、`NaN` 時也原樣送出。現在與 client 模式一致：無效的頁碼當成第 1 頁，無效的筆數不處理，字串轉成數字。
- **表格外層有 `checkbox` 或 `expand-button` class 時，點列沒有反應**：現在只看列裡面的元素。
- **搜尋 `object` 會找到所有含巢狀物件的列**：比對到的是 `[object Object]`。現在略過沒有自訂 `toString` 的物件，陣列與日期照常比對。
- **自動補進每頁筆數選單的筆數排在最前面**：`:rows-per-page="30"` 時顯示 30、25、50、100。現在 `rowsItems` 由小到大時依序插入，其他順序維持排在最前面。
- **自訂的 `footer-mobile`、`footer-desktop` 在任何寬度都顯示**，兩個都自訂時同時出現。現在只在各自的版面顯示；自己寫的隱藏規則可以刪除。
  - `.vdt-footer` 與 `.vdt-footer-mobile`、`.vdt-footer-desktop` 之間因此多了一層 `<div>`，沒有自訂 slot 時也一樣。用 `>` 選取的樣式改用空格，例如 `.my-table .vdt-footer-desktop`。
- **沒有開啟選取時，`clickRowToSelect` 仍送出事件**：`v-model:items-selected` 存回陣列後，勾選欄就自己出現。現在沒有作用，要處理點列請用 `clickRow`。
- **內容相近的列被當成同一列**（沒有 `itemKey` 與 `key` 欄位時）：例如 `{ a: 'x|b:y' }` 與 `{ a: 'x', b: 'y' }`，選一列會勾到兩列。
- **每頁筆數是小數時，出現空白頁與小數序號**：現在當成沒傳。
- **搜尋時拋出錯誤**：有欄位無法轉成文字時，例如 `Object.groupBy` 的結果。現在略過該欄位。
- **只剩固定欄時多出 36px 的捲動範圍**，連帶出現溢出提示與多餘的 Tab 停留點；展開內容裡的表格沒有溢出，卻跟著外層顯示固定欄陰影。
- **自建語系的文字是 `undefined` 時，按鈕與勾選框沒有名稱**：現在改用英文。
- **`theme` 是 `constructor` 這類名稱時，主色失效而且沒有提示**。

## [3.3.1] - 2026-12-29

### Bug Fixes

- **server 模式的每頁筆數選單沒有列出目前的筆數**：`serverOptions.rowsPerPage` 不在 `rowsItems` 內時（例如 20，預設選單是 25、50、100），現在會自動加入，與 client 模式一致。先前使用者切換到其他筆數後就選不回來。已經自行加進 `rowsItems` 的不受影響。
- **`alternating=false` 時，展開內容仍有交替底色**：現在與所屬的列相同。以 `bodyExpandRowClassName` 指定的底色仍然有效。
- **收合的展開內容仍可用鍵盤聚焦**：裡面的按鈕與連結現在只有展開時才能聚焦。
- **展開動畫開頭停頓**：改為 `0.2s ease-out`（先前是 `0.3s ease-in-out`）。系統設定「減少動態效果」時不播放。

## [3.3.0] - 2026-12-29

**升級前請確認**：

- 使用 `customize-headers` slot 時，內建表頭不再出現。先前兩個表頭會同時顯示；已經加 `hideHeader` 避開的寫法不受影響。
- server 模式加上 `multiSort` 時，點擊表頭送出的 `sortBy`、`sortType` 一律是陣列。先前沒有給初始陣列時送出字串，而且只能排一欄。
- `clickRowToExpand` 需要 `expand` slot 才會作用。先前沒有 slot 時仍送出 `expandRow`，並多出一列空白。
- 展開狀態改以 `itemKey`（或列資料的 `key` 欄位）記錄。這個值必須唯一，重複的列現在會一起展開。
- 頁碼按鈕外層不再有 `role="navigation"` 與 `aria-label="Pagination"`。如果測試用這個標籤找元素，請改用外層的 `Pagination navigation`。
- `expand` 與頁尾 slot（`footer-desktop`、`footer-mobile`、`rows-per-page`、`pagination-info`、`pagination`）內沒有指定顏色的文字，改用表格的文字色，先前沿用頁面的文字色。用 `bodyExpandRowClassName`、`footerClassName` 指定的顏色仍然有效；`footer-content` 取代整個頁尾，不受影響。

### Features

- **全域預設值**：`app.use(DataTable, { defaults })` 一次設定所有表格共用的外觀、語系與每頁筆數，不必在每個表格重複。
  - 可設定 `theme`、`mode`、`alternating`、`noHover`、`borderRow`、`borderCell`、`fixedHeader`、`showScrollHint`、`locale`、`localeOverrides`、`rowsPerPage`、`rowsItems`。
  - 表格自己的 prop 優先，包含明確傳 `false`；各頁自行 import 元件時也有效；傳入 `reactive` 物件可動態切換。
  - 表格的 `locale` 與全域不同時，不套用全域的 `localeOverrides`。
  - 新增型別 `DataTableDefaults`、`DataTablePluginOptions`。
  - 不設定時行為不變。唯一差別是從 template ref 讀 `$props` 時，上述 prop 沒傳會得到 `undefined`，而不是內建預設值。

- **無障礙標籤支援多語系**：分頁區、上一頁、下一頁與展開鈕的標籤跟著 `locale`，先前固定是英文。`DataTableLocale` 新增選填的 `paginationLabel`、`previousPageLabel`、`nextPageLabel`、`expandRowLabel`。

### Bug Fixes

- **資料改變後展開到錯的列**：展開狀態改以 `itemKey`（或 `item.key`）記錄，插入或移除其他列時跟著原本的列。沒有識別欄位時仍以位置記錄。
- **server 模式由使用端改 `serverOptions.rowsPerPage` 時，頁尾沒有跟著改**：現在每頁筆數與頁碼會同步更新，不會再送出事件。
- **`customize-headers` slot 沒有取代內建表頭**。
- **server 模式的 `multiSort` 沒給初始陣列時，退回單欄排序**。
- **`contextmenuRow` 的 `indexInCurrentPage` 永遠是 0**：現在與 `clickRow` 相同。
- **`localeOverrides` 內值為 `undefined` 的 key 會讓文字變成空白**：現在視為沒有設定。
- **分頁區有兩層重複的導覽區域**：頁碼按鈕外層的 `role="navigation"` 已移除，螢幕報讀器只會唸一次。
- **頁碼無法用鍵盤操作**：現在可以用 Tab 聚焦、Enter 或空白鍵切換，目前頁有 `aria-current="page"`，換頁後焦點留在選到的頁碼。
- **深色模式下展開內容與自訂頁尾可能是黑字深底**：現在使用表格的文字色。
- **單列勾選、`clickRow` 與 `contextmenuRow` 會弄丟資料自己的 `index`／`checkbox` 欄位**：現在交回完整的資料，與表頭全選一致。
- **Safari：表頭與表身都由使用端取代時，欄寬被壓縮**：`hideHeader` 或 `customize-headers` 搭配 `body` slot 時，每一欄都有設定 `width` 時，現在會維持寬度並橫向捲動。
- **`header` slot 的 `sortable` 可能是 `undefined`**：沒有設定時現在是 `false`，與文件和型別一致。
- **用 `v-if` 控制的 slot 在掛載後才出現時沒有作用**：影響 `expand` 的展開欄、`body` 與頁尾的 slot。
- **沒有載入 `vite/client` 型別的專案，匯入 `style.css` 時出現 TS2882**：套件現在附上型別宣告。

### Deprecated

- `DataTableInstance` 的 `props`：執行時從來沒有這個成員，將在 v4 移除。

### Docs

- `reference.md` 補充：`hideFooter` 不會關閉分頁，只會顯示前 `rowsPerPage` 筆。

## [3.2.3] - 2026-12-23

修正既有缺陷，沒有新增 API。

**升級前請確認**：

- 套件的 CSS 不再改變表格以外元素的邊框色。如果頁面上有沒指定顏色的邊框（例如 Tailwind 4 只寫 `border`，或原生的 `<input>`），先前會變成表格的灰色，現在恢復成瀏覽器或你自己樣式的顏色。表格內（包含 slot 內容）不變。
- Safari 的欄位現在會維持 `Header.width`，總寬超過容器時改為橫向捲動，與其他瀏覽器一致；先前是壓縮欄位。
- client 模式的頁碼超出範圍時，現在會退到最後一頁；`items` 暫時為空陣列時保留頁碼。先前停在不存在的頁，顯示空資料訊息。

### Bug Fixes

- **Safari 不理會 `Header.width`**：欄位被壓縮到容器內，表格不會橫向捲動，捲動提示與 `scrollRegionLabel` 也不會出現。使用端用 CSS 設定的 `min-width` 仍然優先。
- **開始橫向捲動時，左側固定欄會位移**：固定位置改用實際欄寬計算。先前用宣告的寬度，checkbox 欄（宣告 36px、實際 52px）旁的固定欄會先左移 16px；內容比 `width` 寬的固定欄也有同樣問題。
- **用空白鍵勾選後，螢幕報讀器唸出相反的狀態**：原生 checkbox 的 `checked` 沒有跟著改變。
- **鍵盤無法操作表頭全選，表頭 slot 內的輸入框無法輸入空格**：表頭攔截了內部元素的空白鍵與 Enter。現在只處理焦點在表頭本身時的按鍵。
- **套件的 CSS 改變整個頁面的邊框色**：一段 `* { border-color }` 沒有限定在表格內。
- **沒有 CSS reset 時，按鈕使用瀏覽器預設的文字顏色與字型**：深色模式下「每頁筆數」幾乎看不見。頁面有 CSS reset（例如 Tailwind）時外觀不變。
- **`filterOptions` 在模板內寫成字面值時，父層重繪就跳回第 1 頁並收合展開列**：現在以內容比較。`searchField` 寫成陣列字面值時收合展開列的問題一併修正。自訂比較函式仍以參考比較，請定義在模板之外。就地修改響應式的 `filterOptions` 現在也會回到第 1 頁，與換成新陣列一致。
- **資料變少後停在不存在的頁**（client 模式）：`items` 變少、切換 `searchType` 使結果變少，或 `currentPage`、`updatePage()` 指定的頁不存在時，改為顯示最後一頁。
- **就地修改 item 後，搜尋仍比對舊內容**：移除搜尋字串的快取。搜尋全部欄位時每次比對會變慢，以 1 萬筆、6 個欄位的響應式資料量測約 15 ms；資料量大時請用 `searchField` 限定欄位（單一欄位約 1 ms）。
- **頁面的 `data-tia-mode="light"` 擋不住系統的深色模式**：外層指定淺色時，沒有設定 `mode` 的表格現在維持淺色。
- **更正 `itemsSelected` 的型別說明**：表頭全選會取代整個選取，取消全選會清空；行為沒有改變。
- **`skipLibCheck: false` 的使用端看到 `theme.css` 的型別錯誤（TS2882）**，並移除型別檔內無法解析的 `@/` 路徑。

## [3.2.2] - 2026-12-16

重新發布 3.2.1 的內容，補齊缺少的型別檔。**使用 TypeScript 的專案請跳過 3.2.1，直接升級到這一版。**

### Bug Fixes

- **3.2.1 的 npm 套件缺少 14 個型別宣告檔**（包含 `dist/types/public.d.ts`）：slot 與事件 payload 推導不出型別，`vue-tsc` 會報錯，開啟 `skipLibCheck` 也一樣。執行時的 JS 與 CSS 不受影響。原始碼沒有問題，是發布時的 build 產物不完整，原因未能確定；現在打包前會檢查 `dist`，缺檔就中止。

## [3.2.1] - 2026-12-16

修正六個既有缺陷，沒有新增 API。

**升級前請確認**：如果你在 `:root` 設過 `--color-vdt-primary` 或 `--tia-theme-primary`，又沒有傳 `theme`，表格主色會從 indigo 變成你設定的顏色（先前設了沒有作用）。兩者都沒設的話，顏色不變。

### Bug Fixes

- **在 `:root` 設定的主色沒有作用**：`theme` 的預設值 `'indigo'` 讓每個表格都寫入 inline 的 `--color-vdt-primary`，蓋掉 README 教的全域換色。現在沒傳 `theme` 時不寫 inline style，改由 CSS 變數決定（預設仍是 indigo）；有傳 `theme` 的表格不受影響。`footer-content` slot 的 `theme` 在沒傳時因此是 `undefined`（型別原本就是選填）。
- **第 2 頁起，展開的列無法收合**：展開鈕與 `clickRowToExpand` 都受影響。`expandRow` 事件的內容不變。同時修正沒有 `itemKey`／`key` 且兩列內容相同時，點後一列卻展開前一列。
- **搜尋中切換 `searchField` 仍比對舊欄位**：現在會以新欄位重新搜尋，並回到第 1 頁（與 `searchValue` 改變時相同）。沒有搜尋字串時不換頁；傳入內容相同的新陣列（模板寫 `:search-field="['name']"`）也不換頁。
- **自訂 checkbox 搭配 `clickRowToSelect` 時，一次點擊切換兩次**：`selection-checkbox` slot 裡的元素若沒有自行 `@click.stop`，點擊會同時觸發 `toggleSelectItem` 與點列選取，等於沒選到。現在一次點擊只切換一次，涵蓋 `@click`、原生 checkbox 的 `@change` 與 `<label>`；只用來顯示狀態的 checkbox 仍可靠點列選取。`clickRow` 事件照舊觸發。
- **橫向捲動時頁尾的陰影沒有出現**：原本用 Tailwind 的 `shadow-sm`，出貨的 CSS 沒有這個 class。改為 `.vdt-footer--shadow`，與表格容器的陰影相同。
- **沒有 CSS reset 的頁面，頁尾會超出表格右邊**：樣式以 `border-box` 設計，卻依賴使用端的 reset（例如 Tailwind preflight）。現在套件自己的 `.vdt-*` 元素都設為 `box-sizing: border-box`，checkbox 與頁碼按鈕在這類頁面多出的 2px 也一併修正。已有 `border-box` reset 的頁面外觀不變；slot 內使用端自己的元素不受影響。

## [3.2.0] - 2026-12-16

讓使用者與 AI coding agent 不必讀原始碼就能正確使用：列資料型別推導、完整且隨套件出貨的 API 文件，並修正幾個「文件寫的與實際行為不符」的問題。**執行時沒有破壞性變更**：只有下列 Bug Fixes 與新增的 slot props。型別層面保留了元件註冊與 `InstanceType` 等既有用法，但**模板可能出現新的型別錯誤**，見下方。

**升級前請確認**（2026-12-30 補充）：使用 TypeScript 時，既有模板的 `vue-tsc` 檢查可能會失敗。slot 的參數先前實際上是 `any`，現在依 `items` 的列型別檢查，執行結果不變。常見的是：

- 可能是 `null` 的欄位傳給不接受 `null` 的屬性：`:title="item.note"` 出現 TS2322，改成 `:title="item.note ?? undefined"`。
- 把列傳給參數型別不符的函式。
- 欄位名稱寫錯。

### Features

- **泛型元件 `DataTable<T>`**：列型別由 `items` 推導（`T` 預設 `Item`，未標註型別的使用者不受影響）。`item-{value}`、`item`、`expand`、`selection-checkbox`、`body*`、`footer-content` 等 slot props 與 `clickRow`、`selectRow`、`update:itemsSelected` 等事件 payload 都是 `T`，`row.nmae` 這類錯字會被 `vue-tsc` 擋下。
  - `DataTableProps`、`DataTableSlots`、`DataTableEmits`、`ClickRowArgument`、`BodyRowClassNameFunction`、`BodyRowDisabledFunction` 改為帶預設值的泛型（`<T extends Item = Item>`），既有不帶型別參數的寫法不變。
  - 相容層：預設匯出的型別同時保留 `app.component('DataTable', DataTable)` 與 `InstanceType<typeof DataTable>` 的既有用法（見 `src/index.ts` 註解）。
- **slot 在使用端有型別檢查**：3.1 以前 `DataTableSlots` 寫成「slot 名稱 → props 物件」，vue-tsc 推導不出來，模板裡的 slot props 實際上都是 `any`。新增 `DataTableSlotFunctions<T>` 供 `defineSlots` 使用；`DataTableSlots` 型別名稱與形狀維持不變，仍可用來標註自己的程式。
- 補齊頁尾 slot 型別：`rows-per-page`、`footer-desktop`、`footer-mobile`、`footer-content`（新匯出 `FooterSlotProps`、`FooterContentSlotProps`、`FooterPaginationSlotProps`、`FooterPaginationInfoSlotProps`、`FooterRowsPerPageSlotProps`），並匯出 `DataTableEmits`。
- `PaginationInfo`（`body-prepend` / `body-append` 的 `pagination`）新增 `updatePage`；`body-prepend` 執行時也開始提供（原本只有 `body-append` 有）。
- 公開型別的 JSDoc 改為英文，並補上每個 prop 的 `@default` 與模式說明（`itemsSelected` / `serverOptions` 以 `null` 與否切換模式、哪些 prop 只在掛載時讀取）。

### Bug Fixes

- **`pagination-info` slot 拿不到文件寫的欄位**：文件與型別一直寫 `{ firstIndex, lastIndex, total, separator }`，執行時卻只提供 `currentPageFirstIndex` 等長名稱，照文件寫會得到 `undefined`。現在兩組名稱都提供。
- **`body` slot 收到的不是陣列**：原本 `v-bind` 一個陣列，slot 實際收到 `{ 0: row, 1: row, … }`，文件範例的 `items.map` 會出錯。現在提供 `{ items }`，並保留數字鍵以相容既有寫法。
- **列的 vnode key 忽略 `itemKey`**：原本是 `item.key || index`，只設 `itemKey` 時退回索引，排序／篩選後 slot 內有狀態的元件（輸入框等）會對到錯的列；`key` 為 `0` 時也被誤判。改為 `itemKey` 欄位 → `item.key`（含 0）→ 索引。
- **發布的型別宣告缺檔**：`src/types/internal.d.ts` 是 `.d.ts` 輸入檔，tsc 不會輸出它，但 `dist/types/public.d.ts` 會 import 它。使用端（`skipLibCheck: true` 時）的 `ServerOptionsComputed` 與 `clickEventType` prop 型別因此靜默變成 `any`；`skipLibCheck: false` 時直接報錯。改名為 `internal.ts`，`dist/types/internal.d.ts` 正常輸出。
- **替換 `disabledRows` 函式後全選狀態不更新**：composable 收到的是 setup 當下的函式快照，表頭全選的三態、全選結果與列 checkbox 仍用舊函式。改為傳 ref。

### Deprecations

- `preventContextMenuRow` 從未被實作（不論設定與否都沒有作用），標註為 deprecated。需要阻止瀏覽器右鍵選單時，請在 `@contextmenu-row` 處理函式呼叫 `event.preventDefault()`。

### Docs

- 新增 **`docs/api/reference.md`**：完整、自給自足的英文 API 參考（所有 props 的型別與預設值、`Header`、事件、slot、實例成員、`createFilter`、樣式 hook、常見情境範例、常見錯誤、不支援的功能）。
- **`docs/api/` 與 `CHANGELOG.md` 隨 npm 套件出貨**（`files` 加入兩者），安裝後可在 `node_modules/@tiaohsun/vue-datatable/docs/api/` 離線閱讀。
- README 中英文重寫：先講用途與快速開始，新增「給 AI coding agent」段落與可貼進使用端 `AGENTS.md` 的範本、「從 vue3-easy-data-table 轉過來」差異清單；fork 歷史移到文末。移除「完整 Props 請見原專案文件站」的外部連結（該站已停止維護）。
- `docs/api/slot.md` 補上頁尾 slot 與 3.2.0 的 slot 修正說明；內建色名數量改為不寫死數字（實際 26 個）。
- **server-side 模式的行為寫清楚**（`reference.md`、JSDoc），並以測試鎖住：掛載時不 emit `update:serverOptions`（首次請求由使用端發出）；切換每頁筆數回到第 1 頁、排序**保留**目前頁碼；`rowsItems` 須包含 `serverOptions.rowsPerPage`（server 模式不會自動加入）；全選只選本頁；`itemsSelected` 不會被表格清除；清除排序後 emit 的 `sortBy` / `sortType` 是 `null`。行為皆未改變，只是過去沒有記載。
- **深色模式提醒**：未指定 `mode` 時表格會跟隨作業系統的深色模式；宿主沒有深色主題時應設 `mode="light"`（README、`reference.md` Pitfalls、`theme.md`、README 的 agent 範本）。
- 註明 client 端排序以字元碼比較字串（中文不是依筆畫或注音），以及需要語系排序時的做法。

## [3.1.0] - 2026-09-14

水平溢出偵測與可及性。**新 API 全部 opt-in**：未傳新 props 時，除了下列「右側固定欄陰影」修正之外，外觀與行為不變。唯一的相容性要求是 `vue` 需 ≥ 3.5（見 Peer Dependencies）。

### Peer Dependencies

- `vue` peerDependency 由 `^3.4.0` 提升為 **`^3.5.0`**：提示列 id 改用 Vue 3.5 的 `useId()`（SSR 與 hydration 一致）。Vue 3.5 已發布超過兩年；仍使用 3.4 的專案請先升級 Vue。同一頁面掛載多個 Vue app 時，請以 `app.config.idPrefix` 區分各 app 的 id。

### Features

- **水平溢出偵測**：以 `ResizeObserver` 同時觀察 `.vdt-table-container` 與 `<table>`（表格內容變寬時容器尺寸不一定會變），判斷 `scrollWidth - clientWidth > 1`；items / headers / 分頁變動後於 `nextTick` 重量。SSR 不執行量測，沒有 `ResizeObserver` 的環境退回 `window` resize。
  - 元件實例公開唯讀 **`hasHorizontalOverflow`**（`defineExpose`）。
  - 狀態改變時 emit **`update:hasHorizontalOverflow`**（以 `@update:has-horizontal-overflow` 監聽；沒有對應 prop，請勿用 `v-model`）。
- **`scrollRegionLabel` prop**：有傳入且溢出時，容器加上 `tabindex="0"`、`role="region"`、`aria-label`；未溢出時不加，避免多餘的 Tab 停留點。聚焦後使用**瀏覽器原生**方向鍵捲動（Chromium 實測足夠，元件不攔截按鍵，表格內輸入框與可排序表頭的鍵盤操作不受影響）。新增 `:focus-visible` 外框（`--color-vdt-primary`）。
- **`showScrollHint` prop**（預設 `false`）：溢出時在表格上方顯示 `.vdt-scroll-hint` 提示列，並以 `aria-describedby` 連到容器。
- **`scroll-hint` slot**（slot props：`{ hasHorizontalOverflow }`）完全自訂提示內容；`DataTableSlots` 型別同步更新。
- **i18n**：`DataTableLocale` 新增選填 `horizontalScrollHint`，三個內建語系皆已提供，可用 `localeOverrides` 覆寫；自訂語系未提供時退回 `en` 字串（選填以維持既有型別相容）。
- **版面**：`.vdt-table-wrapper` 改為直向 flex。放進固定高度 flex 版面（使用端傳 `class="min-h-0 flex-1"`）時，內部容器吃掉剩餘高度並自行捲動，不再把外層撐出第二條捲軸；未限制高度時排版與先前相同（1280px / 768px 量測一致）。README 補「放在固定高度 flex 版面中」範例。
- 新增 class hook：`.vdt-scroll-hint`、`.vdt-table-container--shadow-left`、`.vdt-table-container--shadow-right`。

### Bug Fixes

- **右側固定欄陰影時機錯誤**：原本左右共用 `scrollLeft > 0` 一個旗標，導致右側固定欄在「右邊還有內容」的初始位置沒有陰影、捲到最右邊（已無隱藏內容）時反而出現。改為左右分開計算：左側 `scrollLeft > 0`、右側 `scrollLeft + clientWidth < scrollWidth - 1`，且在 resize 時也重算（原本只在 scroll 時算）。
  - 相容：`.show-shadow` / `.vdt-table-container--shadow` 仍保留「已離開最左側」語義；若曾自行以 `.show-shadow .fixed-right-shadow` 覆寫右側陰影，請改用 `.vdt-table-container--shadow-right`。
- 修復 `eslint.config.js` 最後一段規則未包在 `rules` 內，導致 `pnpm lint` 直接拋出設定錯誤；並清掉因此長期未被檢出的 lint 錯誤（未使用的 import / 變數、`Loading` 元件命名）。公開型別中刻意保留的 `any`（`Item`、filter 選項）以註解標示，**型別不變**。

## [3.0.3] - 2026-08-13

### Bug Fixes

- 修復 `alternating={false}`（關閉交替列底色）時，**每一列都套用次要表面色**（`bg-vdt-surface-secondary`）而整個表身呈現灰底的問題。原因：條件式 class 的 `!alternating ||` 落在次要色那一支，關閉交替色等同「全部使用斑馬紋的深色那一色」。修正為關閉時全部使用基底色 `bg-vdt-surface`（仍保留明確底色，固定列的 `background-color: inherit` 才不會變透明而在橫向捲動時透出內容）。

## [3.0.2] - 2026-06-16

### Bug Fixes

- 修復 `theme` prop（如 `theme="red"`）只改變主色本身，但 hover / subtle / ring / strong / border 等**衍生狀態色仍維持預設色**的問題。原因：衍生色以 `color-mix(…, var(--color-vdt-primary), …)` 宣告在 `:root`，`var()` 會在 `:root` 以預設主色代換完成、子層只繼承結果，故 wrapper 上的 inline 主色無法驅動衍生色。修正：將 5 個衍生狀態色改宣告在元件 wrapper（`.vdt-table-wrapper`），依各實例有效的 `--color-vdt-primary` 重新代換。per-instance `theme` 與家族層 `--tia-theme-primary` 換色皆正確生效。
- 新增家族模式`[data-tia-mode="dark"]`、[data-tia-mode="light"]

## [3.0.0] - 2026-06-15

主版本重構，聚焦主題系統、樣式自包含、選取邏輯與型別 DX。

### Breaking Changes

- **套件改名**：`@tiaohsun/vue-datatable-tailwind` → **`@tiaohsun/vue-datatable`**（v3 起免裝 Tailwind，後綴名實不符）。舊套件停止維護並導向新名；請改 `npm install @tiaohsun/vue-datatable` 與 `import '@tiaohsun/vue-datatable/style.css'`。
- **免裝 Tailwind**：元件改為出貨自包含 CSS，已移除 `tailwindcss` peerDependency。使用者不再需要在自己的 Tailwind 設定加 `@source '.../@tiaohsun/vue-datatable-tailwind/dist/**'`，只要 `import '@tiaohsun/vue-datatable/style.css'` 即可。
- **主題色**：`theme` 改為「直接採用使用者顏色」，不再吸附到最近的 Tailwind 色票；色階改由單一主色 + `color-mix()` 衍生（不再有 50–950 全色階變數）。
- 移除批次選取相關：prop `batchSelectionThreshold`、事件 `updateSelectionStatus`、`SelectionLoadingOverlay`。
- 移除從未觸發的 `updateFilter` 事件宣告。
- 個別文字 props（`emptyMessage` / `rowsPerPageMessage` / `rowsOfPageSeparatorMessage`）不再有預設值，改由 `locale` 提供（en 預設值與舊版相同，英文使用者無感）。

### Features

- **i18n**：新增 `locale`（內建 `en` / `zh-TW` / `zh-CN`）與 `localeOverrides`（可覆寫個別字串或傳完整自訂語系）。
- **`itemKey` prop**：指定唯一識別欄位，用於選取 / 展開 / 比對；未指定則用 `item.key`，再退回內容比對。
- **`searchType`**：`'contains'`（預設）或 `'regex'`；預設改為不分大小寫子字串包含。
- `.vdt-*` 語義 class 全面承載預設樣式，可直接覆寫；輸出 CSS 自包含、無泛用 utility 污染。
- typed `defineEmits` / `defineSlots`，事件與插槽具型別。
- `selection-checkbox` slot 新增 `isSelected` slot prop（不需再讀內部的 `item.checkbox`）。
- 新增 `--tia-*` 家族共用設計基元層（`@tiaohsun/vue-*` 各元件可共讀）：`--vdt-*` 設計 token 與預設 `--color-vdt-primary` 改為引用 `--tia-*`（帶字面 fallback，單獨安裝仍可運作）。設一次 `--tia-theme-primary` 即可調整整個家族主色；未指定 `theme` prop 時才走此層，指定時仍以 per-instance inline 覆蓋。
- 無障礙：可排序表頭 `aria-sort` + 鍵盤操作、展開鈕 `aria-expanded`/`aria-label`、全選 `indeterminate`。
- 增加`taupe`、`mauve`、`mist`、`olive`，tailwind 顏色支援。

### Bug Fixes

- 修復搜尋輸入正則特殊字元（如 `(`、`[`）導致整個搜尋崩潰。
- 修復 server 端多欄排序就地改動 props 物件、以及取消排序時誤刪末項。
- 修復深色模式下表頭等硬寫灰階未隨 `mode` 切換的問題。
- 修正多鍵排序實作（重複排序 → 單次穩定比較）。
- 移除選取流程對使用者資料物件的污染（不再 `delete item.checkbox/index`）與 `JSON.stringify` 身分比對。
- 修復 `onUnmounted` 內監聽器未正確移除（記憶體洩漏）。

## [2.3.2] - 2026-03-10

### Bug Fixes

- 修復無資料時 header 列被 empty message 覆蓋而消失的問題。
- 加深 `color-vdt-light-content-secondary`

## [2.3.1] - 2025-07-11

### Features

- 新增 `mode` 屬性，可設置為 `dark` 或 `light`，預設為 `light`。
- `--vdt-theme-500` 更改為 `--color-vdt-500`。
- 新增dark mode的風格與light mode的風格。
- scrollbar的樣式調整。

### Features

## [2.2.0] - 2025-05-29

### Features

- 修改 TableFooter 組件，匯出更多的屬性與新增數種slot提升對footer的自定義能力。
- 新增 Props `mobileFooterClasses`、`desktopFooterClasses`。
- 新增 className `vdt-footer`、`vdt-footer-mobile`、`vdt-footer-desktop`。
- 監聽表格滾輪事件，為fixed欄位新增陰影。

## [2.1.6] - 2025-05-12

### Bug Fixes

- 為固定列新增 shadow，以解決取代下邊框消失問題。

## [2.1.5] - 2025-05-11

### Bug Fixes

- 修復疑似DataTable沒有正確匯出問題

## [2.1.4] - 2025-05-09

### Bug Fixes

- Header無法正確點擊並觸發排序。

## [2.1.3] - 2025-05-06

### Features

- 新設置borderRow控制是否顯示行邊框。

### Bug Fixes

- 修復設置fixed欄位，移動時缺乏陰影及邊框。

## [2.1.2] - 2025-04-28

### Features

- 主題配置重新設定，現在可支援OKLCH設置，同時用root設置
- `theme:'indigo'`
- `theme:'#6366f1'`
- `theme:oklch(64.5% 0.246 16.439)`
- 直接修改基礎變數(全域設定)
  ```css
  :root {
    --vdt-theme-500: oklch(0.65 0.25 130) !important; /* Modify to green */
    /* Other colors...(50-950) */
  }
  ```

## [2.0.0] - 2025-04-27

### Styles

- Tailwind3更新至Tailwind4，版本2後將全面採用Tailwind4。

## [1.1.0] - 2025-04-26

### Features

- Header 增加 fixedPosition 屬性，設置固定行置左或是置右(未設置則為left)

## [1.0.5] - 2025-04-21

### Bug Fixes

- 修復 bodyItemClassName 未正確執行。

## [1.0.4] - 2025-04-18

### Styles

- 更新theme.ts檔，import的時候不在使用已棄用的Tailwind顏色命名

## [1.0.3] - 2024-01-08

### Refactor

- refactor(icons): 重構展開按鈕圖示
  - 移除 `IconExpandColumn.vue`（左箭頭）
  - 新增 `IconExpand.vue`（右箭頭）
  - 原因：統一 DataTable 展開/收合按鈕視覺方向

### Features

- feat(table): 優化展開列功能與過渡效果
  - 新增 `expandTransition` prop，控制展開過渡效果
  - 新增 `shouldEnableTransition` 內部邏輯
    - 自動偵測是否存在擴展列
    - 預設：有擴展列時自動啟用過渡效果

### Styles

- style(table): 重構表格邊框樣式
  - tbody: 移除 `divide-y divide-gray-200`
  - tr: 新增 `border-t` 樣式
  - 效果：優化擴展列在無內容時的邊框顯示
- style(expand): 強化展開列過渡效果
  - 在 `TableExpandRow.vue` 中實作 `grid-template-rows` 過渡動畫
  - 提供更流暢的展開/收合視覺體驗

## [1.0.2] - 2024-01-07

### Styles

- style(table): 調整表頭視覺層級
  - 更新預設背景色：`bg-gray-100` → `bg-gray-200`
  - 提升互動狀態辨識度：
    - hover: `bg-gray-300`
    - sort active: `bg-gray-400`
  - 目的：增強表頭層級區別，提升使用者體驗
- style(table): 優化表格行列樣式
  - 調換單雙數行底色
  - 調整對比度，提升資料可讀性

## [1.0.1] - 2024-12-22

### BREAKING CHANGES

- `DataTable` 組件結構重構，需更新使用方式
  - 將 slots 重新命名與定義
  - 移除過時的 props 選項
  - 子組件引用路徑改變

### Features

- 表格單複數間隔改用計算方式，移除 tailwind 依賴

### Refactor

- 拆分 DataTable 子組件
  - table/TableHeader.vue：表頭渲染與固定邏輯
  - table/TableHeaderCell.vue：表頭各欄位渲染及邏輯
  - table/TableBodyRow.vue：表格行渲染及邏輯
  - table/TableBodyCell.vue：單元格渲染及邏輯
  - table/TableExpandRow.vue：表格內展開列渲染及邏輯
  - table/TableFooter：表格的結尾頁腳區塊
  - table/RowsPerPageSelector.vue：每頁顯示筆數
  - table/PaginationInfo.vue：頁碼、筆數相關數據資訊
  - 重構後降低組件耦合度

### Bug Fixes

- 修復 Header 固定定位穿透問題，預設基底顏色

### Documentation

- docs: 更新 Slot 使用文檔
- docs: 新增 npm 發布相關文檔

## [1.0.0]

### BREAKING CHANGES

- refactor: 重構專案架構與樣式系統
  - SCSS 改為 TailwindCSS
  - 重新命名 className props:
    - `tableClassName` 改為 `wrapperClassName`
    - `tableClassName` 現在用於 `<table>` 元素
  - 移除 `headerTextDirection`，請改用 `headerClassName`
  - 移除 `bodyTextDirection`，改用 `bodyClassName`

### Features

- feat(selection): 強化資料選擇功能
  - 新增 `useBatchSelection` hook，處理大數據選擇（預設 10,000 筆以上啟用）
  - 新增 `clickRowToSelect` 功能
  - 新增 `disabledRows` 控制行點擊事件
  - 新增 `selection-checkbox` slot，支援客製化選擇框
- feat(expand): 新增 `expandColumn` prop，支援自訂展開欄位
- feat(filter): 新增 `createFilter` 輔助方法，優化篩選邏輯

### Refactor

- perf(hooks): 優化 `usePageItems`
  - 使用緩存的 key 比較
  - 提升大數據處理效能
  - 解決選擇時卡頓問題

### Styles

- style(css): 新增預設 CSS 類別（無預設樣式）：
  - `.vdt-table-wrapper`
  - `.vdt-table-container`
  - `.vdt-table`
  - `.vdt-thead`, `.vdt-thead-tr`, `.vdt-thead-th`
  - `.vdt-tbody`, `.vdt-tbody-tr`, `.vdt-tbody-td`
  - `.vdt-expand-row`
  - `.vdt-footer`
  - `.vdt-pagination`
- style(mobile): 優化行動版面配置，預設僅保留上下頁切換
