import { type Ref, computed, type ComputedRef } from 'vue'

import type { ClientSortOptions } from '../types/internal'
import type { Header, Item, FilterOption, NumberFilterOption } from '../types/public'
import { compareValues } from '../utils/compareValues'
import { isNumeric, isArrayFilterOption, isNumberFilterOption, isCustomFilterOption } from '../utils/filter'
import { getItemValue } from '../utils/itemValue'

export interface UseTotalItemsOptions {
	clientSortOptions: Ref<ClientSortOptions | null>
	filterOptions: Ref<FilterOption[] | null>
	headers: Ref<Header[]>
	isServerSideMode: ComputedRef<boolean>
	items: Ref<Item[]>
	searchField: Ref<string | string[]>
	searchValue: Ref<string>
	searchType: Ref<'contains' | 'regex'>
	serverItemsLength: Ref<number>
}

/** 搜尋比對用的文字。沒有自訂 toString 的物件略過，否則搜尋 object 會比對到 [object Object] */
const toSearchText = (value: unknown): string => {
	if (Array.isArray(value)) return value.map(toSearchText).join(',')
	if (typeof value === 'object' && (!value || !value.toString || value.toString === Object.prototype.toString)) return ''
	// 空值與 getItemValue 一致當成空字串，否則搜尋 undefined 會找到空的欄位
	return String(value ?? '')
}

export default function useTotalItems(options: UseTotalItemsOptions) {
	const { clientSortOptions, filterOptions, headers, isServerSideMode, items, searchField, searchValue, searchType, serverItemsLength } = options
	// 搜索邏輯
	// 以內容比較欄位：使用端在模板寫 :search-field="['name']" 時，每次重繪都會傳入新陣列
	const searchFieldKey = computed((): string => JSON.stringify(searchField.value))

	// 不快取結果：使用端就地修改 item 時，快取會讓搜尋比對到舊內容
	const getSearchTarget = (item: Item): string => {
		if (Array.isArray(searchField.value)) return searchField.value.map((field) => toSearchText(getItemValue(field, item))).join(' ')
		if (searchField.value) return toSearchText(getItemValue(searchField.value, item))
		return Object.values(item).map(toSearchText).join(' ')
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

	/** 一欄的比較方式：欄位有 Header.sort 就用它（收到整列），否則比較欄位值 */
	const createColumnComparator = (field: string, isDesc: boolean) => {
		const header = headers.value.find(({ value }) => value === field)
		if (!header?.sort) return (a: Item, b: Item): number => compareValues(getItemValue(field, a), getItemValue(field, b), isDesc)
		const { sort } = header
		return (a: Item, b: Item): number => (isDesc ? -1 : 1) * sort.call(header, a, b)
	}

	// flow: searching => filtering => sorting
	const totalItems = computed((): Item[] => {
		if (isServerSideMode.value) return items.value
		if (!clientSortOptions.value) return itemsFiltering.value

		const directions = [clientSortOptions.value.sortDesc].flat()
		const comparators = [clientSortOptions.value.sortBy].flat().map((field, index) => createColumnComparator(field, !!directions[index]))
		// 依優先序逐欄比較，第一個分出先後的決定順序；自訂函式回傳 NaN 時也接著比下一欄
		return [...itemsFiltering.value].sort((a, b) => {
			for (const compare of comparators) {
				const result = compare(a, b)
				if (result) return result
			}
			return 0
		})
	})

	const totalItemsLength = computed((): number => (isServerSideMode.value ? serverItemsLength.value : totalItems.value.length))

	return { searchFieldKey, totalItems, totalItemsLength }
}
