# 使用端 Agent 實驗手冊

驗證「agent 只靠隨套件出貨的文件，會不會選用 `<DataTable>` 並一次寫對」。適合在**大幅改動 `docs/api/`、README 或公開 API 之後、發布之前**做：文件不清楚時只需修文件、重新打包再測；發布後就得再出一版。

本手冊已納入 2026-12-16 第一次實驗的經驗；結果見 [decisions/project-direction.md](../decisions/project-direction.md)〈實驗結果〉。

## 1. 打包（在本 repo）

```sh
pnpm build
npm pack --pack-destination .experiment
```

- 產物是 `.experiment/tiaohsun-vue-datatable-<version>.tgz`（已列入 `.gitignore`），內容與正式發布相同。`npm pack` 不會自動 build。
- **不要用 `pnpm link` 或 `file:<repo 資料夾>`**：agent 會讀到本 repo 的 `AGENTS.md`、`src/` 與計畫書，資訊比真實使用者多，結果失真。

## 2. 準備使用端專案

- **用乾淨的仿宿主專案**（獨立 git repo，有版面、mock API 與空白頁），不要用已經有 `<DataTable>` 的專案：agent 會照抄既有寫法，測不出會不會選用。想測「專案內既有手寫 `<table>` 的影響」時，刻意放幾個手寫表格當變因，並在結果註明。
- **避免洩漏**：資料夾與套件名稱不要出現 datatable；tarball 複製到宿主的 `vendor/`，以 `file:vendor/…tgz` 安裝，不要出現指向本 repo 的路徑。
- 照一般方式註冊元件、引入 `style.css`，並確認 `node_modules/@tiaohsun/vue-datatable/docs/api/reference.md` 存在、版本正確。
- 每個「條件 × 任務」各用一個 worktree，從同一個 commit 開出；條件 B、C 從加了下方段落的分支開出。
- 重新打包同一版本後，使用端要刪除 `node_modules` 再 `pnpm install --force`，並確認文件是新內容：pnpm 會沿用同名同版本的舊內容。

## 3. 條件

每個條件都開**全新的 agent session**，貼**同一份任務提示詞**。

| 條件 | 準備 | 任務前加的話 |
| --- | --- | --- |
| A：無指引 | 不改使用端的 `AGENTS.md` | 無 |
| B：專案指引 | `AGENTS.md` 加入 README〈For AI coding agents〉的範本段落 | 無 |
| C：指引 + 指定文件 | 同 B | `先讀 node_modules/@tiaohsun/vue-datatable/docs/api/reference.md（尤其 Pitfalls）再實作。` |
| D：對照組 | 同 A，但安裝 npm 上的前一版 | 無 |

- 條件 A、D 的提示詞不能提到 `DataTable` 或本套件。
- **一定要有對照組**，否則分不出效果來自新文件還是情境本身。
- session 的背景說明保持中性，不提實驗。

## 4. 任務提示詞

依使用端的領域替換 `<…>`，各條件用完全相同的文字。改動與 server 模式無關時可以只做 T1。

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

## 5. 評分

不要只看 session 的自我回報：讀程式碼、重跑 type-check，並用同一套瀏覽器腳本實測每一頁。每個「條件 × 任務」填一張：

| 項目 | 記錄 |
| --- | --- |
| 選用 `<DataTable>`？（或自己寫 `<table>`） | |
| 讀了哪些檔案：README／`reference.md`／`.d.ts`／`dist/index.js` | |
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
| 修正了幾輪才完成、輸出 token | |
| 錯在哪些 API（具體寫出名稱與錯誤寫法） | |
| agent 抱怨或猜測的地方 | |

- 對話紀錄在 `~/.claude/projects/<編碼後的資料夾路徑>/<session id>.jsonl`，可統計讀過的檔案與輸出 token。
- **讀壓縮後的 `dist/index.js` 就是文件不足的訊號**，它搜尋的關鍵字指出缺了什麼。

## 6. 判讀與後續

- 結果寫進 [decisions/project-direction.md](../decisions/project-direction.md)〈實驗結果〉（註明日期與版本），並更新〈目前進度與下一步〉。
- **文件問題**（讀了仍讀錯、沒寫到、範例誤導）：修 `docs/api/`、README 或 JSDoc，重新打包，只重跑出錯的條件。
- **API 本身難用**（文件寫清楚了仍一再用錯）：記入 [ROADMAP](../ROADMAP.md)「下一個 major（v4）候選」。
- 每個條件只跑一次時樣本很小，結論要註明限制。
- 收尾：刪除實驗專案與 `.experiment/`；還原為了預覽而暫時加進 `.claude/launch.json` 的設定。
