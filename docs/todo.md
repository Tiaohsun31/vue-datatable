# 待辦事項

> 不適合在發現當下處理的項目。規則見 `AGENTS.md`「待辦與文件」。處理完成的項目直接移除，以 git 歷史封存。

## useClickRow 用來排除 checkbox／展開鈕點擊的選擇器已失效

- 發現：2026-12-15，3.2.0 文件化 session
- 問題：`handleRowClick` 以 `closest('.checkbox, .expand-button')` 排除點擊，但 v3 重構後實際 class 是 `.vdt-checkbox` / `.vdt-expand-btn`，選擇器永遠不中。目前靠兩者的 `@click.stop` 擋住冒泡所以沒出錯；但使用者用 `selection-checkbox` slot 放自己的 checkbox（沒有 stop）時，搭配 `clickRowToSelect` 時切換邏輯會執行兩次（`selectRow` 重複 emit，結果取決於 props 更新時機），未實測。
- 位置：`src/composables/useClickRow.ts` 的 `handleRowClick`。
- 建議：改為 `.vdt-checkbox, .vdt-expand-btn`，並考慮讓 `selection-checkbox` slot 的 td 也排除（例如以 td 的 class 判斷）；先寫「自訂 checkbox + clickRowToSelect 只切換一次」的測試。

## type-check 沒有涵蓋 playground 與測試檔

- 發現：2026-12-15，3.2.0 文件化 session
- 問題：`pnpm type-check` 只跑根 `tsconfig.json`（`noImplicitAny: false`，只含 `src`）。`tsconfig.app.json`（含 playground、strict）沒有被任何 script 檢查，目前有 3 個既有的 TS7053（`DataTable.vue` 以字串動態轉發 slot）。泛型元件在使用端模板的推導（slot props、事件 payload）也沒有自動化測試，3.2.0 是用暫時的探針 SFC 手動驗證。
- 位置：`package.json` 的 `type-check`、`tsconfig*.json`、`src/core/DataTable.vue` 的 slot 轉發。
- 建議：階段二整理專案結構時一併處理：type-check 納入 app／vitest 設定並修掉 TS7053；新增型別測試（例如 vitest `--typecheck` 或固定的探針 SFC 加 `@ts-expect-error`）鎖住「寫錯欄位會報錯」。
