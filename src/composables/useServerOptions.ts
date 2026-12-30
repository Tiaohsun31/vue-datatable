// src/composables/useServerOptions.ts
import { type Ref, computed } from 'vue'

import type { DataTableEmitFn } from '../types/internal'
import type { SortType, ServerOptions } from '../types/public'

export interface UseServerOptionsOptions {
	serverOptions: Ref<ServerOptions | null>
	multiSort: Ref<boolean>
	emits: DataTableEmitFn
}

/** 直接取自網址時可能是字串，與數字比較或相加會出錯。沒給的維持原樣 */
const toNumber = (value: number): number => (value == null ? value : Number(value))

export default function useServerOptions(options: UseServerOptionsOptions) {
	const { serverOptions, multiSort, emits } = options
	const serverOptionsComputed = computed({
		get: (): ServerOptions | null => {
			if (serverOptions.value) {
				const { page, rowsPerPage, sortBy, sortType } = serverOptions.value
				// 沒有排序時一律送出 undefined：型別不允許 null，但未使用 TypeScript 的使用端可能傳入
				return { page: toNumber(page), rowsPerPage: toNumber(rowsPerPage), sortBy: sortBy ?? undefined, sortType: sortType ?? undefined }
			}
			return null
		},
		set: (value) => {
			if (value) emits('update:serverOptions', value)
		},
	})

	// 更新伺服器選項的頁數
	const updateServerOptionsPage = (page: number) => {
		if (serverOptionsComputed.value) {
			serverOptionsComputed.value = {
				...serverOptionsComputed.value,
				page,
			}
		}
	}

	// 更新伺服器選項的每頁行數，例如 25, 50, 100，預設為 25，同時設置頁數為 1
	const updateServerOptionsRowsPerPage = (rowsPerPage: number) => {
		if (serverOptionsComputed.value) {
			serverOptionsComputed.value = {
				...serverOptionsComputed.value,
				page: 1,
				rowsPerPage,
			}
		}
	}

	// 更新伺服器選項的排序方式，同時回到第 1 頁
	const updateServerOptionsSort = (newSortBy: string, newSortType: SortType | null) => {
		const current = serverOptionsComputed.value
		if (!current) return

		if (multiSort.value) {
			// 初始值可能沒給或是字串，一律轉成陣列。只給一個、空字串、或一個是陣列一個不是，都視為沒有排序，與表頭顯示一致。
			// 以新陣列更新，避免就地改動 props 物件
			const hasSort = !!current.sortBy && !!current.sortType && Array.isArray(current.sortBy) === Array.isArray(current.sortType)
			const sortBy = hasSort ? [current.sortBy!].flat() : []
			const sortType = hasSort ? [current.sortType!].flat() : []
			const index = sortBy.findIndex((val) => val === newSortBy)

			if (index === -1) {
				if (newSortType !== null) {
					sortBy.push(newSortBy)
					sortType.push(newSortType)
				}
			} else if (newSortType === null) {
				sortBy.splice(index, 1)
				sortType.splice(index, 1)
			} else {
				sortType[index] = newSortType
			}

			serverOptionsComputed.value = { ...current, page: 1, sortBy, sortType }
		} else {
			serverOptionsComputed.value = {
				...current,
				page: 1,
				// 清除時兩個欄位都要在，使用端以 { ...舊, ...新 } 合併才會清掉
				sortBy: newSortType !== null ? newSortBy : undefined,
				sortType: newSortType ?? undefined,
			}
		}
	}

	return {
		serverOptionsComputed,
		updateServerOptionsPage,
		updateServerOptionsSort,
		updateServerOptionsRowsPerPage,
	}
}
