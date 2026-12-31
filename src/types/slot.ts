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
	/**
	 * Content of every header cell without a column-specific slot, including the row-number and expand columns but not the
	 * checkbox column. The sort icon is still rendered after it. `index` is the 0-based position among all displayed columns,
	 * built-in ones included. `sortType` is `'none'` when the column is not sorted or not sortable.
	 */
	header: { header: Header; index: number; sortable: boolean; sortType: SortType | 'none' }
	/** One column's header cell, e.g. `#header-name`. Same props as `header`. */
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
	/** Content of every body cell without a column-specific slot; not the checkbox and expand-button cells. In the row-number column `item` is a copy with `index`, the row number. */
	item: { column: string; item: T }
	/** One column's cell content; slot props are the row itself (the object from `items`), e.g. `<template #item-name="row">`. */
	[key: `item-${string}`]: T
	/** The row-number column (`showIndex`): a copy of the row plus `index`, the 1-based row number across pages. */
	'item-index': T & { index: number }

	// ── Selection ───────────────────────────────────────────
	/** Replace the row checkbox. */
	'selection-checkbox': {
		item: T
		/** 0-based row index on the current page. */
		index: number
		/** Whether this row is currently selected. */
		isSelected: boolean
		/** Whether `disabledRows` locks this row. */
		isDisabled: boolean
		/** Select or deselect the row. Does nothing when `isDisabled`. */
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
	/** Replace the mobile footer layout (shown when the screen is below 640px or the table below 560px). */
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
	/** Number of pages; 0 while the total is 0. */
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
	/** Text of the current locale, e.g. `'rows per page:'`. */
	rowsPerPageMessage: string
	/** Text of the current locale, e.g. the `of` in `"1–5 of 12"`. */
	rowsOfPageSeparatorMessage: string
	/** The `hideRowsPerPage` prop. */
	hideRowsPerPage: boolean
	/** The `hidePaginationInfo` prop. */
	hidePaginationInfo: boolean
	/** The `buttonsPagination` prop. */
	buttonsPagination: boolean
	/** Go to the next page. Does nothing on the last page or while `loading`. */
	nextPage: () => void
	/** Go to the previous page. Does nothing on the first page or while `loading`. */
	prevPage: () => void
	/** Go to a 1-based page. Does nothing while `loading`. */
	updatePage: (page: number) => void
	/** Change the rows per page and go to page 1. Values that are not above 0 are ignored. */
	updateRowsPerPage: (value: number) => void
	/** Rows on the current page. */
	items: T[]
	/** Displayed columns, built-in ones (checkbox, row number, expand) included. */
	headers: Header[]
	/** The `itemsSelected` prop, `[]` when selection is off. */
	selectedItems: T[]
	/** State of the header checkbox: whether all, some or none of the selectable rows in range are selected. */
	multipleSelectStatus: 'allSelected' | 'noneSelected' | 'partSelected'
	/** The `theme` prop or the app-wide default; `undefined` when neither is set. */
	theme?: string | undefined
}

/**
 * `DataTableSlots` as slot functions, as `defineSlots` expects. `DataTableSlots` maps slot
 * name → slot props (kept for annotating your own code); this is what types the slots in templates.
 */
export type DataTableSlotFunctions<T extends Item = Item> = {
	[K in keyof DataTableSlots<T>]: [DataTableSlots<T>[K]] extends [void] ? () => unknown : (props: DataTableSlots<T>[K]) => unknown
}
