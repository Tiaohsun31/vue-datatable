// slots.ts
import { type Header, type Item, type PaginationInfo } from './public';

/** Slots of `<DataTable>`. `T` is the row type, inferred from `items`. */
export interface DataTableSlots<T extends Item = Item> {
    // ── Whole table ─────────────────────────────────────────
    /** Replace the whole `<thead>`. */
    'customize-headers': void;
    /** Content of the loading overlay (shown while `loading`). */
    'loading': void;
    /** Content shown when there are no rows. */
    'empty-message': void;
    /** Content of the horizontal-overflow hint bar (`showScrollHint`). */
    'scroll-hint': {
        hasHorizontalOverflow: boolean;
    };

    // ── Header cells ────────────────────────────────────────
    /** Every header cell's content (the sort icon is still rendered after it). */
    'header': { header: Header; index: number; sortable: boolean };
    /** One column's header cell, e.g. `#header-name`. */
    [key: `header-${string}`]: { header: Header; index: number; sortable: boolean };

    // ── Body ────────────────────────────────────────────────
    /** Replace the whole `<tbody>` (render your own `<tbody>`); `items` are the current page rows. */
    'body': { items: T[]; [index: number]: T };
    /** Rows inserted before the data rows (must render `<tr>`). */
    'body-prepend': {
        items: T[];
        pagination: PaginationInfo;
        headers: Header[];
    };
    /** Rows inserted after the data rows (must render `<tr>`). */
    'body-append': {
        items: T[];
        pagination: PaginationInfo;
        headers: Header[];
    };

    // ── Cells ───────────────────────────────────────────────
    /** Every body cell's content. */
    'item': { column: string; item: T };
    /** One column's cell content; slot props are the row itself, e.g. `<template #item-name="row">`. */
    [key: `item-${string}`]: T;

    // ── Selection ───────────────────────────────────────────
    /** Replace the row checkbox. */
    'selection-checkbox': {
        item: T;
        index: number;
        /** Whether this row is currently selected. */
        isSelected: boolean;
        isDisabled: boolean;
        toggleSelectItem: () => void;
    };

    // ── Expansion ───────────────────────────────────────────
    /** Content of a row's expand area; slot props are the row itself. Using this slot adds the expand-button column. */
    'expand': T;
    /** Replace the expand button. */
    'expand-button': {
        item: T;
        expanded: boolean;
        toggle: () => void;
    };

    // ── Footer ──────────────────────────────────────────────
    /** Replace the pagination controls (desktop footer). */
    'pagination': FooterPaginationSlotProps & { rawProps: FooterSlotProps };
    /** Replace the "1–25 of 100" text (desktop footer). */
    'pagination-info': FooterPaginationInfoSlotProps & { rawProps: FooterSlotProps };
    /** Replace the rows-per-page selector (desktop footer). */
    'rows-per-page': FooterRowsPerPageSlotProps & { rawProps: FooterSlotProps };
    /** Replace the mobile footer layout (shown below 640px). */
    'footer-mobile': FooterSlotProps;
    /** Replace the desktop footer layout. */
    'footer-desktop': FooterSlotProps;
    /** Replace the whole footer (both layouts). */
    'footer-content': FooterContentSlotProps<T>;
}

export interface FooterPaginationSlotProps {
    isFirstPage: boolean;
    isLastPage: boolean;
    /** Current page, 1-based. */
    currentPaginationNumber: number;
    maxPaginationNumber: number;
    buttonsPagination: boolean;
    nextPage: () => void;
    prevPage: () => void;
    /** Go to a 1-based page. */
    updatePage: (page: number) => void;
}

export interface FooterPaginationInfoSlotProps {
    /** 1-based index of the first row on the page. */
    firstIndex: number;
    /** 1-based index of the last row on the page. */
    lastIndex: number;
    /** Total row count. */
    total: number;
    /** Locale separator, e.g. `'of'`. */
    separator: string;
    /** Same as `firstIndex`. */
    currentPageFirstIndex: number;
    /** Same as `lastIndex`. */
    currentPageLastIndex: number;
    /** Same as `total`. */
    totalItemsLength: number;
    /** Same as `separator`. */
    rowsOfPageSeparatorMessage: string;
}

export interface FooterRowsPerPageSlotProps {
    current: number;
    options: number[];
    message: string;
    update: (value: number) => void;
}

/** Props of `footer-mobile` / `footer-desktop`, also passed as `rawProps` to the footer part slots. */
export interface FooterSlotProps {
    hideRowsPerPage?: boolean;
    hidePaginationInfo?: boolean;
    buttonsPagination?: boolean;
    rowsItems: number[];
    rowsPerPageMessage: string;
    rowsOfPageSeparatorMessage: string;
    currentPageFirstIndex: number;
    currentPageLastIndex: number;
    totalItemsLength: number;
    currentPaginationNumber: number;
    maxPaginationNumber: number;
    isFirstPage: boolean;
    isLastPage: boolean;
    paginationInfo: FooterPaginationInfoSlotProps;
    pagination: FooterPaginationSlotProps;
    rowsPerPage: FooterRowsPerPageSlotProps;
    updateRowsPerPage: (value: number) => void;
    nextPage: () => void;
    prevPage: () => void;
    updatePage: (page: number) => void;
}

/** Props of `footer-content`. */
export interface FooterContentSlotProps<T extends Item = Item> {
    currentPaginationNumber: number;
    maxPaginationNumber: number;
    isFirstPage: boolean;
    isLastPage: boolean;
    currentPageFirstIndex: number;
    currentPageLastIndex: number;
    totalItemsLength: number;
    rowsPerPage: number;
    rowsItems: number[];
    rowsPerPageMessage: string;
    rowsOfPageSeparatorMessage: string;
    hideRowsPerPage?: boolean;
    hidePaginationInfo?: boolean;
    buttonsPagination?: boolean;
    nextPage: () => void;
    prevPage: () => void;
    updatePage: (page: number) => void;
    updateRowsPerPage: (value: number) => void;
    /** Rows on the current page. */
    items: T[];
    headers: Header[];
    selectedItems: T[];
    multipleSelectStatus: 'allSelected' | 'noneSelected' | 'partSelected';
    theme?: string;
}

/**
 * `DataTableSlots` as slot functions, as `defineSlots` expects. `DataTableSlots` maps slot
 * name → slot props (kept for annotating your own code); this is what types the slots in templates.
 */
export type DataTableSlotFunctions<T extends Item = Item> = {
    [K in keyof DataTableSlots<T>]: [DataTableSlots<T>[K]] extends [void]
        ? () => unknown
        : (props: DataTableSlots<T>[K]) => unknown
};
