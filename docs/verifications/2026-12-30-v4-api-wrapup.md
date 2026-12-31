# 收尾　與原套件的對照頁、beta 發布步驟（2026-12-30）

計畫：[plans/v4-api.md](../plans/v4-api.md) 的 [D23]、[D24]。分支 `feature/v4`，起點 `1bd9bc2`。

## 範圍與 commit

文件、code review 後的修正與本檔放在同一個 commit。只改文件，沒有改 `src/`、測試、版本號、`docs/decisions/` 與〈零〉。beta 尚未發布。

## 實作結果

- **[D23] 對照頁**：[api/migration-from-vue3-easy-data-table.md](../api/migration-from-vue3-easy-data-table.md)，對象是從 vue3-easy-data-table 1.5.47 換到 4.0 的使用端與 agent。README 中英改為短摘要加連結，`reference.md` 與 `docs/README.md` 也有連結。
- **發布手冊**：[guides/release.md](../guides/release.md) 新增〈beta 版〉，含發布步驟、使用端如何安裝與回報、有問題時的處理、轉成正式版。
- **[todo.md](../todo.md)** 新增四項，都沒有修改程式，3.3.1 也相同：
  - 搜尋所有欄位時，空值被當成文字 `null`、`undefined`。
  - 沒有輸出內容的 slot 會顯示預設內容，文件沒有寫。
  - class 是 `checkbox` 或 `expand-button` 的元素，點擊不觸發 `clickRow`，文件沒有寫。
  - jsDelivr 上的 UMD 檔無法在瀏覽器直接載入。

## 核准的決定（2026-12-30，由規劃 session 轉達）

- 對照頁的大綱與修改的檔案照提案；不連到 `migration-v4.md` 的 `preventContextMenuRow` 那一列，不加「On 3.3」欄；沒有開發時提示的名稱以搜尋指令涵蓋。
- beta 從 `feature/v4` 發布：push 後開草稿 PR 到 `main` 執行 CI，正式版時才合併。
- 每個 beta 都打 tag。CHANGELOG 維持一個 `[4.0.0]` 章節，標題註明目前的 beta；這次只把規則寫進手冊，沒有改 CHANGELOG。
- `AGENTS.md`〈Git 與分支〉加一行 beta 的例外。**還沒有改**，等使用者在本 session 直接確認。

## 與計畫的偏離

- 轉達的內容說原套件的 `between` 對日期文字有效，實測不成立：日期文字只有 `>`、`>=`、`<`、`<=` 有效，`between` 只對 `Date` 物件有效。對照頁依實測寫。

## 並排實測

原套件用 npm 上的 1.5.47，原始碼取自該版本的 `gitHead`，沒有裝進 repo。兩個套件都在 Vue 3.5 以 jsdom 執行相同的操作；版面、CSS 變數與 class、欄寬以 Chrome 確認。涵蓋預設排序、搜尋與篩選、選取與全選、分頁、server 模式、展開列、固定欄、slot、事件、實例。

## 自動驗證

| 項目 | 結果 |
| --- | --- |
| `pnpm format`、`pnpm lint`、`pnpm type-check` | 通過 |
| `pnpm test:unit --run` | 702 個通過 |
| `pnpm build`、`scripts/check-dist.mjs` | 通過，60 個檔案 |
| 文件連結與錨點 | 沒有失效 |
| 對照頁的兩段搜尋指令 | 頁內列出的名稱都找得到，camelCase、kebab-case、`#` 與 `v-slot:` 寫法都試過；`td.expand`、`th.sortable` 等短 class 除外，頁內已註明 |

沒有改 `src/`，所以沒有重跑 e2e。

## 打包後檢查

- **打包內容**：73 個檔案，含新的對照頁，沒有測試、playground 與 `.d.ts.map`。版本號仍是 3.3.1，發布前要改版本號並重新打包、驗證。
- **型別探針**（驗證手冊 2b）：套件本身沒有錯誤。只有 Vue 的型別檔找不到 `@babel/types`，是探針以 symlink 連結 Vue 造成。
- **冒煙測試**（3a）：對打包後的 `dist` 執行 4 個暫時測試，全部通過，含對照頁的日期範例原文。測試檔已刪除。
- 兩項都在 code review 前執行；之後只改了文件，已重新打包確認內容。

## Code Review

Standards／Spec 兩軸，範圍是 `1bd9bc2` 之後的全部變更。修正後只再審修正的部分一次。

**必須修正（已修）**

- 對照頁漏掉會默默出錯的差異：沒有輸出內容的 slot 顯示預設內容；`multiSort` 從第一次點擊就是多欄且送出陣列；`headerItemClassName`、`body-prepend`、`body-append` 的 `sortType` 已移除。
- `updateSort` 的替代寫法：已有 `sort-by` prop 時，只監聽而不存回會讓排序失效，原本沒有說明。
- 寫錯或不完整：
  - 多欄排序清除後是 `[]`。
  - 序號欄 slot 的列也是複本。
  - 原套件在 server 多欄排序時會送出 `updateSort`，不是完全沒有事件。
  - `between` 也略過空值。
  - 搜尋 `null` 的差異。
  - `item-checkbox`、`item-expand` 沒有開發時提示。
- 搜尋指令漏掉頁內列出的部分 class、型別與元件標籤。
- 發布手冊把還原 `latest` 的版本寫死，改為發布前記下的版本；〈發布後〉註明 beta 要做哪些。
- 再審後修正：Slots 結尾的「照舊」與新增的差異矛盾；`update:sortType` 的說明只適用單欄排序；雙擊時 `clickRow` 仍會觸發；搜尋 `null` 的範圍；`v-slot:` 寫法找不到。

**不阻擋的觀察**

- 部分內容與 `migration-v4.md` 重複（實例成員、部分 props）。兩頁的讀者不同，各自要能單獨使用，保留。之後移除 API 時，對照頁也要一起改。
- beta 期間 CHANGELOG 的標題與 `AGENTS.md` 規定的格式不同，是核准的做法。

## 沒有驗證的部分

- Safari、Firefox、SSR、原套件在 Vue 3.2～3.4、大量資料的速度。對照頁的〈Not tested〉已寫明。
- beta 的發布步驟沒有實際走過。沒有加 `--tag` 會被拒絕是以 `npm publish --dry-run` 確認。
- 再審之後的最後修正只有自行確認，沒有再審。

## 後續事項

- 使用者確認後，修改 `AGENTS.md`〈Git 與分支〉。
- 規劃 session 複驗，之後依發布手冊發布 `4.0.0-beta.1`。
- `project-direction.md` 的進度與 README 的版本章節沒有改，分別在發布後與正式版時處理。

## 規劃 session 複驗（2026-12-30）

範圍 `1bd9bc2..2c8ac40`，只有文件。**結果：通過，沒有必須修正的項目。** beta 尚未發布。

- **自動檢查**：format、lint、type-check、702 個單元測試、build、`check-dist`（60 個檔案）全過；324 個文件內部連結與錨點都有效；打包內容 73 個檔案，含對照頁。沒有改 `src/`，沒有重跑 e2e。
- **並排實測**：另外寫了一份測試，以 npm 的 1.5.47 與目前的程式執行相同操作 33 項（slot 參數、列號、搜尋、日期與數字篩選、排序、分頁、server 模式、選取、展開、右鍵、事件），結果都與對照頁相符。日期範例照頁內寫法執行，找到正確的列。
- **名稱**：原套件有、4.0 沒有的 props 與事件都在頁內；頁內的 `.vdt-*` class 都存在於 `src`。沒有列出的 6 個 `--easy-table-*` 變數只出現在原套件的示範頁，套件本身沒有使用。
- **CSS**：在 Chrome 的情境頁（沒有 Tailwind）套用頁內大部分的規則，計算後的樣式都符合。沒有逐條測 hover、訊息、載入遮罩與選單的規則。
- **beta 步驟**：對照 npm 11.20 的原始碼，沒有 `--tag` 的 beta 會被拒絕；判斷最高版本時不含 beta，所以試用期間 3.3.x 可以照常發布，只有 4.0.0 正式版之後才需要 `--tag latest-3`，與手冊相同。步驟沒有實際走過。
- **公開內容**：`main` 之後的變更沒有本機路徑、帳密或使用端專案的名稱。

todo.md 新增的四項：搜尋空值、slot 沒有內容、`checkbox` class 都重現；jsDelivr 的檔案類型也確認是 `application/node`。使用者決定（2026-12-30）：搜尋空值在 beta 前修正，並從對照頁刪除這項差異；slot 沒有內容與 `checkbox` class 維持現狀，補進 `reference.md` 與 `slot.md`；UMD 檔留在 todo.md。同時加上 `AGENTS.md` 的 beta 例外。
