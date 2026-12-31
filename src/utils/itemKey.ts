import type { Item } from '../types/public'
import { toText } from './toText'

/**
 * 依內容組成的 key。不快取：使用端可能就地修改列，快取會停在舊內容。
 * 每段文字前面加上長度，欄位的內容含有分隔符號時才不會混淆；開頭的 \0 用來與明確的識別區分
 */
function contentKey(item: Item): string {
	const parts = Object.keys(item)
		.sort()
		.flatMap((name) => [name, toText(item[name], '[object Object]')])
	return `\0${parts.map((part) => `${part.length}:${part}`).join('')}`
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
 * 表身 v-for 用的 vnode key，順序與傳入的列相同。
 * 有明確識別時用它，讓排序／篩選後列元件跟著資料移動；否則用列索引。
 * 不用內容 key：內容相同的兩列會得到相同的 key。
 * 識別重複時，第二列起加上編號：Vue 遇到重複的 key 會留下上一頁的列。
 */
export function getRowRenderKeys(items: Item[], itemKey?: string): (string | number)[] {
	const counts = new Map<string, number>()
	return items.map((item, index) => {
		const explicitKey = getExplicitKey(item, itemKey)
		if (explicitKey === undefined) return index
		const key = String(explicitKey)
		const count = counts.get(key) ?? 0
		counts.set(key, count + 1)
		// \0 不會出現在一般的識別值，不會與其他列撞名
		return count === 0 ? key : `${key}\0${count}`
	})
}
