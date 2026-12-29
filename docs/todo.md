# 待辦事項

> 不適合在發現當下處理的項目。規則見 `AGENTS.md`「待辦與文件」。處理完成的項目直接移除，以 git 歷史封存。牴觸計畫書決策的項目會註明 [D#]，指 [plans/v3-refactor.md](plans/v3-refactor.md) 的〈零〉。

## 暫時欄位 index／checkbox 會出現在 slot 與事件裡

- 發現：2026-12-16，3.2.0 文件化 session
- 牴觸：[D3]
- 問題：渲染複本的 `checkbox`／`index` 會出現在 `item-{value}` 等 slot props、`expandRow` 與 `updatePageItems` 的 payload 裡，而且多選時的 `checkbox` 會蓋掉使用者自己的同名欄位。文件沒有記載，但使用端可能已經在讀，移除前要先決定是否視為公開行為。選取與 `clickRow`／`contextmenuRow` 已於 3.3 改為交回原始資料。
- 位置：`src/composables/usePageItems.ts`。
- 建議：隨 [ROADMAP](ROADMAP.md)〈選取渲染狀態徹底解耦〉處理。

## server 模式的表頭全選會覆蓋其他頁的選取

- 發現：2026-12-16，同上（暫時測試確認）
- 問題：server 模式只有當頁資料，表頭全選直接以當頁列取代整個 `itemsSelected`，先前在其他頁選的列會消失；取消全選同樣清空全部。隨 3.2.0 出貨的文件說其他頁的選取會保留，與此不符；本 repo 的 `docs/api/reference.md` 已於 2026-12-16 改為描述實際行為，隨下一版出貨。`itemsSelected` 的 JSDoc 已於 3.2.3 更正。
- 位置：`src/composables/useTotalItems.ts` 的 `toggleSelectAll`。
- 建議：先決定預期行為（合併當頁／維持取代）。改變屬於既有預設行為的調整；改成合併時 `reference.md` 與 JSDoc 要一起改。2026-12-23 評估：留到 v4，傾向合併當頁。`DataTable.serverMode.test.ts` 的全選測試從空的選取開始，沒有涵蓋這個情況，要一併補上。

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
