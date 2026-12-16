// src/composables/useExpandableRow.ts
import { ref, type ComputedRef } from 'vue'

import type { DataTableEmitFn } from '../types/internal'
import type { Item } from '../types/public'

export interface UseExpandableRowOptions {
	prevPageEndIndex: ComputedRef<number>
	emits: DataTableEmitFn
}

export default function useExpandableRow(options: UseExpandableRowOptions) {
	const { prevPageEndIndex, emits } = options
	// 展開中的列，存跨頁索引（前幾頁的列數 + 頁內索引）
	const expandingItemIndexList = ref<number[]>([])

	// 更新展開/收起狀態；indexInPage 是頁內索引
	const updateExpandingItemIndexList = (indexInPage: number, expandingItem: Item, event: Event) => {
		// 阻止事件冒泡
		event.stopPropagation()

		const itemIndex = prevPageEndIndex.value + indexInPage
		const listIndex = expandingItemIndexList.value.indexOf(itemIndex)
		if (listIndex !== -1) {
			expandingItemIndexList.value.splice(listIndex, 1)
		} else {
			emits('expandRow', itemIndex, expandingItem)
			expandingItemIndexList.value.push(itemIndex)
		}
	}

	// 清空展開列表
	const clearExpandingItemIndexList = () => {
		expandingItemIndexList.value = []
	}

	return {
		expandingItemIndexList, // 展開項的索引列表
		updateExpandingItemIndexList, // 更新展開狀態的方法
		clearExpandingItemIndexList, // 清空展開列表的方法
	}
}
