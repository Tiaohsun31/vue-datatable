# 待辦事項

> 不適合在發現當下處理的項目。規則見 `AGENTS.md`「待辦與文件」。處理完成的項目直接移除，以 git 歷史封存。牴觸計畫書決策的項目會註明 [D#]，指 [plans/v3-refactor.md](plans/v3-refactor.md) 的〈零〉。

## 暫時欄位 index／checkbox 會出現在 slot 與事件裡

- 發現：2026-12-16，3.2.0 文件化 session
- 牴觸：[D3]
- 問題：渲染複本的 `checkbox`／`index` 會出現在 `item-{value}` 等 slot props、`expandRow` 與 `updatePageItems` 的 payload 裡，而且多選時的 `checkbox` 會蓋掉使用者自己的同名欄位。文件沒有記載，但使用端可能已經在讀。選取與 `clickRow`／`contextmenuRow` 已於 3.3 改為交回原始資料。
- 補充（2026-12-29，實測）：
  - 只勾選一列也會觸發 `updatePageItems`，因為渲染複本的 `checkbox` 變了；當頁的列其實沒變。
  - 在 `v-for` 內轉發的 slot（`item-*`、`header-*`、`expand`、`selection-checkbox`、`expand-button`）還會多帶 Vue 內部的 `ref_for`。使用端把 slot props 整包送出時會一起送出去。
- 位置：`src/composables/usePageItems.ts`；`ref_for` 來自 `DataTable.vue`、`TableBodyRow.vue` 等以 `v-bind` 轉發 slot 的模板。
- 建議：已定案於 v4 移除（[plans/v4-api.md](plans/v4-api.md) 的 [D14]），隨 [ROADMAP](ROADMAP.md)〈選取渲染狀態徹底解耦〉處理。

## 表頭全選會覆蓋目前範圍以外的選取

- 發現：2026-12-16，3.2.0 文件化 session；2026-12-29 補充 client 模式
- 問題：server 模式的表頭全選以當頁列取代整個 `itemsSelected`，其他頁選的列會消失。client 模式搜尋後全選，也會弄丟搜尋範圍以外的選取。取消全選同樣清空全部。`reference.md` 描述的是這個實際行為。
- 位置：`src/composables/useTotalItems.ts` 的 `toggleSelectAll`。
- 建議：已定案於 v4 改為只影響目前範圍（[plans/v4-api.md](plans/v4-api.md) 的 [D6]）。實作時一併修改 `reference.md`、`itemKey.md` 與 `itemsSelected` 的 JSDoc，並補上已有其他選取時的測試。

## docs/api 有四頁仍是中文

- 發現：2026-12-16，同上
- 問題：`AGENTS.md` 規定 `docs/api/` 用英文，但 `filterOptions.md`、`theme.md`、`i18n.md`、`itemKey.md` 是中文；英文 README 直接連到它們。完整資訊已在英文的 `reference.md`，不影響使用。
- 建議：翻成英文，或決定維持中文並修改規則。檔名與路徑不變。

## Safari：表頭與表身都由使用端取代，且有欄位沒設寬度時，欄寬仍會被壓縮

- 發現：2026-12-23，3.2.3 修正 session；2026-12-29 以 WebKit 實測
- 問題：3.3 起改由表格的最小寬度（各欄 `Header.width` 的總和）撐開。有欄位沒設 `width`，或內容比 `width` 寬時，總和小於實際需要，其他欄仍會略為縮小（500px 容器、300／300／未設定，實際 275／276／49）。
- 位置：`src/core/DataTable.vue` 的 `tableMinWidthStyle`。
- 建議：影響範圍小，先不處理；有人回報再評估。
- 暫時繞過：每一欄都設定 `width`，或在 `body` slot 的第一列儲存格自行設定 `min-width`。

## `theme` 傳錯顏色的開發警告沒有隨套件出貨

- 發現：2026-12-29，3.4 grilling session
- 問題：警告以 `import.meta.env.DEV` 判斷，建置時就被換成 `false` 移除（`dist/index.js` 找不到這段文字），使用端傳錯色名時看不到任何提示。只有本 repo 的 playground 與測試看得到。
- 位置：`src/composables/useTheme.ts` 的 `resolvePrimaryColor`。
- 建議：決定是否要讓使用端看到。要的話改用使用端打包時才判斷的寫法（例如 `process.env.NODE_ENV`），並確認沒有打包工具時不會出錯；不要的話移除這段程式碼。

## 每頁筆數選單無法用鍵盤選擇

- 發現：2026-12-29，ROADMAP 評估（jsdom 實測，並對照程式碼）
- 問題：選單可以用鍵盤打開，但選項不能聚焦，也沒有處理方向鍵與 Enter，鍵盤使用者無法改變每頁筆數。按鈕的名稱只有目前數字，沒有連到旁邊的「每頁筆數」文字。
- 位置：`src/components/table/RowsPerPageSelector.vue`。
- 建議：改用原生 `<select>`，或補上方向鍵、Enter、Esc 與焦點處理；按鈕以 `aria-labelledby` 連到說明文字。排入 v4 的 S5（使用者決定，2026-12-29）。
- 暫時繞過：以 `rows-per-page` slot 換成自己的 `<select>`。

## 勾選框沒有名稱，螢幕報讀器只會唸「核取方塊」

- 發現：2026-12-29，ROADMAP 評估（jsdom 實測）
- 問題：全選與每一列的勾選框都沒有 `aria-label`，使用者聽不出是全選，也不知道選的是哪一列。
- 位置：`src/components/selections/BaseCheckbox.vue`、`MultipleSelectCheckBox.vue`、`SingleSelectCheckBox.vue`。
- 建議：語系包加入選填的全選與選取列文字。新增語系（[plans/v4-api.md](plans/v4-api.md) 的 [D20]）時一起補，翻譯只要處理一次。排入 v4 的 S5（使用者決定，2026-12-29）。
- 暫時繞過：以 `selection-checkbox` slot 自行提供有名稱的勾選框（只涵蓋各列，不含全選）。

## 表頭文字剛好是 `checkbox` 時會變成全選勾選框

- 發現：2026-12-29，整理原套件 issue（#344）時發現，jsdom 實測重現
- 問題：以 `header.text === 'checkbox'` 判斷是不是勾選欄。使用端有一欄的 `text` 是 `checkbox` 時，表頭文字會被全選勾選框取代，沒有啟用選取也一樣。
- 位置：`src/components/table/TableHeaderCell.vue`。
- 建議：改用元件自己加上的標記判斷，不比對使用端的文字。可隨 v4 的 [D14]（[plans/v4-api.md](plans/v4-api.md)）處理。
- 暫時繞過：改用大小寫不同的文字，例如 `Checkbox`。

## 載入中的遮罩蓋不住固定欄

- 發現：2026-12-29，v4 S4 複驗（playground 實機，`elementFromPoint` 確認）
- 問題：`loading` 時固定欄沒有變淡，而且仍然點得到；操作欄固定在右側時，按鈕在載入中還能按。固定欄的表身儲存格是 `z-index: 1`，遮罩沒有設定 `z-index`。
- 位置：`src/styles/components.css` 的 `.vdt-loading-overlay`、`src/core/DataTable.vue` 的固定欄樣式。
- 建議：讓遮罩高於固定欄的表身，並確認 sticky 表頭（`z-index: 3`）與橫向捲動時的範圍。改樣式要跑 e2e 與實機確認。排入 v4 的 S5（使用者決定，2026-12-29）。
- 暫時繞過：操作按鈕自行加上 `:disabled="loading"`。
