import { type Ref, computed, type ComputedRef, type WritableComputedRef } from 'vue'

import type { ServerOptionsComputed, HeaderForRender, ClientSortOptions, DataTableEmitFn } from '../types/internal'
import type { Header, SortType } from '../types/public'
import { getFixedSide } from '../utils/fixedSide'
import useClientSort from './useClientSort'
import type { IsBound } from './useIsBound'

export interface UseHeadersOptions {
	showIndexSymbol: Ref<string>
	checkboxColumnWidth: Ref<number | null>
	expandColumnWidth: Ref<number>
	fixedCheckbox: Ref<boolean>
	fixedExpand: Ref<boolean>
	fixedIndex: Ref<boolean>
	headers: Ref<Header[]>
	ifHasExpandSlot: ComputedRef<boolean>
	isBound: IsBound
	indexColumnWidth: Ref<number>
	isMultipleSelectable: ComputedRef<boolean>
	isServerSideMode: ComputedRef<boolean>
	mustSort: Ref<boolean>
	serverOptionsComputed: WritableComputedRef<ServerOptionsComputed | null>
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
		checkboxColumnWidth,
		expandColumnWidth,
		fixedCheckbox,
		fixedExpand,
		fixedIndex,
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

	const { clientSortOptions, updateClientSort } = useClientSort({ isBound, isServerSideMode, sortBy, sortType, multiSort, emits })

	// 處理排序狀態
	const { determineHeaderSortState } = useSortState(isServerSideMode, serverOptionsComputed, multiSort, clientSortOptions)

	// 生成表頭渲染數據
	const headersForRender = computed((): HeaderForRender[] => {
		// 先將所有 header 添加 sortType
		const processedHeaders = headers.value.map((header) => ({
			...header,
			sortType: header.sortable ? determineHeaderSortState(header.value) : undefined,
		}))

		// 再分類
		const leftFixedHeaders = processedHeaders.filter((h) => getFixedSide(h) === 'left')
		const normalHeaders = processedHeaders.filter((h) => !getFixedSide(h))
		const rightFixedHeaders = processedHeaders.filter((h) => getFixedSide(h) === 'right')

		// 特殊列處理
		const specialColumns = Object.values(specialColumnsConfig.value).filter(Boolean)

		// 按正確順序返回所有列
		return [...specialColumns, ...leftFixedHeaders, ...normalHeaders, ...rightFixedHeaders] as HeaderForRender[]
	})

	// 添加特殊列 (索引列、複選框列、擴展列)
	const specialColumnsConfig = computed(() => ({
		checkbox: isMultipleSelectable.value && {
			text: 'checkbox',
			value: 'checkbox',
			fixed: fixedCheckbox.value || computeFixedColumns.value.hasFixedColumns,
			fixedPosition: 'left' as const,
			width: checkboxColumnWidth.value ?? 36,
		},
		index: showIndex.value && {
			text: showIndexSymbol.value,
			value: 'index',
			fixed: fixedIndex.value || computeFixedColumns.value.hasFixedColumns,
			fixedPosition: 'left' as const,
			width: indexColumnWidth.value,
		},
		expand: ifHasExpandSlot.value &&
			!expandColumn.value && {
				text: '',
				value: 'expand',
				fixed: fixedExpand.value || computeFixedColumns.value.hasFixedColumns,
				fixedPosition: 'left' as const,
				width: expandColumnWidth.value,
			},
	}))

	const headerColumns = computed((): string[] => headersForRender.value.map((header) => header.value))

	// 更新排序狀態
	const updateSortField = (newSortBy: string, oldSortType: SortType | 'none') => {
		const newSortType = oldSortType === 'none' ? 'asc' : oldSortType === 'asc' ? 'desc' : mustSort.value ? 'asc' : null

		if (isServerSideMode.value) {
			updateServerOptionsSort(newSortBy, newSortType)
			return
		}

		updateClientSort(newSortBy, newSortType)
		emits('updateSort', { sortType: newSortType, sortBy: newSortBy })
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
		headerColumns,
		headersForRender,
		updateSortField,
		isMultiSorting,
		getMultiSortNumber,
	}
}

function useSortState(
	isServerSideMode: ComputedRef<boolean>,
	serverOptionsComputed: WritableComputedRef<ServerOptionsComputed | null>,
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
