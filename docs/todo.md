# 待辦事項

> 不適合在發現當下處理的項目。規則見 `AGENTS.md`「待辦與文件」。處理完成的項目直接移除，以 git 歷史封存。

## 內建色名數量寫成 22，實際為 26

- 發現：2026-12-15，撰寫 AGENTS.md 的 session
- 問題：`tailwindBaseColors` 共 26 個色名（v3 新增 `taupe`、`mauve`、`olive`、`mist`），文件與警告訊息仍寫「22」。`docs/api/theme.md` 甚至在「內建 22 個色名」後面列出 26 個。
- 位置：`README.md`（Theme 段）、`README.zh-TW.md`（Theme 段）、`docs/api/theme.md`（設定主色）、`src/composables/useTheme.ts` 的 `console.warn` 文字。
- 建議：改為 26，或改成不寫死數字的說法（例如「內建 Tailwind 色名」）以免日後再漂移。

## README 連到 docs/ 的相對連結在 npm 上會 404

- 發現：2026-12-15，撰寫 AGENTS.md 的 session
- 問題：`package.json` 的 `files` 只含 `dist`，但 README 以相對路徑連到 `./docs/api/*.md`、`./docs/ROADMAP.md`、`CHANGELOG.md`；npm 會把相對連結解析到 npmjs.com，點了 404。
- 位置：`README.md`、`README.zh-TW.md`（API 文件、水平溢出、版本說明等段落）。
- 建議：改用絕對 GitHub URL（`https://github.com/Tiaohsun31/vue-datatable/blob/main/...`）。改完在 AGENTS.md「建置與發布」補一條規則。
