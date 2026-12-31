# 發布手冊

發布到 npm 是本套件的「上線」：已發布的版本無法收回，使用端可能立即升級。**`npm publish`、`git push` 與 tag 都要使用者明確同意**，agent 只準備到可以發布為止。

## 版本號

- patch：只有 bug 修正，沒有新 API。
- minor：新增 opt-in 的 prop／slot／事件／型別，或標記 deprecated。不改變既有預設行為。
- major：破壞性變更（含**型別層面**：既有寫法型別檢查失敗也算），附 migration 說明。
- beta：`X.Y.Z-beta.N`，`N` 從 1 起算。做法見〈beta 版〉。

## 檢查清單

以下是正式版的步驟。beta 也照做，不同的地方見〈beta 版〉。

1. `main` 上沒有未提交的變更；要發布的內容都已合併。
2. `package.json` 的 `version` 已更新。
3. `CHANGELOG.md` 已加 `## [x.y.z] - YYYY-MM-DD`，分 Breaking Changes / Features / Bug Fixes（需要時加 Deprecations / Docs），寫清楚原因與相容性影響。
4. 有新增或變更公開 API 時：`docs/api/reference.md`、README 中英兩份、`docs/api/` 其他頁、型別的英文 JSDoc 與 `@default` 都已同步。
5. 自動檢查全過：`pnpm lint`、`pnpm test:unit --run`、`pnpm type-check`、`pnpm build`、`pnpm test:e2e`，且 `main` 的 CI 通過。
6. [驗證手冊](verification.md) 第 2b 節「打包後探針」與 3a「打包產物冒煙測試」通過。
7. `npm pack --dry-run` 的檔案清單：含 `dist/`（`index.js`、`index.umd.cjs`、`index.umd.js`、`vue-datatable.css`、逐檔 `.d.ts`，含 `types/internal.d.ts`）、`docs/api/`、`CHANGELOG.md`、README、LICENSE；不含測試、playground、`.d.ts.map`。
8. 取得使用者同意後，發布**第 6 步驗證過的同一個打包檔**：`npm publish <路徑>/tiaohsun-vue-datatable-x.y.z.tgz`。不要在 repo 內直接執行 `npm publish`：它會重新 build 再打包，發布的就不是驗證過的內容（3.2.1 以這種方式發布，少了 14 個型別檔而沒有被發現）。npm 要求雙重驗證，這一步由使用者執行；同一時間不要執行其他 build。
9. 打 tag 前，下載 npm 上的套件核對：`npm view @tiaohsun/vue-datatable@x.y.z dist.shasum` 要與打包檔的 `shasum` 相同（發布後可能要等幾分鐘才查得到）。相同才在 `main` 打 tag `vX.Y.Z` 並 push。

## beta 版

正式版之前給使用端試用的版本，目前用於 4.0（[v4-api.md](../plans/v4-api.md) 的 [D24]）。以下用 `4.0.0-beta.1` 當例子。

原則與正式版相同：發布驗證過的同一個打包檔、核對 `shasum`，`npm publish`、tag、push 都要使用者同意。

### 與正式版不同的地方

| 項目 | beta 的做法 |
| --- | --- |
| 從哪裡發布 | 該版本的 `feature/<主題>` 分支，正式版時才合併到 `main`。`main` 維持目前的正式版，期間要修 3.3.x 時照舊從 `main` 發布 |
| CI | CI 只在 push 到 `main` 與 PR 時執行。先 push 分支並開一個到 `main` 的**草稿 PR**，以 PR 的 CI 結果為準。試用期間不合併 |
| `CHANGELOG.md` | 維持一個 `[4.0.0]` 章節，標題寫成 `## [4.0.0] - 未發布（目前 beta：4.0.0-beta.1，YYYY-MM-DD）`。從 beta.2 起，在章節開頭加〈與上一個 beta 的差異〉，每次發布時換成最新的內容 |
| npm 標籤 | 一律加 `--tag beta` |
| git tag | `v4.0.0-beta.1`，打在 `feature/<主題>` 分支上實際打包的 commit |

### 發布步驟

1. 更新 `package.json` 的 `version` 與 CHANGELOG 標題，commit。取得同意後 push，等草稿 PR 的 CI 通過。
2. 做〈檢查清單〉第 4～7 步。版本號會寫進打包檔，所以**改完版本號才打包**。
3. 確認目前的標籤，記下 `latest` 是哪一版：

   ```bash
   npm view @tiaohsun/vue-datatable dist-tags
   ```

4. 取得同意後，由使用者發布第 2 步驗證過的打包檔：

   ```bash
   npm publish <路徑>/tiaohsun-vue-datatable-4.0.0-beta.1.tgz --tag beta
   ```

   沒有加 `--tag` 時，npm 11 會拒絕發布 beta 版本。較舊的 npm 可能不會擋，`latest` 就會變成 beta，所以一定要加。

5. 再執行一次第 3 步：`latest` 必須和發布前相同，`beta` 是新版本。`latest` 被改掉時立刻改回第 3 步記下的版本：

   ```bash
   npm dist-tag add @tiaohsun/vue-datatable@<第 3 步的版本> latest
   ```

6. 核對 `shasum`（〈檢查清單〉第 9 步），相同才打 `v4.0.0-beta.1` 並 push。

### 使用端如何安裝與回報

**鎖定確切版本**：

```bash
pnpm add -E @tiaohsun/vue-datatable@4.0.0-beta.1
```

```bash
npm install -E @tiaohsun/vue-datatable@4.0.0-beta.1
```

- 沒有 `-E` 時，npm 會寫成 `^4.0.0-beta.1`，之後的 beta 與 4.x 正式版都符合，更新相依時可能換掉試用中的版本。
- 原本用 `^3.3.1` 的使用端不會裝到 beta。
- 使用端自己設定了 pnpm 的 `minimumReleaseAge` 時，剛發布的版本會安裝失敗：等時間過，或把 `@tiaohsun/vue-datatable` 加進 `minimumReleaseAgeExclude`。

**文件從安裝後的套件裡讀**：`node_modules/@tiaohsun/vue-datatable/docs/api/`，從 `migration-v4.md` 開始。合併到 `main` 之前，npm 的 beta 說明頁會連到 GitHub `main` 上的檔案，新文件還不存在，連結會失效。需要網址時給分支的連結：

```
https://github.com/Tiaohsun31/vue-datatable/tree/feature/v4/docs/api
```

**回報**寫在 GitHub Issues，附上版本號、最小重現、瀏覽器，以及 `getConfigurationIssues()` 的結果。repo 是公開的，內容不要寫出使用端專案的名稱、資料或業務細節。

### beta 有問題時

- **修正後發布下一個 beta**。在同一個分支修正並補測試，版本號改成 `4.0.0-beta.2`，重做上面的步驟。發布過的版本號不能重用，撤下也一樣。
- **問題嚴重時標記舊的 beta**，安裝時會看到警告。只指定確切版本，不要用範圍：

  ```bash
  npm deprecate @tiaohsun/vue-datatable@4.0.0-beta.1 "Broken: … Use 4.0.0-beta.2"
  ```

- **不用 `npm unpublish`**：無法復原，已經安裝的使用端會裝不起來，npm 也有條件限制。
- 使用端要退回時，還原升級的 commit，裝回原本的正式版。`latest` 沒有動過，其他使用端不受影響。
- 需要改變公開行為或計畫書〈零〉的決定時，先由使用者決定，再發布下一個 beta。

### 轉成正式版

1. 使用者確認試用完成，回報的問題都已修正，或決定留到之後的版本。試用後改過程式時，最後的內容要再發布一個 beta 試用，不要直接轉成正式版。
2. 在 `feature/<主題>` 分支整理：
   - `version` 改成 `4.0.0`。
   - CHANGELOG 標題改成 `## [4.0.0] - YYYY-MM-DD`，刪除〈與上一個 beta 的差異〉。
   - README 中英的版本章節改成 v4 是目前版本。
3. 計畫書收尾後，把草稿 PR 改為可合併，合併到 `main`。
4. 從 `main` 走完整的〈檢查清單〉，**重新打包並重新驗證**：版本號不同，不能沿用 beta 的打包檔。正式版不加 `--tag`，`latest` 才會更新。
5. `beta` 標籤不會自己移動，仍指向舊的 beta。改成指向正式版，用 `@beta` 安裝的人才不會裝到舊版：

   ```bash
   npm dist-tag add @tiaohsun/vue-datatable@4.0.0 beta
   ```

4.0.0 發布之後，再發布 3.3.x 時要加 `--tag latest-3`，否則 npm 會拒絕發布。標籤不能用 `v3` 這類會被當成版本範圍的名稱。

依據：npm 文件的 [publish](https://docs.npmjs.com/cli/commands/npm-publish)、[dist-tag](https://docs.npmjs.com/cli/commands/npm-dist-tag)、[deprecate](https://docs.npmjs.com/cli/commands/npm-deprecate)、[撤下套件的規定](https://docs.npmjs.com/policies/unpublish)，semver 的 [prerelease 規則](https://github.com/npm/node-semver#prerelease-tags)，pnpm 的 [minimumReleaseAge](https://pnpm.io/settings/dependency-resolution#minimumreleaseage)。沒有加 `--tag` 會被拒絕、`-E` 的差異，以 npm 11.20 與 pnpm 12.29 實際執行確認（2026-12-30）。

## 發布後

beta 只做第一項。

- 更新 [decisions/project-direction.md](../decisions/project-direction.md)〈目前進度與下一步〉。
- 到 npm 套件頁確認 README 正常顯示、相對連結被改寫成 GitHub 連結。
- 需要淘汰舊套件或舊版本時用 `npm deprecate`（同樣要使用者同意）。
