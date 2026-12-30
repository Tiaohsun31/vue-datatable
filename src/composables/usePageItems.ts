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

	// server 模式的頁碼超出總頁數（例如刪除資料後），也沒有列。client 模式會自動修正頁碼
	const isBeyondLastPage = computed(() => isServerSideMode.value && !totalItems.value.length && prevPageEndIndex.value >= totalItemsLength.value)

	const currentPageLastIndex = computed((): number =>
		isBeyondLastPage.value ? 0 : Math.min(totalItemsLength.value, prevPageEndIndex.value + rowsPerPageRef.value),
	)

	// 當前頁的資料：使用端原本的列，不加任何欄位（見 docs/plans/v4-api.md 的 [D14]）
	const pageItems = computed((): Item[] => {
		if (isServerSideMode.value) return totalItems.value
		return totalItems.value.slice(prevPageEndIndex.value, currentPageLastIndex.value)
	})

	// 沒有資料或超出總頁數時是 0，範圍才會是 0–0。後端不提供總筆數時總筆數也是 0，但有列，要照常計算（序號也用這個值）
	const currentPageFirstIndex = computed((): number =>
		isBeyondLastPage.value || (totalItemsLength.value === 0 && pageItems.value.length === 0) ? 0 : prevPageEndIndex.value + 1,
	)

	return {
		currentPageFirstIndex,
		currentPageLastIndex,
		pageItems,
		prevPageEndIndex,
	}
}
