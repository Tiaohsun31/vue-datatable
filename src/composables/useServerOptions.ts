import { type Ref, computed } from 'vue'

import type { DataTableEmitFn } from '../types/events'
import type { SortType, ServerOptions } from '../types/public'
import { isValidRowsPerPage, toValidPage } from '../utils/pagination'
import { getServerSort } from '../utils/serverSort'

export interface UseServerOptionsOptions {
	serverOptions: Ref<ServerOptions | null>
	multiSort: Ref<boolean>
	/** rowsPerPage 無效或沒給時使用的筆數 */
	fallbackRowsPerPage: number
	emits: DataTableEmitFn
}

export default function useServerOptions(options: UseServerOptionsOptions) {
	const { serverOptions, multiSort, fallbackRowsPerPage, emits } = options
	const serverOptionsComputed = computed({
		get: (): ServerOptions | null => {
			if (serverOptions.value) {
				const { page, rowsPerPage, sortBy, sortType } = serverOptions.value
				// 直接取自網址時可能是字串，與數字比較會出錯。無效的改用預設值，畫面與送出的筆數才會一致
				const size = isValidRowsPerPage(rowsPerPage) ? Number(rowsPerPage) : fallbackRowsPerPage
				// 沒有排序時一律送出 undefined：型別不允許 null，但未使用 TypeScript 的使用端可能傳入
				return { page: toValidPage(page), rowsPerPage: size, sortBy: sortBy ?? undefined, sortType: sortType ?? undefined }
			}
			return null
		},
		set: (value) => {
			// 保留使用端自己加的欄位（例如 keyword），否則 v-model 存回後就不見了
			if (value) emits('update:serverOptions', { ...serverOptions.value, ...value })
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
			// 一律送出陣列。從畫面上的排序開始改，沒有方向的欄位不會送出
			const columns = getServerSort(current, true)
			const index = columns.findIndex(({ column }) => column === newSortBy)
			if (newSortType === null) {
				if (index !== -1) columns.splice(index, 1)
			} else {
				columns.splice(index === -1 ? columns.length : index, 1, { column: newSortBy, type: newSortType })
			}

			const [sortBy, sortType] = [columns.map(({ column }) => column), columns.map(({ type }) => type)]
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
