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

## `theme` 傳錯顏色的開發警告沒有隨套件出貨

- 發現：2026-12-29，3.4 grilling session
- 問題：警告以 `import.meta.env.DEV` 判斷，建置時就被換成 `false` 移除（`dist/index.js` 找不到這段文字），使用端傳錯色名時看不到任何提示。只有本 repo 的 playground 與測試看得到。
- 位置：`src/composables/useTheme.ts` 的 `resolvePrimaryColor`。
- 建議：已定案於 v4 併入 `getConfigurationIssues()` 的提示，讓使用端看得到（[plans/v4-api.md](plans/v4-api.md) 的 [D22]，含判斷開發環境的寫法）。

## `value` 是空字串的欄位會變成展開鈕欄

- 發現：2026-12-30，v4 S7
- 問題：`expandColumn` 的預設值是空字串，與 `value: ''` 的欄位相等，所以每一列的那一格都顯示展開鈕，沒有 `expand` slot 也一樣。
- 位置：`src/components/table/TableBodyCell.vue` 的 `isExpandColumn`。
- 建議：先判斷 `expandColumn` 不是空字串。可在 v4 S9 改展開功能時一併處理。
- 暫時繞過：給欄位一個 `value`，例如 `actions`。

## 展開動畫的 e2e 測試在 WebKit 不穩定

- 發現：2026-12-30，v4 S7 複驗
- 問題：動畫只有 0.2 秒，機器忙碌時，點擊後還沒查詢動畫就已經結束，測試因此失敗。以 16 個 worker 重複 150 次約失敗八成，S7 之前的版本相同；一般負載重複 30 次全部通過。元件行為沒有問題。
- 位置：`tests/e2e/expand.spec.ts` 的「展開動畫有過渡，系統設定「減少動態效果」時直接展開」。
- 建議：點擊與查詢放在同一個 `evaluate`，或改查 `transition-duration`。可在 v4 S9 改展開功能時一併處理。

## 沒有資料時，手機版頁數顯示 `1 / 0`

- 發現：2026-12-30，v4 S8
- 問題：沒有任何列時總頁數是 0，手機版頁尾顯示 `1 / 0`。桌面版沒有這個問題。舊版相同。
- 位置：`src/composables/usePagination.ts` 的 `maxPaginationNumber`，由 `src/components/table/TableFooter.vue` 顯示。
- 建議：顯示成 `1 / 1` 或隱藏頁數。`maxPaginationNumber` 也經實例與頁尾 slot 公開，改成 1 會影響以 0 判斷沒有資料的使用端，先決定只改畫面還是改值。
- 暫時繞過：沒有資料時隱藏頁尾，或用 `footer-mobile` slot 自訂。
