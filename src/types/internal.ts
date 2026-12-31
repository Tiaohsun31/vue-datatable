// 只供內部使用的型別，不對外匯出。
// 必須是 .ts（不能是 .d.ts）：tsc 不會輸出 .d.ts 輸入檔，dist 裡引用它的型別檔會找不到。
import type { SortType, Header } from './public'

/** 一欄的渲染資訊。header 是使用端原本的物件；勾選、序號、展開鈕欄由元件建立，以 kind 分辨 */
export interface RenderColumn {
	/** 不重複的識別。Header.value 可能重複，也可能和勾選、序號、展開鈕欄同名 */
	key: string
	header: Header
	/** header.value；使用端漏寫時是空字串 */
	field: string
	kind: 'data' | 'checkbox' | 'index' | 'expand'
	sortType: SortType | 'none'
	/** 多欄排序的順位，從 1 起算；0 表示沒有排序 */
	sortOrder: number
	/** 展開鈕放在這一欄：獨立的展開鈕欄，或 expandColumn 指定的欄位（有 expand slot 時） */
	hasExpandButton: boolean
}

/** 目前排序的一欄，在陣列中的位置就是優先序 */
export interface SortedColumn {
	column: string
	type: SortType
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

// 多選狀態
export type MultipleSelectStatus = 'allSelected' | 'noneSelected' | 'partSelected'
