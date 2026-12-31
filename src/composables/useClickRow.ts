import { type Ref, type ComputedRef } from 'vue'

import type { DataTableEmitFn } from '../types/events'
import type { DataTableProps, Item } from '../types/public'

export interface UseClickRowOptions {
	clickEventType: Ref<DataTableProps['clickEventType']>
	isMultipleSelectable: ComputedRef<boolean>
	showIndex: Ref<boolean>
	isItemDisabled: (item: Item) => boolean
	isRowSelected: (item: Item) => boolean
	clickRowToExpand: Ref<boolean>
	clickRowToSelect: Ref<boolean>
	toggleRowExpanded: (item: Item, indexInPage: number, event: Event) => void
	toggleSelectItem: (item: Item) => void
	emits: DataTableEmitFn
}

export default function useClickRow(options: UseClickRowOptions) {
	const {
		clickEventType,
		isMultipleSelectable,
		showIndex,
		isItemDisabled,
		isRowSelected,
		clickRowToExpand,
		clickRowToSelect,
		toggleRowExpanded,
		toggleSelectItem,
		emits,
	} = options

	const prepareRowEventData = (item: Item, index: number) => {
		const rowData = { ...item }

		if (isMultipleSelectable.value) rowData.isSelected = isRowSelected(item)
		if (showIndex.value) rowData.indexInCurrentPage = index + 1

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

	// 雙擊與單擊一致：點擊沒有傳到列（內建 checkbox、展開鈕、使用端的 @click.stop），接著的 dblclick 也不算點列。
	// 記錄「被擋下的點擊」而不是「傳到列的點擊」：使用端的測試常只觸發 dblclick，前面沒有 click
	// 記 <tr> 而不是列的物件：使用端可能在點擊時換成新的物件
	let stoppedClickRow: EventTarget | null = null
	const handleRowClickCapture = (event: MouseEvent) => {
		stoppedClickRow = event.currentTarget
	}

	const handleRowClick = (event: MouseEvent, item: Item, index: number) => {
		// 內建 checkbox 與展開鈕已自行阻止冒泡；這裡保留給以這兩個 class 標記自訂元素的使用端
		// 只看列裡面的：表格外層也可能有這兩個 class
		const marker = (event.target as HTMLElement).closest('.checkbox, .expand-button')
		if (marker && (event.currentTarget as HTMLElement).contains(marker)) return
		stoppedClickRow = null

		// 處理點擊展開
		if (clickRowToExpand.value) {
			toggleRowExpanded(item, index, event)
		}

		// 處理點擊選擇
		if (clickRowToSelect.value && isMultipleSelectable.value) {
			toggleSelectByRow(event, item)
		}

		// 觸發點擊事件
		if (clickEventType.value === 'single') {
			const clickRowArgument = prepareRowEventData(item, index)
			emits('clickRow', clickRowArgument, event)
		}
	}

	const handleRowDoubleClick = (event: MouseEvent, item: Item, index: number) => {
		if (clickEventType.value === 'double' && stoppedClickRow !== event.currentTarget) {
			const clickRowArgument = prepareRowEventData(item, index)
			emits('clickRow', clickRowArgument, event)
		}
	}

	const handleRowContextMenu = (event: MouseEvent, item: Item, index: number) => {
		const clickRowArgument = prepareRowEventData(item, index)
		emits('contextmenuRow', clickRowArgument, event)
	}

	return {
		handleRowClickCapture,
		handleRowClick,
		handleRowDoubleClick,
		handleRowContextMenu,
		handleCheckboxToggle,
	}
}
