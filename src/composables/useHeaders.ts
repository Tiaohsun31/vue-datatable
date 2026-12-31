import { type Ref, computed, type ComputedRef, type WritableComputedRef } from 'vue'

import type { DataTableEmitFn } from '../types/events'
import type { RenderColumn, SortedColumn } from '../types/internal'
import type { Header, ServerOptions, SortType } from '../types/public'
import { getFixedSide } from '../utils/fixedSide'
import { getServerSort } from '../utils/serverSort'
import useClientSort, { type UseClientSortOptions } from './useClientSort'
import type { IsBound } from './useIsBound'

/**
 * 勾選欄與展開鈕欄宣告的寬度（px）。內容或使用端的 class 較寬時由瀏覽器撐開；
 * 不能省略，否則有固定欄時會套用一般欄位的 100px
 */
const CONTROL_COLUMN_WIDTH = 36

export interface UseHeadersOptions extends Pick<UseClientSortOptions, 'onSortRequest' | 'onSortStored'> {
	showIndexSymbol: Ref<string>
	fixedCheckbox: Ref<boolean>
	headers: Ref<Header[]>
	ifHasExpandSlot: ComputedRef<boolean>
	isBound: IsBound
	indexColumnWidth: Ref<number>
	isMultipleSelectable: ComputedRef<boolean>
	isServerSideMode: ComputedRef<boolean>
	mustSort: Ref<boolean>
	serverOptionsComputed: WritableComputedRef<ServerOptions | null>
	showIndex: Ref<boolean>
	sortBy: Ref<string | string[]>
	sortType: Ref<SortType | SortType[]>
	multiSort: Ref<boolean>
	expandColumn: Ref<string>
	updateServerOptionsSort: (newSortBy: string, newSortType: SortType | null) => void
	emits: DataTableEmitFn
}

/** 漏寫 value 時當成空字串：該欄留白，其他欄照常顯示（另由設定錯誤提示說明） */
const getField = ({ value }: Header): string => String(value ?? '')

export default function useHeaders(options: UseHeadersOptions) {
	const {
		showIndexSymbol,
		fixedCheckbox,
		headers,
		ifHasExpandSlot,
		isBound,
		indexColumnWidth,
		isMultipleSelectable,
		isServerSideMode,
		mustSort,
		serverOptionsComputed,
		showIndex,
		sortBy,
		sortType,
		multiSort,
		expandColumn,
		updateServerOptionsSort,
		onSortRequest,
		onSortStored,
		emits,
	} = options
	const hasFixedColumns = computed(() => headers.value.some((header) => header.fixed))

	const serverSort = computed(() => getServerSort(serverOptionsComputed.value, multiSort.value))

	const { clientSortOptions, updateClientSort, sortHostChangeCount, forgetSortRequest } = useClientSort({
		isBound,
		isServerSideMode,
		serverSort,
		sortBy,
		sortType,
		multiSort,
		onSortRequest,
		onSortStored,
		emits,
	})

	/** 畫面上的排序，兩種模式用同一種格式 */
	const sortedColumns = computed((): SortedColumn[] => {
		if (isServerSideMode.value) return serverSort.value
		const { sortBy: columns = [], sortDesc = [] } = clientSortOptions.value ?? {}
		const directions = [sortDesc].flat()
		return [columns].flat().map((column, index) => ({ column, type: directions[index] ? 'desc' : 'asc' }))
	})

	// 勾選、序號、展開鈕欄
	const specialColumns = computed((): RenderColumn[] => {
		const create = (kind: RenderColumn['kind'], text: string, width: number, fixed = hasFixedColumns.value): RenderColumn => ({
			key: kind,
			header: { text, value: kind, fixed, fixedPosition: 'left', width },
			field: kind,
			kind,
			sortType: 'none',
			sortOrder: 0,
			hasExpandButton: kind === 'expand',
		})
		return [
			...(isMultipleSelectable.value
				? [create('checkbox', 'checkbox', CONTROL_COLUMN_WIDTH, fixedCheckbox.value || hasFixedColumns.value)]
				: []),
			...(showIndex.value ? [create('index', showIndexSymbol.value, indexColumnWidth.value)] : []),
			...(ifHasExpandSlot.value && !expandColumn.value ? [create('expand', '', CONTROL_COLUMN_WIDTH)] : []),
		]
	})

	// 依畫面順序：特殊欄、固定在左側、一般、固定在右側
	const columns = computed((): RenderColumn[] => {
		const counts = new Map<string, number>()
		// 同名的欄位再加上第幾個，增減其他欄位時才不會變
		const getKey = (field: string) => {
			const count = (counts.get(field) ?? 0) + 1
			counts.set(field, count)
			return `data-${count}-${field}`
		}
		const dataColumns = headers.value.map((header): RenderColumn => {
			const field = getField(header)
			const sortIndex = sortedColumns.value.findIndex(({ column }) => column === field)
			return {
				key: getKey(field),
				header,
				field,
				kind: 'data',
				sortType: (header.sortable && sortedColumns.value[sortIndex]?.type) || 'none',
				sortOrder: sortIndex + 1,
				// expandColumn 的預設值是空字串，不能和 value 是空字串的欄位配對
				hasExpandButton: ifHasExpandSlot.value && !!expandColumn.value && field === expandColumn.value,
			}
		})
		const onSide = (side: ReturnType<typeof getFixedSide>) => dataColumns.filter(({ header }) => getFixedSide(header) === side)
		return [...specialColumns.value, ...onSide('left'), ...onSide(undefined), ...onSide('right')]
	})

	const headersForRender = computed((): Header[] => columns.value.map(({ header }) => header))

	// 更新排序狀態
	const updateSortField = (newSortBy: string, oldSortType: SortType | 'none') => {
		const newSortType = oldSortType === 'none' ? 'asc' : oldSortType === 'asc' ? 'desc' : mustSort.value ? 'asc' : null

		if (isServerSideMode.value) {
			updateServerOptionsSort(newSortBy, newSortType)
			return
		}

		updateClientSort(newSortBy, newSortType)
	}

	return {
		clientSortOptions,
		columns,
		headersForRender,
		updateSortField,
		sortHostChangeCount,
		forgetSortRequest,
	}
}
