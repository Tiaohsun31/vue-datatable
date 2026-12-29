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
	// server 模式要補上兩個筆數，使用者切換後才選得回來：掛載時的（與 client 模式一致），以及使用端之後改成的
	const initialServerValue = serverOptions.value?.rowsPerPage
	const unlistedServerValue = ref<number>()
	const isUnlisted = (value: number | undefined): value is number => value !== undefined && !rowsItems.value.includes(value)
	watch([() => serverOptions.value?.rowsPerPage, () => isUnlisted(serverOptions.value?.rowsPerPage)] as const, ([value, unlisted]) => {
		if (unlisted) unlistedServerValue.value = value
	})

	const rowsItemsComputed = computed((): number[] => {
		const values = isServerSideMode.value ? [initialServerValue, unlistedServerValue.value] : [rowsPerPage.value]
		const missing = [...new Set(values)].filter(isUnlisted)
		return missing.length > 0 ? [...missing, ...rowsItems.value] : rowsItems.value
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
