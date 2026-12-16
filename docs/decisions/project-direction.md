# 專案方向：精修 3.x，以實驗決定是否重構 v4

> **接手這條工作線的 session 先讀〈目前進度與下一步〉**（文末），再依需要讀其他章節。

> 決定日期：2026-12-15（3.2.0 之前的討論 session）
> 狀態：現行

## 問題

AI coding agent 普及後，即使專案已安裝本套件，agent 仍常自己手寫 `<table>`，而且功能運作良好。要判斷原因，並決定套件的未來：封存、另起新套件重製、重構（v4）、精修（3.x）或其他。

## 診斷（依影響排序）

1. **在 `node_modules` 裡讀不到完整 API**：README 的 props 表只列「新增的 props」，完整清單連到原專案已停止維護的文件站；`docs/api/` 沒有隨 npm 出貨。agent 拿到的是一半的 API。
2. **README 開頭勸退**：先講 fork 歷史、「保留所有權利」、「原始功能未充分測試」，最後才講用途與範例。
3. **型別幫不上忙**：`Item` 是 `any` 索引，slot 與事件裡的列都是 `any`；JSDoc 是中文且沒有預設值。agent 依賴「寫錯就被型別擋下」的回饋。
4. **繼承自原專案的隱性慣例**：`itemsSelected: null` 與 `[]` 意義不同、`serverOptions: null` 切換模式、`item.expandLoading` 魔法欄位、約 70 個 props。
5. **風格衝突**：agent 用 Tailwind 手寫的表格自然與專案一致；用套件得在 `--vdt-*` token 與專案設計系統之間橋接。

結論：問題**不在功能不足，而在 agent 讀不到足夠資訊**——學會用套件的成本高於自己寫一個。

## 套件在 agent 時代的價值

- 跨頁面、跨專案的**一致性**（外觀、a11y、server 分頁行為）。
- agent 不容易一次寫對的部分：固定欄與陰影、sticky header、水平溢出、跨頁選取加停用列、server 模式同步、i18n。

## 選項評估

| 選項 | 判斷 |
| --- | --- |
| 封存 | 不採用：已有多個專案使用且運作穩定，維護成本低；封存後各專案會各自長出不一致的表格。 |
| 另起新套件重製 | 不採用：headless 路線已有 TanStack Table；有樣式路線等於重做 v3，舊使用者全部要遷移。 |
| 重構 v4 | **有條件採用**：第 4 點的隱性慣例值得在下一個 major 清掉，但前提是證明「agent 知道套件後真的會用」。 |
| 精修 3.x | **先做**：第 1～3 點都能以不破壞相容性的方式解決。 |
| 其他 | 把「agent 是主要讀者」列為正式設計目標（見下）。 |

## 決定

1. **先發布 3.2.0**（已完成）：隨套件出貨的完整 API 參考（`docs/api/reference.md`）、README 重寫並加入「給 AI coding agent」段落與使用端 `AGENTS.md` 範本、泛型 `DataTable<T>`、英文 JSDoc 與 `@default`。
2. **「文件是給 agent 讀的」是設計目標**：規則寫在 [AGENTS.md](../../AGENTS.md)〈文件是給 Agent 讀的〉。
3. **階段二拆成兩份計畫**：
   - 內部結構調整與測試補齊：不破壞相容性，以 3.x 逐步發布；不需等實驗結果。
   - v4 公開 API 重新設計：候選清單在 [ROADMAP](../ROADMAP.md)「下一個 major（v4）候選」；**先做下方實驗再規劃**，並建議進行 grilling（公開 API 發布後不可逆）。

## v4 的判斷依據：使用端實驗

在已安裝 3.2.0 的使用端專案，以**全新的 agent session** 下同一個需求（例如「新增一個可排序、分頁、勾選的列表頁」），比較三種條件：

| 條件 | 給 agent 的資訊 |
| --- | --- |
| A | 現況（不提示） |
| B | 使用端 `AGENTS.md` 加入 README 提供的範本段落 |
| C | B + 要求先讀 `node_modules/@tiaohsun/vue-datatable/docs/api/reference.md` |

觀察：是否選用 `<DataTable>`、是否一次寫對（`item-key`、選取模式、server 模式）、錯在哪些 API。

- B 就大幅改善 → 問題主要在可見度，v4 只需處理實驗中實際踩到的慣例。
- C 仍常用錯 API → API 本身難用，v4 的重新設計有充分理由；錯誤類型就是 v4 計畫書的輸入。

實驗結果寫回本文件（新增〈實驗結果〉一節），再開 v4 的規劃 session。

## 目前進度與下一步

> 狀態改變時更新本節（日期 + 一句話），不要另開進度文件。最後更新：2026-12-16。

| 項目 | 狀態 | 位置 / 依據 |
| --- | --- | --- |
| 3.2.0（泛型、出貨 API 參考、7 個缺陷修正） | 已合併到本機 `main`，**未 push、未打 tag、未發布**（npm `latest` 仍是 3.1.0） | commit `9ec2aea`；[CHANGELOG](../../CHANGELOG.md) 3.2.0 |
| 多 session 工作流程與 docs 分類 | 已合併到本機 `main`，未 push | commit `5dbc739`；[AGENTS.md](../../AGENTS.md)〈大型工作的多 session 流程〉 |
| 開發工具：套件升級、oxlint / oxfmt 取代 ESLint / Prettier | 已合併到本機 `main`，未 push（不影響出貨內容） | commit `2aba2d5`～`66695d5` |
| 發布 3.2.0 | **等使用端實驗結果**：依結果修正文件、重新打包後再發布 | [guides/release.md](../guides/release.md)（含打包後探針；push、tag、publish 都要使用者同意） |
| 使用端實驗（上文〈v4 的判斷依據〉） | **準備完成（2026-12-16），待執行**；使用端專案由使用者選定 | **發布前**以 `npm pack` 的 tarball（本 repo `.experiment/`，不進版控）安裝到使用端，不用 `pnpm link`。步驟、三種條件的提示詞與觀察表：[guides/agent-experiment.md](../guides/agent-experiment.md) |
| 階段二 A：內部結構調整與測試補齊 | **下一步**（可與實驗同時進行）：規劃 session 未開始 | 將寫成 `docs/plans/internal-restructure.md`；範圍見下節 |
| 階段二 B：v4 公開 API | 等使用端實驗結果 | 候選清單在 [ROADMAP](../ROADMAP.md)「下一個 major（v4）候選」 |

### 階段二 A 的範圍（規劃 session 的輸入）

- 全部**不破壞相容性**，以 3.x 逐步發布；不需等實驗結果；grilling 依規則通常可略過（由規劃 session 建議、使用者決定）。
- 結構：`src/core/DataTable.vue`（約 680 行）的職責與 composable 邊界、slot 轉發寫法、內部仍注入 `checkbox` / `index` 暫時欄位的「選取渲染狀態解耦」（[ROADMAP](../ROADMAP.md)〈內部重構〉）。
- 測試：目前 66 個（`src/**/__tests__/`）。缺 server-side 模式、分頁邊界、展開列、`disabledRows` 與跨頁選取、固定欄、i18n、`createFilter` 整合，以及型別層級的自動化測試（泛型推導、`app.component` / `InstanceType` 相容層；目前靠 [guides/verification.md](../guides/verification.md) 的手動探針）。
- [todo.md](../todo.md) 的兩項：`useClickRow` 失效的選擇器；`pnpm type-check` 未涵蓋 `tsconfig.app.json` 與測試檔、`DataTable.vue` 的 3 個 TS7053。
- **不含** v4 的公開 API 變更。

### 3.2.0 開發中學到、已寫進規則的事

這些已在 [AGENTS.md](../../AGENTS.md) 或 [guides/verification.md](../guides/verification.md)，這裡只列出處，方便判斷規則從何而來：

- 泛型元件的匯出型別相容層（`ComponentOptions` + `abstract new`）：`src/index.ts` 註解。
- props 裡帶 `T` 的函式型別要寫函式字面型別，否則執行期型別變 `null`：AGENTS.md〈文件是給 Agent 讀的〉。
- 被公開型別 import 的型別檔要是 `.ts`：[plans/v3-refactor.md](../plans/v3-refactor.md) 的 [D11]。
- 打包後探針要在 repo 外做（package self-reference）：guides/verification.md 第 2b 節。

