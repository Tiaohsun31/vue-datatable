import { type Ref, computed, type ComputedRef } from 'vue'

import type { Item } from '../types/public'

export interface UsePageItemsOptions {
	currentPaginationNumber: Ref<number>
	isServerSideMode: ComputedRef<boolean>
	rowsPerPageRef: Ref<number>
	totalItems: ComputedRef<Item[]>
	totalItemsLength: ComputedRef<number>
}

export default function usePageItems(options: UsePageItemsOptions) {
	const { currentPaginationNumber, isServerSideMode, rowsPerPageRef, totalItems, totalItemsLength } = options

	// 前面幾頁的列數。每頁筆數是 Infinity（顯示全部列）時只有一頁，直接相乘會得到 NaN
	const prevPageEndIndex = computed((): number =>
		currentPaginationNumber.value > 1 && Number.isFinite(rowsPerPageRef.value) ? (currentPaginationNumber.value - 1) * rowsPerPageRef.value : 0,
	)

	// 當前頁第一筆 / 最後一筆的索引
	const currentPageFirstIndex = computed((): number => prevPageEndIndex.value + 1)

	const currentPageLastIndex = computed((): number => Math.min(totalItemsLength.value, prevPageEndIndex.value + rowsPerPageRef.value))

	// 當前頁的資料：使用端原本的列，不加任何欄位（見 docs/plans/v4-api.md 的 [D14]）
	const pageItems = computed((): Item[] => {
		if (isServerSideMode.value) return totalItems.value
		return totalItems.value.slice(prevPageEndIndex.value, currentPageLastIndex.value)
	})

	return {
		currentPageFirstIndex,
		currentPageLastIndex,
		pageItems,
		prevPageEndIndex,
	}
}
