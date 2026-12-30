# 待辦事項

> 不適合在發現當下處理的項目。規則見 `AGENTS.md`「待辦與文件」。處理完成的項目直接移除，以 git 歷史封存。牴觸計畫書決策的項目會註明 [D#]，指 [plans/v3-refactor.md](plans/v3-refactor.md) 的〈零〉。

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

## `clickEventType` 是 `double` 時，雙擊展開鈕仍會觸發 `clickRow`

- 發現：2026-12-30，v4 S9
- 問題：展開鈕只擋下 `click` 的冒泡，沒有擋下 `dblclick`，連點兩下展開鈕（展開再收合）會送出一次 `clickRow`。舊版相同，`expand-button` slot 也一樣。
- 位置：`src/composables/useClickRow.ts` 的 `handleRowDoubleClick`。
- 建議：先決定雙擊展開鈕算不算點列；不算的話，在此略過來自展開鈕的事件。自訂的 `expand-button` 沒有固定的 class，需要另外辨認。
- 暫時繞過：`expand-button` slot 的元素加上 `@dblclick.stop`。

## 沒有資料時，手機版頁數顯示 `1 / 0`

- 發現：2026-12-30，v4 S8
- 問題：沒有任何列時總頁數是 0，手機版頁尾顯示 `1 / 0`。桌面版沒有這個問題。舊版相同。
- 位置：`src/composables/usePagination.ts` 的 `maxPaginationNumber`，由 `src/components/table/TableFooter.vue` 顯示。
- 建議：顯示成 `1 / 1` 或隱藏頁數。`maxPaginationNumber` 也經實例與頁尾 slot 公開，改成 1 會影響以 0 判斷沒有資料的使用端，先決定只改畫面還是改值。
- 暫時繞過：沒有資料時隱藏頁尾，或用 `footer-mobile` slot 自訂。

## jsDelivr 上的 UMD 檔無法在瀏覽器直接載入

- 發現：2026-12-30，v4 收尾（以 3.3.1 在 Chrome 實測）
- 問題：`dist/index.umd.cjs` 在 jsDelivr 的類型是 `application/node`，瀏覽器會拒絕執行；unpkg 正常。ESM 的 `dist/index.js` 不受影響。
- 位置：`vite.config.ts` 的 `fileName`、`package.json` 的 `main` 與 `exports`。
- 建議：先決定要不要支援不使用打包工具的用法。要的話，另外輸出一份 `.js` 結尾的 UMD 檔；`package.json` 是 `"type": "module"`，不能直接改副檔名，否則 `require` 會失敗。
- 暫時繞過：改用 unpkg，或以 import map 載入 `dist/index.js`。
