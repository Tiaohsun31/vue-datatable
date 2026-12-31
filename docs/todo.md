# 待辦事項

> 不適合在發現當下處理的項目。規則見 `AGENTS.md`「待辦與文件」。處理完成的項目直接移除，以 git 歷史封存。牴觸計畫書決策的項目會註明計畫書與 [D#]。

## 開發環境

### `pnpm dev` 開著時無法執行 e2e

- 發現：2026-12-30，樣式檢查的 session。
- 問題：Vite 8.4 不允許同一個專案同時有兩個開發伺服器，`pnpm test:e2e` 會出現 `Found another Vite dev process for this project` 後結束。
- 位置：`playwright.config.ts` 的 `webServer.command`。
- 建議：評估 e2e 改用自己的 `cacheDir`，或改測建置後的 playground。
- 暫時做法：先關掉 `pnpm dev`，再執行 e2e。
