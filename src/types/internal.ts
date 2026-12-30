// 內部型別；其中 DataTableEmits、ServerOptionsComputed 經 src/index.ts 對外匯出。
// 必須是 .ts（不能是 .d.ts）：tsc 不會輸出 .d.ts 輸入檔，dist/types/public.d.ts 會找不到它。
import type { SortType, Header, Item, ServerOptions, ClickRowArgument } from './public'

// 服務端選項計算結果：由 ServerOptions 衍生（page/rowsPerPage 必填，sort* 必填但可為 null）
export type ServerOptionsComputed = Omit<ServerOptions, 'sortBy' | 'sortType'> & {
	sortBy: string | string[] | null
	sortType: SortType | SortType[] | null
}

/** 一欄的渲染資訊。header 是使用端原本的物件；勾選、序號、展開鈕欄由元件建立，以 kind 分辨 */
export interface RenderColumn {
	header: Header
	kind: 'data' | 'checkbox' | 'index' | 'expand'
	sortType: SortType | 'none'
}

// 客戶端排序選項
export type ClientSortOptions = {
	sortBy: string | string[]
	sortDesc: boolean | boolean[]
}

/** 分頁區的無障礙標籤 */
export interface PaginationLabels {
	navigation: string
	previous: string
	next: string
}

// 點擊事件類型
export type ClickEventType = 'single' | 'double'

// 多選狀態
export type MultipleSelectStatus = 'allSelected' | 'noneSelected' | 'partSelected'

// 事件 payload 映射（供 defineEmits 與內部 emit 函式型別共用）
/** Events of `<DataTable>`. `T` is the row type, inferred from `items`. */
export type DataTableEmits<T extends Item = Item> = {
	/** A row was clicked (or double-clicked when `clickEventType="double"`). */
	clickRow: [item: ClickRowArgument<T>, event: MouseEvent]
	/** A row was right-clicked. Call `event.preventDefault()` to suppress the browser menu. */
	contextmenuRow: [item: ClickRowArgument<T>, event: MouseEvent]
	/** A row was selected. `item` is the object from `items`. */
	selectRow: [item: T]
	/** A row was deselected. `item` is the object from `items`. */
	deselectRow: [item: T]
	/** A row was expanded; `index` is the 0-based index across all pages. */
	expandRow: [index: number, item: T]
	/** Client-side mode: the page changed or an invalid page was corrected (`v-model:current-page`). */
	'update:currentPage': [page: number]
	/** Client-side mode: the user picked another number of rows per page (`v-model:rows-per-page`). */
	'update:rowsPerPage': [rowsPerPage: number]
	/** Client-side mode: the sorted field changed (`v-model:sort-by`). `''` = sort cleared; always an array when `multiSort`. */
	'update:sortBy': [sortBy: string | string[]]
	/** Client-side mode: the sort direction changed (`v-model:sort-type`). Always an array when `multiSort`. */
	'update:sortType': [sortType: SortType | SortType[]]
	/** Selection changed (`v-model:items-selected`). */
	'update:itemsSelected': [items: T[]]
	/** Server-side mode: page, rows per page (→ page 1) or sort (page kept) changed; fetch new data. Not emitted on mount. */
	'update:serverOptions': [options: ServerOptionsComputed | null]
	/**
	 * The rows of the current page or their order changed, or a reactive row was edited in place. Not emitted for a new array
	 * holding the same row objects, nor on selection.
	 */
	updatePageItems: [items: T[]]
	/** Client-side mode: like `updatePageItems`, for the rows of all pages after search / filter / sort. */
	updateTotalItems: [items: T[]]
	/** 容器水平溢出狀態改變時觸發（唯讀狀態，請用 @update:has-horizontal-overflow 監聽） */
	'update:hasHorizontalOverflow': [value: boolean]
}

// 事件名稱（由 payload 映射衍生，避免漂移）
export type EmitsEventName = keyof DataTableEmits

// composable 接收的 emit 函式型別
export type DataTableEmitFn = <K extends keyof DataTableEmits>(event: K, ...args: DataTableEmits[K]) => void
