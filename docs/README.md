# docs 索引

> **接手工作時先讀 [decisions/project-direction.md](decisions/project-direction.md)〈目前進度與下一步〉**：目前做到哪裡、下一步是什麼。

依**文件類型**分資料夾。新增、搬移、刪除文件或狀態改變時，同步更新本索引（計畫書另見 [plans/README.md](plans/README.md)）。規則見 [AGENTS.md](../AGENTS.md)〈待辦與文件〉。

## 使用者文件（隨 npm 出貨，路徑是公開的）

| 文件 | 說明 |
| --- | --- |
| [api/reference.md](api/reference.md) | 完整 API 參考（英文）：props、事件、slot、實例、常見情境、常見錯誤 |
| [api/slot.md](api/slot.md) | slot 範例 |
| [api/filterOptions.md](api/filterOptions.md) | `filterOptions` 與 `createFilter` |
| [api/theme.md](api/theme.md) | 主題、深淺模式、CSS 變數 |
| [api/i18n.md](api/i18n.md) | 語系 |
| [api/itemKey.md](api/itemKey.md) | 列識別 |
| [api/migration-v4.md](api/migration-v4.md) | 從 3.3 升級到 4.0 的對照表（英文）：移除的名稱、替代寫法、行為變更，以及 3.3 就能先改的項目。改動 v4 的移除項目時，與 CHANGELOG、`src/utils/removedApi.ts` 一起改 |
| [api/migration-from-vue3-easy-data-table.md](api/migration-from-vue3-easy-data-table.md) | 從原套件 vue3-easy-data-table 1.5.47 轉到 4.0 的對照表（英文）。寫的是 4.0 的名稱與行為，之後改動公開 API 或預設行為時一起檢查 |
| [ROADMAP.md](ROADMAP.md) | 還沒排程的增強與功能構想、v4 候選（README 有連結；不隨 npm 出貨） |

`api/` 底下的檔案改名或搬動，等同改變使用者文件的網址，README 與 `api/reference.md` 的連結要一起改。

## 開發文件

| 資料夾 / 檔案 | 內容 | 目前文件 |
| --- | --- | --- |
| [plans/](plans/README.md) | 計畫書：各功能目前的規則與決策理由。**修改功能或推翻決策前先讀**；調整的做法與判斷依據見該索引〈調整計畫書〉 | [v3-refactor.md](plans/v3-refactor.md)（現行）、[v4-api.md](plans/v4-api.md)（進行中） |
| [decisions/](decisions/) | 不屬於單一計畫的決策（方向、選型、暫緩） | [project-direction.md](decisions/project-direction.md)（現行；含目前進度）、[package-scope.md](decisions/package-scope.md)（現行；功能取捨） |
| [guides/](guides/) | 開發時查的操作手冊 | [verification.md](guides/verification.md)、[release.md](guides/release.md)、[agent-experiment.md](guides/agent-experiment.md) |
| `verifications/` | 只在多 session 實作期間存在，收尾時收斂進計畫書後刪除 | — |
| [todo.md](todo.md) | 還沒處理的缺陷與待改項目，處理完就移除 | — |
