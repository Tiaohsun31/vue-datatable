// types/public.ts - 主要供外部使用的類型定義
import type { ClickEventType } from './internal'

// 色名 union 的單一事實來源在 tailwind4-color.ts（由 tailwindBaseColors 的鍵衍生），此處再匯出。
export type { TailwindColor } from '../utils/tailwind4-color'
import type { TailwindColor } from '../utils/tailwind4-color'

export type TextDirection = 'center' | 'left' | 'right'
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
	/** Accessible name of the expand button (its state is announced separately through `aria-expanded`). */
	expandRowLabel?: string
	/** Accessible name of the select-all checkbox in the header. */
	selectAllLabel?: string
	/** Accessible name of a row checkbox. The content of the row's first displayed data column (columns pinned left come first; `expandColumn` is skipped) is added after it, e.g. `"Select row Alice"`. */
	selectRowLabel?: string
}

/** Column definition. */
export interface Header {
	/** Text shown in the header cell. */
	text: string
	/** Field of the item rendered in this column. Supports dot paths for nested values (`'address.city'`). Also names the cell slot `item-{value}` and the header slot `header-{value}`. */
	value: string
	/** Clicking the header cycles the sort: none → asc → desc → (asc if `mustSort`, otherwise none). @default false */
	sortable?: boolean
	/** Pin the column to a side while scrolling horizontally; `true` = `'left'`. Give fixed columns a `width`. @default false */
	fixed?: boolean | 'left' | 'right'
	/**
	 * Side of a column with `fixed: true`. Has no effect without `fixed`, and is ignored when `fixed` is a side.
	 * @deprecated Still works. Use `fixed: 'left'` or `fixed: 'right'` instead.
	 */
	fixedPosition?: 'left' | 'right'
	/** Column width in px. */
	width?: number
	/** Managed by the table; do not set. */
	sortType?: SortType | 'none'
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
 * Nothing is emitted on mount (make the first request yourself). Changing rows per page emits page 1;
 * sorting keeps the current page. A `rowsPerPage` missing from `rowsItems` is added to the selector.
 */
export interface ServerOptions {
	/** 1-based page number. */
	page: number
	rowsPerPage: number
	/** Sorted field (array when `multiSort`). */
	sortBy?: string | string[]
	sortType?: SortType | SortType[]
}

// 過濾器選項
export type FilterComparison = '=' | '!=' | '>' | '>=' | '<' | '<=' | 'between' | 'in'

// 數字過濾
export interface NumberFilterOption {
	field: string
	comparison: '>' | '>=' | '<' | '<=' | 'between'
	criteria: number | [number, number]
}

// 字符串過濾
export interface StringFilterOption {
	field: string
	comparison: '=' | '!='
	criteria: string
}

// 數組過濾選項
export interface ArrayFilterOption {
	field: string
	comparison: 'in'
	criteria: (string | number)[]
}

// 自定義過濾選項
export interface CustomFilterOption {
	field: string
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 公開 API：自訂比較函式的值型別由使用者決定
	comparison: (value: any, criteria: any) => boolean
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 同上
	criteria: any
}

// 簡化的過濾選項 - 為了向後兼容和易用性
export interface SimpleFilterOption {
	field: string
	comparison: string
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 公開 API：保留寬鬆型別（見 ROADMAP「收緊 SimpleFilterOption」）
	criteria: any
}

// 聯合類型 - 允許所有可能的過濾選項類型
export type FilterOption = NumberFilterOption | StringFilterOption | ArrayFilterOption | CustomFilterOption | SimpleFilterOption

// 樣式回調函數類型
/** `columnNumber` is 1-based. */
export type HeaderItemClassNameFunction = (header: Header, columnNumber: number) => string
/** `rowNumber` is the 0-based row index on the current page. */
export type BodyRowClassNameFunction<T extends Item = Item> = (item: T, rowNumber: number) => string
/** `rowNumber` is the 0-based row index on the current page. */
export type BodyItemClassNameFunction = (column: string, rowNumber: number) => string
/** Return `true` to make the row unselectable (checkbox disabled, `clickRowToSelect` ignored). */
export type BodyRowDisabledFunction<T extends Item = Item> = (item: T, rowNumber?: number) => boolean

// 組件實例類型
/** Members exposed on the component instance (`const table = ref<DataTableInstance>()`). */
export interface DataTableInstance {
	/** @deprecated Never available at runtime; reading it returns `undefined`. Will be removed in v4. */
	props: DataTableProps

	/** 1-based index of the first row on the current page. */
	currentPageFirstIndex: number
	/** 1-based index of the last row on the current page. */
	currentPageLastIndex: number
	/** Row count after search / filter (client-side) or `serverItemsLength` (server-side). */
	clientItemsLength: number

	maxPaginationNumber: number
	/** Current page, 1-based. */
	currentPaginationNumber: number
	isLastPage: boolean
	isFirstPage: boolean

	nextPage: () => void
	prevPage: () => void
	/** Go to a 1-based page. */
	updatePage: (page: number) => void

	rowsPerPageOptions: number[]
	rowsPerPageActiveOption: number
	updateRowsPerPageActiveOption: (option: number) => void

	/** Whether the table is wider than its container (read-only). */
	readonly hasHorizontalOverflow: boolean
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
	/** Rows to display. In server-side mode: only the current page. @default [] */
	items: T[]
	/** Column definitions, in display order. @default [] */
	headers: Header[]
	/**
	 * Field that uniquely identifies a row (e.g. `'id'`). Used for selection, expansion and
	 * row rendering. Strongly recommended. Falls back to `item.key`, then to comparing row content.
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
	 * numbers and `NaN` count as omitted; `Infinity` shows every row. Server-side mode ignores it: use `serverOptions.rowsPerPage`.
	 * @default 25
	 */
	rowsPerPage?: number
	/** Options of the rows-per-page selector. A missing `rowsPerPage` (or `serverOptions.rowsPerPage`) is added. @default [25, 50, 100] */
	rowsItems?: number[]
	/** Hide the whole footer (pagination, rows-per-page, info). @default false */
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
	/** Override single strings, or pass a complete `DataTableLocale` for an unsupported language. */
	localeOverrides?: Partial<DataTableLocale>
	/** Overrides the locale's `rowsPerPageMessage` (kept for backward compatibility). */
	rowsPerPageMessage?: string
	/** Overrides the locale's `rowsOfPageSeparatorMessage` (kept for backward compatibility). */
	rowsOfPageSeparatorMessage?: string
	/** Overrides the locale's `emptyMessage` (kept for backward compatibility). */
	emptyMessage?: string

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
	/** When `true`, a sorted column cycles asc ↔ desc and can never return to unsorted. @default true */
	mustSort?: boolean

	// ── Searching / filtering (client-side mode only) ───────
	/** Keyword; rows not matching are hidden. @default '' */
	searchValue?: string
	/** Field(s) searched by `searchValue`; `''` searches every field. @default '' */
	searchField?: string | string[]
	/** `'contains'`: case-insensitive substring. `'regex'`: `searchValue` is a RegExp (invalid patterns show all rows). @default 'contains' */
	searchType?: 'contains' | 'regex'
	/**
	 * Structured filters, all must match. Build them with `createFilter`. Resets to page 1 when the content changes;
	 * custom comparison functions are compared by reference, so define them outside the template. @default null
	 */
	filterOptions?: FilterOption[] | null

	// ── Server-side mode ────────────────────────────────────
	/**
	 * Non-null enables server-side mode (see `ServerOptions`). Use with `v-model:server-options`.
	 * Not emitted on mount; rows-per-page changes emit page 1; sorting keeps the page. @default null
	 */
	serverOptions?: ServerOptions | null
	/** Total row count on the server (server-side mode). @default 0 */
	serverItemsLength?: number
	/** Shows a loading overlay. In server-side mode the displayed page number syncs when `loading` goes true → false. @default false */
	loading?: boolean

	// ── Selection ───────────────────────────────────────────
	/**
	 * Selected rows. An array (even `[]`) adds a checkbox column; `null` disables selection. Use `v-model:items-selected`.
	 * Kept on page change, search and reload. Header select-all replaces the whole selection with every selectable row
	 * matching the search and filters (client-side) or with the current page (server-side); unchecking it clears everything. @default null
	 */
	itemsSelected?: T[] | null
	/** Clicking anywhere on a row toggles its selection. @default false */
	clickRowToSelect?: boolean
	/** Return `true` for rows that cannot be selected. @default () => false */
	// 函式型別必須寫在這裡（不能用泛型別名 BodyRowDisabledFunction<T>）：SFC 編譯器解析不到
	// 帶 T 的別名時執行期型別變成 null，`() => false` 預設值會被當成工廠呼叫而得到 false。
	disabledRows?: (item: T, rowNumber?: number) => boolean

	// ── Row click / expansion ───────────────────────────────
	/** Whether `clickRow` fires on single or double click. @default 'single' */
	clickEventType?: ClickEventType
	/** Clicking a row toggles its expand row (needs the `expand` slot). @default false */
	clickRowToExpand?: boolean
	/** Put the expand button in this existing column instead of a separate leading column. @default '' */
	expandColumn?: string
	/**
	 * Animate the expand row (skipped when the OS asks for reduced motion). Defaults to on when the `expand` slot is used.
	 * While on, collapsed content is rendered but hidden and not focusable; `false` renders it only while expanded.
	 */
	expandTransition?: boolean
	/** @deprecated Has no effect; `contextmenuRow` is always emitted. Call `event.preventDefault()` in your handler instead. */
	preventContextMenuRow?: boolean

	// ── Extra columns ───────────────────────────────────────
	/** Add a leading row-number column. @default false */
	showIndex?: boolean
	/** Header text of the row-number column. @default '#' */
	showIndexSymbol?: string
	/** Width of the row-number column in px. @default 60 */
	indexColumnWidth?: number
	/** Width of the checkbox column in px (`null` = 36). @default null */
	checkboxColumnWidth?: number | null
	/** Width of the expand-button column in px. @default 36 */
	expandColumnWidth?: number

	// ── Sticky / fixed ──────────────────────────────────────
	/** Keep the header visible while scrolling vertically (give the table a height). @default false */
	fixedHeader?: boolean
	/** Pin the checkbox column. Only needed when no header is `fixed`: otherwise it is pinned automatically. @default false */
	fixedCheckbox?: boolean
	/** Pin the row-number column (automatic when any header is `fixed`). @default false */
	fixedIndex?: boolean
	/** Pin the expand-button column (automatic when any header is `fixed`). @default false */
	fixedExpand?: boolean

	// ── Appearance ──────────────────────────────────────────
	/**
	 * Primary color: a built-in color name (autocompleted) or any CSS color (`'#6366f1'`, `'oklch(…)'`).
	 * Overrides `--color-vdt-primary` for this table only. @default undefined (uses the CSS variable, indigo)
	 */
	theme?: TailwindColor | (string & {})
	/**
	 * Force light or dark. `'auto'` follows a page-level `.dark` class, `[data-tia-mode]` or the OS
	 * `prefers-color-scheme`; unset currently does the same. Set `'light'` if your app has no dark theme.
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

	// ── Class hooks (prefer overriding the `.vdt-*` classes in CSS) ──
	/** Class on the root `.vdt-table-wrapper`. @default '' */
	wrapperClassName?: string
	/** Class on the scroll container `.vdt-table-container`. @default '' */
	containerClassName?: string
	/** Class on `<table>`. @default '' */
	tableClassName?: string
	/** Class on `<thead>`. @default '' */
	headerClassName?: string
	/** Class on `<tbody>`. @default '' */
	bodyClassName?: string
	/** Class on each `<th>`, or a function of (header, 1-based column number). @default '' */
	headerItemClassName?: HeaderItemClassNameFunction | string
	/** Class on each body `<tr>`, or a function of (item, 0-based row index). @default '' */
	bodyRowClassName?: ((item: T, rowNumber: number) => string) | string
	/** Class on each expand `<tr>`, or a function of (item, 0-based row index). @default '' */
	bodyExpandRowClassName?: ((item: T, rowNumber: number) => string) | string
	/** Class on each body `<td>`, or a function of (column value, 0-based row index). @default '' */
	bodyItemClassName?: BodyItemClassNameFunction | string
	/** Class on the footer. @default '' */
	footerClassName?: string
	/** Class on the mobile footer layout. @default '' */
	mobileFooterClasses?: string
	/** Class on the desktop footer layout. @default '' */
	desktopFooterClasses?: string

	// ── Horizontal overflow / accessibility ─────────────────
	/**
	 * Accessible name of the scroll container. When set and the table overflows horizontally,
	 * the container gets `tabindex="0"`, `role="region"` and `aria-label` so keyboard users can scroll it.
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
	defaults?: DataTableDefaults
}

/**
 * Payload of `clickRow` / `contextmenuRow`: a copy of the row plus
 * `isSelected` (selection enabled) and `indexInCurrentPage` (1-based, `showIndex` enabled).
 */
export type ClickRowArgument<T extends Item = Item> = T & {
	isSelected?: boolean
	indexInCurrentPage?: number
}

/** Payload of `updateSort` (client-side mode). `sortType: null` = sort cleared. */
export type UpdateSortArgument = {
	sortType: SortType | null
	sortBy: string
}

/** Pagination state and actions passed to the `body-prepend` / `body-append` slots. */
export interface PaginationInfo {
	isFirstPage: boolean
	isLastPage: boolean
	/** Current page, 1-based. */
	currentPaginationNumber: number
	maxPaginationNumber: number
	nextPage: () => void
	prevPage: () => void
	/** Go to a 1-based page. */
	updatePage: (page: number) => void
}
