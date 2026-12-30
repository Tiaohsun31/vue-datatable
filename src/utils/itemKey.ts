import type { Item } from '../types/public'

/** 依內容組成的 key。不快取：使用端可能就地修改列，快取會停在舊內容 */
function contentKey(item: Item): string {
	return Object.keys(item)
		.sort()
		.map((k) => `${k}:${String(item[k])}`)
		.join('|')
}

/**
 * 取得項目的穩定識別 key，用於選取與比對。
 * 優先序：指定的 itemKey 欄位 → item.key → 內容比對（退而求其次）。
 */
export function getItemKey(item: Item, itemKey?: string): string {
	if (itemKey && item[itemKey] != null) return String(item[itemKey])
	if (item.key != null) return String(item.key)
	return contentKey(item)
}

/**
 * 表身 v-for 用的 vnode key，也用來記錄展開中的列。
 * 有明確識別（itemKey 欄位或 item.key，含 0）時用它，讓排序／篩選後列元件跟著資料移動；
 * 否則退回列索引。不用內容 key：內容相同的兩列會產生重複的 vnode key，也會一起展開。
 */
export function getRowRenderKey(item: Item, index: number, itemKey?: string): string | number {
	if (itemKey && item[itemKey] != null) return String(item[itemKey])
	if (item.key != null) return String(item.key)
	return index
}
