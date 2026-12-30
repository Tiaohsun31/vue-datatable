import { ref, type Ref, computed, watch } from 'vue'

import type { DataTableEmitFn } from '../types/internal'
import type { ServerOptions } from '../types/public'
import { createSentValue } from '../utils/sentValue'
import { isValidRowsPerPage } from './useDefaults'
import type { IsBound } from './useIsBound'

// 用於計算每頁行數選項
export interface UseRowsOptions {
	isBound: IsBound
	isServerSideMode: Ref<boolean>
	rowsItems: Ref<number[]>
	serverOptions: Ref<ServerOptions | null>
	rowsPerPage: Ref<number>
	hasOwnRowsPerPage: Ref<boolean>
	hideFooter: Ref<boolean>
	/** client 模式送出新的筆數後呼叫。deferred：有綁定，要等使用端存回才算改變 */
	onRequest: (options: { deferred: boolean }) => void
	/** 使用端存回了剛送出的筆數 */
	onStored: () => void
	emits: DataTableEmitFn
}

export default function useRows(options: UseRowsOptions) {
	const { isBound, isServerSideMode, rowsItems, serverOptions, rowsPerPage, hasOwnRowsPerPage, hideFooter, onRequest, onStored, emits } = options

	const hostValue = computed(() => serverOptions.value?.rowsPerPage ?? rowsPerPage.value)
	const followsHost = () => isServerSideMode.value || isBound('rowsPerPage')

	const currentValue = ref<number>(hostValue.value)
	// 隱藏頁尾就沒有換頁方式，所以顯示全部列；使用端傳了筆數，或在隱藏期間呼叫 updateRowsPerPage 才分頁。
	// 使用者先前在頁尾選的筆數不算，但會保留，再顯示頁尾時恢復
	const isPagedWithoutFooter = ref(hasOwnRowsPerPage.value)
	// 會經實例交給使用端，沒有 setter 才不能直接指定（[D18]）
	const rowsPerPageRef = computed((): number => {
		const showsAll = !isServerSideMode.value && hideFooter.value && !isPagedWithoutFooter.value
		return showsAll ? Infinity : currentValue.value
	})
	// 選單要補上兩個筆數，使用者切換後才選得回來：掛載時的，以及使用端之後改成的
	const initialValue = currentValue.value
	const unlistedValue = ref<number>()
	const isUnlisted = (value: number | undefined): value is number => value !== undefined && !rowsItems.value.includes(value)
	watch([hostValue, () => isUnlisted(hostValue.value)] as const, ([value, unlisted]) => {
		if (unlisted && followsHost()) unlistedValue.value = value
	})

	const rowsItemsComputed = computed((): number[] => {
		const missing = [...new Set([initialValue, unlistedValue.value])].filter(isUnlisted)
		return missing.length > 0 ? [...missing, ...rowsItems.value] : rowsItems.value
	})

	// server 模式由使用端改 serverOptions.rowsPerPage 時跟著更新。記下這次的值，讓呼叫端分辨不是使用者的操作
	let syncedValue: number | undefined
	watch(
		() => serverOptions.value?.rowsPerPage,
		(value) => {
			if (value === undefined || value === currentValue.value) return
			syncedValue = value
			currentValue.value = value
		},
	)

	/** server 模式：rowsPerPageRef 這次的改變是否來自使用端（不必再送出事件）。會清除標記，每次改變只能呼叫一次 */
	const consumeHostSync = (value: number): boolean => {
		const isSynced = value === syncedValue
		syncedValue = undefined
		return isSynced
	}

	// client 模式綁定時跟著 prop。用 sync：同一次更新的其他 watch 執行前就要是新值
	const sentValue = createSentValue<number>()
	const hostChangeCount = ref(0)
	watch(
		[rowsPerPage, hasOwnRowsPerPage] as const,
		([value, hasOwnValue]) => {
			if (isServerSideMode.value || !isBound('rowsPerPage')) return
			const isStored = sentValue.take(value)
			const previous = rowsPerPageRef.value
			currentValue.value = value
			isPagedWithoutFooter.value = hasOwnValue
			if (rowsPerPageRef.value === previous) return
			if (isStored) onStored()
			else hostChangeCount.value += 1
		},
		{ flush: 'sync' },
	)

	// 執行中切換成 client 模式：改用綁定的筆數。沒有綁定時沿用畫面上的
	watch(
		isServerSideMode,
		(isServer) => {
			if (isServer || !isBound('rowsPerPage')) return
			sentValue.clear()
			currentValue.value = rowsPerPage.value
			isPagedWithoutFooter.value = hasOwnRowsPerPage.value
		},
		{ flush: 'sync' },
	)

	const updateRowsPerPage = (option: number) => {
		if (isServerSideMode.value) {
			currentValue.value = option
			return
		}
		const next = Number(option)
		if (!isValidRowsPerPage(next) || !sentValue.isChange(next, rowsPerPageRef.value)) return
		const isChanged = next !== rowsPerPageRef.value
		const deferred = isBound('rowsPerPage')
		if (deferred) {
			sentValue.record(next)
		} else {
			currentValue.value = next
			// 顯示頁尾時改的筆數，之後隱藏時不算
			isPagedWithoutFooter.value = hideFooter.value || hasOwnRowsPerPage.value
		}
		emits('update:rowsPerPage', next)
		if (isChanged) onRequest({ deferred })
	}

	return {
		rowsItemsComputed, // 計算後的每頁行數選項
		rowsPerPageRef, // 每頁行數
		updateRowsPerPage, // 更新每頁行數
		consumeHostSync,
		hostChangeCount, // client 模式由使用端改筆數的次數（存回剛送出的值不算）
		forgetSentRowsPerPage: sentValue.clear,
	}
}
