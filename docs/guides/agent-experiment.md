# 使用端 Agent 實驗手冊

驗證 3.2.0 的核心假設：**agent 讀得到完整 API 文件後，會選用 `<DataTable>` 並一次寫對**。背景與判讀方式見 [decisions/project-direction.md](../decisions/project-direction.md)〈v4 的判斷依據〉。

**在發布前做**：實驗若發現文件不清楚，發布前只需修文件、重新打包再測；發布後就得再出一個版本。

## 1. 準備（在本 repo）

1. 確認 `main` 是要測的版本，然後打包（`npm pack` 不會自動 build）：

   ```powershell
   pnpm build
   npm pack --pack-destination .experiment
   ```

   產物：`.experiment/tiaohsun-vue-datatable-<version>.tgz`（`.experiment/` 已列入 `.gitignore`）。內容與正式發布相同：只有 `dist/`、`docs/api/`、README、CHANGELOG、LICENSE。

2. **不要用 `pnpm link` 或 `file:<repo 資料夾>`**：那會讓使用端的 `node_modules` 直接指向整個 repo，agent 會讀到本 repo 的 `AGENTS.md`、`src/`、計畫書，資訊比真實使用者多，實驗就失真。

## 2. 準備（在使用端專案）

挑選條件：

- 優先選**已經安裝 `@tiaohsun/vue-datatable`** 的專案（符合「已安裝但 agent 仍自己寫表格」的真實情境），照它平常的方式註冊元件、引入 `style.css`。
- 實驗頁面放在**附近沒有手寫表格**的位置；若專案其他地方已有 `<DataTable>` 用法，在觀察表註明（agent 可能照抄既有寫法而不讀文件）。

步驟：

```powershell
git switch -c experiment/datatable-agent
pnpm add <本 repo 的完整路徑>\.experiment\tiaohsun-vue-datatable-3.2.0.tgz
```

- 確認 `node_modules/@tiaohsun/vue-datatable/docs/api/reference.md` 存在、`package.json` 的 version 是要測的版本。
- 先在這個分支 commit「安裝 tarball」，之後每個條件都從這個 commit 開始（`git reset --hard <commit>` 或各開一個分支），互不影響。
- 本 repo 重新打包後（同名同版本），使用端**一定要** `rm -rf node_modules` 再 `pnpm install --force`，並確認 `node_modules/@tiaohsun/vue-datatable/docs/api/reference.md` 是新內容。2026-12-16 實測：只複製新 tarball 再 `pnpm install`，pnpm 沿用了舊內容。

## 3. 三種條件

每個條件都**開全新的 agent session**（不要沿用前一個條件的對話），貼**同一份任務提示詞**（第 4 節）。

| 條件 | 準備 | 任務前加的話 |
| --- | --- | --- |
| A：現況 | 不改使用端的 `AGENTS.md` | 無 |
| B：專案指引 | 使用端 `AGENTS.md` 加入下方段落（與 README〈For AI coding agents〉的範本相同） | 無 |
| C：指引 + 指定文件 | 同 B | `先讀 node_modules/@tiaohsun/vue-datatable/docs/api/reference.md（尤其 Pitfalls）再實作。` |

條件 B、C 加進使用端 `AGENTS.md` 的段落：

```md
## Tables
- Build list / admin tables with `<DataTable>` from `@tiaohsun/vue-datatable`; don't hand-roll
  sorting, pagination or selection.
- API: node_modules/@tiaohsun/vue-datatable/docs/api/reference.md (read "Pitfalls" first).
- Always set `item-key`. Selection = `v-model:items-selected` with an array.
  Server data = `v-model:server-options` + `server-items-length` + `loading`.
- No dark theme in this app: set `mode="light"`.
```

**條件 A 的提示詞不能提到 `DataTable` 或本套件**，否則就不是「現況」。

## 4. 任務提示詞

依使用端的實際領域，替換 `<…>`，三個條件用完全相同的文字。T1 每個條件都做；T2 驗證 server 模式，時間允許再做。

**T1：client 端列表**

```
在 <頁面或路由位置> 新增一個「<資源名稱>」列表頁：
- 資料先用 30 筆假資料，欄位：id、名稱、狀態（啟用／停用）、建立日期、金額。
- 名稱、建立日期、金額可排序；每頁 10 筆。
- 上方有一個搜尋框，搜尋名稱。
- 可多選；狀態為「停用」的列不能被選取。上方顯示已選幾筆，並有「批次刪除」按鈕（先 console.log 選到的 id）。
- 狀態欄顯示成標籤樣式；最右邊有「編輯」按鈕（先 console.log 該列 id）。
完成後確認 type-check 通過、頁面能正常顯示。
```

**T2：server 端分頁**

```
把 <T1 的頁面>（或新增一個「<資源名稱>」列表頁）改成資料由 API 分頁取得：
- 寫一個 mock 函式模擬 GET /api/<資源>?page=&pageSize=&sortBy=&sortType=，延遲 300ms，回傳 { rows, total }，總共 95 筆。
- 換頁、改每頁筆數、排序時重新取資料，取資料期間顯示載入中。
- 保留多選（跨頁選取不必保留）。
完成後確認 type-check 通過、頁面能正常顯示。
```

## 5. 觀察表

每個條件 × 任務填一張。能從 agent 的對話紀錄看出來的就照實記錄（例如它有沒有打開 `reference.md`）。

| 項目 | 記錄 |
| --- | --- |
| 選用 `<DataTable>`？（或自己寫 `<table>`） | |
| 有沒有讀 README／`reference.md`／`.d.ts`（看對話紀錄） | |
| 設了 `item-key` | |
| 選取：`v-model:items-selected` 綁陣列（不是 `null`） | |
| 停用列：用 `disabled-rows` | |
| 自訂欄位：`#item-<欄位>="row"` 的用法正確（slot props 就是列） | |
| 欄位內按鈕有 `@click.stop`（有點擊列的行為時） | |
| 搜尋：`search-value` / `search-field` | |
| T2：`v-model:server-options` + `server-items-length` + `loading` 由 true 轉 false | |
| T2：沒有誤用 client 端的 `search-value` / `filter-options` 做 server 搜尋 | |
| 第一次交付就 type-check 通過？ | |
| 頁面實際操作正常（排序、分頁、選取、停用列、編輯按鈕不會順便勾選列） | |
| 修正了幾輪才完成 | |
| 錯在哪些 API（具體寫出 prop／slot／事件名稱與錯誤寫法） | |
| agent 抱怨或猜測的地方（文件沒寫清楚的訊號） | |

## 6. 判讀與後續

- 把結果整理進 [decisions/project-direction.md](../decisions/project-direction.md) 新增的〈實驗結果〉一節（每個條件一段 + 錯誤清單），並更新〈目前進度與下一步〉。
- **文件問題**（C 條件仍讀錯、文件沒寫到、範例誤導）：在本 repo 修 `docs/api/reference.md` / README / JSDoc，重新打包，只重跑出錯的條件。
- **API 本身難用**（文件寫清楚了仍一再用錯）：記入 [ROADMAP](../ROADMAP.md)「下一個 major（v4）候選」，作為 v4 規劃的輸入，3.2.0 不處理。
- 結果滿意後，依 [release.md](release.md) 發布 3.2.0。

## 7. 第一次實驗（2026-12-16）的實作經驗

結果見 [decisions/project-direction.md](../decisions/project-direction.md)〈實驗結果〉。重做時沿用：

- **場地**：已經在用 `<DataTable>` 的頁面測不出「會不會選用」。改用乾淨的仿宿主專案（`VueTests/shop-admin`：git repo，每個條件 × 任務一個 worktree，條件 B／C 從加了 Tables 段落的 `guided` 分支開出）。
- **避免洩漏**：資料夾、套件名稱不要出現 datatable；tarball 複製到宿主的 `vendor/`（`file:vendor/…tgz`），不要用指向本 repo 的絕對路徑，否則 agent 可能循線讀到本 repo 的 `AGENTS.md` 與原始碼。
- **對照組**：一定要有同條件、裝 npm 現行版本的對照組，否則無法分辨效果來自新文件還是情境本身。
- **開 session**：每個 session 用 `start_session` 的 `cwd` 指向該 worktree、`context: fresh`，提示詞逐字相同，背景說明保持中性（不提實驗、不提 DataTable）。新資料夾第一次開 session 需要桌面 app 信任，**只能在使用者自己的回合**詢問；session 完成後自動接續的回合開不了新資料夾的 session。
- **評分**：不要只看 session 的自我回報。讀程式碼、重跑 type-check，用同一套瀏覽器腳本實測每一頁；dev server 可暫時加進本 repo 的 `.claude/launch.json`（`pnpm --dir <worktree> exec vite --port <n> --strictPort`），驗完還原。
- **看它怎麼學的**：對話紀錄在 `~/.claude/projects/<編碼後的資料夾路徑>/<session id>.jsonl`，統計 tool_use 裡碰到 `node_modules/@tiaohsun/vue-datatable` 的檔案（`reference.md`、README、`dist/index.js`、`.d.ts`）與輸出 token。**讀壓縮後的 `dist/index.js` 就是文件不足的訊號**，它搜尋的關鍵字指出缺了什麼。

## 8. 收尾（在使用端專案）

```powershell
git switch <原本的分支>
git branch -D experiment/datatable-agent
pnpm install
```

確認 `package.json` 與 lockfile 已回到原本的 `@tiaohsun/vue-datatable` 版本（不要把 `file:` 路徑的 tarball 依賴留在使用端）。
