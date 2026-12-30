import { type Ref, computed, type ComputedRef, type WritableComputedRef } from 'vue'

import type { RenderColumn, ClientSortOptions, DataTableEmitFn } from '../types/internal'
import type { Header, ServerOptions, SortType } from '../types/public'
import { getFixedSide } from '../utils/fixedSide'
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
	// 固定列相關計算
	const computeFixedColumns = computed(() => {
		if (!headers.value.length) return { hasFixedColumns: false, fixedHeaders: [], unFixedHeaders: [] }

		return {
			hasFixedColumns: headers.value.some((header) => header.fixed),
			fixedHeaders: headers.value.filter((header) => header.fixed),
			unFixedHeaders: headers.value.filter((header) => !header.fixed),
		}
	})

	const { clientSortOptions, updateClientSort, sortHostChangeCount, forgetSortRequest } = useClientSort({
		isBound,
		isServerSideMode,
		sortBy,
		sortType,
		multiSort,
		onSortRequest,
		onSortStored,
		emits,
	})

	// 處理排序狀態
	const { determineHeaderSortState } = useSortState(isServerSideMode, serverOptionsComputed, multiSort, clientSortOptions)

	// 勾選、序號、展開鈕欄
	const specialColumns = computed((): RenderColumn[] => {
		const { hasFixedColumns } = computeFixedColumns.value
		const create = (kind: RenderColumn['kind'], text: string, width: number, fixed = hasFixedColumns): RenderColumn => ({
			header: { text, value: kind, fixed, fixedPosition: 'left', width },
			kind,
			sortType: 'none',
			hasExpandButton: kind === 'expand',
		})
		return [
			...(isMultipleSelectable.value ? [create('checkbox', 'checkbox', CONTROL_COLUMN_WIDTH, fixedCheckbox.value || hasFixedColumns)] : []),
			...(showIndex.value ? [create('index', showIndexSymbol.value, indexColumnWidth.value)] : []),
			...(ifHasExpandSlot.value && !expandColumn.value ? [create('expand', '', CONTROL_COLUMN_WIDTH)] : []),
		]
	})

	// 依畫面順序：特殊欄、固定在左側、一般、固定在右側
	const columns = computed((): RenderColumn[] => {
		const dataColumns = headers.value.map((header) => ({
			header,
			kind: 'data' as const,
			sortType: (header.sortable && determineHeaderSortState(header.value)) || ('none' as const),
			// expandColumn 的預設值是空字串，不能和 value 是空字串的欄位配對
			hasExpandButton: ifHasExpandSlot.value && !!expandColumn.value && header.value === expandColumn.value,
		}))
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

	// 多重排序輔助方法
	const isMultiSorting = computed(() => (headerText: string): boolean => {
		const sortByArray = isServerSideMode.value ? serverOptionsComputed.value?.sortBy : clientSortOptions.value?.sortBy

		return Array.isArray(sortByArray) && sortByArray.includes(headerText)
	})

	const getMultiSortNumber = computed(() => (headerText: string): number | false => {
		const sortByArray = isServerSideMode.value ? serverOptionsComputed.value?.sortBy : clientSortOptions.value?.sortBy

		return Array.isArray(sortByArray) ? sortByArray.indexOf(headerText) + 1 : false
	})

	return {
		clientSortOptions,
		columns,
		headersForRender,
		updateSortField,
		isMultiSorting,
		getMultiSortNumber,
		sortHostChangeCount,
		forgetSortRequest,
	}
}

function useSortState(
	isServerSideMode: ComputedRef<boolean>,
	serverOptionsComputed: WritableComputedRef<ServerOptions | null>,
	multiSort: Ref<boolean>,
	clientSortOptions: Ref<ClientSortOptions | null>,
) {
	const determineHeaderSortState = (headerValue: string): SortType | 'none' => {
		if (!isServerSideMode.value || !serverOptionsComputed.value) {
			return getClientSortState(headerValue)
		}
		return getServerSortState(headerValue)
	}

	const getClientSortState = (headerValue: string): SortType | 'none' => {
		if (!clientSortOptions.value) return 'none'

		const { sortBy: clientSortBy, sortDesc } = clientSortOptions.value

		if (multiSort.value && Array.isArray(clientSortBy) && Array.isArray(sortDesc)) {
			const index = clientSortBy.indexOf(headerValue)
			return index !== -1 ? (sortDesc[index] ? 'desc' : 'asc') : 'none'
		}

		return headerValue === clientSortBy ? (sortDesc ? 'desc' : 'asc') : 'none'
	}

	const getServerSortState = (headerValue: string): SortType | 'none' => {
		const { sortBy: serverSortBy, sortType: serverSortType } = serverOptionsComputed.value!

		if (multiSort.value && Array.isArray(serverSortBy) && Array.isArray(serverSortType)) {
			const index = serverSortBy.indexOf(headerValue)
			return index !== -1 ? serverSortType[index] : 'none'
		}

		return headerValue === serverSortBy && serverSortType ? (serverSortType as SortType) : 'none'
	}

	return {
		determineHeaderSortState,
	}
}
