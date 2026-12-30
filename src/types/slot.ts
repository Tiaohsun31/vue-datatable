import { type Header, type Item, type PaginationInfo, type SortType } from './public'

/** Slots of `<DataTable>`. `T` is the row type, inferred from `items`. */
export interface DataTableSlots<T extends Item = Item> {
	// ── Whole table ─────────────────────────────────────────
	/** Replace the whole `<thead>`. */
	'customize-headers': void
	/** Content of the loading overlay (shown while `loading`). */
	loading: void
	/** Content shown when there are no rows. */
	'empty-message': void
	/** Content of the horizontal-overflow hint bar (`showScrollHint`). */
	'scroll-hint': {
		hasHorizontalOverflow: boolean
	}

	// ── Header cells ────────────────────────────────────────
	/** Every header cell's content (the sort icon is still rendered after it). `sortType` is `'none'` when the column is not sorted or not sortable. */
	header: { header: Header; index: number; sortable: boolean; sortType: SortType | 'none' }
	/** One column's header cell, e.g. `#header-name`. */
	[key: `header-${string}`]: { header: Header; index: number; sortable: boolean; sortType: SortType | 'none' }

	// ── Body ────────────────────────────────────────────────
	/** Replace the whole `<tbody>` (render your own `<tbody>`); `items` are the current page rows. */
	body: { items: T[] }
	/** Rows inserted before the data rows (must render `<tr>`). */
	'body-prepend': {
		items: T[]
		pagination: PaginationInfo
		headers: Header[]
	}
	/** Rows inserted after the data rows (must render `<tr>`). */
	'body-append': {
		items: T[]
		pagination: PaginationInfo
		headers: Header[]
	}

	// ── Cells ───────────────────────────────────────────────
	/** Every body cell's content. In the row-number column `item` is a copy with `index`, the row number. */
	item: { column: string; item: T }
	/** One column's cell content; slot props are the row itself (the object from `items`), e.g. `<template #item-name="row">`. */
	[key: `item-${string}`]: T
	/** The row-number column (`showIndex`): a copy of the row plus `index`, the 1-based row number across pages. */
	'item-index': T & { index: number }

	// ── Selection ───────────────────────────────────────────
	/** Replace the row checkbox. */
	'selection-checkbox': {
		item: T
		index: number
		/** Whether this row is currently selected. */
		isSelected: boolean
		isDisabled: boolean
		toggleSelectItem: () => void
	}

	// ── Expansion ───────────────────────────────────────────
	/**
	 * Content of a row's expand area; slot props are the row itself. Using this slot adds the expand-button column.
	 * Rendered when the row is first expanded and kept when the user collapses it; removed when rows collapse automatically.
	 */
	expand: T
	/** Replace the expand button. Not rendered for rows that cannot be expanded (`rowExpandable`). */
	'expand-button': {
		item: T
		expanded: boolean
		/** Expand or collapse the row. Passing the event is optional; a click on your button does not fire `clickRow`. */
		toggle: (event?: Event) => void
	}

	// ── Footer ──────────────────────────────────────────────
	/** Replace the pagination controls (desktop footer). */
	pagination: FooterSlotProps<T>
	/** Replace the "1–25 of 100" text (desktop footer). */
	'pagination-info': FooterSlotProps<T>
	/** Replace the rows-per-page selector (desktop footer). */
	'rows-per-page': FooterSlotProps<T>
	/** Replace the mobile footer layout (shown below 640px). */
	'footer-mobile': FooterSlotProps<T>
	/** Replace the desktop footer layout. */
	'footer-desktop': FooterSlotProps<T>
	/** Replace the whole footer (both layouts). */
	'footer-content': FooterSlotProps<T>
}

/** Props of every footer slot. `T` is the row type. */
export interface FooterSlotProps<T extends Item = Item> {
	/** Current page, 1-based. */
	currentPaginationNumber: number
	maxPaginationNumber: number
	isFirstPage: boolean
	isLastPage: boolean
	/** 1-based index of the first row on the page; 0 without rows when the total is 0 or, server-side, the page is beyond the last one. */
	currentPageFirstIndex: number
	/** 1-based index of the last row on the page; 0 when the total is 0 or, server-side, the page is beyond the last one and has no rows. */
	currentPageLastIndex: number
	/** Row count after search / filter (client-side) or `serverItemsLength` (server-side). */
	totalItemsLength: number
	/** Current rows per page; `Infinity` when every row is shown. */
	rowsPerPage: number
	/** Options of the rows-per-page selector. */
	rowsItems: number[]
	/** Text of the current locale, like `rowsOfPageSeparatorMessage`. */
	rowsPerPageMessage: string
	rowsOfPageSeparatorMessage: string
	/** The props of the same name. */
	hideRowsPerPage: boolean
	hidePaginationInfo: boolean
	buttonsPagination: boolean
	nextPage: () => void
	prevPage: () => void
	/** Go to a 1-based page. */
	updatePage: (page: number) => void
	updateRowsPerPage: (value: number) => void
	/** Rows on the current page. */
	items: T[]
	headers: Header[]
	selectedItems: T[]
	multipleSelectStatus: 'allSelected' | 'noneSelected' | 'partSelected'
	/** The `theme` prop or the app-wide default; `undefined` when neither is set. */
	theme?: string
}

/**
 * `DataTableSlots` as slot functions, as `defineSlots` expects. `DataTableSlots` maps slot
 * name → slot props (kept for annotating your own code); this is what types the slots in templates.
 */
export type DataTableSlotFunctions<T extends Item = Item> = {
	[K in keyof DataTableSlots<T>]: [DataTableSlots<T>[K]] extends [void] ? () => unknown : (props: DataTableSlots<T>[K]) => unknown
}
