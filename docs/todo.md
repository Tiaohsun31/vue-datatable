# 待辦事項

> 不適合在發現當下處理的項目。規則見 `AGENTS.md`「待辦與文件」。處理完成的項目直接移除，以 git 歷史封存。牴觸計畫書決策的項目會註明 [D#]，指 [plans/v3-refactor.md](plans/v3-refactor.md) 的〈零〉。

## type-check 沒有涵蓋 playground 與測試檔

- 發現：2026-12-15，3.2.0 文件化 session
- 問題：`pnpm type-check` 對 `src` 只跑根 `tsconfig.json`（`noImplicitAny: false`，只含 `src`）。`tests/e2e/` 已由 `tsconfig.e2e.json` 檢查；`tsconfig.app.json`（含 playground、strict）與 `tsconfig.vitest.json`（`tests/units/`，目前另有 16 個型別錯誤）沒有被任何 script 檢查，目前有 3 個既有的 TS7053（`DataTable.vue` 以字串動態轉發 slot）。泛型元件在使用端模板的推導（slot props、事件 payload）也沒有自動化測試，3.2.0 是用暫時的探針 SFC 手動驗證。
- 位置：`package.json` 的 `type-check`、`tsconfig*.json`、`src/core/DataTable.vue` 的 slot 轉發。
- 建議：階段二整理專案結構時一併處理：type-check 納入 app／vitest 設定並修掉 TS7053；新增型別測試（例如 vitest `--typecheck` 或固定的探針 SFC 加 `@ts-expect-error`）鎖住「寫錯欄位會報錯」。

## items 變少後停在不存在的頁

- 發現：2026-12-16，同上（暫時測試確認）
- 問題：client 模式只在 `searchValue`、`filterOptions`、每頁筆數改變時回到第 1 頁。停在第 3 頁時 `items` 換成只有 1 頁的資料，頁碼仍是 3，畫面顯示空資料訊息。搜尋中切換 `searchType` 使結果變少時，推測也相同（未實測）。
- 位置：`src/composables/usePagination.ts`、`src/core/DataTable.vue` 的 watch。
- 建議：頁碼超過 `maxPaginationNumber` 時退到最後一頁；先決定資料清空再載入時（`items` 暫時為 `[]`）頁碼要不要保留。
- 暫時繞過：使用端在換資料後呼叫實例的 `updatePage(1)`。

## 單列勾選會移除使用者自己的 index／checkbox 欄位

- 發現：2026-12-16，同上（暫時測試確認）
- 牴觸：[D3]
- 問題：`omitUiFields` 不分來源一律移除 `checkbox`／`index`。使用者資料本來就有 `index` 欄位時，單列勾選回傳的列會少掉它；表頭全選回傳原物件，欄位還在，兩條路徑結果不同。
- 相關：同一組暫時欄位也會出現在 `item-{value}` slot props、`expandRow` 與 `updatePageItems` 的 payload 裡。文件沒有記載，但使用端可能已經在讀，移除前要先決定是否視為公開行為。
- 位置：`src/utils/itemKey.ts` 的 `omitUiFields`、`src/composables/usePageItems.ts`。
- 建議：隨 [ROADMAP](ROADMAP.md)〈選取渲染狀態徹底解耦〉處理。

## server 模式的表頭全選會覆蓋其他頁的選取

- 發現：2026-12-16，同上（暫時測試確認）
- 問題：server 模式只有當頁資料，表頭全選直接以當頁列取代整個 `itemsSelected`，先前在其他頁選的列會消失；取消全選同樣清空全部。隨 3.2.0 出貨的文件說其他頁的選取會保留，與此不符；本 repo 的 `docs/api/reference.md` 已於 2026-12-16 改為描述實際行為，隨下一版出貨。`src/types/public.ts` 的 `itemsSelected` JSDoc 仍寫「The table never clears it」。
- 位置：`src/composables/useTotalItems.ts` 的 `toggleSelectAll`。
- 建議：先決定預期行為（合併當頁／維持取代）。改變屬於既有預設行為的調整；改成合併時 `reference.md` 要改回來；維持現狀則修正上述 JSDoc。`DataTable.serverMode.test.ts` 的全選測試從空的選取開始，沒有涵蓋這個情況，要一併補上。

## 出貨 CSS 影響使用端頁面的邊框色

- 發現：2026-12-16，同上（檢查 build 產物確認有這段規則；對使用端的影響未實測）
- 牴觸：[D2]
- 問題：`theme.css` 結尾的 `@layer base { *, ::after, … { border-color: var(--color-vdt-outline, currentcolor) } }` 沒有限定在元件內，會套用到整個頁面。使用端若用 Tailwind 4，只寫 `border` 沒指定顏色的元素，邊框可能從 `currentcolor` 變成表格的灰色。
- 位置：`src/styles/theme.css` 結尾。
- 建議：選擇器限定在 `.vdt-table-wrapper` 內，並在 playground 比對表格邊框外觀不變。

## 頁面層的 data-tia-mode="light" 擋不住系統深色模式

- 發現：2026-12-16，同上（瀏覽器實測確認）
- 問題：系統為深色模式且未傳 `mode` 時，自動深色的規則直接寫在 `.vdt-table-wrapper` 上，會蓋過從 `<html data-tia-mode="light">` 繼承的淺色值，表格仍然變暗。只有設在表格根元素上才有效。`docs/api` 已改為描述實際行為。
- 位置：`src/styles/theme.css` 的 `@media (prefers-color-scheme: dark)`。
- 建議：排除條件加上「位於 `[data-tia-mode='light']` 內」。與 ROADMAP「深色模式預設改為不跟隨系統」一起考慮。
- 暫時繞過：表格傳 `mode="light"`。

## docs/api 有四頁仍是中文

- 發現：2026-12-16，同上
- 問題：`AGENTS.md` 規定 `docs/api/` 用英文，但 `filterOptions.md`、`theme.md`、`i18n.md`、`itemKey.md` 是中文；英文 README 直接連到它們。完整資訊已在英文的 `reference.md`，不影響使用。
- 建議：翻成英文，或決定維持中文並修改規則。檔名與路徑不變。

## filterOptions 在模板內寫成字面值時，父層重繪就跳回第 1 頁

- 發現：2026-12-16，3.2.1 修正 session（暫時測試確認）
- 問題：`watch([searchValue, filterOptions])` 以參考比較。模板寫 `:filter-options="[…]"` 時，父層每次重繪都傳入新陣列，與篩選無關的重繪也會回到第 1 頁。清空展開列的 watch 同樣監看 `filterOptions` 與 `searchField`，推測也會因此收合展開列（未實測）。
- 位置：`src/core/DataTable.vue` 的兩個 watch。
- 建議：以內容比較，同 3.2.1 的 `searchFieldKey`；但 `filterOptions` 可含自訂比較函式，不能直接序列化。
- 暫時繞過：把 `filterOptions` 放在 `ref` 或 `computed`。

## 就地修改 item 後，搜尋仍比對舊內容

- 發現：2026-12-16，同上（暫時測試確認）
- 牴觸：[D6]
- 問題：搜尋目標字串以 item 物件為鍵快取，就地修改欄位（`items[1].name = '…'`）後仍用舊字串比對；換成新物件則正常。
- 位置：`src/composables/useTotalItems.ts` 的 `searchTargetCache`。
- 建議：量測效益後考慮移除快取。
- 暫時繞過：更新時換成新的 item 物件。

## skipLibCheck: false 的使用端可能看到 theme.css 的型別錯誤

- 發現：2026-12-16，同上（打包後探針確認；3.2.0 的 `src/index.ts` 相同）
- 問題：`dist/index.d.ts` 保留了 `import './styles/theme.css'`，但 `dist` 沒有這個檔案。使用端用 TypeScript 6、`skipLibCheck: false`，又沒有 `vite/client` 之類的 CSS 型別宣告時，會報 TS2882。`skipLibCheck: true`（多數專案樣板的預設）不受影響。
- 位置：`src/index.ts`、`tsconfig.build.json`。
- 建議：build 後從 `dist/index.d.ts` 移除該行，或把 CSS 的 import 移到只供 vite 使用的進入點。
- 暫時繞過：開啟 `skipLibCheck`，或宣告 `declare module '*.css'`。

## 兩個內部元件以 @/ 匯入，別名留在發布的型別檔

- 發現：2026-12-16，測試搬移 session（檢查 build 產物確認）
- 問題：`TableHeader.vue` 與 `TableHeaderCell.vue` 用 `@/types/…` 匯入型別，`@/` 原樣留在 `dist/components/table/*.d.ts`，使用端無法解析。從 `dist/index.d.ts` 不會載入這兩個檔案，所以目前不影響使用端；日後若有公開型別引用它們就會出錯。
- 位置：`src/components/table/TableHeader.vue`、`src/components/table/TableHeaderCell.vue`。
- 建議：改成相對路徑，並在 `scripts/check-dist.mjs` 檢查 `dist` 的 `.d.ts` 不含 `@/`。

## 以空白鍵勾選後，原生 checkbox 的狀態不同步

- 發現：2026-12-16，e2e 建立 session（瀏覽器實測確認）
- 問題：內建 checkbox 聚焦後按空白鍵，選取與畫面都正確，但原生 `input.checked` 仍是 `false`，無障礙樹也呈現未勾選，螢幕報讀器會唸出相反的狀態。原因是外層的 `@click.stop.prevent` 取消了原生行為，瀏覽器在重繪之後又把 `checked` 還原。滑鼠點擊不受影響。
- 位置：`src/components/selections/BaseCheckbox.vue`。
- 建議：讓 `checked` 由 props 決定並在事件後重新同步，不要以 `preventDefault` 取消原生切換。表頭全選也要一併確認。`tests/e2e/selection.spec.ts` 的空白鍵測試要改成檢查 `toBeChecked`。

## 左側固定欄在開始捲動時位移 16px

- 發現：2026-12-16，同上（瀏覽器實測確認）
- 問題：固定欄的位置以 `checkboxColumnWidth ?? 36` 計算，但 checkbox 儲存格加上左右內距實際寬 52px。橫向捲動時，下一個固定欄會先左移 16px、蓋住 checkbox 儲存格右側的內距才停住。展開欄（預設 36）推測相同（未實測）。
- 位置：`src/composables/useHeaders.ts`（欄寬預設值）、`src/composables/useFixedColumn.ts`。
- 建議：以實際欄寬計算位置，或讓欄寬包含內距。與 [ROADMAP](ROADMAP.md)「`checkboxColumnWidth` 預設值」一起考慮。`tests/e2e/scroll.spec.ts` 要改成從最左側開始比較。
- 暫時繞過：傳 `:checkbox-column-width="52"`（未實測）。

## 沒有 CSS reset 時，按鈕使用瀏覽器預設的文字顏色與字型

- 發現：2026-12-16，同上（瀏覽器實測確認）
- 牴觸：[D2]
- 問題：`.vdt-rows-select` 沒有設定 `color`，使用端沒有 reset 時是瀏覽器預設的黑色，深色模式下「每頁筆數」的數字幾乎看不見。套件內的按鈕也都沒有繼承頁面字型（實測為 Arial）。
- 位置：`src/styles/components.css`。
- 建議：`.vdt-rows-select` 設 `color: var(--color-vdt-content)`，套件的按鈕設 `font-family: inherit`。`tests/e2e/self-contained.spec.ts` 補檢查。
- 暫時繞過：使用端加上 `button { color: inherit; font-family: inherit }`。

## Safari 不理會 `Header.width`，欄位被壓縮而不是橫向捲動（3.2.3 第一項）

- 發現：2026-12-16，CI 的 WebKit 測試失敗（以 macOS 的 WebKit 實測確認）
- 問題：欄寬只設在 `<col>` 的 `width`／`min-width`，WebKit 忽略 `<col>` 的 `min-width`。欄位總寬超過容器時，欄位會被壓縮到內容寬度：498px 的容器內，宣告 120、260、260、80 的欄位實際為 90、171、126、59，表格不溢出。捲動提示、`scrollRegionLabel` 的可聚焦區域也跟著不出現；多個固定欄的位置以宣告寬度計算，推測會對不準（未實測）。Chromium 與 Firefox 正常。
- 位置：`src/core/DataTable.vue` 的 `getColStyle`。
- 建議：儲存格也設定 `min-width`。已在測試頁把它加到 `<th>`，WebKit 的欄寬變得與 Chromium 一致，Chromium 不變。`hideHeader`、`customize-headers` 與 `body` slot 沒有內建的表頭或資料儲存格，要另外處理。修好後移除 `tests/e2e/scroll.spec.ts` 的 `test.fail`。
- 暫時繞過：使用端以 CSS 為表頭儲存格設定 `min-width`。
