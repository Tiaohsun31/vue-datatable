# 待辦事項

> 不適合在發現當下處理的項目。規則見 `AGENTS.md`「待辦與文件」。處理完成的項目直接移除，以 git 歷史封存。牴觸計畫書決策的項目會註明 [D#]，指 [plans/v3-refactor.md](plans/v3-refactor.md) 的〈零〉。

## type-check 沒有涵蓋 playground 與測試檔

- 發現：2026-12-15，3.2.0 文件化 session
- 問題：`pnpm type-check` 對 `src` 只跑根 `tsconfig.json`（`noImplicitAny: false`，只含 `src`）。`tests/e2e/` 已由 `tsconfig.e2e.json` 檢查；`tsconfig.app.json`（含 playground、strict）與 `tsconfig.vitest.json`（`tests/units/`，目前另有 16 個型別錯誤）沒有被任何 script 檢查，目前有 3 個既有的 TS7053（`DataTable.vue` 以字串動態轉發 slot）。泛型元件在使用端模板的推導（slot props、事件 payload）也沒有自動化測試，3.2.0 是用暫時的探針 SFC 手動驗證。
- 位置：`package.json` 的 `type-check`、`tsconfig*.json`、`src/core/DataTable.vue` 的 slot 轉發。
- 建議：階段二整理專案結構時一併處理：type-check 納入 app／vitest 設定並修掉 TS7053；新增型別測試（例如 vitest `--typecheck` 或固定的探針 SFC 加 `@ts-expect-error`）鎖住「寫錯欄位會報錯」。

## 單列勾選會移除使用者自己的 index／checkbox 欄位

- 發現：2026-12-16，同上（暫時測試確認）
- 牴觸：[D3]
- 問題：`omitUiFields` 不分來源一律移除 `checkbox`／`index`。使用者資料本來就有 `index` 欄位時，單列勾選回傳的列會少掉它；表頭全選回傳原物件，欄位還在，兩條路徑結果不同。
- 相關：同一組暫時欄位也會出現在 `item-{value}` slot props、`expandRow` 與 `updatePageItems` 的 payload 裡。文件沒有記載，但使用端可能已經在讀，移除前要先決定是否視為公開行為。
- 位置：`src/utils/itemKey.ts` 的 `omitUiFields`、`src/composables/usePageItems.ts`。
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

## Safari：同時使用 hideHeader 與 body slot 時，欄寬仍會被壓縮

- 發現：2026-12-23，3.2.3 修正 session（由程式碼推斷，未實測）
- 問題：3.2.3 由表頭（`hideHeader` 時由資料列）的儲存格撐開欄寬。兩者都由使用端取代時，沒有元件自己的儲存格可以設定，WebKit 又忽略 `<col>` 的 `min-width`。
- 位置：`src/core/DataTable.vue` 的 `getMinWidthStyle`。
- 建議：影響範圍小，先不處理；有人回報再評估。
- 暫時繞過：在 `body` slot 的第一列儲存格自行設定 `min-width`。
