import { computed, toRaw, type ComputedRef, type Ref } from 'vue'

import type { DataTableEmitFn } from '../types/events'
import type { MultipleSelectStatus } from '../types/internal'
import type { BodyRowDisabledFunction, Item } from '../types/public'
import { getItemKey } from '../utils/itemKey'

export interface UseSelectionOptions {
	/** 表頭全選的範圍：client 模式是符合搜尋與篩選的列，server 模式是當頁 */
	rowsInRange: ComputedRef<Item[]>
	itemsSelected: Ref<Item[] | null>
	itemKey: Ref<string | undefined>
	/** 傳 ref：父層替換 disabledRows 函式時需即時生效 */
	disabledRows: Ref<BodyRowDisabledFunction | undefined>
	emits: DataTableEmitFn
}

/** 列的勾選狀態與表頭全選（見 docs/plans/v4-api.md 的 [D6]） */
export default function useSelection(options: UseSelectionOptions) {
	const { rowsInRange, itemsSelected, itemKey, disabledRows, emits } = options

	const getKey = (item: Item): string => getItemKey(item, itemKey.value)

	const selectedItems = computed((): Item[] => itemsSelected.value ?? [])
	const selectedKeys = computed(() => {
		// 讀過範圍內的每一列，換列時才會重算：選取裡的列不是響應式時，就地修改後的內容只有這時才會更新
		rowsInRange.value.forEach(() => {})
		return new Set(selectedItems.value.map(getKey))
	})
	const selectedRows = computed(() => new Set(selectedItems.value.map((item) => toRaw(item))))

	// 先比同一個物件：沒有識別欄位、又不是響應式的列就地修改後，快取的內容 key 是舊的
	const isRowSelected = (item: Item): boolean =>
		selectedItems.value.length > 0 && (selectedRows.value.has(toRaw(item)) || selectedKeys.value.has(getKey(item)))
	const isRowDisabled = (item: Item): boolean => disabledRows.value?.(item) ?? false
	const isRowSelectable = (item: Item): boolean => !isRowDisabled(item)

	const hasSelectableRow = computed((): boolean => rowsInRange.value.some(isRowSelectable))

	// 表頭全選的三態，只看範圍內可以選的列
	const multipleSelectStatus = computed((): MultipleSelectStatus => {
		if (!selectedItems.value.length) return 'noneSelected'
		let hasSelected = false
		let hasUnselected = false
		for (const item of rowsInRange.value) {
			if (!isRowSelectable(item)) continue
			if (isRowSelected(item)) hasSelected = true
			else hasUnselected = true
			if (hasSelected && hasUnselected) return 'partSelected'
		}
		return hasSelected ? 'allSelected' : 'noneSelected'
	})

	const updateSelection = (items: Item[]) => emits('update:itemsSelected', items)

	/** 範圍內可以選的列各出現一次：已選的換成目前的物件、位置不變，其餘接在後面。範圍外與停用的列不動 */
	const selectRowsInRange = () => {
		const currentRows = new Map<string, Item[]>()
		for (const item of rowsInRange.value.filter(isRowSelectable)) {
			const key = getKey(item)
			const sameKeyRows = currentRows.get(key)
			if (sameKeyRows) sameKeyRows.push(item)
			else currentRows.set(key, [item])
		}
		const kept = selectedItems.value.flatMap((item) => {
			// 停用與否只看目前的列：選取裡可能是重新抓資料前的舊物件
			const rows = currentRows.get(getKey(item))
			return rows ? rows.splice(0, 1) : [item]
		})
		updateSelection([...kept, ...[...currentRows.values()].flat()])
	}

	const deselectRowsInRange = () => {
		const keys = new Set(rowsInRange.value.filter(isRowSelectable).map(getKey))
		updateSelection(selectedItems.value.filter((item) => !keys.has(getKey(item))))
	}

	const toggleSelectAll = (isChecked: boolean): void => {
		if (!hasSelectableRow.value) return
		if (isChecked) selectRowsInRange()
		else deselectRowsInRange()
	}

	const toggleSelectItem = (item: Item): void => {
		if (isRowDisabled(item)) return
		if (isRowSelected(item)) {
			const key = getKey(item)
			updateSelection(selectedItems.value.filter((selected) => getKey(selected) !== key))
			emits('deselectRow', item)
		} else {
			updateSelection([item, ...selectedItems.value])
			emits('selectRow', item)
		}
	}

	return { selectedItems, isRowSelected, isRowDisabled, hasSelectableRow, multipleSelectStatus, toggleSelectAll, toggleSelectItem }
}
