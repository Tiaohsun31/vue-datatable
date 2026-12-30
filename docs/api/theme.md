# Theme（主題與顏色）

v3 起，元件出貨**自包含樣式表**（免裝 Tailwind），主題以 CSS 變數驅動。你只需提供**單一主色**，其餘狀態色由 `color-mix()` 自動衍生。

## 設定主色

### 1. 透過 `theme` prop

```vue
<DataTable :headers="headers" :items="items" theme="indigo" />
<DataTable ... theme="#6366f1" />
<DataTable ... theme="oklch(64.5% 0.246 16.439)" />
```

- 每個表格都用同一個主色時，可用 `app.use(DataTable, { defaults: { theme, mode } })` 設定一次（3.3 起），見 [App-wide defaults](./reference.md#app-wide-defaults)。
- 解析規則：**內建色名**（如 `'indigo'`）→ 查表取基準色；**hex / rgb / oklch / 任意合法 CSS 顏色** → 原樣採用。
- v3 起**不再吸附最近的 Tailwind 色階** —— 你給什麼色就用什麼色。
- 內建色名：`slate`、`gray`、`zinc`、`neutral`、`stone`、`red`、`orange`、`amber`、`yellow`、`lime`、`green`、`emerald`、`teal`、`cyan`、`sky`、`blue`、`indigo`、`violet`、`purple`、`fuchsia`、`pink`、`rose`、`taupe`、`mauve`、`olive`、`mist`。其他請傳 hex / rgb / oklch。
- 傳入的值既不是內建色名、瀏覽器也不支援（`CSS.supports('color', …)` 為 false）時，主色會失效（例如目前頁碼的底色變透明），不會退回預設色。開發時會以 `console.warn` 提示（代碼 `theme.invalid`，4.0 起），見 [Configuration issues](./reference.md#configuration-issues)。

### 2. 透過 CSS 變數（全域）

```css
:root {
  --color-vdt-primary: oklch(0.65 0.25 130); /* 衍生狀態色會自動更新 */
}
```

- 這段 CSS 要在 `@tiaohsun/vue-datatable/style.css` **之後**載入：兩邊都寫在 `:root`，後載入的生效。
- 有傳 `theme` 的表格以 `theme` 為準。都沒設定時是 indigo。
- 3.2.0 以前，未傳 `theme` 的表格會忽略這個設定；3.2.1 修正。

主色衍生出的狀態色（皆可單獨覆寫）：

| 變數 | 用途 |
| --- | --- |
| `--color-vdt-primary` | 主色（唯一輸入） |
| `--color-vdt-primary-hover` | hover（主色混黑 12%） |
| `--color-vdt-primary-strong` | 強調（混黑 26%） |
| `--color-vdt-primary-subtle` | 淡底（混 surface 88%） |
| `--color-vdt-primary-border` | 淡邊框 |
| `--color-vdt-primary-ring` | focus ring（主色 50% 透明） |
| `--color-vdt-on-primary` | 主色上的文字 / icon（預設 white） |

## 深色 / 淺色模式

```vue
<DataTable ... mode="dark" />   <!-- 'light' | 'dark' | 'auto' -->
```

| `mode` | 結果 |
| --- | --- |
| 未設定 | 淺色；外層有 `.dark` 或 `[data-tia-mode="dark"]` 時變深 |
| `'auto'`（4.0 起） | 同上，作業系統是深色模式時也變深；外層有 `[data-tia-mode="light"]` 時維持淺色 |
| `'light'`、`'dark'` | 固定使用該模式 |

- **4.0 起未設定時是淺色**，先前會跟隨作業系統。要維持先前的行為，用 `app.use(DataTable, { defaults: { mode: 'auto' } })` 設定一次。
- 宿主有自己的深色主題、但頁面沒有 `.dark` class 時，綁定它的狀態：`:mode="isDark ? 'dark' : 'light'"`。
- 設定 `mode` 後，元件根容器會加上 `data-vdt-mode="light|dark|auto"`。
- **表格裡的表格**：放在另一個表格的任何 slot 裡（包含從儲存格開啟、以 `Teleport` 移到別處的對話框），依序使用自己的 `mode`、外層表格的 `mode`、全域預設值，都沒有就是淺色。
  - 外層是 `mode="light"` 或 `"dark"` 時，內層的 `mode="auto"` 跟著外層，不跟隨作業系統；已經用 `Teleport` 移出外層的，跟隨頁面與作業系統。

中性語義色（surface / content / outline / interactive）有淺色與深色兩套，會隨模式自動切換，亦可覆寫，例如：

```css
:root {
  --color-vdt-surface: #ffffff;
  --color-vdt-content: #1f2937;
  --color-vdt-outline: #e5e7eb;
}
[data-vdt-mode="dark"] {
  --color-vdt-surface: #1f2937;
}
```

## 尺寸 / 字級 token

間距、字級、圓角等以 `--vdt-*` 設計 token 提供，可覆寫以統一調整：

```css
:root {
  --vdt-text-sm: 0.875rem;   /* 表頭 / 表身字級 */
  --vdt-space-3: 0.75rem;    /* 內距刻度 */
  --vdt-radius: 0.375rem;    /* 圓角 */
}
```

可用 token：`--vdt-text-xs/-sm`、`--vdt-leading-sm`、`--vdt-space-1/-1_5/-2/-3/-4`、`--vdt-radius-sm/-radius/-radius-full`、`--vdt-font-medium/-semibold`。

展開與收合的動畫時間是 `--vdt-expand-duration`，預設 `0.25s`；設成 `0s`（要寫單位）可關閉動畫。

## 從 v2 遷移

舊版的 50–950 色階（`--color-vdt-500` … 搭配 `!important`）已**移除**，改為單一 `--color-vdt-primary` + `color-mix()` 模型。
