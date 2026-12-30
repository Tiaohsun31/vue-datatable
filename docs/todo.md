# 待辦事項

> 不適合在發現當下處理的項目。規則見 `AGENTS.md`「待辦與文件」。處理完成的項目直接移除，以 git 歷史封存。牴觸計畫書決策的項目會註明計畫書與 [D#]。

### `pnpm dev` 開著時無法執行 e2e

- 發現：2026-12-30，樣式檢查的 session。
- 問題：Vite 8.4 不允許同一個專案同時有兩個開發伺服器，`pnpm test:e2e` 會出現 `Found another Vite dev process for this project` 後結束。
- 位置：`playwright.config.ts` 的 `webServer.command`。
- 建議：評估 e2e 改用自己的 `cacheDir`，或改測建置後的 playground。
- 暫時做法：先關掉 `pnpm dev`，再執行 e2e。

### `moduleResolution: nodenext` 時型別全部變成 `any`

- 發現：2026-12-31，檢查 composables 與建置設定的 session。
- 問題：使用端的 `moduleResolution` 是 `node16` 或 `nodenext` 時，本套件匯出的型別都是 `any`，寫錯不會報錯。原因是 `.d.ts` 裡的相對匯入沒有副檔名（`'./types/public'`）。一般 Vue 專案使用 `bundler`，不受影響。
- 位置：`tsconfig.build.json`、`scripts/strip-css-import.mjs`（型別檔的產生方式）。
- 建議：在 `build:types` 補上副檔名，或把型別合併成單一檔案；並以 `nodenext` 的專案驗證寫錯會報錯。
- 暫時做法：使用端把 `moduleResolution` 設為 `bundler`。
