// 對外的型別
// 色名 union 的單一事實來源在 tailwind4-color.ts（由 tailwindBaseColors 的鍵衍生），此處再匯出。
export type { TailwindColor } from '../utils/tailwind4-color'
import type { TailwindColor } from '../utils/tailwind4-color'

/** Sort direction. */
export type SortType = 'asc' | 'desc'

// i18n 語系
/** Built-in locales. `'en-US'` is another name for `'en'`. */
export type LocaleName = 'en' | 'en-US' | 'zh-TW' | 'zh-CN' | 'ja-JP' | 'ko-KR'
/** UI strings. Built-in packs: `locales[name]` for every `LocaleName`. */
export interface DataTableLocale {
	/** Empty state, e.g. `'No Available Data'`. */
	emptyMessage: string
	/** Label of the rows-per-page selector, e.g. `'rows per page:'`. */
	rowsPerPageMessage: string
	/** Separator in the pagination info, e.g. the `of` in `"1–5 of 12"`. */
	rowsOfPageSeparatorMessage: string
	/**
	 * Horizontal-overflow hint (`showScrollHint`). Optional for backward compatibility:
	 * without it, the text of the current `locale` is used.
	 */
	horizontalScrollHint?: string
	/** Accessible name of the pagination area. Optional, like the labels below: without it the built-in text is used. */
	paginationLabel?: string
	/** Accessible name of the previous-page button. */
	previousPageLabel?: string
	/** Accessible name of the next-page button. */
	nextPageLabel?: string
	/** Accessible name of the expand button (its state is announced separately through `aria-expanded`), and since 4.0 of the header of its column. */
	expandRowLabel?: string
	/** Accessible name of the select-all checkbox in the header. */
	selectAllLabel?: string
	/** Accessible name of a row checkbox. The content of the row's first displayed data column (columns pinned left come first; `expandColumn` is skipped) is added after it, e.g. `"Select row Alice"`. */
	selectRowLabel?: string
}

/** Column definition. `T` is the row type received by `sort`, e.g. `const headers: Header<User>[] = […]`. */
export interface Header<T extends Item = Item> {
	/** Text shown in the header cell. Screen readers also use it to name the column, so avoid `''`, e.g. `'Actions'` for a column of buttons. */
	text: string
	/** Field of the item rendered in this column. Supports dot paths for nested values (`'address.city'`). Also names the cell slot `item-{value}` and the header slot `header-{value}`. */
	value: string
	/** Clicking the header cycles the sort: none → asc → desc → none (→ asc if `mustSort`). @default false */
	sortable?: boolean
	/**
	 * Custom order of this column (client-side mode; ignored in server-side mode). Gets two whole rows, not two values, and
	 * returns a number like the callback of `Array.prototype.sort`. Write the ascending order only: descending reverses it.
	 * Empty values are up to you. Does not make the header clickable: set `sortable` too. Define it outside the template.
	 */
	// 必須是方法形式，不要改成函式屬性 `sort?: (a: T, b: T) => number`：函式屬性的參數會嚴格檢查，
	// 使用端把 Header<User>[] 傳給參數是 Header[] 的共用函式時會報錯（tests/types/Consumer.vue 有測試）
	sort?(a: T, b: T): number
	/** Pin the column to a side while scrolling horizontally; `true` = `'left'`. Give fixed columns a `width`. @default false */
	fixed?: boolean | 'left' | 'right'
	/**
	 * Side of a column with `fixed: true`. Has no effect without `fixed`, and is ignored when `fixed` is a side.
	 * @deprecated Still works. Use `fixed: 'left'` or `fixed: 'right'` instead.
	 */
	fixedPosition?: 'left' | 'right'
	/** Column width in px. */
	width?: number
}

/**
 * Row data. Any object works; pass your own row type as the generic argument
 * (`<DataTable :items="users">` infers it from `items`).
 */
export interface Item {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 公開 API：使用者資料可為任意結構，改 unknown 屬破壞性變更
	[key: string]: any
	/** Optional unique id used for selection / expansion when the `itemKey` prop is not set. */
	key?: string | number
}

/**
 * Server-side mode state. Passing a non-null `serverOptions` switches the table to
 * server-side mode: it stops sorting / paginating locally and emits
 * `update:serverOptions` instead; fetch the page yourself and pass `items` + `serverItemsLength`.
 * Nothing is emitted on mount (make the first request yourself). Changing rows per page or the sort emits page 1. A `rowsPerPage` missing from `rowsItems` is added to the selector.
 * Fields you add yourself are sent back unchanged; make them optional in your type (`ServerOptions & { keyword?: string }`).
 */
export interface ServerOptions {
	/** 1-based page number. An invalid one counts as 1. */
	page: number
	/** An invalid one (missing, `0`, negative, `NaN` or not a whole number) counts as the default, which the events then send. */
	rowsPerPage: number
	/** Sorted field (array when `multiSort`). After the user clears the sort, the key is present and `undefined`. */
	// 明列 undefined：送出的事件帶有這兩個鍵，使用端開啟 exactOptionalPropertyTypes 時型別才與實際相符
	sortBy?: string | string[] | undefined
	/** Direction of `sortBy` (array when `multiSort`, in the same order). */
	sortType?: SortType | SortType[] | undefined
}

export type FilterComparison = '=' | '!=' | '>' | '>=' | '<' | '<=' | 'between' | 'in'

/**
 * Compares numbers. Text that is a number as a whole (`'12.5'`) is converted; anything else, such as `'12px'`, `'1,234'`,
 * a date or an empty field, never matches.
 */
export type NumberFilterOption = {
	/** Row field; dot paths allowed (`'address.city'`). */
	field: string
} & (
	| { comparison: '>' | '>=' | '<' | '<='; criteria: number }
	| {
			comparison: 'between'
			/** `[min, max]`, both inclusive. */
			criteria: [number, number]
	  }
)

/** Strict comparison (`===`). An empty field (`null`, `undefined` or missing) is compared as `''`, so find empty values with `criteria: ''`. */
export interface StringFilterOption {
	/** Row field; dot paths allowed (`'address.city'`). */
	field: string
	comparison: '=' | '!='
	criteria: string | number | boolean
}

/** Matches rows whose value is one of `criteria`, compared strictly (`1` does not match `'1'`). An empty field is compared as `''`. */
export interface ArrayFilterOption {
	/** Row field; dot paths allowed (`'address.city'`). */
	field: string
	comparison: 'in'
	criteria: (string | number)[]
}

/** Matches rows for which your own function returns `true`. */
export interface CustomFilterOption {
	/** Row field; dot paths allowed (`'address.city'`). */
	field: string
	/** Gets the value of the field (`''` when empty) and `criteria`. Define it outside the template: a new function counts as a new filter. */
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 公開 API：自訂比較函式的值型別由使用者決定
	comparison: (value: any, criteria: any) => boolean
	/** Passed to `comparison` unchanged. */
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 同上
	criteria: any
}

/** One entry of the `filterOptions` prop. Build it with `createFilter`. */
export type FilterOption = NumberFilterOption | StringFilterOption | ArrayFilterOption | CustomFilterOption

// 樣式回調函數類型
/** `columnNumber` is 1-based. */
export type HeaderItemClassNameFunction = (header: Header, columnNumber: number) => string
/** `rowNumber` is the 0-based row index on the current page. */
export type BodyRowClassNameFunction<T extends Item = Item> = (item: T, rowNumber: number) => string
/** `rowNumber` is the 0-based row index on the current page. */
export type BodyItemClassNameFunction = (column: string, rowNumber: number) => string
/** Return `true` to lock the row's selection (checkbox disabled, `clickRowToSelect` and the header checkbox ignored). */
export type BodyRowDisabledFunction<T extends Item = Item> = (item: T) => boolean

// 組件實例類型
/**
 * Members exposed on the component instance (`const table = ref<DataTableInstance>()`). All read-only:
 * assigning to the state has no effect, use the methods. The names match the footer slot props.
 */
export interface DataTableInstance {
	/** 1-based index of the first row on the current page; 0 without rows when the total is 0 or, server-side, the page is beyond the last one. */
	readonly currentPageFirstIndex: number
	/** 1-based index of the last row on the current page; 0 when the total is 0 or, server-side, the page is beyond the last one and has no rows. */
	readonly currentPageLastIndex: number
	/** Row count after search / filter (client-side) or `serverItemsLength` (server-side). */
	readonly totalItemsLength: number

	/** Number of pages; 0 while the total is 0. */
	readonly maxPaginationNumber: number
	/** Current page, 1-based. Change it with `updatePage`. */
	readonly currentPaginationNumber: number
	readonly isLastPage: boolean
	readonly isFirstPage: boolean

	/** Go to the next page. Does nothing on the last page or while `loading`. */
	readonly nextPage: () => void
	/** Go to the previous page. Does nothing on the first page or while `loading`. */
	readonly prevPage: () => void
	/** Go to a 1-based page. Does nothing while `loading`. */
	readonly updatePage: (page: number) => void

	/** Options of the rows-per-page selector, including a value added because it was missing from the `rowsItems` prop. */
	readonly rowsItems: number[]
	/** Current rows per page, `Infinity` while every row is shown (`hideFooter`). Change it with `updateRowsPerPage`. */
	readonly rowsPerPage: number
	/** Change the rows per page and go to page 1. Values that are not above 0 are ignored. */
	readonly updateRowsPerPage: (option: number) => void

	/** Whether the table is wider than its container. */
	readonly hasHorizontalOverflow: boolean

	/**
	 * Mistakes in how this table is set up, `[]` when there are none. Checked on every call, also in production. During
	 * development each one is also logged once per table with `console.warn`.
	 */
	readonly getConfigurationIssues: () => ConfigurationIssue[]
}

/** Codes returned by `getConfigurationIssues()`. */
export type ConfigurationIssueCode =
	/** A prop, event or slot that v4 removed is still used. */
	| 'api.removed'
	/** A header has no `value`. */
	| 'header.missingValue'
	/** A header has `fixedPosition` but no `fixed`. */
	| 'fixedPosition.withoutFixed'
	/** Rows on the current page have the same key. */
	| 'itemKey.duplicate'
	/** Rows on the current page have no `itemKey` value (and no `key`). */
	| 'itemKey.missing'
	/** `expandedKeys` is bound without `itemKey`, and rows on the current page have no `key`. */
	| 'expandedKeys.withoutItemKey'
	/** `searchValue` or `filterOptions` is used in server-side mode, which ignores them. */
	| 'serverMode.clientOnlyOption'
	/** Server-side mode with the built-in footer, but without `serverItemsLength`. */
	| 'serverItemsLength.missing'
	/** An option has no effect without another prop or slot, e.g. `clickRowToExpand` without the `expand` slot. */
	| 'option.missingRequirement'
	/** `locale` is not in `locales`. */
	| 'locale.unavailable'
	/** `theme` is neither a built-in color name nor a CSS color. */
	| 'theme.invalid'

/** A mistake reported by `getConfigurationIssues()`. */
export interface ConfigurationIssue {
	/** Stable identifier; does not change between versions. */
	code: ConfigurationIssueCode
	/** What is wrong and how to fix it, in English. For developers: the wording may change, so check `code` instead. */
	message: string
}

// 組件Props類型
/**
 * Props of `<DataTable>`. `T` is the row type, inferred from `items`.
 *
 * Modes are switched by two props:
 * - selection is enabled when `itemsSelected` is an array (use `v-model:items-selected`); `null` = no checkbox column.
 * - server-side mode is enabled when `serverOptions` is an object (use `v-model:server-options`); `null` = client-side.
 */
export interface DataTableProps<T extends Item = Item> {
	// ── Data ────────────────────────────────────────────────
	/** Rows to display. In server-side mode: only the current page. For tens of thousands of rows use a `shallowRef`. @default [] */
	items: T[]
	/** Column definitions, in display order. @default [] */
	// NoInfer：列型別只由 items 推導。少了它，headers 是較寬的列型別（例如 Header<{ name: string }>[]）時，
	// slot 與事件的列型別也會變成較寬的那個。需要 TypeScript 5.4 以上
	headers: Header<NoInfer<T>>[]
	/**
	 * Top-level field that uniquely identifies a row (e.g. `'id'`), holding a string or a number. Strongly recommended.
	 * Without a value there, `item.key` is used. Rows with neither are selected by comparing their content, are rendered and
	 * expanded by position, and cannot be expanded while `expandedKeys` is bound. @default undefined
	 */
	itemKey?: string

	// ── Pagination ──────────────────────────────────────────
	/**
	 * Page, 1-based (client-side mode). Bind it with `v-model:current-page` to control it; without a binding (the prop plus
	 * its `update:` listener) it is only the initial value. An invalid or missing page is corrected and emitted. @default 1
	 */
	currentPage?: number
	/**
	 * Rows per page. Bind it with `v-model:rows-per-page` to control it; otherwise it is only the initial value. `0`, negative
	 * numbers, fractions and `NaN` count as omitted; `Infinity` shows every row. Server-side mode ignores it: use `serverOptions.rowsPerPage`.
	 * @default 25
	 */
	rowsPerPage?: number
	/** Options of the rows-per-page selector. A missing `rowsPerPage` (or `serverOptions.rowsPerPage`) is added, in order if they are ascending. @default [25, 50, 100] */
	rowsItems?: number[]
	/**
	 * Hide the whole footer (pagination, rows-per-page, info). Client-side mode then shows every row, unless this table has
	 * a `rowsPerPage` of its own (an app-wide default does not count) or `updateRowsPerPage` is called. @default false
	 */
	hideFooter?: boolean
	/** Hide the rows-per-page selector. @default false */
	hideRowsPerPage?: boolean
	/** Hide the "1–25 of 100" text. @default false */
	hidePaginationInfo?: boolean
	/** Show numbered page buttons between the prev / next arrows. @default true */
	buttonsPagination?: boolean

	// ── Text / i18n ─────────────────────────────────────────
	/** Built-in locale for footer and empty-state text. @default 'en' */
	locale?: LocaleName
	/** Override single strings, or pass a complete `DataTableLocale` for an unsupported language. A string left `undefined` uses the text of `locale`, then English. @default undefined */
	localeOverrides?: Partial<DataTableLocale>

	// ── Sorting ─────────────────────────────────────────────
	/**
	 * Sorted field, `''` for none (array when `multiSort`; client-side mode). Bind it with `v-model:sort-by` to control it;
	 * otherwise it is only the initial value. @default ''
	 */
	sortBy?: string | string[]
	/**
	 * Sort direction (client-side mode). When `multiSort`, an array; a single value applies to every column and missing ones
	 * are `'asc'`. Bind it with `v-model:sort-type` to control it; otherwise it is only the initial value. @default 'asc'
	 */
	sortType?: SortType | SortType[]
	/** Allow sorting by several columns; the header shows the sort priority. Set `sortBy` / `sortType` to arrays. @default false */
	multiSort?: boolean
	/**
	 * `false`: after descending, the next click clears the sort, so a column that starts descending is cleared by the first
	 * click. `true`: a sorted column cycles asc ↔ desc and never returns to unsorted. @default false
	 */
	mustSort?: boolean

	// ── Searching / filtering (client-side mode only) ───────
	/** Keyword; rows not matching are hidden. `null` counts as `''`. @default '' */
	searchValue?: string
	/** Field(s) searched by `searchValue`; `''` searches every top-level field. Nested objects need a dot path. @default '' */
	searchField?: string | string[]
	/** `'contains'`: case-insensitive substring. `'regex'`: `searchValue` is a RegExp (invalid patterns show all rows), matched against the searched fields joined with spaces. @default 'contains' */
	searchType?: 'contains' | 'regex'
	/**
	 * Structured filters, all must match. Build them with `createFilter`. Resets to page 1 when the content changes;
	 * custom comparison functions are compared by reference, so define them outside the template. @default null
	 */
	filterOptions?: FilterOption[] | null

	// ── Server-side mode ────────────────────────────────────
	/**
	 * Non-null enables server-side mode (see `ServerOptions`). Use with `v-model:server-options`.
	 * Not emitted on mount; changing rows per page or the sort emits page 1. @default null
	 */
	serverOptions?: ServerOptions | null
	/** Total row count on the server (server-side mode). @default 0 */
	serverItemsLength?: number
	/** Shows a loading overlay. In server-side mode the displayed page number syncs when `loading` goes true → false. @default false */
	loading?: boolean

	// ── Selection ───────────────────────────────────────────
	/**
	 * Selected rows. An array (even `[]`) adds a checkbox column; `null` disables selection. Use `v-model:items-selected`.
	 * Kept on page change, search and reload. The header checkbox adds or removes only the selectable rows in range: those
	 * matching the search and filters (client-side) or the current page (server-side). Rows are the objects from `items`, not
	 * copies: compare them by id (after a reload `items` holds new objects), and editing one edits the table's row. @default null
	 */
	itemsSelected?: T[] | null
	/** Clicking anywhere on a row toggles its selection. Has no effect while `itemsSelected` is `null` or omitted. @default false */
	clickRowToSelect?: boolean
	/** Return `true` for rows whose selection cannot change; one already in `itemsSelected` stays checked. @default () => false */
	// 函式型別必須寫在這裡（不能用泛型別名 BodyRowDisabledFunction<T>）：SFC 編譯器解析不到
	// 帶 T 的別名時執行期型別變成 null，`() => false` 預設值會被當成工廠呼叫而得到 false。
	disabledRows?: (item: T) => boolean

	// ── Row click / expansion ───────────────────────────────
	/** Whether `clickRow` fires on single or double click. A double click counts under the same conditions as a click (since 4.0). @default 'single' */
	clickEventType?: 'single' | 'double'
	/** Clicking a row toggles its expand row (needs the `expand` slot). @default false */
	clickRowToExpand?: boolean
	/** Put the expand button in this existing column instead of a separate leading column (needs the `expand` slot). @default '' */
	expandColumn?: string
	/**
	 * Expanded rows, by the value of their `itemKey` (or `key`) field; `'1'` and `1` match the same row. Bind it with
	 * `v-model:expanded-keys` to control it: rows then never collapse automatically, and rows without a key cannot be
	 * expanded. Without a binding it is only the initial value. Newly expanded keys come last. @default undefined
	 */
	expandedKeys?: (string | number)[]
	/**
	 * Return `false` for rows that cannot be expanded: they have no expand button, and clicking them does not expand them.
	 * Their keys stay in `expandedKeys`. @default undefined (every row)
	 */
	// 函式型別直接寫在這裡，理由同 disabledRows
	rowExpandable?: (item: T) => boolean

	// ── Extra columns ───────────────────────────────────────
	/** Add a leading row-number column. @default false */
	showIndex?: boolean
	/** Header text of the row-number column. @default '#' */
	showIndexSymbol?: string
	/** Width of the row-number column in px. @default 60 */
	indexColumnWidth?: number

	// ── Sticky / fixed ──────────────────────────────────────
	/** Keep the header visible while scrolling vertically (give the table a height). @default false */
	fixedHeader?: boolean
	/** Pin the checkbox column. Only needed when no header is `fixed`: otherwise it is pinned automatically. @default false */
	fixedCheckbox?: boolean

	// ── Appearance ──────────────────────────────────────────
	/**
	 * Primary color: a built-in color name (autocompleted) or any CSS color (`'#6366f1'`, `'oklch(…)'`).
	 * Overrides `--color-vdt-primary` for this table only. @default undefined (uses the CSS variable, indigo)
	 */
	theme?: TailwindColor | (string & {})
	/**
	 * `'light'` or `'dark'` forces the mode, `'auto'` follows the OS. Unset: the mode of the table it is nested in
	 * (any slot), then the app-wide default, then light. Unset and `'auto'` also follow a page-level `.dark` or
	 * `[data-tia-mode]`; inside a table with a forced mode, `'auto'` follows that table. @default undefined
	 */
	mode?: 'light' | 'dark' | 'auto'
	/** Zebra-striped rows. @default true */
	alternating?: boolean
	/** Disable the row hover background. @default false */
	noHover?: boolean
	/** Vertical borders between cells. @default false */
	borderCell?: boolean
	/** Horizontal borders between rows. @default true */
	borderRow?: boolean
	/** Hide the header row. @default false */
	hideHeader?: boolean
	/** `id` attribute of the `<table>` element. @default '' */
	tableNodeId?: string

	// ── Class hooks (for anything else: `class` on `<DataTable>` and the `.vdt-*` classes in CSS) ──
	/**
	 * Class on each `<th>`, or a function of (header, 1-based column number). A `min-width` class returned for the
	 * `checkbox` or `expand` column widens it. @default ''
	 */
	headerItemClassName?: HeaderItemClassNameFunction | string
	/** Class on each body `<tr>`, or a function of (item, 0-based row index). @default '' */
	bodyRowClassName?: ((item: T, rowNumber: number) => string) | string
	/** Class on each expand `<tr>`, or a function of (item, 0-based row index). @default '' */
	bodyExpandRowClassName?: ((item: T, rowNumber: number) => string) | string
	/** Class on each body `<td>`, or a function of (column value, 0-based row index). @default '' */
	bodyItemClassName?: BodyItemClassNameFunction | string

	// ── Horizontal overflow / accessibility ─────────────────
	/**
	 * Accessible name of the scroll container. When set and the table overflows horizontally,
	 * the container gets `tabindex="0"`, `role="region"` and `aria-label` so keyboard users can scroll it. @default undefined
	 */
	scrollRegionLabel?: string
	/** Show a hint bar above the table while it overflows horizontally (text from `locale.horizontalScrollHint` or the `scroll-hint` slot). @default false */
	showScrollHint?: boolean
}

/**
 * App-wide defaults: `app.use(DataTable, { defaults })`. Order: prop on the table > these defaults > built-in default.
 * An omitted or `undefined` prop inherits; an explicit `false` does not. Pass a `reactive` object to change them later
 * (`rowsPerPage` is still read once on mount). `localeOverrides` merges key by key with the table's own, and is ignored
 * by tables whose `locale` differs from the one set here (`'en'` when unset).
 */
export type DataTableDefaults = Pick<
	DataTableProps,
	| 'theme'
	| 'mode'
	| 'alternating'
	| 'noHover'
	| 'borderRow'
	| 'borderCell'
	| 'fixedHeader'
	| 'showScrollHint'
	| 'locale'
	| 'localeOverrides'
	| 'rowsPerPage'
	| 'rowsItems'
>

/** Options of `app.use(DataTable, options)`. */
export interface DataTablePluginOptions {
	/** Defaults for every table in the app. */
	defaults?: DataTableDefaults
}

/**
 * Payload of `clickRow` / `contextmenuRow`: a copy of the row (every other event hands out the row itself) plus
 * `isSelected` (selection enabled) and `indexInCurrentPage` (1-based, `showIndex` enabled).
 */
export type ClickRowArgument<T extends Item = Item> = T & {
	isSelected?: boolean
	indexInCurrentPage?: number
}

/** Pagination state and actions passed to the `body-prepend` / `body-append` slots. */
export interface PaginationInfo {
	isFirstPage: boolean
	isLastPage: boolean
	/** Current page, 1-based. */
	currentPaginationNumber: number
	/** Number of pages; 0 while the total is 0. */
	maxPaginationNumber: number
	/** Go to the next page. Does nothing on the last page or while `loading`. */
	nextPage: () => void
	/** Go to the previous page. Does nothing on the first page or while `loading`. */
	prevPage: () => void
	/** Go to a 1-based page. Does nothing while `loading`. */
	updatePage: (page: number) => void
}
