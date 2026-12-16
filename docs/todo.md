# 待辦事項

> 不適合在發現當下處理的項目。規則見 `AGENTS.md`「待辦與文件」。處理完成的項目直接移除，以 git 歷史封存。

## useClickRow 用來排除 checkbox／展開鈕點擊的選擇器已失效

- 發現：2026-12-15，3.2.0 文件化 session
- 問題：`handleRowClick` 以 `closest('.checkbox, .expand-button')` 排除點擊，但 v3 重構後實際 class 是 `.vdt-checkbox` / `.vdt-expand-btn`，選擇器永遠不中。目前靠兩者的 `@click.stop` 擋住冒泡所以沒出錯；但使用者用 `selection-checkbox` slot 放自己的 checkbox（沒有 stop）時，搭配 `clickRowToSelect` 時切換邏輯會執行兩次（`selectRow` 重複 emit，結果取決於 props 更新時機）。2026-12-16 以暫時測試確認：點一次自訂 checkbox 會 emit 兩次 `update:itemsSelected`。
- 位置：`src/composables/useClickRow.ts` 的 `handleRowClick`。
- 建議：改為 `.vdt-checkbox, .vdt-expand-btn`，並考慮讓 `selection-checkbox` slot 的 td 也排除（例如以 td 的 class 判斷）；先寫「自訂 checkbox + clickRowToSelect 只切換一次」的測試。

## type-check 沒有涵蓋 playground 與測試檔

- 發現：2026-12-15，3.2.0 文件化 session
- 問題：`pnpm type-check` 只跑根 `tsconfig.json`（`noImplicitAny: false`，只含 `src`）。`tsconfig.app.json`（含 playground、strict）沒有被任何 script 檢查，目前有 3 個既有的 TS7053（`DataTable.vue` 以字串動態轉發 slot）。泛型元件在使用端模板的推導（slot props、事件 payload）也沒有自動化測試，3.2.0 是用暫時的探針 SFC 手動驗證。
- 位置：`package.json` 的 `type-check`、`tsconfig*.json`、`src/core/DataTable.vue` 的 slot 轉發。
- 建議：階段二整理專案結構時一併處理：type-check 納入 app／vitest 設定並修掉 TS7053；新增型別測試（例如 vitest `--typecheck` 或固定的探針 SFC 加 `@ts-expect-error`）鎖住「寫錯欄位會報錯」。

## 第 2 頁起，展開的列無法收合

- 發現：2026-12-16，階段二 A 提示詞檢查 session（暫時測試確認；v2.3.2 起就有）
- 問題：`useExpandableRow` 的展開清單存的是跨頁索引（`prevPageEndIndex + 頁內索引`），但呼叫端傳入的是頁內索引，`indexOf` 在第 2 頁起找不到，再點一次只會重複加入，列不會收合。展開鈕與 `clickRowToExpand` 走同一路徑。第 1 頁正常。
- 位置：`src/composables/useExpandableRow.ts` 的 `updateExpandingItemIndexList`；呼叫端在 `src/core/DataTable.vue` 的 `@toggle-expand` 與 `src/composables/useClickRow.ts` 的 `handleRowClick`。
- 建議：統一用跨頁索引，或改以 `getItemKey` 記錄展開狀態。先寫「第 2 頁展開再收合」的測試。
- 暫時繞過：換頁、排序或搜尋會清空展開狀態。

## items 變少後停在不存在的頁

- 發現：2026-12-16，同上（暫時測試確認）
- 問題：client 模式只在 `searchValue`、`filterOptions`、每頁筆數改變時回到第 1 頁。停在第 3 頁時 `items` 換成只有 1 頁的資料，頁碼仍是 3，畫面顯示空資料訊息。
- 位置：`src/composables/usePagination.ts`、`src/core/DataTable.vue` 的 watch。
- 建議：頁碼超過 `maxPaginationNumber` 時退到最後一頁；先決定資料清空再載入時（`items` 暫時為 `[]`）頁碼要不要保留。
- 暫時繞過：使用端在換資料後呼叫實例的 `updatePage(1)`。

## 切換 searchField 後仍用舊欄位搜尋

- 發現：2026-12-16，同上（暫時測試確認）
- 問題：搜尋目標字串以 item 物件為鍵快取在 `WeakMap`，`searchField` 改變時沒有清除，已搜尋過的列仍比對舊欄位。就地修改 item 內容後理論上也會比對到舊值（未實測）。
- 位置：`src/composables/useTotalItems.ts` 的 `searchTargetCache`。
- 建議：`searchField` 改變時重建快取，或移除快取（先量測效益）。
- 暫時繞過：切換欄位時一併換成新的 item 物件。

## 單列勾選會移除使用者自己的 index／checkbox 欄位

- 發現：2026-12-16，同上（暫時測試確認）
- 問題：`omitUiFields` 不分來源一律移除 `checkbox`／`index`。使用者資料本來就有 `index` 欄位時，單列勾選回傳的列會少掉它；表頭全選回傳原物件，欄位還在，兩條路徑結果不同。
- 相關：同一組暫時欄位也會出現在 `item-{value}` slot props、`expandRow` 與 `updatePageItems` 的 payload 裡。文件沒有記載，但使用端可能已經在讀，移除前要先決定是否視為公開行為。
- 位置：`src/utils/itemKey.ts` 的 `omitUiFields`、`src/composables/usePageItems.ts`。
- 建議：隨 [ROADMAP](ROADMAP.md)〈選取渲染狀態徹底解耦〉處理。

## server 模式的表頭全選會覆蓋其他頁的選取

- 發現：2026-12-16，同上（暫時測試確認）
- 問題：server 模式只有當頁資料，表頭全選直接以當頁列取代整個 `itemsSelected`，先前在其他頁選的列會消失；取消全選同樣清空全部。`docs/api/reference.md`（3.2.0）已寫明全選只選本頁，但也寫「其他頁的列會保持選取，直到使用端自己清除」與 Pitfalls 第 6 點「Selection is never cleared by the table」，與此行為不符。
- 位置：`src/composables/useTotalItems.ts` 的 `toggleSelectAll`。
- 建議：先決定預期行為（合併當頁／維持取代）。改變屬於既有預設行為的調整；維持現狀則修正上述文件。`DataTable.serverMode.test.ts` 的全選測試從空的選取開始，沒有涵蓋這個情況，要一併補上。
