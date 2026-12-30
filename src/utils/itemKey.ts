import type { Item } from '../types/public'

/** 依內容組成的 key。不快取：使用端可能就地修改列，快取會停在舊內容 */
function contentKey(item: Item): string {
	return Object.keys(item)
		.sort()
		.map((k) => `${k}:${String(item[k])}`)
		.join('|')
}

/** 明確的識別：itemKey 欄位 → item.key（含 0），保持原值；都沒有時是 undefined */
export function getExplicitKey(item: Item, itemKey?: string): unknown {
	return (itemKey ? item[itemKey] : undefined) ?? item.key ?? undefined
}

/**
 * 取得項目的穩定識別 key，用於選取與比對。
 * 優先序：指定的 itemKey 欄位 → item.key → 內容比對（退而求其次）。
 */
export function getItemKey(item: Item, itemKey?: string): string {
	const key = getExplicitKey(item, itemKey)
	return key === undefined ? contentKey(item) : String(key)
}

/**
 * 表身 v-for 用的 vnode key。
 * 有明確識別時用它，讓排序／篩選後列元件跟著資料移動；
 * 否則退回列索引。不用內容 key：內容相同的兩列會產生重複的 vnode key。
 */
export function getRowRenderKey(item: Item, index: number, itemKey?: string): string | number {
	const key = getExplicitKey(item, itemKey)
	return key === undefined ? index : String(key)
}
