# 公開 API 收攏（3.3 全域預設值與 v4）

> **狀態：進行中**（[D1] 已隨 3.3.0 發布，[D3] 與 [D13] 的第一部分已隨 3.3.1 發布；S4～S10 已驗證；收尾的文件已驗證；`4.0.0-beta.3` 已發布，試用中）
> 適用範圍：props、事件、slot、實例成員與公開型別。內部結構不在此檔。
> grilling：3.3 全域預設值略過（2026-12-29，屬 opt-in，且對齊姊妹套件已定案的設計）；S4、S5（原訂 3.4）已進行（2026-12-29），結果以「grilling 補充」寫在各項決定；其餘 v4 項目已進行（2026-12-30），同樣以「grilling 補充」寫在各項決定。
> 歷程：2026-12-29 完成盤點，[D1] 定案；同日第 2 組（分頁與狀態）[D2]～[D7]、第 3～5 組（外觀、文字、特殊欄位）[D8]～[D13]、第 6 組（事件、slot、實例、型別）[D14]～[D19] 定案；追加語系 [D20]；3.4 完成 grilling，新增 [D21]；追加 [D22]、[D23]；取消 3.4，全部併入 v4（[D24]）。2026-12-30 追加 [D25]～[D28]，其餘項目完成 grilling；beta.2 之後追加 [D29]～[D35]。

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

| | 目前 | CMS 用到 | 定案移除 |
| --- | --- | --- | --- |
| props | 65 | 22 | 17（剩 48） |
| 事件 | 12 | 2（只透過 `v-model`） | 2 |
| slot | 20 | 3（`item-*` 60 次、`empty-message` 9、`expand` 2） | 0（另移除 2 個未記載的） |
| 實例成員 | 14 | 0 | 0（改名 4） |

照定案的內容，CMS 必須改的只有 8 處 `rowsPerPageMessage`，模板結構不變。**v4 的規模是收攏，不是重新設計。**

## 零、已拍板決定

### [D1] 全域預設值在 3.3 先提供（2026-12-29）

- `app.use(DataTable, { defaults })`。不設定時行為與現在完全相同，屬 opt-in，不必等 v4。
- 理由：CMS 的列表頁重複同一組設定 8～10 次，是盤點中最明顯的摩擦。
- 細節見〈設計：全域預設值〉，2026-12-29 使用者核准，包含開放的 12 個 prop，以及不做 `ConfigProvider` 與 `null` 重設。
- **已變更（2026-12-30，v4）**：優先序仍是元件的 prop ＞ 全域預設值 ＞ 內建值，只有 `mode` 例外：展開內容裡的表格在全域之前先看外層表格（[D9]）。理由：否則深色的外層表格展開後，裡面會是淺色表格。

### [D2] 頁碼、每頁筆數與排序可受控（2026-12-29，v4）

- 支援 `v-model:current-page`、`v-model:rows-per-page`、`v-model:sort-by`、`v-model:sort-type`；掛載後改 prop 會生效。沒有綁定時與現在相同，只當初始值。
- **沿用現有 prop 名稱**，不改成 `page`：使用端不必改，也不是破壞性變更，可在 3.x 提供。
- server 模式仍由 `serverOptions` 控制，忽略這四個 prop。
- 理由：目前只在掛載時讀取，實測掛載後改值沒有作用。CMS 沒有用到，是本組證據最弱的一項。

**grilling 補充（2026-12-29）**，除特別註明外只談 client 模式：

- **只有綁定才會跟著 prop 改變**。「綁定」指同時傳了 prop 並接了對應的 `update:` 事件，四個各自判斷；只傳 prop 時仍只當初始值。上方「掛載後改 prop 會生效」只適用於綁定。
  - 理由：`:sort-by="sortBy" @update-sort="e => (sortBy = e.sortBy)"` 這種既有寫法目前沒有問題；單向傳入也生效的話，多欄排序會被單一欄位字串蓋掉。
  - 沒有綁定時仍會送出事件，可以只監聽。
- **以使用端的值為準**：收到事件卻不更新值時，表格維持原狀，使用端可以擋下或改寫換頁、筆數與排序。理由：與 Vue 的 `defineModel`、本套件的 `itemsSelected` 一致；表格自己先換的話，兩邊的值會不一致，也無法再用同一個值叫它回去。
- **頁碼會修正並通知**：
  - 超出最後一頁時退到最後一頁；小於 1、`NaN` 或不是整數時當成第 1 頁。兩者都送出 `update:currentPage`。
  - 沒有資料時保留頁碼、不通知，讓使用端先掛載再載入資料。
  - 掛載時就需要修正的，掛載完成後才通知，避免 SSR 與瀏覽器的畫面不一致。
  - 理由：頁碼常來自網址。目前 0 與 `NaN` 會顯示空白，1.5 會從一頁的中間開始（實測）。沒有綁定的初始頁碼也一併修正。
- **回到第 1 頁**：使用端改每頁筆數、搜尋或篩選時回到第 1 頁並通知；同一次更新也改了 `currentPage` 時，以使用端的頁碼為準。理由：依網址還原「搜尋、筆數、頁碼」時才不會遺失頁碼。
- **`loading` 只擋使用者換頁**：使用端改頁碼照樣生效，搜尋或改筆數也照樣回到第 1 頁。後者目前在 `loading` 期間會停在原頁（實測），視為缺陷，沒有綁定時也修正。
- **每頁筆數**：
  - 表格的值 ＞ 全域預設值 ＞ 25。綁定的值是 `undefined` 時使用全域或內建值，掛載時不主動回寫。
  - 全域值之後改變不影響已掛載的表格，筆數選單也不變（處理 S1 的觀察）。
  - 筆數選單保留掛載時的筆數與使用端最後改成的筆數，與 server 模式相同。
- **排序**：
  - 清除排序時 `update:sortBy` 送出 `''`，`sortType` 不變；多欄排序一律送陣列，全部清除時送 `[]`。理由：事件型別等於 prop 型別，不會出現 `null` 或 `undefined`，可以直接存回 `ref`。與 [D19] 不衝突：`serverOptions` 的排序欄位是選填，這裡的 prop 有自己的預設值。
  - 只綁 `sortBy` 時，使用端改了 `sortBy`，方向回到 `sortType` prop 的值（沒傳是升冪），不沿用使用者之前點的方向，結果才固定。多欄排序時，單一方向套用到每一欄，缺少的當成升冪。
  - 存回表格剛送出的值不算使用端改變（複查補充，2026-12-29）。否則只綁 `sortBy` 且 `sort-type="desc"` 時，使用者點表頭得到升冪，`v-model` 存回 `sortBy` 後又跳回降冪。
  - 陣列以內容比較，模板寫 `:sort-by="['a']"` 重繪時不算改變。
- **事件順序**：同一次操作的事件同步連續送出，只送有改變的：先 `rowsPerPage` 再 `currentPage`，先 `sortBy` 再 `sortType`。使用端自己改的值不回送，除非被修正。`updateSort` 照舊只在使用者點表頭時送出。
- server 模式忽略這四個 prop，也不送出這四個事件。

**S4 實作補充（2026-12-29，使用者核准）**：

- **`multiSort` 的排序規則沒有綁定時也適用**：單一方向套用到每一欄、缺少的當成升冪、`sortBy` 是字串時轉成陣列。
- **`rowsPerPage` 是 0、負數、`NaN` 或 `null` 時當成沒傳**，不回寫；`Infinity` 有效，用來顯示全部列。
- **只綁 `rowsPerPage` 或 `sortBy` 時**，另一個沒綁的事件仍同步送出，但等綁定的值真的改變才套用，擋下時畫面才不變。
- **筆數與頁碼都綁定、只擋下筆數時**，頁碼仍會變成 1，因為使用端接受了那個事件。
- **使用者換頁，或使用端改了綁定的頁碼後**，使用端再改成先前被擋下的筆數，視為使用端改值，回到第 1 頁。
- **擋下操作後可能再送出一次目前的值**，不算違反「只送有改變的」。理由：以 `router.push` 存回頁碼時，使用者點第 2 頁又馬上點回第 1 頁，不通知的話最後會停在第 2 頁。
- 頁碼無效而且沒有資料時顯示第 1 頁，有資料後才通知。
- 使用端改 `sortBy` 使沒綁定的方向被重設時，方向真的改變才送出 `update:sortType`。
- 呼叫 `updatePage(9)` 但只有 3 頁時，先送出 9 再送出 3：更新資料後立刻跳頁時，當下還不知道新的頁數。
- 排序事件的型別與 prop 相同（`string | string[]`）；自行處理事件時要先縮小型別。
- 使用者點表頭時先送新事件，最後送 `updateSort`。

**S8 補充（2026-12-30，使用者核准）**：使用端開啟 `strictTemplates` 時，`v-model:sort-by` 綁定 `ref<string>`、`v-model:sort-type` 綁定 `ref<SortType>` 仍會報型別錯誤，不處理，只在 `reference.md` 寫明限制與寫法（`ref<string | string[]>('')`、`ref<SortType | SortType[]>('asc')`）。

- 理由：實測可以讓事件的型別由 prop 推導，但公開元件要多兩個泛型參數，`sortBy`、`sortType` 的執行期型別檢查會消失，內部也要多處轉型；`ref<string>` 搭配 `multiSort` 時，型別說是字串，實際送出的卻是陣列。只有開啟 `strictTemplates` 的使用端受影響，而且改 `ref` 的型別就能解決。

**S8 補充（2026-12-30，使用者核准）**：只綁 `sortBy`、沒有綁 `sortType` 時，使用端擋下排序、使用者換頁後，使用端再設成同一欄，方向仍是使用者先前點的，不是 `sortType` 的值。維持現狀，因為分不出「較晚才存回」與「使用端自己改」；同時綁定 `sortType` 就能決定方向。

- **整體審查補充（2026-12-30）**：執行中切換模式時，改用新模式的值，不送出事件。切到 server 模式時顯示 `serverOptions` 的頁碼與筆數；切到 client 模式時，有綁定的頁碼、筆數與排序用使用端的值，包含切換前就改好的，沒有綁定的沿用畫面上的。

### [D3] server 模式的筆數選單自動補上目前的筆數（2026-12-29，3.3.1）

- `serverOptions.rowsPerPage` 不在 `rowsItems` 內時自動加入，與 client 模式一致。
- 理由：每頁 20 筆時，實測選單只有 25、50、100，切換後選不回 20。CMS 的兩個 server 頁面都符合這個情況。視為缺陷，不等 v4。

### [D4] `hideFooter` 顯示全部列（2026-12-29，v4）

- 隱藏頁尾時不分頁。表格自己傳了 `rowsPerPage` 時仍照它分頁，讓自製分頁的使用端不受影響；全域預設值的 `rowsPerPage` 不算。
- 理由：沒有頁尾就沒有換頁方式，第 26 筆起看不到也沒有提示（實測）。CMS 有一個表格抓 50 筆，已受影響。
- **grilling 補充（2026-12-30）**：
  - **只看有沒有傳有效的 `rowsPerPage`**，傳了 `currentPage` 不算自製分頁。隱藏頁尾、自製分頁但沒傳筆數的使用端，要明確傳 `:rows-per-page="25"`，列入遷移對照表。理由：規則只有一條；CMS 3 個隱藏頁尾的表格都沒有綁定頁碼。
  - 之後呼叫 `updateRowsPerPage(10)` 就開始分頁。
  - **一併修正 `rowsPerPage` 是 `Infinity` 時的缺陷**（3.3.1 就有，實測），[D4] 會讓它變常見：序號與資料範圍顯示 `NaN`（例如 `NaN–2 of 2`）、頁數顯示 `1 / 0`、展開一列會全部展開。
  - 使用端明確傳 `Infinity` 而且顯示頁尾時，每頁筆數選單會顯示「Infinity」。不新增語系文字，在文件說明可用 `rows-per-page` slot 自訂。
- **S8 補充（2026-12-30，使用者核准）**：使用者先前在頁尾選的筆數，隱藏頁尾時不算，照樣顯示全部列；再顯示頁尾時恢復。隱藏期間只有使用端傳了 `rowsPerPage`，或呼叫了 `updateRowsPerPage`，才會分頁。只適用於 client 模式，server 模式仍照 `serverOptions`。理由：使用者選過筆數後頁尾消失，一樣沒有換頁方式；是否分頁也不該取決於使用者先前有沒有動過選單。

### [D5] 排序後回到第 1 頁（2026-12-29，v4）

- client 與 server 模式一致；server 模式在同一次 `update:serverOptions` 送出 `page: 1`。
- 理由：實驗中 agent 多半自行補上；CMS 的排序快捷鈕自己加了 `page: 1`，點表頭排序卻留在原頁。
- **grilling 補充（2026-12-30）**，client 模式比照 [D2] 每頁筆數的規則：
  - 使用端改了綁定的排序，也回到第 1 頁；同一次更新也給了 `currentPage` 時，以使用端的頁碼為準。
  - 使用者點表頭後由 `v-model` 存回的值不算使用端改變，不會再觸發一次。
  - 頁碼沒有綁定時，等排序真的改變才換頁，擋下排序時頁碼不變。兩者都綁定、只擋下排序時，頁碼仍會變成 1，因為使用端接受了那個事件（與 S4 相同）。
  - 事件順序是 `sortBy`、`sortType`、`currentPage`，只送有改變的。
  - 只換了 `Header.sort` 的函式時不換頁（[D26]）。
- **S8 補充（2026-12-30，使用者核准）**：
  - 使用端擋下排序後，使用者或使用端換了頁，使用端再改成同一個排序時，視為使用端改變，回到第 1 頁。理由：與每頁筆數的規則相同（[D2] 的 S4 實作補充）；換頁之後，先前那次點擊已經不相干。
  - 沒有任何排序時，使用端只改 `sortType` 不換頁。理由：列的順序沒有改變。

### [D6] 表頭全選只影響目前範圍（2026-12-29，v4）

- 範圍：server 模式是當頁，client 模式是符合搜尋與篩選的列。全選時併入既有選取，取消全選時只移除範圍內的列。
- 理由：目前直接取代或清空整個選取。server 模式會弄丟其他頁的選取；client 模式先選一筆、搜尋後再全選，原本那筆會消失（實測）。
- **grilling 補充（2026-12-30）**：
  - **停用的列不受全選影響**：全選不加入，取消全選也不移除。使用端可能事先放入「必選、不能取消」的列，目前按全選或取消全選都會把它移除（實測）。
  - **停用的列照實顯示有沒有勾選**，`isSelected` 也一樣。目前在選取裡也顯示成沒勾（實測）。
  - **表頭的勾選狀態與能不能按，只看目前範圍內可以選的列**。範圍外的選取不會讓表頭變成半選；client 模式第 1 頁全部停用、第 2 頁可以選時，表頭仍可以按（目前不能，實測）。
- **S7 補充（2026-12-30，使用者核准）**：全選時，範圍內已選而且可以選的列換成目前 `items` 裡的物件，位置不變；還沒選的接在後面；範圍外與停用的列維持原物件。單選的順序照舊。理由：重新抓資料後再全選，會得到最新的列，不留下過期內容。

### [D7] `mustSort` 預設改為 `false`（2026-12-29，v4）

- 第三次點擊表頭回到原順序。
- 理由：使用端常依自己的順序預先排好資料，使用者點過表頭就回不去。

### 第 2 組維持不變的部分（2026-12-29）

- 以 `itemsSelected`、`serverOptions` 是否為 `null` 切換模式：實驗與 CMS 都沒有用錯，改成 `selectable`／`server` 只增加 prop。
- `serverItemsLength`、`loading`、`rowsItems`、`multiSort`、`disabledRows`、`hideRowsPerPage`、`hidePaginationInfo`、`buttonsPagination`、搜尋與篩選、`items`、`headers`、`itemKey`。

### [D8] 移除 14 個 props（2026-12-29，v4）

| props | 移除後的做法 |
| --- | --- |
| `wrapperClassName` | 直接在 `<DataTable>` 寫 `class` |
| `containerClassName`、`tableClassName`、`headerClassName`、`bodyClassName`、`footerClassName`、`mobileFooterClasses`、`desktopFooterClasses` | 用 CSS 覆寫，例如 `.my-table .vdt-thead` |
| `rowsPerPageMessage`、`rowsOfPageSeparatorMessage`、`emptyMessage` | `localeOverrides`，可全域設定 |
| `checkboxColumnWidth`、`expandColumnWidth` | 由內容決定寬度 |
| `preventContextMenuRow` | 從未實作，直接刪除 |

- 3.4 先標記 `@deprecated` 並寫明替代做法，v4 移除。
  - **已變更（2026-12-29，見 [D24]）**：不先標記，v4 直接移除。
- 其中移除個別 message prop 推翻 [v3-refactor.md](v3-refactor.md) 的 [D8]（當時為了向後相容保留）。
- 代價：不能再用 prop 加寬 checkbox 與展開欄，改用 class 加寬。設得比內容寬時目前有效，設得窄則沒有作用。
  - **grilling 補充（2026-12-30）**：以 `headerItemClassName` 對 `checkbox`、`expand` 欄回傳有 `min-width` 的 class，固定欄的位置也會跟著正確（以 Chrome 實測）。
  - 「由內容決定寬度」是指內部仍以 36px 當作宣告的寬度，內容較寬時撐開；不能改成沒有寬度，否則有固定欄時會變成 100px。
  - **S6 補充（2026-12-30）**：回傳的 class 是 Tailwind 4 的 utility（例如 `min-w-[120px]`）時也有效。
- 保留 `headerItemClassName`、`bodyRowClassName`、`bodyItemClassName`、`bodyExpandRowClassName`：可傳函式，依資料決定樣式，CSS 做不到。
- vue-datepicker 沒有 class 或樣式 props（2026-12-29 檢查 `feat/v3` 的全部 props），已採用根元素 `class` 加固定 class 名稱的做法，不必跟著調整。

### [D9] `mode` 預設改為淺色，新增 `'auto'`（2026-12-29）

- `'auto'` 跟隨系統，3.4 先提供；v4 把未指定時的行為改為淺色。頁面有 `.dark` 或 `[data-tia-mode]` 時仍跟著切換。
- 理由：實驗 8/8、CMS 9/11 都手動加 `mode="light"`。
- 姊妹套件的預設值不一致（rich-text-editor 是 `light`，datepicker v3 是 `auto`），但都有 `'auto'` 這個值，沿用同名。
- **grilling 補充（2026-12-29）**：3.4 的 `'auto'` 與未指定完全相同，也跟隨頁面的 `.dark` 與 `[data-tia-mode]`。全域設為 `'light'` 時，單一表格可用 `'auto'` 改回跟隨系統。
- **已變更（2026-12-29，見 [D24]）**：`'auto'` 與「未指定時為淺色」都在 v4 提供，兩者不再相同；其餘不變。
- **grilling 補充（2026-12-30）**，展開內容裡的表格：優先順序為自己的 `mode` ＞ 外層表格 ＞ 全域預設值 ＞ 淺色。這是 [D1] 優先序的唯一例外。
- **S6 補充（2026-12-30）**：
  - 「外層表格」適用於外層表格所有 slot 裡的表格，不限展開內容；從儲存格開啟、以 `Teleport` 移到別處的對話框也算。
  - 外層明確指定 `'light'` 或 `'dark'` 時，內層自己寫 `'auto'` 仍跟著外層，不改為跟隨系統。內層已移到外層的 DOM 之外（`Teleport`）時不受此限，跟隨頁面與系統。

### [D10] 移除 `item.expandLoading`（2026-12-29，v4）

- 載入狀態由使用端在 `expand` slot 顯示。
- 理由：寫在使用者資料上的魔法欄位；列還沒展開也會顯示載入條（實測）。CMS 沒有使用。

### [D11] 表頭的 `fixed` 接受 `'left'`／`'right'`（2026-12-29，v4）

- `fixed: 'right'` 取代 `fixed: true, fixedPosition: 'right'`；`fixed: true` 仍等於左側。`fixed` 指定了方向時，忽略 `fixedPosition`。
- `fixedPosition` 在 3.4 標記 `@deprecated`，**v4 仍然有效**。直接移除的話，操作欄會無聲地移到左側；`headers` 沒有標註型別時，型別檢查也抓不到。CMS 有 8 個表格使用。
  - **已變更（2026-12-29，見 [D24]）**：改在 v4 標記 `@deprecated`，仍然有效。
- 理由：只寫 `fixedPosition` 沒有作用也沒有提示，討論時使用者就誤以為單獨寫即可。
- **grilling 補充（2026-12-29）**：
  - 順序不變：左側固定欄（含 `fixed: true`）、一般欄、右側固定欄；同側依 `headers` 的順序。
  - slot 與 `headerItemClassName` 收到的 `header` 是使用端原本的寫法，不替換 `fixed` 的值。
  - 只寫 `fixedPosition`、沒寫 `fixed` 時仍然沒有作用，在文件說明，不加執行時警告（[D21]）。
  - 接受型別放寬：把 `header.fixed` 指定給 `boolean` 的使用端會型別錯誤，執行結果不變。這是新增方向值的必然結果，寫進 CHANGELOG。

### [D12] 保留 `fixedCheckbox`，移除 `fixedIndex`、`fixedExpand`（2026-12-29，v4）

- 有任何固定欄時，checkbox、序號與展開欄會自動固定，規則不變。`fixedCheckbox` 只用於沒有其他固定欄、但要固定 checkbox 的表格。
- `fixedCheckbox` 的 JSDoc 與文件要寫明「只有沒有其他固定欄時才需要」（3.4）：CMS 的 3 處都是多寫的。
- `fixedIndex`、`fixedExpand` 在 3.4 標記 `@deprecated`。
  - **已變更（2026-12-29，見 [D24]）**：不先標記，v4 直接移除。
- 理由：移除 `fixedCheckbox` 後就無法只固定 checkbox 欄；只固定序號或展開欄沒有使用證據。
- 不處理：只固定操作欄而讓 checkbox 跟著捲動，目前沒有需求。

### [D13] 展開內容維持現有結構，調整動畫與渲染時機（2026-12-29）

- **3.3.1**：動畫改為 `0.2s ease-out`；系統設定「減少動態效果」時不播放；收合的內容不可聚焦。
  - **已變更（2026-12-30，使用者核准）**：v4 的動畫時間由 `0.2s` 改為 `0.25s`，曲線維持 `ease-out`。理由：使用者比較後覺得 0.2 秒太短；不再加長，是因為很高的內容大部分在動畫前段就已出現，加長的幫助有限。
  - **補充（2026-12-30，使用者核准）**：時間公開為 CSS 變數 `--vdt-expand-duration`，使用端可調整，設成 `0s` 就關閉動畫。理由：內容、箭頭與收合後的隱藏共用同一個時間，使用端不必分別覆寫三個 class。
- **v4**：第一次展開才渲染內容，收合後保留；移除 `expandTransition`（3.4 標記 `@deprecated`）。第一次展開也要有動畫。
  - **已變更（2026-12-29，grilling 補充）**：`expandTransition` 在 3.4 不標記 `@deprecated`，只列在遷移對照表的「v4 才能改」。理由：在 3.x 拿掉 `:expand-transition="false"`，每一列的展開內容會一次全部渲染，內容裡會抓資料的會同時發出請求；要等 v4 改變渲染時機後才能安全移除。
  - **grilling 補充（2026-12-30）**：
    - **使用者手動收合才保留內容；表格自動收合時移除**（換頁、排序、搜尋、篩選、server 模式重新載入），再展開會重新建立。理由：沒有 `itemKey` 時換頁會沿用同一個位置的元件，實測第 2 頁的列拿到第 1 頁那一列的展開內容，裡面的狀態可能是別列的；有 `itemKey` 時也會看到重新載入前的舊內容。
    - 綁定 `expandedKeys` 時表格不自動收合，內容保留到那一列離開畫面。
    - 掛載時就展開、或換頁後出現的展開列，直接顯示、不播動畫；SSR 也直接輸出內容。
  - **S9 補充（2026-12-30，使用者核准）**：
    - **自動收合時內容立即消失，不播收合動畫**；手動收合仍有動畫。理由：內容要移除，沒有東西可以播。
    - **server 模式在 `loading` 期間換了當頁的列，立即自動收合**，不等 `loading` 結束。只在沒有綁定 `expandedKeys` 時適用；同樣的列放進新陣列不算，不在 `loading` 期間換 `items` 也不收合。同一次載入不重複送出 `update:expandedKeys`。理由：資料常比 `loading` 先到，沒有 `itemKey` 時，新的列會短暫顯示成展開，內容還是別列的（實測）。
    - **沒有 `itemKey`（也沒有 `key` 欄位），而某個位置換成另一列時**：已收合的移除保留的內容；展開中的維持現狀，停在原位置並沿用內容。理由：表格分不出「換了一列」與「同一列被編輯」，展開中每次都重建會清掉正在輸入的內容。文件寫明要設定 `itemKey`。
    - **仍在第 1 頁時改每頁筆數、切換 `hideFooter` 不收合**，與先前相同。列離開畫面時移除內容，仍是展開的列回來時重新建立並直接顯示。
- **不改用 `<details>`**：觸發鈕與內容在不同的 `<tr>`，不能包成同一個 `<details>`；Firefox 162 不支援 `interpolate-size`，沒有展開動畫。
- 理由（2026-12-29 以模擬內容實測，未測使用端頁面）：
  - 停頓感不是掉幀。Chromium（含 CPU 降速 4 倍、100 列）與 WebKit 動畫期間每幀約 17～18ms。`0.3s ease-in-out` 多數情況要 80～110ms 才展開 10%，`0.2s ease-out` 約 30～60ms。
  - 未展開的列也會先渲染內容（3 列渲染 3 份），`expandTransition` 是目前唯一的關閉方式。

### 第 3～5 組維持不變的部分（2026-12-29）

- `alternating` 預設維持 `true`：只有一個專案全部關閉，全域預設值一行就能處理。
- 第 3～5 組盤點表中標為「保留」的項目。

### [D14] slot 與事件只交出使用端的原始資料（2026-12-29，v4）

- 不帶 `checkbox`、`index` 與 Vue 內部的 `ref_for`。適用於所有交出列資料的 slot 與事件；`header-*` 也不帶 `ref_for`。
- 序號欄的 `#item-index` 仍提供 `index`。勾選狀態由 `selection-checkbox` 的 `isSelected` 取得。
- 當頁的列沒有改變時不觸發 `updatePageItems`；`updateTotalItems` 只在 client 模式觸發，與型別說明一致。
- 理由（實測）：使用端把整列送到後端時會多帶欄位；使用者自己的 `checkbox` 欄位會被蓋掉；只勾選一列也會觸發 `updatePageItems`；server 模式也會觸發 `updateTotalItems`。
- **grilling 補充（2026-12-30）**：
  - **交出的列就是使用端傳入的同一個物件**，包含 slot、`selectRow`、`deselectRow`、`expandRow`、`updatePageItems`、`updateTotalItems` 與 `update:itemsSelected`。只有 `clickRow`、`contextmenuRow` 因為要附上 `isSelected`、`indexInCurrentPage`，仍是複本。
    - 理由：目前全選交出原本的物件、單選交出複本（實測），使用端無法依賴任何一種。單選由複本改為原本的物件，代價是使用端修改選取裡的列時，表格畫面會跟著變，列入遷移對照表。
    - 文件仍要寫明**用 id 比對**：重新抓資料後 `items` 是新物件，選取裡仍是舊的，`includes` 會是 `false`。
  - **函式 prop 也收到原始列**：`bodyRowClassName`、`bodyExpandRowClassName`、`disabledRows`、`rowExpandable`。
  - 使用端的列有 `class`、`style` 欄位時，slot 收到原值。目前會被 Vue 改寫，例如 `style: 'modern'` 變成 `{}`（實測）。
  - 使用端的列有 `index` 欄位時，序號欄與 `#item-index` 一律是序號，其他 slot 拿到使用端自己的值。目前序號欄會顯示使用端的值（實測）。
  - 直接修改列的內容仍會觸發 `updatePageItems`、`updateTotalItems`；列與順序都沒變就不觸發，即使換了新陣列。
  - slot 收到的 `header`、`headers` 是使用端原本的物件，不帶 `sortType`。`headers` 仍包含勾選、序號、展開欄，計算 `colspan` 需要。
- **S7 補充（2026-12-30，使用者核准）**：
  - **序號欄的 slot 也是複本**：`#item-index` 與序號欄的通用 `#item` 收到加上序號 `index` 的複本，是 `clickRow`、`contextmenuRow` 以外的另一個例外。理由：否則文件的 `item[column]` 寫法在序號欄會是空白。
  - **換成內容相同但物件不同的列，仍會觸發** `updatePageItems`、`updateTotalItems`。理由：不觸發的話，使用端會留著舊物件。代價是在模板裡每次重繪都建立新物件、又在事件中更新狀態時，仍會無限迴圈（先前就是如此），寫進文件。
  - **非響應式的列（`shallowRef`）直接修改後換成新陣列**：畫面更新，但不觸發這兩個事件（先前會）。理由：列與順序都相同，無法分辨內容有沒有改。
  - 沒有開啟對應的特殊欄時，`value` 是 `checkbox`、`index`、`expand` 的欄位當成一般欄位；同時存在時仍是保留名稱。
  - `headerItemClassName` 收到的 `header` 也是使用端原本的物件，不帶 `sortType`。

### [D15] 事件只移除 `selectAll` 與 `updateSort`（2026-12-29，v4）

- `selectAll` 沒有 payload，由 `update:itemsSelected` 涵蓋；`updateSort` 由 `update:sortBy`、`update:sortType` 取代（[D2]）。3.4 標記 `@deprecated`。
  - **已變更（2026-12-29，見 [D24]）**：不先標記，v4 直接移除。
- `expandRow` 仍只在展開時觸發。盤點時曾建議收合也觸發，不採用：在展開時抓資料的寫法會多抓一次，也沒有收合事件的需求。
- 不做事件全面改名，沒有用錯的證據。

### [D16] 頁尾的 6 個 slot 保留，參數統一為一套（2026-12-29，v4）

- `pagination`、`pagination-info`、`rows-per-page`、`footer-mobile`、`footer-desktop` 都改為提供與 `footer-content` 相同的參數；移除 `rawProps`、短名稱（`total`、`current`、`options` 等）與巢狀物件。
- 理由：`rowsPerPage` 在 `footer-content` 是數字，在 `footer-desktop` 卻是物件；總筆數有 `total` 與 `totalItemsLength` 兩個名稱。
- **grilling 補充（2026-12-30）**：6 個 slot 共用 `FooterSlotProps<T>` 一個型別，移除 `FooterContentSlotProps`、`FooterPaginationSlotProps`、`FooterPaginationInfoSlotProps`、`FooterRowsPerPageSlotProps`。

### [D17] 移除 `prepend`、`append` slot 與 `body` slot 的數字鍵（2026-12-29，v4）

- `prepend`、`append` 會在每一列的 `<tr>` 內插入內容，但沒有參數、沒有對應的表頭與欄寬，也從未寫進文件與型別。要在列的前後加內容時，多定義一欄並使用 `item-{value}`。
- 名稱相近的 `body-prepend`、`body-append` **保留**：用於合計列、置頂提示列等不屬於資料的列。
- `body` slot 的數字鍵只為相容 3.2.0 以前的寫法，改用 `items`。

### [D18] 實例成員與 slot 使用相同名稱（2026-12-29）

| 現在 | 改為 |
| --- | --- |
| `clientItemsLength` | `totalItemsLength` |
| `rowsPerPageOptions` | `rowsItems` |
| `rowsPerPageActiveOption` | `rowsPerPage` |
| `updateRowsPerPageActiveOption` | `updateRowsPerPage` |

- 3.4 加入新名稱並把舊名稱標記 `@deprecated`，v4 移除舊名稱與執行時不存在的 `props`。
  - **已變更（2026-12-29，見 [D24]）**：v4 直接改名，新舊名稱不並存。
- **grilling 補充（2026-12-29）**：
  - 新舊名稱共用同一個值。
  - 直接指定 `table.value.currentPaginationNumber = 2` 目前也能換頁（實測，型別允許）。3.x 保留，綁定 `currentPage` 時等同呼叫 `updatePage`；`rowsPerPageActiveOption` 同理。
  - 新名稱的型別標為 `readonly`，變更一律用方法。
- **grilling 補充（2026-12-30）**：**v4 不能再直接指定** `currentPaginationNumber`（與 `rowsPerPage`），實例成員全部唯讀，換頁用 `updatePage`。理由：直接指定的行為不一致，沒綁定時不受 `loading` 限制，server 模式只改畫面、不通知使用端；CMS 沒有使用實例成員。列入遷移對照表。
- **補充（2026-12-30，使用者核准，beta.1 試用回報）**：總筆數是 0 而且沒有列時，`currentPageFirstIndex` 是 0，與已經是 0 的 `currentPageLastIndex` 一致；先前是 1，頁尾顯示 `1–0 of 0`。
  - 頁尾 slot 與實例相同，不是只改內建頁尾的畫面，自訂頁尾才會一起正確。
  - 後端不提供總筆數時總筆數也是 0，但有列，維持原本的值；序號欄也用這個值。
  - `maxPaginationNumber` 維持 0（文件已寫明）。內建的手機版頁尾在總頁數是 0 時只顯示頁碼。

### [D19] 公開型別與執行時行為一致（2026-12-29，v4）

- **清除排序**：`update:serverOptions` 送出 `undefined`，不再是 `null`；payload 型別改為 `ServerOptions`，移除 `ServerOptionsComputed`。理由：目前把 payload 存回 `ref<ServerOptions>` 會型別錯誤（實測），[D7] 之後清除排序會更常發生。
- **篩選條件**：移除 `SimpleFilterOption`；`=`、`!=` 的 `criteria` 正式支援數字與布林值（執行時本來就可用，實測）。理由：把 `>=` 誤寫成 `=>` 也能通過型別檢查，執行時卻當成「不等於」。推翻 [v3-refactor.md](v3-refactor.md) [D13] 的保留決定。
- **`Header.sortType`**：從 `Header` 移除，改由 `header`、`header-{value}` slot 提供 `sortType`（3.4 先加入 slot 參數）。
  - **grilling 補充（2026-12-29）**：slot 的值是 `'asc'`、`'desc'` 或 `'none'`，不可排序的欄位也是 `'none'`。`Header.sortType` 在 3.4 標記 `@deprecated`。
  - **已變更（2026-12-29，見 [D24]）**：slot 參數與移除 `Header.sortType` 都在 v4 進行，不先標記。
- **`TextDirection`**：沒有任何地方使用，移除。
- **grilling 補充（2026-12-30）**：
  - 清除排序時明確送出 `sortBy: undefined`、`sortType: undefined` 兩個欄位，使用端以 `{ ...舊, ...新 }` 合併時才會真的清掉。沒有排序時換頁，送出的也是 `undefined`。`multiSort` 清除後仍是 `[]`。
  - `disabledRows` 與 `BodyRowDisabledFunction` 的第二個參數 `rowNumber` 從來沒有傳入（實測），從型別移除。
  - `createFilter.string` 的條件也接受數字與布林值。
  - 以上列入遷移對照表。

### [D20] 內建語系加入 `en-US`、`ja-JP`、`ko-KR`（2026-12-29 追加，v4）

- 讓同一個語系值能同時傳給 vue-datepicker（v3 內建 `zh-TW`、`zh-CN`、`en-US`、`ja-JP`、`ko-KR`，不接受 `en`）。
- `en` 照常可用，與 `en-US` 視為同一語系：文字相同，全域的 `localeOverrides` 也互相沿用。
- 理由：目前傳 `en-US`、`ja-JP` 會型別錯誤，執行時日文顯示成英文（實測）。CMS 只用繁中，這項是為了家族一致。
- 不做：
  - 備用語系 prop：缺少的文字已自動以英文補上。
  - 預設語系改為繁中：既有英文使用者會受影響。
  - `localeOverrides` 改名為 `customLocaleMessages`：只有名稱不同，使用端卻要跟著改。
- **grilling 補充（2026-12-29）**：
  - `locales['en-US']` 與 `locales.en` 是同一個物件，修改其中一個，另一個也會變。預設語系仍是 `en`。
  - 使用端已自行加入 `locales['ja-JP']` 等語系時，以使用端的內容為準。
  - 接受型別放寬：使用端寫 `Record<LocaleName, …>` 時會因缺少新語系而型別錯誤，執行結果不變，寫進 CHANGELOG。
  - 翻譯採用下表。由 agent 擬定、使用者同意採用，**沒有經過母語者確認**；有人回報時在 patch 修正。

  | key | `ja-JP` | `ko-KR` |
  | --- | --- | --- |
  | `emptyMessage` | データがありません | 데이터가 없습니다 |
  | `rowsPerPageMessage` | 表示件数： | 페이지당 행 수: |
  | `rowsOfPageSeparatorMessage` | / | / |
  | `horizontalScrollHint` | 左右にスクロールするか、表にフォーカスして矢印キーを押すと、ほかの列を表示できます | 좌우로 스크롤하거나 표에 포커스를 둔 뒤 화살표 키를 누르면 더 많은 열을 볼 수 있습니다 |
  | `paginationLabel` | ページ移動 | 페이지 탐색 |
  | `previousPageLabel` | 前のページ | 이전 페이지 |
  | `nextPageLabel` | 次のページ | 다음 페이지 |
  | `expandRowLabel` | 詳細の表示を切り替え | 상세 정보 펼치기/접기 |

### [D21] 棄用的標示與遷移對照表（2026-12-29 追加，grilling 補充，v4）

> **已變更（2026-12-29，見 [D24]）**：沒有 3.4，以下只有**遷移對照表**仍然適用。
> - 不標記 `@deprecated`，唯一的例外是 [D11] 的 `fixedPosition`（v4 仍有效）。
> - 對照表不再有「3.4 能不能先改」一欄，改為標示「3.3 就能先改」的項目，例如 `localeOverrides`、`:must-sort="true"`。
> - 「不加執行時警告」由 [D22] 取代；型別放寬在 major 是正常變更，不再是例外。

- **只標記 3.4 就能改掉的項目**。3.4 還沒有替代寫法的不標 `@deprecated`，也不為了提前遷移另加過渡用的參數。

  | 3.4 標記 `@deprecated` | 只列在對照表，v4 才能改 |
  | --- | --- |
  | [D8] 的 14 個 props、[D11] `fixedPosition`、[D12] `fixedIndex` 與 `fixedExpand`、[D15] `selectAll` 與 `updateSort`、[D17] `body` slot 的數字鍵、[D18] 的 4 個舊名稱、[D19] `Header.sortType` 與 `TextDirection` | [D13] `expandTransition`、[D16] 頁尾 slot 的參數、[D19] `SimpleFilterOption` 與 `ServerOptionsComputed` |

  沒有型別可標記的 `item.expandLoading`（[D10]）與 `prepend`、`append` slot（[D17]）也列進對照表，3.4 就能改。
- **不加執行時警告**。理由：使用端若讓測試遇到 console 警告就失敗，升級 minor 會變紅。
- **遷移對照表**放 `docs/api/migration-v4.md`，英文，隨 npm 出貨。每項列出可直接搜尋的關鍵字、替代寫法、3.4 能不能先改；也列出 v4 的預設行為變更（[D4]～[D7]、[D9]、[D13]、[D14]）與現在就能固定舊行為的寫法，例如明確傳 `:must-sort="true"`。
- 理由：v4 移除 prop 後，使用端沒改到的會變成根元素的 HTML 屬性，不會報錯（例如 `rowsPerPageMessage` 的文字會變回預設），需要一份能逐項搜尋的清單。
- **型別放寬是刻意的例外**（複查補充，2026-12-29）：[D11] 的 `Header.fixed` 與 [D20] 的 `LocaleName` 會讓少數使用端型別檢查失敗。[發布手冊](../guides/release.md)把這類變更列為 major，但執行結果不變、影響範圍小，使用者同意放進 3.4，並寫進 CHANGELOG。
- **grilling 補充（2026-12-30）**，對照表還要列出：
  - 行為：隱藏頁尾的自製分頁要傳 `rowsPerPage`（[D4]）；單選交出原本的物件，`bodyRowClassName` 等函式不再收到 `checkbox`、`index`（[D14]）；停用列的勾選顯示與全選（[D6]）；展開內容的 `onMounted` 不再於掛載時全部執行（[D13]）；排序的空值順序（[D27]）。
  - 移除：直接指定 `currentPaginationNumber`、`rowsPerPageActiveOption`（[D18]）；4 個頁尾型別（[D16]）；`disabledRows` 的第二個參數、server 模式清除排序由 `null` 改為 `undefined`（[D19]）；隨功能消失的 `.vdt-*` class，例如 `.vdt-expand-row__loading`（[D10]）。

### [D22] 精簡版的設定錯誤提示（2026-12-29 追加，v4）

- 實例方法 `getConfigurationIssues()`，與 vue-datepicker v3 同名；使用端的開發環境另外顯示 console 警告，正式環境不顯示。
- 約 8 種，只檢查**目前完全沒有提示**的錯誤。候選如下，實作前逐項確認：
  - 傳了 v4 已移除的 prop（會變成根元素的 HTML 屬性，不會報錯）。
  - 只寫 `fixedPosition`、沒寫 `fixed`。
  - `itemKey` 的值重複或不存在。
  - server 模式傳了 `searchValue`／`filterOptions`，或沒傳 `serverItemsLength`。
  - `clickRowToSelect` 沒有 `itemsSelected`、`clickRowToExpand` 沒有 `expand` slot。
  - `locale` 或 `theme` 的名稱不存在。
- 警告不能用 `import.meta.env.DEV`：建置本套件時就會被移除，使用端看不到（原本的 `theme` 警告就是如此，S10 已改用這裡的做法）。
- 排在 v4 的理由：在 minor 加警告，可能讓使用端的測試變紅；v4 移除 props 後最需要這種提示。
- 不照 vue-datepicker 做到 25 種與分級阻擋：使用端實驗中 agent 都一次寫對，資料表也沒有會擋住操作的設定錯誤。
- **grilling 補充（2026-12-30）**，**以下 8 種取代上方的候選清單**。原則是只在確定寫錯時提示：`:items-selected="canSelect ? selected : null"` 是正常寫法，所以「沒有某個 prop」指完全沒傳。

  | # | 情況 |
  | --- | --- |
  | 1 | 用了 v4 已移除的 prop、事件（`selectAll`、`updateSort`）或 slot（`prepend`、`append`） |
  | 2 | 表頭寫了 `fixedPosition`，但完全沒寫 `fixed`（`fixed: false` 不算） |
  | 3 | `itemKey` 在當頁的列中重複，或有列沒有這個值 |
  | 4 | 綁定 `expandedKeys`，但有列沒有 key（已由第 3 種提示時不重複） |
  | 5 | server 模式傳了非空的 `searchValue` 或 `filterOptions` |
  | 6 | server 模式沒傳 `serverItemsLength`。`hideFooter` 時不提示：後端一次回傳全部資料、只用 server 模式排序時不需要總筆數 |
  | 7 | 缺少搭配的設定：`clickRowToSelect` 沒有 `itemsSelected`；`clickRowToExpand`、`expandedKeys`、`rowExpandable` 沒有 `expand` slot；client 模式的 `hideFooter` 綁定 `currentPage` 卻沒傳 `rowsPerPage`（[D4]） |
  | 8 | `locale` 不在 `locales` 目前的內容裡（使用端自行加入的不算錯），或 `theme` 不是內建色名也不是合法的 CSS 顏色 |

  - 回傳 `{ code, message }` 的陣列，訊息用英文，正式環境也能呼叫。console 警告在同一個表格的同一個問題只出現一次。
  - 判斷開發環境用 `try { process.env.NODE_ENV !== 'production' } catch`。實測：建置本套件時會保留，使用端正式打包後不顯示，沒有 `process` 時不出錯。實作時另外確認使用端的 Vite 開發伺服器看得到。
  - 已知限制：`expand` slot 以 `v-if` 之後才出現時，第 7 種可能誤報一次，當下分不出是忘了寫還是還沒出現。
- **S10 補充（2026-12-30，使用者核准）**：
  - **`code` 分成 10 個**，格式是「對象.問題」，與 vue-datepicker 相同：

    | # | `code` |
    | --- | --- |
    | 1 | `api.removed` |
    | 2 | `fixedPosition.withoutFixed` |
    | 3 | `itemKey.duplicate`、`itemKey.missing` |
    | 4 | `expandedKeys.withoutItemKey` |
    | 5 | `serverMode.clientOnlyOption` |
    | 6 | `serverItemsLength.missing` |
    | 7 | `option.missingRequirement` |
    | 8 | `locale.unavailable`、`theme.invalid` |

    理由：修法不同的分開，程式才分辨得出來；發布後不好改名。型別是 `ConfigurationIssue`、`ConfigurationIssueCode`，內容維持 `{ code, message }`，不加 vue-datepicker 的其他欄位。
  - **全域預設值寫了已移除的 prop 不提示**。理由：3.3 只開放 12 個設定，都沒有被移除；其他名稱本來就沒有作用，不是升級造成的，型別檢查也會擋。
  - **第 3 種檢查表格實際使用的 key**：列有 `key` 欄位可以代替時不提示；沒設 `itemKey` 但 `key` 重複時提示。理由：前者選取仍正確，後者勾一列會一起勾選兩列（實測）。
  - **第 6 種在使用端自己做頁尾時不提示**：用了 `footer-content`，或同時自訂 `footer-desktop` 與 `footer-mobile`。理由：後端可能只提供上一頁與下一頁，沒有總筆數。這時頁尾 slot 的 `nextPage()`、`prevPage()` 沒有作用，要用 `updatePage(頁碼)`（實測），只寫進文件，不改行為。
  - **正式環境不自動檢查**，只有呼叫 `getConfigurationIssues()` 時才檢查。理由：不增加正式環境的負擔。
  - **已移除的 prop、事件、slot 每個各一筆，一次全部列出**，訊息附替代寫法，與遷移對照表、CHANGELOG 一致。理由：使用端可以一次改完。
  - **檢查時機**：呼叫方法時當場檢查；警告在瀏覽器掛載後與更新後輸出，SSR 期間不輸出。
  - **換頁後遇到別的重複 key，算同一個問題**，不再警告；兩個不同的已移除 prop 各警告一次。
  - **`loading` 期間不檢查列的 key**。理由：可能是暫時的占位列。
  - **`rowExpandable` 回傳 `false` 的列沒有 key 時，第 4 種不提示**。理由：本來就不能展開。
  - **移除的 prop 值是 `undefined` 也提示**。理由：這個 prop 已經不存在。
  - **第 7 種的 `currentPage` 已變更（2026-12-30，使用者核准）**：搜尋與篩選後超過 25 筆才提示，原本不看筆數。理由：複驗發現資料少時才隱藏頁尾（`:hide-footer="rows.length <= 25"`）是正常寫法，卻會被提示；25 筆以內本來就只有一頁，沒有 `rowsPerPage` 也不影響。

### [D23] 遷移文件與範例網站（2026-12-29 追加）

- **v4**（原訂 3.4）：與 vue3-easy-data-table 的差異寫成完整對照頁，放 `docs/api/migration-from-vue3-easy-data-table.md`，英文，隨 npm 出貨；README 只留摘要與連結。
- **v4 正式發布前後**：以 VitePress 建範例網站，**只放可操作的範例**（約 8 個情境，包含用 CSS 覆寫樣式）。API 表格不重寫，連到 `reference.md`。
- 理由：agent 讀 `reference.md` 與 JSDoc 就夠了，但看外觀與樣式的人目前沒有地方可看，而 v4 移除 class props 後更需要。先於 v4 建立的話，內容要改寫一次。
- 不重寫 API 表格：vue-datepicker 的文件站中英合計約 5,900 行，每次改 API 都要同步兩種語言。

### [D24] 不發布 3.4，全部併入 v4（2026-12-29 追加）

- 原訂在 3.4 提供的項目改在 v4 一次提供，不做新舊寫法並存的過渡版本。
- 理由：3.4 的主要用途是讓使用端逐步遷移，v4 緊接著推出時沒有作用，卻要多做一輪棄用標示、別名與發布流程。CMS 必須改的只有 8 處 `rowsPerPageMessage`。
- 代價：升級 v4 時要一次改完，靠 [D22] 的錯誤提示與 [D23] 的遷移文件協助；留在 3.x 的使用端拿不到缺陷修正，確實需要時另外發布 3.3.x。
- 先發布 `4.0.0-beta`，由 CMS 實際升級試用後再發布正式版。
- 單選列與手機卡片不進 v4.0，延到 4.1 之後再評估：都不破壞相容性。

### [D25] 展開控制：`expandedKeys` 與 `rowExpandable`（2026-12-30 追加，v4）

新增兩個 prop，都沒有使用時行為不變。

- **`expandedKeys`**：展開中的列的 `itemKey` 值，例如 `[1, 5]`，支援 `v-model:expanded-keys`。必須設定 `itemKey`。
  - **已變更（2026-12-30，grilling 補充）**：列本身有 `key` 欄位時，不設 `itemKey` 也可以用，與選取的規則一致。
  - 用 key 而不是整列：重新抓資料後仍對得上，也能存進網址。
  - client 與 server 模式都適用，與 [D2] 的四個 prop 不同。
- **綁定的規則與 [D2] 相同**：
  - 「綁定」指同時傳了 prop 並接了 `update:expandedKeys`；只傳 prop 時當初始值，也就是「預設展開」。
  - 以使用端的值為準：收到事件卻不更新值，就能擋下展開或收合。
- **綁定時表格不自動收合**：換頁、排序、搜尋、篩選與 server 模式重新載入後都保持使用端給的狀態。沒有綁定時照舊全部收合。
  - 理由：否則「預設全部展開」一換頁就失效。想在換頁時收合，使用端清空陣列即可。
- **`rowExpandable: (item) => boolean`**：回傳 `false` 的列不顯示展開鈕，點列也不展開。它的 key 即使在 `expandedKeys` 裡也不會展開，但保留在陣列中，表格不刪除。
- **新展開的 key 排在陣列最後**：使用端只留最後一個，就是「一次只展開一列」。
- **`expandRow` 維持 [D15]**：只在使用者展開時觸發，從外部展開不觸發。需要在展開時抓資料，寫在展開內容元件的 `onMounted`，兩種展開方式都適用（配合 [D13] 第一次展開才渲染）。
- **不新增**：`expandAll()` 之類的實例方法、單列展開的選項、全部預設展開的 prop。使用端幾行就能做到，寫成範例。
- 理由：
  - 展開狀態目前只在元件內部，沒有 prop 也沒有公開方法。
  - 藏不掉個別列的展開鈕（2026-12-30 實測）：`expand-button` slot 沒有輸出內容時，會改顯示預設的按鈕；`clickRowToExpand` 時點該列仍會展開空白內容。
  - 同類套件：Quasar、Element Plus、Naive UI、Ant Design Vue 以 key 控制；Naive UI、Ant Design Vue 與 Nuxt UI 使用的 TanStack Table 可以指定哪些列能展開。

**grilling 補充（2026-12-30）**：

- **比對**：轉成文字比對，`'1'` 與 `1` 視為同一列（從網址還原的是文字），與選取相同。事件送出資料裡的原值，陣列中既有的值保持原樣；收合時把文字相同的都移除。
- **key 的來源**與選取相同：`itemKey` 欄位，沒有時用列的 `key` 欄位。key 重複的列會一起展開，由 [D22] 提示。
- **沒有 key 的列**（包含值是 `null`）：
  - 有綁定時不能展開，也不顯示展開鈕，由 [D22] 提示。
  - 沒有綁定時照舊用位置記錄，只送 `expandRow`，不送 `update:expandedKeys`。
  - **位置與 key 分開記錄**：否則全部轉成文字後，第 1 個位置會和 `id` 是 `1` 的列混在一起。初始的 `expandedKeys` 也不能用來配對位置。
- **沒有綁定時的自動收合**：
  - 陣列原本不是空的，才送出 `update:expandedKeys`（`[]`）。
  - **第一次載入到資料的那一次不自動收合，之後照舊**；載入結果是空的不算。理由：server 模式每次載入完成都會收合（實測），預設展開的列會在第一批資料到達時就消失。資料通常先到、`loading` 才變成 `false`，所以不能只寫「第一次有資料之前」。
- **`rowExpandable` 是 `false` 的列**：
  - `expand-button` slot 也不顯示。那一格當成一般儲存格，點擊會觸發 `clickRow`；使用 `expandColumn` 時留空白。
  - 展開中的列變成不可展開時，畫面收合並移除內容，不送事件；key 保留，恢復可展開時會再展開。
- **停用的列**（`disabledRows`）照樣可以展開，停用只影響選取。
- **事件順序**：先 `update:expandedKeys`，再 `expandRow`。使用端擋下展開時 `expandRow` 仍會觸發，因為它代表使用者要求展開。
- **型別**：`expandedKeys` 固定為 `(string | number)[]`，不能由 `items` 推導，因為 `itemKey` 只是字串；`v-model` 綁 `ref<number[]>` 可以通過型別檢查（實測）。`rowExpandable` 的 `item` 由 `items` 推導。
- **S9 補充（2026-12-30，使用者核准）**：
  - **第一次載入到資料的那一次不自動收合，client 模式也適用**。理由：網址的頁碼超出範圍時，資料到達後會修正頁碼，被當成換頁，預設展開的列就消失了。
  - **沒有 `expand` slot 時 `expandColumn` 不生效**，那一欄照一般欄位顯示。slot 消失時不留下空的展開列，回來時恢復展開。理由：先前展開鈕會蓋掉那一欄的資料，點了也沒有內容可看（實測）。只想用按鈕觸發自己的動作時，改用該欄的 `item-{value}` slot。
  - **`expand-button` slot 的 `toggle` 不論寫成 `toggle`、`toggle($event)` 或 `toggle()`，點一下只切換一次，不觸發 `clickRow`，也不會選取該列**；不是由點擊觸發的呼叫也有效。理由：型別寫明不用帶參數，但 `toggle()` 先前會拋出錯誤，搭配 `expandColumn` 時完全無法展開（實測）。

### [D26] 欄位自訂排序：`Header.sort`（2026-12-30 追加，v4）

- `sort?: (a, b) => number`，選填。**參數是兩整列**，不是兩個欄位值；回傳值與 `Array.prototype.sort` 相同。
- 只寫升冪，降冪由表格反轉。
- 多欄排序時各欄用自己的函式，回傳 `0` 再比下一欄。
- 沒有 `sort` 的欄位照預設方式排序；server 模式忽略 `sort`。
- 空值由函式自己處理，表格不介入（[D27] 只適用預設排序）。
- 不取代 `sortBy`、`sortType`：它們決定依哪一欄、哪個方向，`sort` 決定這一欄怎麼比大小。
- 理由：
  - 由其他欄位組成的欄位本身沒有值，只有拿到整列才能排序（原套件 #177）。只收兩個值的話，這種欄位與空值都要另訂規則。
  - Element Plus、Naive UI、Ant Design Vue 收整列；Vuetify 的 `sort` 與 Quasar 收值。
- 代價：要重複寫欄位名稱，中文排序寫成 `(a, b) => zh.compare(a.name, b.name)`，不能直接傳 `zh.compare`。
- **grilling 補充（2026-12-30）**：
  - **收到的是使用端原本的列**（[D14]）。
  - **在模板裡直接寫函式**時，每次重繪會重新排序，但結果相同就不觸發 `updatePageItems`、`updateTotalItems`（[D14]），也不換頁、不收合。否則使用端在事件裡更新狀態會形成無限迴圈。文件建議寫在模板外。
  - `sortBy` 指定的欄位不在 `headers` 裡時，照預設方式排序。只寫 `sort`、沒寫 `sortable` 時，表頭仍然不能點。
  - **型別**：`Header` 改為 `Header<T extends Item = Item>`，`headers` 是 `Header<T>[]`，在模板內寫的 `sort` 參數可由 `items` 推導。既有的 `Header[]` 不用改；參數要標註自己的列型別時，寫 `Header<User>[]`（都已用 vue-tsc 實測）。
- **S8 補充（2026-12-30，使用者核准）**：
  - `sort` 宣告成**方法形式**（`sort?(a: T, b: T): number`），不是函式屬性。理由：函式屬性的參數會嚴格檢查，把 `Header<User>[]` 傳給參數是 `Header[]` 的共用函式時會報錯（實測）。
  - `headers` 的型別是 `Header<NoInfer<T>>[]`，列型別只由 `items` 推導。理由：`headers` 使用較寬的列型別時，slot 與事件的列型別會跟著變寬，讀不到其他欄位（實測）。使用端因此需要 TypeScript 5.4 以上，寫進文件。

### [D27] 預設排序的空值一律排最後（2026-12-30 追加，v4）

- client 模式的預設排序，`null` 與 `undefined` 不論升冪或降冪都排在最後。
- 理由（2026-12-30 實測）：空值目前先被轉成 `''`，和數字比較時等於 0，`3、空、-2、空、0、7` 升冪排成 `-2、空、空、0、3、7`。`compareValues` 本來就寫了排最後的規則，因為先轉成 `''` 而從未生效。
- 會改變既有的排序結果，列入遷移對照表；`reference.md` 目前寫明空值當成 `''`，一併更新。
- **grilling 補充（2026-12-30）**：
  - **空字串、`NaN`、無效的日期，以及上層不存在的巢狀欄位也排最後**，彼此視為相等，多欄排序時接著比下一欄。只含空格的字串不算空值。
    - 理由：空字串在畫面上和 `null` 一樣是空白，不一起處理時，升冪會有些空白在最前面、有些在最後面。`NaN` 無法比大小，會打亂其他列（實測 `3, NaN, 1, 2, NaN, 0` 升冪排成 `3, NaN, 0, 1, 2, NaN`）。
  - 時間相同的日期視為相等。目前會當成不同，多欄排序比不到下一欄（實測）。
- **S8 補充（2026-12-30，使用者核准）**：**無法比大小的兩個值，數字在前、文字在後**，例如 `5` 與 `'N/A'`。
  - 只在 `<`、`>` 都不成立而且不相等時適用；比得出大小的不變（`9` 與 `'9'` 以數值比較，文字之間照字碼）。數字包含布林值與日期（`valueOf()` 是數字、`bigint` 或布林值），其餘都算文字。兩個都無法比較的值（例如兩個物件）視為相等，接著比下一欄。
  - 降冪完全反過來，文字在前；空值仍一律排最後。
  - 理由：視為相等會前後矛盾，`5` 等於 `'N/A'`、`'N/A'` 等於 `3`，但 `5` 大於 `3`，其他列的順序也會被打亂。實測 `3, 'N/A', 1, 2, 'N/A', 0` 升冪排成 `3, N/A, 0, 1, 2, N/A`；`[3, 'N/A', 1, 2, 0]` 的 120 種起始順序中，有 22 種的數字排錯，改成數字在前後為 0 種。

### [D28] 未排序的欄位一直顯示排序圖示（2026-12-30 追加，v4）

- 未排序時顯示淡色的上下雙箭頭，滑過表頭時變深；已排序時維持單箭頭。不新增 prop。
- 圖示現在就佔著位置，欄寬不變。想恢復「滑過才出現」，使用端以 `.vdt-sort-icon--inactive` 覆寫，寫進遷移對照表。
- 理由：觸控裝置看不出哪些欄位可以排序（原套件 #380、#351）。不用淡色單箭頭，因為與已升冪只差在深淺，原套件 #364 反映過單箭頭讓人混淆。
- **S8 補充（2026-12-30，使用者核准）**：以鍵盤移到表頭時，圖示也變深，與滑過相同。理由：表頭可以用鍵盤排序，提示應該一致。

### [D29] 雙擊與單擊的條件一致（2026-12-30 追加，v4）

- `clickEventType="double"` 時，點擊沒有傳到列就不送出 `clickRow`，與單擊相同：內建的勾選框與展開鈕、`expand-button` slot 的 `toggle`、使用端的 `@click.stop`、class 是 `checkbox` 或 `expand-button` 的元素。
- 自訂勾選框（`selection-checkbox`）單擊時本來就會送出 `clickRow`，雙擊維持會送出。
- 前面沒有 `click` 的 `dblclick`（測試常這樣觸發）照舊送出；同一列剛有一次被擋下的點擊時例外，因為無法與真正的雙擊分辨。
- 理由：文件寫明點勾選框與展開鈕不會送出，雙擊卻會（Chrome、Safari 實測），使用端要另外寫 `@dblclick.stop`。

### [D30] 支援以 CDN 直接載入（2026-12-30 追加，v4）

- 另外輸出 `dist/index.umd.js`，內容與 `index.umd.cjs` 相同，並由 `package.json` 的 `unpkg`、`jsdelivr` 指定。`import` 與 `require` 不變。
- 理由：jsDelivr 把 `.cjs` 送成 `application/node`，瀏覽器拒絕執行，連不指定檔案的預設網址都不能用；原套件可以。代價是解壓後多約 74 kB。

### [D31] 樣式檢查後的調整（2026-12-30 追加，v4）

使用者核准照建議修正；class 名稱都不變。

- **頁尾依表格寬度切換**：螢幕不足 640px 的規則不變，另外在表格不足 560px 時也改用簡化頁尾。理由：放在側欄等窄的位置時，完整頁尾會被切掉，按不到下一頁。560px 是五種內建語系、頁碼到四位數都放得下的寬度。
- **固定欄可以用 `bodyItemClassName` 改底色**，與一般欄位相同。使用端指定半透明的顏色時會透出底下的欄位，寫進文件。
- **深色的 `--color-vdt-primary-strong` 改為調亮**：原本深淺都調暗，深色選單裡已選的選項對比只有 1.8～3.6。
- **表格設定 `color-scheme`**，儲存格裡的原生輸入框跟著表格的深淺；使用端可以覆寫。
- **展開鈕可點的範圍加大到 24px**，按鈕本身仍是 16px，列高不變。
- 樣式限定在表格內：頁面上同名的 `.fixed-column` 不受影響，外層有 `group` class 時排序圖示不會全部變深。
- 高對比模式看得出已勾選、目前頁碼與焦點；系統設定減少動態效果時，捲動沒有動畫。
- **內建色名的主色維持不變**（2026-12-31，使用者決定）：橘、琥珀、黃、萊姆、綠、翡翠、藍綠、青、天藍 9 色配白字的對比只有 1.9～2.9，仍不調整，改在 `theme.md` 說明使用端如何改用深色字或較深的顏色。比較過 600（2.9～4.0，未達標）、700（達標，但深色主題偏暗）、調到與 indigo 相同亮度（達標），理由是 600 以上的黃色已經偏褐色，與名稱不符。`vue-datepicker` 的對照表相同，也不變。
- 維持現狀：最小高度 180px、儲存格內容的預設邊框色（移除會讓 Tailwind 使用端的邊框變成文字顏色）。

### [D32] 元件檢查後的調整（2026-12-31 追加，v4）

使用者核准照建議修正。

- **每一欄以 `RenderColumn.key` 識別**，不靠位置，也不靠 `Header.value`：`value` 可能重複，也可能與勾選、序號、展開鈕欄同名。渲染的 `key`、固定欄的位置與陰影都用它查詢。
- **表頭的點擊往外傳**，與資料列相同。先前擋下，使用端「點外面就關閉」的選單不會關閉。代價是儲存格裡的巢狀表格，點它的表頭也會觸發外層的 `clickRow`，與點它的資料列一致。
- **server 模式的頁碼超出總頁數時**，頁尾只列出存在的頁碼，`isLastPage` 是 `true`，`prevPage()` 到最後一頁；沒有列時範圍是 `0–0`。不自動修正 `page`：頁碼由使用端決定。
- **每頁筆數選單**放不下、而且上方空間較多時才往上開，依選單的實際高度判斷。
- **元件自己重繪時不重繪每一列**（例如捲動時切換陰影）：交給列的 slot 只在使用端重繪時換成新物件。
  - 不進一步做到「列沒有改變就不重繪」：一頁 1000 列時勾選一列可由 0.5～0.8 秒降到 0.05 秒以下，但直接修改的列與部分 slot 內容不會更新（實測有 4 個測試失敗）。列入 ROADMAP。
- 收合的展開列與圖示不讓螢幕報讀器讀到；載入圖示的樣式移到 `components.css`，可以直接覆寫。

### [D33] 邏輯檢查後的調整（2026-12-31 追加，v4）

使用者核准照建議修正。

- **最低 Vue 版本改為 `^3.5.2`**，取代 v3 重構 [D9] 的 `^3.5.0`。單元測試在 3.5.0 有 16 項、3.5.1 有 11 項失敗：事件重複送出，模板每次產生新資料時無限迴圈。
  - 較舊的 3.5.x（實測到 3.5.35），`body` 與 `footer-content` slot 會多收到一個 `key`，由 Vue 產生，不影響使用，不處理。
  - **已變更（2026-12-31，使用者核准）：最低版本改為 `^3.5.11`**。原決定是 `^3.5.2`，3.5.9、3.5.10 切換模式的一項失敗不另外處理。
    - 新的證據：發布前驗收發現這兩版切換模式有 4 項測試失敗，切到 client 模式時會顯示錯誤的列。原因是 Vue 的缺陷（vuejs/core#12072，3.5.11 修正）：3.5.10 只換上 3.5.11 的 `@vue/reactivity`，切換模式的測試就全部通過。只用 Vue 的重現程式在 3.5.6～3.5.10 都會得到過期的值，3.5.11 起正常。
    - 不排除個別版本（例如 `>=3.5.2 <3.5.6 || >=3.5.11`）：範圍難讀，使用端升級小版本就能解決。
- **使用端的值不完美時照常顯示**：`items`、`headers` 是 `null` 當成空陣列，`searchValue` 是 `null` 當成空字串、數字轉成文字，`serverItemsLength` 是 `null` 當成 0。型別不放寬，仍會提醒 TypeScript 使用者。
- **識別重複的列，第二列起另外編號**（只用於畫面的 `key`），避免 Vue 留下上一頁的列。選取與展開仍以原本的識別判斷，由 [D22] 提示。
- **`update:serverOptions` 送回使用端自己加的欄位**，否則 `v-model` 存回後就不見。
- **server 模式的頁碼與筆數採用與 client 模式相同的檢查**：無效的頁碼當成第 1 頁；無效的筆數當成沒給，傳給 `updateRowsPerPage` 時不處理。超出總頁數的頁碼仍不修正（[D32]）。
- **server 模式多欄排序中沒有方向的欄位視為未排序**，下次排序時移除。與 client 模式不同（缺少的方向是 `'asc'`）：表頭原本就顯示為未排序，送出的內容要與畫面一致。
- **只有列裡面的 `.checkbox`、`.expand-button` 會擋下點列**，外層的不算。
- **搜尋略過沒有自訂 `toString` 的物件**；要搜尋巢狀資料，在 `searchField` 寫路徑。
- **補進選單的筆數**：`rowsItems` 由小到大時依序插入，否則排在最前面，不打亂使用端的順序。

### [D34] 對外介面檢查後的調整（2026-12-31 追加，v4）

檢查型別、slot、事件、提示訊息、JSDoc、`package.json` 與檔案位置，使用者核准照建議修正。

- **新增提示 `header.missingValue`**（[D22] 第 11 種）：有欄位漏寫 `value`（`undefined` 或 `null`）時提示。`value` 是空字串不提示，放按鈕的欄位可能這樣寫。
- **漏寫 `value` 的欄位留白，其他欄照常顯示**。理由：先前整個表格不顯示，錯誤訊息也看不出原因。
- **型別檔的相對匯入一律有副檔名**，由 `scripts/fix-dts.mjs` 在建置時補上，`check-dist.mjs` 檢查。理由：使用端的 `moduleResolution` 是 `node16`、`nodenext` 時，沒有副檔名會讓型別全部變成 `any`。
- **不提供 CommonJS 專用的型別檔（`.d.cts`）、不加 `engines`**。理由：前者只影響以 `require` 載入又使用 `nodenext` 的 TypeScript 專案；後者限制的是 Node，本套件在瀏覽器執行。
- **`package.json` 開放 `./package.json`**，並移除與 `types` 重複的 `typings`。

### [D35] 全面盤點後的調整（2026-12-31 追加，v4）

使用者另開 session 盤點整個專案，並授權在確認屬實、做法合適時直接修正。沒有改變既有決策的缺陷見 [CHANGELOG](../../CHANGELOG.md)，這裡只記新增的規則。

- **server 模式的筆數無效或沒給時，一律用全域預設值，再來是 25**，畫面與 `update:serverOptions` 相同，不採用 `rowsPerPage` prop。理由：型別是 `rowsPerPage: number`，送回 `undefined` 會讓使用端的請求少一個參數。
- **每頁筆數只接受正整數與 `Infinity`**，其他當成沒傳。理由：小數會產生空白頁與小數序號，沒有合理用途。
- **搜尋中改變 `searchType`，與改變 `searchField` 相同**：回到第 1 頁並收合。沒有搜尋時改變兩者都沒有影響。server 模式忽略的 prop 不收合展開列。
- **`clickRowToSelect` 只在有開啟選取時作用**。
- **內建頁碼可以撤回還沒存回的換頁**（[D2]）。只有內建頁碼會略過目前頁；實例方法與 slot 的 `updatePage` 維持原樣，使用端可能用 `updatePage(1)` 重新載入。
- **自訂的 `footer-mobile`、`footer-desktop` 也依版面切換**（[D31]），由外層的 `.vdt-footer-slot--mobile`、`.vdt-footer-slot--desktop` 控制，不加內距。
- **`itemKey` 指向的欄位應為字串或數字**，只寫進文件。不在執行時限制，理由：`bigint` 目前可以正常選取與展開，限制會影響既有使用者。
- **不依 `showIndex` 區分 `item-index` 的型別**，只寫進文件。理由：需要多一個公開的泛型參數，而問題只在自訂欄位剛好叫 `index`、資料又沒有這個欄位時發生。
- **數字篩選只接受整個值是數字的資料**，`between` 只接受 `[最小, 最大]`，其他只接受單一數字（使用者另行決定，2026-12-31）。理由：先前只取開頭的數字，`'1,234'` 會當成 1，結果錯誤又沒有提示，也與文件不符。陣列不算數字；有自訂 `toString` 的物件（例如高精度小數）仍會轉換。
- **`ServerOptions` 的 `sortBy`、`sortType` 與 `FooterSlotProps` 的 `theme` 明列 `undefined`**（發布前驗收補充）。理由：交出的物件帶有這些鍵，使用端開啟 `exactOptionalPropertyTypes` 時型別要與實際相符。prop 不比照辦理：SFC 編譯器認不得 `undefined`，會失去執行期的型別檢查；該設定對所有 Vue 元件都有相同限制。
- **單選列不新增 API**：以原生單選鈕加 `clickRow` 就能做到，範例在 [reference.md](../api/reference.md#select-a-single-row)。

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

「CMS」欄是使用該項目的表格數（共 11 個）。各組已裁決，下表只列保留的項目，移除與變更見〈零〉。

### 第 1 組　全域預設值（[D1]，3.3 提供）

CMS 每個列表頁重複同一組設定：`theme="violet"` 10 次，`mode="light"`、`:alternating="false"`、`locale="zh-TW"`、`fixedHeader` 各 9 次，`showScrollHint`、`rowsPerPageMessage="每頁顯示"` 各 8 次。

設計見〈設計：全域預設值〉。

### 第 2 組　分頁與狀態（[D2]～[D7]，已定案）

決定與理由見〈零〉。

### 第 3 組　外觀

已定案的見 [D8]、[D9]，下表是保留的項目。

| 項目 | CMS | 建議 | 理由 |
| --- | --- | --- | --- |
| `headerItemClassName`、`bodyRowClassName`、`bodyItemClassName`、`bodyExpandRowClassName` | 0、0、0、2 | 保留 | 可傳函式，依資料決定樣式，CSS 做不到 |
| `theme`、`fixedHeader`、`noHover`、`borderCell`、`borderRow`、`hideHeader`、`tableNodeId`、`scrollRegionLabel`、`showScrollHint` | 10、9、0、0、0、0、0、8、8 | 保留 | |

### 第 4 組　文字

已定案的見 [D8]，下表是保留的項目。

| 項目 | CMS | 建議 | 理由 |
| --- | --- | --- | --- |
| `locale`、`localeOverrides` | 9、0 | 保留 | |

### 第 5 組　特殊欄位與展開

已定案的見 [D8]、[D10]～[D13]，下表是保留的項目。

| 項目 | CMS | 建議 | 理由 |
| --- | --- | --- | --- |
| `showIndex`、`showIndexSymbol`、`indexColumnWidth`、`expandColumn` | 0 | 保留 | |
| `clickEventType`、`clickRowToExpand`、`clickRowToSelect` | 0 | 保留 | |

### 第 6 組　事件、slot、實例與型別

變更見 [D14]～[D19]，其餘事件與 slot 保留。`Header` 的擴充另外評估，結果見 [package-scope.md](../decisions/package-scope.md)。

## 待決事項

目前沒有。

其餘 v4 項目的 grilling 已完成（2026-12-30），實作順序見〈實作進度〉。

盤點時發現的既有缺陷已在 3.3 修正（見 [CHANGELOG](../../CHANGELOG.md)）；未修正的在 [todo.md](../todo.md)。

## 測試重點

全域預設值（3.3）：

- 不設定時，現有測試全部不變。
- 優先序三層；布林 prop 沒傳、`false`、`true`、`undefined`；屬性簡寫。
- 直接 import 與全域註冊兩種用法；兩個 app 互不影響；reactive 物件切換 `mode`、`locale`。
- `localeOverrides` 逐鍵合併，以及語系不同時不沿用；舊的三個文字 prop 仍最優先。
- 展開列裡的巢狀表格也會繼承。
- 型別探針：`app.use` 的選項寫錯欄位會報錯；泛型推導不變。

第 2 組：

- [D2] 綁定與未綁定；使用者操作與外部改值；外部改值不重複送出事件；與搜尋、資料變少時的頁碼退回同時發生；server 模式忽略。
  - 只傳 prop、沒接事件時，掛載後改 prop 沒有作用；`@update-sort` 存回 `sortBy` 的既有寫法在多欄排序下結果不變。
  - 收到事件不更新值時維持原狀；再送同一個值仍有效。
  - 頁碼 0、負數、`NaN`、小數、過大；先空資料再載入；掛載時修正在掛載後才通知，SSR 期間不送事件。
  - 只改筆數或搜尋時回第 1 頁；同時給頁碼時用使用端的頁碼；`loading` 期間也相同。
  - `rowsPerPage` 綁定 `undefined`、全域值掛載後改變、筆數選單切換後仍選得回來。
  - 清除排序的單欄與多欄；只綁 `sortBy`，包含 `sort-type="desc"` 時點表頭後方向維持升冪；模板內的陣列在重繪時不重設排序；擋下 `sortBy` 時畫面的欄位與方向都不變。
  - 事件的順序與次數，同一次操作只觸發使用端的 `watch` 一次。
  - 型別：事件的值可直接存回 `ref<string>`、`ref<string[]>`、`ref<SortType>`。
- [D3] 目前筆數已在選單內時不重複；切換後仍能選回。
- [D4] 有無自己的 `rowsPerPage`；全域預設值有設 `rowsPerPage`；資料超過 25 筆；只傳或只綁 `currentPage` 仍顯示全部；呼叫 `updateRowsPerPage` 後開始分頁；執行中切換 `hideFooter`。
  - `rowsPerPage` 是 `Infinity` 時的序號、資料範圍、頁數，以及只展開被點的那一列。
- [D5] client／server；`multiSort`；清除排序時；使用端改綁定的排序，有無同時給頁碼；`v-model` 存回時不重複回第 1 頁（排序後再換到第 2 頁，不會被拉回）；擋下排序時，頁碼有無綁定兩種。
- [D6] 其他頁或搜尋範圍外的選取保留；停用列事先在選取裡時的顯示、全選與取消全選；範圍外有選取時表頭不是半選；當頁全部停用、其他頁可選時表頭可以按。
- [D7] 第三次點擊；明確傳 `true`；server 模式送出清除後的排序。

第 3～5 組：

- [D8] 以 `class` 加 `.vdt-*` 覆寫能達到原本各 class prop 的效果；移除欄寬 props 後固定欄位置正確；以 class 加寬 checkbox 與展開欄。
- [D9] 系統深色時未指定為淺色；`'auto'` 跟隨系統；頁面 `.dark` 仍生效；全域設定 `'auto'`；全域 `'light'` 加表格 `'auto'`；展開內容裡的表格沒指定時跟著外層。
- [D11] `'left'`、`'right'`、`true` 與舊寫法結果相同；方向衝突時以 `fixed` 為準；左右都有固定欄。新舊寫法混用時的順序；slot 收到的 `header.fixed` 是原本的值。
- [D12] 只固定 checkbox 欄；有其他固定欄時自動固定。
- [D13] 收合時不可聚焦、展開後可以；減少動態效果；第一次展開有動畫；手動收合再展開時保留內容狀態；換頁、排序、搜尋、重新載入後再展開會重新建立，沒有 `itemKey` 時不會拿到別列的內容；掛載時就展開不播動畫，SSR 輸出內容。

第 6 組：

- [D14] 每個交出列資料的 slot 與事件；使用者有同名的 `checkbox`、`index`、`class`、`style` 欄位；`#item-index`；收到的列與 `items` 裡的是同一個物件（`clickRow`、`contextmenuRow` 除外），函式 prop 也相同；勾選、換頁、就地修改資料、換成內容相同的新陣列時，`updatePageItems` 與 `updateTotalItems` 的觸發次數；`header`、`headers` 不帶 `sortType`。
- [D16] 六個 slot 的參數相同，型別與執行時一致。
- [D18] 沒有資料時範圍是 0–0（兩種模式、搜尋與篩選無結果、停在後面的頁碼）；不知道總筆數時起始值與序號不變。
- [D18] 新名稱的值正確、舊名稱不存在；直接指定不生效，型別報錯。S4 階段直接指定 `currentPaginationNumber`、`rowsPerPageActiveOption` 仍有效，綁定時會送出事件。
- [D19] `header` 與 `header-{value}` slot 的 `sortType` 在 client、server 與多欄排序都正確，不可排序時為 `'none'`；payload 可直接存回 `ref<ServerOptions>`；`multiSort` 清除排序；清除後 payload 明確帶有 `undefined` 的兩個欄位；篩選條件寫錯時型別報錯。

追加：

- [D20] 每個語系的 key 完整；`en` 與 `en-US` 結果相同；全域設 `en`、表格設 `en-US` 時沿用 `localeOverrides`，換成其他語系時不沿用。使用端自行加入的 `locales['ja-JP']` 不被內建語系蓋掉。
- [D21] 對照表涵蓋每一項移除與預設行為變更；標示 3.3 就能先改的寫法，在 3.3.1 實際可用。
- [D22] 每一種問題都能查到；設定正確時沒有任何訊息，包含 `itemsSelected` 暫時是 `null`、`fixed: false`、server 模式加 `hideFooter`、使用端自行加入的語系；修正後消失；同一個表格不重複警告；打包後在使用端的開發環境看得到、正式環境看不到。
- [D25] 綁定、只傳 prop、都不傳三種；換頁、排序、搜尋、篩選與 server 重新載入後，綁定的保持展開、沒綁定的全部收合；擋下事件時畫面不變；外部改值不觸發 `expandRow`；新 key 排在最後；`rowExpandable` 為 `false` 時沒有按鈕、點列不展開、key 保留；巢狀表格各自獨立；`rowExpandable` 的型別由 `items` 推導。
  - 文字與數字的 key 互相對得上，事件送出原值；沒有 key、`null`、重複的 key；沒有 key 的列位置與其他列的 `id` 相同時不會一起展開。
  - 沒綁定時自動收合送出 `[]`，沒有列展開時不送。
  - server 模式只傳初始值：資料先到、`loading` 後變時保持展開，第二次載入才收合；第一次結果是空的。
  - 展開中的列改為不可展開再改回；不可展開的列點展開欄會觸發 `clickRow`；停用列可以展開；擋下時的事件順序。
- [D26] 升冪與降冪；多欄排序混用有無 `sort` 的欄位；沒有對應值的欄位；server 模式忽略；`headers` 改變後套用新函式；不修改使用端的 `items`。模板內的函式重繪時不觸發事件、不換頁、不收合；欄位不在 `headers` 裡；`Header[]`、`Header<User>[]` 與模板內的寫法都推導正確，欄位寫錯時報錯。
- [D27] 數字、文字、日期與空值（`null`、`undefined`、`''`、`NaN`、無效日期、上層不存在）混合，兩個方向與多欄排序；其餘資料的順序不變；時間相同的日期會接著比下一欄。
- [D28] 觸控裝置看得到；滑過變深；三種狀態的圖示不同；欄寬與先前相同；深淺模式；不可排序的欄位沒有圖示。

型別測試與 playground 已於 3.3 納入 type-check，改動公開型別時同步更新 `tests/types/`。

## 實作進度

| Session | 範圍 | 完成條件 | 狀態 | 驗證紀錄 |
| --- | --- | --- | --- | --- |
| S1 | 全域預設值（3.3） | 上方測試、型別探針、文件（reference、README 中英、CHANGELOG） | 已驗證 | 見〈實作紀錄〉 |
| S2 | 修正盤點與審查發現的缺陷（3.3） | 每項有測試、五個 e2e 專案、打包後探針 | 已驗證 | 見〈實作紀錄〉 |
| S3 | [D3]、[D13] 的 3.3.1 部分，以及 `alternating=false` 時展開內容仍有交替底色的缺陷 | 重現測試、三種瀏覽器 e2e、`reference.md`、CHANGELOG | 已驗證 | 見〈實作紀錄〉 |
| S4 | [D2] 分頁與排序的 `v-model`，以及 `loading` 期間搜尋或改筆數不會回到第 1 頁的缺陷 | 測試、型別測試、SSR 渲染測試、五個 e2e 專案、文件（reference、README 中英、CHANGELOG） | 已驗證 | [2026-12-29-v4-api-s4.md](../verifications/2026-12-29-v4-api-s4.md) |
| S5 | 不移除既有寫法的項目：[D9] 的 `'auto'`、[D11]、[D12] 的文件說明、[D19] 的 `header` slot `sortType`、[D20]；[todo.md](../todo.md) 的三個缺陷（每頁筆數選單無法用鍵盤選擇、勾選框沒有名稱、載入中的遮罩蓋不住固定欄）；`reference.md` 的兩個範例：欄位對齊（`headerItemClassName` 加 `bodyItemClassName`，含多表格共用函式、slot 內容為 flex 時的寫法）、以過濾 `headers` 隱藏欄位 | 測試、型別測試、五個 e2e 專案、文件、CHANGELOG | 已驗證 | [2026-12-29-v4-api-s5.md](../verifications/2026-12-29-v4-api-s5.md) |
| S6 | 移除與改名：[D8]、[D9]（未指定改為淺色、巢狀表格）、[D10]、[D12]、[D15]、[D16]、[D17]、[D18]，以及 [D19] 除清除排序與 `Header.sort` 以外的型別 | 測試、型別測試、五個 e2e 專案、文件（reference、`docs/api/`、README 中英、CHANGELOG） | 已驗證 | [2026-12-30-v4-api-s6.md](../verifications/2026-12-30-v4-api-s6.md) |
| S7 | 資料與選取：[D6]、[D14]；表頭文字剛好是 `checkbox` 時變成全選勾選框的缺陷 | 同上 | 已驗證 | [2026-12-30-v4-api-s7.md](../verifications/2026-12-30-v4-api-s7.md) |
| S8 | 排序與分頁：[D4]、[D5]、[D7]、[D26]、[D27]、[D28]，以及 [D19] 的清除排序 | 同上 | 已驗證 | [2026-12-30-v4-api-s8.md](../verifications/2026-12-30-v4-api-s8.md) |
| S9 | 展開：[D13] 的 v4 部分（含移除 `expandTransition`）、[D25] | 同上，另加 SSR 渲染測試 | 已驗證 | [2026-12-30-v4-api-s9.md](../verifications/2026-12-30-v4-api-s9.md) |
| S10 | [D22] 設定錯誤提示、[D21] 遷移對照表 | 同 S6，另加打包後在使用端開發與正式環境的檢查 | 已驗證 | [2026-12-30-v4-api-s10.md](../verifications/2026-12-30-v4-api-s10.md) |
| 收尾 | [D23] 與原套件的對照頁、打包後探針；發布 `4.0.0-beta`，CMS 試用後發布正式版。beta 的步驟見[發布手冊](../guides/release.md)〈beta 版〉 | 對照頁與原套件並排實測、打包後探針、文件連結 | 文件已驗證，`4.0.0-beta.1`、`4.0.0-beta.2`（2026-12-30）與 `4.0.0-beta.3`（2026-12-31）已發布，試用中 | [2026-12-30-v4-api-wrapup.md](../verifications/2026-12-30-v4-api-wrapup.md) |

S6～S10 都會改到 `DataTable.vue`，依序進行，每個 session 由規劃 session 複驗通過後才開始下一個（使用者核准，2026-12-30）：

- 先移除再新增：要移除的 `updateSort` 與直接指定頁碼都在排序與分頁的程式裡，先刪掉就不用改兩次。
- `expandTransition` 留到 S9：提早移除的話，每一列的展開內容會一次全部渲染。
- S7 與 S9 風險最高。遷移對照表放在 S10，那時所有變更都已確定；各 session 先把破壞性變更寫進 CHANGELOG。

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

### S3　3.3.1 的缺陷修正（2026-12-29）

- 範圍見 [CHANGELOG](../../CHANGELOG.md) 3.3.1。沒有改變〈零〉的決定。
- 實作時補充的規則：
  - 筆數選單補上兩個值：掛載時的，以及使用端之後改成的最後一個。
  - 收合狀態才寫 `visibility: hidden`，展開時不寫 `visible`，否則外層收合時，內層已展開的巢狀表格仍可聚焦。
- 驗證：單元測試（194 個）與五個 e2e 專案（103 個）全過；playground 確認淺色、深色與手機寬度。
- Code review 後修正：原本只記得最後一個不在選單內的筆數，使用者選 100、後端限制成 40 時，原本的 20 仍會消失；減少動態效果的測試沒有涵蓋展開鈕圖示；`expandTransition` 的型別說明與 `reference.md` 不一致；v3 被推翻的決策沒有互相連結。
- 不阻擋的觀察：
  - 使用端自己把筆數從 20 改成 25 時，20 仍留在選單，與 client 模式相同。
  - 收合的隱藏延遲必須與展開動畫的時間一致；v4 起兩者共用 `--vdt-expand-duration`。
