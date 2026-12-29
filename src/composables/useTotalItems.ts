import { type Ref, computed, type ComputedRef } from 'vue'

import type { ClientSortOptions, DataTableEmitFn } from '../types/internal'
import type { BodyRowDisabledFunction, Item, FilterOption, NumberFilterOption } from '../types/public'
import { isNumeric, isArrayFilterOption, isNumberFilterOption, isCustomFilterOption } from '../utils/filter'
import { getItemKey, getSourceItem } from '../utils/itemKey'
import { getItemValue } from '../utils/itemValue'

export interface UseTotalItemsOptions {
	clientSortOptions: Ref<ClientSortOptions | null>
	filterOptions: Ref<FilterOption[] | null>
	isServerSideMode: ComputedRef<boolean>
	items: Ref<Item[]>
	itemsSelected: Ref<Item[] | null>
	searchField: Ref<string | string[]>
	searchValue: Ref<string>
	searchType: Ref<'contains' | 'regex'>
	serverItemsLength: Ref<number>
	multiSort: Ref<boolean>
	itemKey: Ref<string | undefined>
	/** 傳 ref：父層替換 disabledRows 函式時需即時生效 */
	disabledRows: Ref<BodyRowDisabledFunction | undefined>
	emits: DataTableEmitFn
}

export default function useTotalItems(options: UseTotalItemsOptions) {
	const {
		clientSortOptions,
		filterOptions,
		isServerSideMode,
		items,
		itemsSelected,
		searchField,
		searchValue,
		searchType,
		serverItemsLength,
		multiSort,
		itemKey,
		disabledRows,
		emits,
	} = options
	const isDisabled = (item: Item): boolean => disabledRows.value?.(item) ?? false
	// 搜索邏輯
	// 以內容比較欄位：使用端在模板寫 :search-field="['name']" 時，每次重繪都會傳入新陣列
	const searchFieldKey = computed((): string => JSON.stringify(searchField.value))

	// 不快取結果：使用端就地修改 item 時，快取會讓搜尋比對到舊內容
	const getSearchTarget = (item: Item): string => {
		if (Array.isArray(searchField.value)) return searchField.value.map((field) => String(getItemValue(field, item))).join(' ')
		if (searchField.value) return String(getItemValue(searchField.value, item))
		return Object.values(item).map(String).join(' ')
	}

	const itemsSearching = computed((): Item[] => {
		if (isServerSideMode.value || searchValue.value === '') return items.value

		if (searchType.value === 'regex') {
			let regex: RegExp
			try {
				regex = new RegExp(searchValue.value, 'i')
			} catch {
				// 無效的正則表達式時退回不過濾，避免整個搜尋崩潰
				return items.value
			}
			return items.value.filter((item) => regex.test(getSearchTarget(item)))
		}

		// 預設：不分大小寫的子字串包含比對
		const keyword = searchValue.value.toLowerCase()
		return items.value.filter((item) => getSearchTarget(item).toLowerCase().includes(keyword))
	})

	// 過濾邏輯
	const handleNumberComparison = (itemValue: string | number, option: NumberFilterOption): boolean => {
		const numericValue = isNumeric(itemValue) ? itemValue : parseFloat(String(itemValue))

		if (isNaN(numericValue)) return false

		if (option.comparison === 'between' && Array.isArray(option.criteria)) {
			const [min, max] = option.criteria
			return numericValue >= min && numericValue <= max
		}

		const criteriaValue = option.criteria as number
		switch (option.comparison) {
			case '>':
				return numericValue > criteriaValue
			case '>=':
				return numericValue >= criteriaValue
			case '<':
				return numericValue < criteriaValue
			case '<=':
				return numericValue <= criteriaValue
			default:
				return false
		}
	}

	// 過濾項目
	const itemsFiltering = computed((): Item[] => {
		if (!filterOptions.value?.length) return itemsSearching.value

		return itemsSearching.value.filter((item) =>
			filterOptions.value!.every((option) => {
				const itemValue = getItemValue(option.field, item)

				if (isCustomFilterOption(option)) {
					return option.comparison(itemValue, option.criteria)
				}

				if (isNumberFilterOption(option)) {
					return handleNumberComparison(itemValue, option)
				}

				if (isArrayFilterOption(option)) {
					return option.criteria.includes(itemValue)
				}

				// String comparison
				return option.comparison === '=' ? itemValue === option.criteria : itemValue !== option.criteria
			}),
		)
	})

	// 排序邏輯
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 排序欄位值可為任意型別（字串、數字、日期…）
	const compareValues = (a: any, b: any, isDesc: boolean): number => {
		if (a === b) return 0
		if (a === null || a === undefined) return 1
		if (b === null || b === undefined) return -1
		return a < b ? (isDesc ? 1 : -1) : isDesc ? -1 : 1
	}

	// 多鍵排序：依優先序逐欄位比較，第一個不相等者決定順序（單次 sort，O(n log n)）
	const multiSortComparator =
		(sortByArr: string[], sortDescArr: boolean[]) =>
		(a: Item, b: Item): number => {
			for (let i = 0; i < sortByArr.length; i += 1) {
				const result = compareValues(getItemValue(sortByArr[i], a), getItemValue(sortByArr[i], b), sortDescArr[i])
				if (result !== 0) return result
			}
			return 0
		}

	// flow: searching => filtering => sorting
	const totalItems = computed((): Item[] => {
		if (isServerSideMode.value) return items.value
		if (!clientSortOptions.value) return itemsFiltering.value

		const { sortBy, sortDesc } = clientSortOptions.value
		const itemsToSort = [...itemsFiltering.value]

		if (multiSort.value && Array.isArray(sortBy) && Array.isArray(sortDesc)) {
			return sortBy.length ? itemsToSort.sort(multiSortComparator(sortBy, sortDesc)) : itemsToSort
		}

		return itemsToSort.sort((a, b) => {
			const valueA = getItemValue(sortBy as string, a)
			const valueB = getItemValue(sortBy as string, b)
			return compareValues(valueA, valueB, sortDesc as boolean)
		})
	})

	const totalItemsLength = computed((): number => (isServerSideMode.value ? serverItemsLength.value : totalItems.value.length))

	const selectItemsComputed = computed({
		get: () => itemsSelected.value ?? [],
		set: (value) => {
			emits('update:itemsSelected', value)
		},
	})

	// 已選取項目的 key 集合，取代 JSON.stringify 比對
	const selectedKeys = computed((): Set<string> => {
		const set = new Set<string>()
		for (const item of selectItemsComputed.value) set.add(getItemKey(item, itemKey.value))
		return set
	})

	const getSelectableItems = (list: Item[]): Item[] => list.filter((item) => !isDisabled(item))

	const toggleSelectAll = (isChecked: boolean): void => {
		// 全部都被禁用時不動作
		if (totalItems.value.every((item) => isDisabled(item))) return
		selectItemsComputed.value = isChecked ? getSelectableItems(totalItems.value) : []
		if (isChecked) emits('selectAll')
	}

	const toggleSelectItem = (item: Item): void => {
		if (isDisabled(item)) return

		const key = getItemKey(item, itemKey.value)
		// 交出原始列的複本：不帶暫時欄位，修改選取結果也不會動到使用端的 items。
		// key 要用傳入的 item 算：原始列的內容 key 有快取，原地修改後會過期
		const selectedItem = { ...getSourceItem(item) }

		if (selectedKeys.value.has(key)) {
			selectItemsComputed.value = selectItemsComputed.value.filter((selected) => getItemKey(selected, itemKey.value) !== key)
			emits('deselectRow', selectedItem)
		} else {
			selectItemsComputed.value = [selectedItem, ...selectItemsComputed.value]
			emits('selectRow', selectedItem)
		}
	}

	return {
		searchFieldKey,
		totalItems,
		selectItemsComputed,
		totalItemsLength,
		toggleSelectAll,
		toggleSelectItem,
	}
}
