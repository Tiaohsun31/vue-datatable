// src/composables/useExpandableRow.ts
import { ref, type ComputedRef, type Ref } from 'vue'

import type { DataTableEmitFn } from '../types/internal'
import type { Item } from '../types/public'
import { getRowRenderKey } from '../utils/itemKey'

export interface UseExpandableRowOptions {
	prevPageEndIndex: ComputedRef<number>
	itemKey: Ref<string | undefined>
	emits: DataTableEmitFn
}

export default function useExpandableRow(options: UseExpandableRowOptions) {
	const { prevPageEndIndex, itemKey, emits } = options
	// 展開中的列。與列元件用同一套 key：有 itemKey（或 item.key）時跟著資料移動；
	// 否則是跨頁位置，內容相同的兩列才不會一起展開
	const expandedKeys = ref(new Set<string | number>())

	const getKey = (item: Item, indexInPage: number) => getRowRenderKey(item, prevPageEndIndex.value + indexInPage, itemKey.value)

	const isRowExpanded = (item: Item, indexInPage: number): boolean => expandedKeys.value.has(getKey(item, indexInPage))

	const toggleRowExpanded = (item: Item, indexInPage: number, event: Event) => {
		// 阻止事件冒泡
		event.stopPropagation()

		const key = getKey(item, indexInPage)
		if (expandedKeys.value.delete(key)) return
		emits('expandRow', prevPageEndIndex.value + indexInPage, item)
		expandedKeys.value.add(key)
	}

	const collapseAllRows = () => {
		expandedKeys.value.clear()
	}

	return {
		isRowExpanded,
		toggleRowExpanded,
		collapseAllRows,
	}
}
