# Theme and colors

The package ships its own style sheet, so Tailwind is not required. Colors are CSS variables: you set **one primary color**,
and the other states are derived from it with `color-mix()`.

## Primary color

### With the `theme` prop

```vue
<DataTable :headers="headers" :items="items" theme="indigo" />
<DataTable … theme="#6366f1" />
<DataTable … theme="oklch(64.5% 0.246 16.439)" />
```

- To use one color for every table, set it once with `app.use(DataTable, { defaults: { theme, mode } })` (since 3.3); see
  [App-wide defaults](./reference.md#app-wide-defaults).
- A **built-in name** such as `'indigo'` is looked up; **any other CSS color** (hex, rgb, oklch, …) is used exactly as given.
- Built-in names: `slate`, `gray`, `zinc`, `neutral`, `stone`, `red`, `orange`, `amber`, `yellow`, `lime`, `green`,
  `emerald`, `teal`, `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `fuchsia`, `pink`, `rose`, `taupe`, `mauve`,
  `olive`, `mist`.
- A value that is neither a built-in name nor a color the browser supports (`CSS.supports('color', …)` is `false`) breaks the
  primary color, e.g. the current page number has a transparent background; it does not fall back to the default. In
  development a `console.warn` reports it (code `theme.invalid`, since 4.0); see
  [Configuration issues](./reference.md#configuration-issues).

### With a CSS variable

```css
:root {
  --color-vdt-primary: oklch(0.65 0.25 130); /* the derived states follow */
}
```

- Load this CSS **after** `@tiaohsun/vue-datatable/style.css`: both are on `:root`, so the later one wins.
- The `theme` prop, where set, wins over the variable. With neither, the color is indigo.
- Up to 3.2.0, tables without `theme` ignored this variable; fixed in 3.2.1.

| Variable | Used for |
| --- | --- |
| `--color-vdt-primary` | The primary color, the only one you need to set |
| `--color-vdt-primary-hover` | Hover (12% black mixed in) |
| `--color-vdt-primary-strong` | Text on the tinted background, e.g. the selected rows-per-page option (26% black mixed in; in dark mode 56% white, since 4.0) |
| `--color-vdt-primary-subtle` | Tinted background (88% surface color mixed in) |
| `--color-vdt-primary-border` | Tinted border (55% surface color mixed in) |
| `--color-vdt-primary-ring` | Focus ring (50% transparent) |
| `--color-vdt-on-primary` | Text and icons on the primary color (white by default) |

The five derived variables are declared on `.vdt-table-wrapper`, so each table computes them from its own color. Override them
there, not on `:root`: `.vdt-table-wrapper { --color-vdt-primary-hover: … }`.

### White text on a bright color

Text and check marks on the primary color are white. On bright colors they are hard to read: the contrast is below 3:1 for
`orange`, `amber`, `yellow`, `lime`, `green`, `emerald`, `teal`, `cyan` and `sky` (WCAG AA asks for 4.5:1). The names keep their
usual color, so choose one of these yourself:

```vue
<!-- keep the color, use dark text -->
<DataTable … theme="yellow" style="--color-vdt-on-primary: #111827" />

<!-- keep white text, use a darker color -->
<DataTable … theme="#15803d" />
```

For every table, set `:root { --color-vdt-on-primary: #111827 }`.

## Light and dark mode

```vue
<DataTable … mode="dark" />   <!-- 'light' | 'dark' | 'auto' -->
```

| `mode` | Result |
| --- | --- |
| not set | Light; dark inside `.dark` or `[data-tia-mode="dark"]` |
| `'auto'` (since 4.0) | The same, and also dark when the operating system is in dark mode, except inside `[data-tia-mode="light"]` |
| `'light'`, `'dark'` | Always that mode |

- **Since 4.0 a table without `mode` is light**; it used to follow the operating system. To keep that behavior, set
  `app.use(DataTable, { defaults: { mode: 'auto' } })` once.
- If your app has its own dark theme but no `.dark` class on the page, bind its state: `:mode="isDark ? 'dark' : 'light'"`.
- When `mode` is set, the root element has `data-vdt-mode="light|dark|auto"`.
- **A table inside another table**, in any slot (including a dialog opened from a cell and moved elsewhere with `Teleport`),
  uses its own `mode`, then the outer table's `mode`, then the app-wide default, and is light if none is set.
  - Inside an outer table with `mode="light"` or `"dark"`, an inner `mode="auto"` follows the outer table, not the operating
    system. Moved out with `Teleport`, it follows the page and the operating system.

- Since 4.0 the root element also sets the matching CSS `color-scheme`, so native inputs, selects and buttons inside cells
  are dark in a dark table. To keep them light: `.vdt-table-wrapper { color-scheme: light }`.

### Neutral colors

Backgrounds, text and borders have a light and a dark value. Override those two, and every mode picks the right one:

```css
:root {
  --color-vdt-light-surface: #ffffff;
  --color-vdt-light-content: #1f2937;
  --color-vdt-light-outline: #e5e7eb;

  --color-vdt-dark-surface: #1f2937;
  --color-vdt-dark-content: #f9fafb;
  --color-vdt-dark-outline: #374151;
}
```

Names, after `--color-vdt-light-` or `--color-vdt-dark-`: `surface`, `surface-secondary` (header, striped rows),
`surface-elevated` (empty state), `content`, `content-secondary`, `content-muted`, `outline`, `outline-strong`,
`outline-stronger`, `interactive-hover` (row hover), `interactive-active`.

The table itself uses the same names without `light-` / `dark-`, e.g. `--color-vdt-surface`. **Do not set those on `:root`**:
tables with `mode="light"` or `"dark"` ignore them, and on a page with `.dark` they replace the dark color. Set them on an
element inside the table to change one part, whatever the mode: `.my-table .vdt-footer { --color-vdt-content: … }`.

### Background of a column or cell

Return a class from `bodyItemClassName`. It works on fixed columns too (since 4.0). There, use an opaque color: the other
columns scroll underneath, and show through a transparent one.

## Sizes

Spacing, font sizes and radii are `--vdt-*` variables:

```css
:root {
  --vdt-text-sm: 0.875rem; /* header and body font size */
  --vdt-space-3: 0.75rem;  /* padding scale */
  --vdt-radius: 0.375rem;
}
```

Available: `--vdt-text-xs`, `--vdt-text-sm`, `--vdt-leading-sm`, `--vdt-space-1`, `--vdt-space-1_5`, `--vdt-space-2`,
`--vdt-space-3`, `--vdt-space-4`, `--vdt-radius-sm`, `--vdt-radius`, `--vdt-radius-full`, `--vdt-font-medium`,
`--vdt-font-semibold`.

`--vdt-expand-duration` is the duration of the expand and collapse animation, `0.25s` by default. `0s` (with the unit) turns
it off.

### Variables to leave alone

The table sets these itself. They are not a public API, and setting them has no reliable effect:

| Variable | To change it, use instead |
| --- | --- |
| `--vdt-column-min-width`, `--vdt-table-min-width` | `Header.width`, or a class with a `min-width` from `headerItemClassName` |
| `--vdt-loading-width`, `--vdt-loading-height`, `--vdt-loading-viewport-width`, `--vdt-loading-viewport-height` | Measured. Style `.vdt-loading-overlay`, or use the `loading` slot |
| `--vdt-scrollbar-thumb`, `--vdt-scrollbar-thumb-hover` | `.vdt-table-container { scrollbar-color: … }` |
| `--vdt-color-scheme` | `.vdt-table-wrapper { color-scheme: … }` |
| `--vdt-dark-weight` | The `mode` prop, or the derived color itself, e.g. `--color-vdt-primary-strong` |

## Coming from v2

The 50–950 color scale (`--color-vdt-500` … with `!important`) was removed in v3. Set `--color-vdt-primary` instead.
