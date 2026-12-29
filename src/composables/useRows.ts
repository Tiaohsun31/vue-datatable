// src/composables/useRows.ts
import { ref, type Ref, computed, watch } from 'vue'

import type { ServerOptions } from '../types/public'

// 用於計算每頁行數選項
export interface UseRowsOptions {
	isServerSideMode: Ref<boolean>
	rowsItems: Ref<number[]>
	serverOptions: Ref<ServerOptions | null>
	rowsPerPage: Ref<number>
}

export default function useRows(options: UseRowsOptions) {
	const { isServerSideMode, rowsItems, serverOptions, rowsPerPage } = options
	// server 模式：使用端給的筆數不在選項內時記下來。只看目前的筆數不夠，使用者切換到其他筆數後就選不回來
	const unlistedServerValue = ref<number>()
	watch(
		[() => serverOptions.value?.rowsPerPage, rowsItems] as const,
		([value, listed]) => {
			if (value !== undefined && !listed.includes(value)) unlistedServerValue.value = value
		},
		{ immediate: true },
	)

	const rowsItemsComputed = computed((): number[] => {
		const value = isServerSideMode.value ? unlistedServerValue.value : rowsPerPage.value
		return value === undefined || rowsItems.value.includes(value) ? rowsItems.value : [value, ...rowsItems.value]
	})

	const rowsPerPageRef = ref<number>(serverOptions.value?.rowsPerPage ?? rowsPerPage.value)

	// server 模式由使用端改 serverOptions.rowsPerPage 時跟著更新。記下這次的值，讓呼叫端分辨不是使用者的操作
	let syncedValue: number | undefined
	watch(
		() => serverOptions.value?.rowsPerPage,
		(value) => {
			if (value === undefined || value === rowsPerPageRef.value) return
			syncedValue = value
			rowsPerPageRef.value = value
		},
	)

	/** rowsPerPageRef 這次的改變是否來自使用端（不必再送出事件）。會清除標記，每次改變只能呼叫一次 */
	const consumeHostSync = (value: number): boolean => {
		const isSynced = value === syncedValue
		syncedValue = undefined
		return isSynced
	}

	const updateRowsPerPage = (option: number) => {
		rowsPerPageRef.value = option
	}

	return {
		rowsItemsComputed, // 計算後的每頁行數選項
		rowsPerPageRef, // 每頁行數
		updateRowsPerPage, // 更新每頁行數
		consumeHostSync,
	}
}
