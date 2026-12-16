// useClickRow.ts
import { type Ref, type ComputedRef } from 'vue'

import type { ClickEventType, DataTableEmitFn } from '../types/internal'
import type { Item } from '../types/public'

export interface UseClickRowOptions {
	clickEventType: Ref<ClickEventType>
	isMultipleSelectable: ComputedRef<boolean>
	showIndex: Ref<boolean>
	isItemDisabled: (item: Item) => boolean
	clickRowToExpand: Ref<boolean>
	clickRowToSelect: Ref<boolean>
	handleExpandToggle: (expandingItemIndex: number, expandingItem: Item, event: Event) => void
	toggleSelectItem: (item: Item) => void
	emits: DataTableEmitFn
}

export default function useClickRow(options: UseClickRowOptions) {
	const {
		clickEventType,
		isMultipleSelectable,
		showIndex,
		isItemDisabled,
		clickRowToExpand,
		clickRowToSelect,
		handleExpandToggle,
		toggleSelectItem,
		emits,
	} = options

	const prepareRowEventData = (item: Item, index: number) => {
		const rowData = { ...item }

		if (isMultipleSelectable.value) {
			delete rowData.checkbox
			rowData.isSelected = item.checkbox
		}

		if (showIndex.value) {
			delete rowData.index
			rowData.indexInCurrentPage = index + 1
		}

		return rowData
	}

	// selection-checkbox slot 的自訂 checkbox 不會阻止冒泡，同一次點擊會同時觸發 toggleSelectItem 與
	// 點列選取。以下兩個變數讓一次點擊只切換一次，並保留「checkbox 只顯示狀態、靠點列選取」的用法。
	let checkboxToggleEvent: Event | undefined // 已由 checkbox 切換的 click
	let rowToggleTarget: EventTarget | null = null // 已由點列切換的 click 目標

	/** checkbox（內建或 selection-checkbox slot）切換選取 */
	const handleCheckboxToggle = (item: Item) => {
		if (isItemDisabled(item)) return

		// slot 的 toggleSelectItem 不帶參數，只能由 window.event 得知目前的事件
		const event = window.event
		// 原生 checkbox 的 change 在 click 冒泡到列之後才觸發，該次點擊已由點列切換
		const isNativeChange = event?.type === 'change' || event?.type === 'input'
		const isAlreadyToggled = isNativeChange && event.target === rowToggleTarget
		rowToggleTarget = null
		if (isAlreadyToggled) return

		checkboxToggleEvent = event
		toggleSelectItem(item)
	}

	/** 點在 checkbox 欄的 label：瀏覽器會再對它的控制項觸發一次 click，由那一次處理 */
	const willForwardClick = (event: MouseEvent): boolean => {
		const target = event.target as HTMLElement
		if (event.defaultPrevented || !target.closest('[data-vdt-checkbox-cell]')) return false
		const control = target.closest('label')?.control
		return !!control && !control.contains(target) && !(control as HTMLInputElement).disabled
	}

	const toggleSelectByRow = (event: MouseEvent, item: Item) => {
		if (isItemDisabled(item) || event === checkboxToggleEvent || willForwardClick(event)) return
		rowToggleTarget = event.target
		toggleSelectItem(item)
	}

	const handleRowClick = (event: MouseEvent, item: Item, index: number) => {
		// 內建 checkbox 與展開鈕已自行阻止冒泡；這裡保留給以這兩個 class 標記自訂元素的使用端
		if ((event.target as HTMLElement).closest('.checkbox, .expand-button')) {
			return
		}

		// 處理點擊展開
		if (clickRowToExpand.value) {
			handleExpandToggle(index, item, event)
		}

		// 處理點擊選擇
		if (clickRowToSelect.value) {
			toggleSelectByRow(event, item)
		}

		// 觸發點擊事件
		if (clickEventType.value === 'single') {
			const clickRowArgument = prepareRowEventData(item, index)
			emits('clickRow', clickRowArgument, event)
		}
	}

	const handleRowDoubleClick = (event: MouseEvent, item: Item, index: number) => {
		if (clickEventType.value === 'double') {
			const clickRowArgument = prepareRowEventData(item, index)
			emits('clickRow', clickRowArgument, event)
		}
	}

	const handleRowContextMenu = (event: MouseEvent, item: Item) => {
		const clickRowArgument = prepareRowEventData(item, -1) // context menu 不需要 index
		emits('contextmenuRow', clickRowArgument, event)
	}

	return {
		handleRowClick,
		handleRowDoubleClick,
		handleRowContextMenu,
		handleCheckboxToggle,
	}
}
