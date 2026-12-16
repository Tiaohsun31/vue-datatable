# 發布手冊

發布到 npm 是本套件的「上線」：已發布的版本無法收回，使用端可能立即升級。**`npm publish`、`git push` 與 tag 都要使用者明確同意**，agent 只準備到可以發布為止。

## 版本號

- patch：只有 bug 修正，沒有新 API。
- minor：新增 opt-in 的 prop／slot／事件／型別，或標記 deprecated。不改變既有預設行為。
- major：破壞性變更（含**型別層面**：既有寫法型別檢查失敗也算），附 migration 說明。

## 檢查清單

1. `main` 上沒有未提交的變更；要發布的內容都已合併。
2. `package.json` 的 `version` 已更新。
3. `CHANGELOG.md` 已加 `## [x.y.z] - YYYY-MM-DD`，分 Breaking Changes / Features / Bug Fixes（需要時加 Deprecations / Docs），寫清楚原因與相容性影響。
4. 有新增或變更公開 API 時：`docs/api/reference.md`、README 中英兩份、`docs/api/` 其他頁、型別的英文 JSDoc 與 `@default` 都已同步。
5. 自動檢查全過：`pnpm lint`、`pnpm test:unit --run`、`pnpm type-check`、`pnpm build`、`pnpm test:e2e`，且 `main` 的 CI 通過。
6. [驗證手冊](verification.md) 第 2b 節「打包後探針」與 3a「打包產物冒煙測試」通過。
7. `npm pack --dry-run` 的檔案清單：含 `dist/`（`index.js`、`index.umd.cjs`、`vue-datatable.css`、逐檔 `.d.ts`，含 `types/internal.d.ts`）、`docs/api/`、`CHANGELOG.md`、README、LICENSE；不含測試、playground、`.d.ts.map`。
8. 取得使用者同意後，發布**第 6 步驗證過的同一個打包檔**：`npm publish <路徑>/tiaohsun-vue-datatable-x.y.z.tgz`。不要在 repo 內直接執行 `npm publish`：它會重新 build 再打包，發布的就不是驗證過的內容（3.2.1 以這種方式發布，少了 14 個型別檔而沒有被發現）。npm 要求雙重驗證，這一步由使用者執行；同一時間不要執行其他 build。
9. 打 tag 前，下載 npm 上的套件核對：`npm view @tiaohsun/vue-datatable@x.y.z dist.shasum` 要與打包檔的 `shasum` 相同（發布後可能要等幾分鐘才查得到）。相同才在 `main` 打 tag `vX.Y.Z` 並 push。

## 發布後

- 更新 [decisions/project-direction.md](../decisions/project-direction.md)〈目前進度與下一步〉。
- 到 npm 套件頁確認 README 正常顯示、相對連結被改寫成 GitHub 連結。
- 需要淘汰舊套件或舊版本時用 `npm deprecate`（同樣要使用者同意）。
