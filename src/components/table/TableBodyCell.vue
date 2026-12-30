<!-- components/table/TableBodyCell.vue -->
<template>
	<td
		:id="isRowName ? rowNameId : undefined"
		class="vdt-tbody-td"
		:class="[{ 'vdt-tbody-td--clickable': column.kind === 'expand' }, ...fixedColumnClasses, cellClassName]"
		:style="cellStyle"
		:data-vdt-checkbox-cell="column.kind === 'checkbox' ? '' : undefined"
		@click="handleCellClick">
		<!-- Selection Checkbox -->
		<SlotOutlet v-if="column.kind === 'checkbox'" :slots="tableSlots" :candidates="slotCandidates">
			<SingleSelectCheckbox
				:checked="!!isSelected"
				:disabled="isDisabled"
				:label="selectLabel"
				:label-suffix-id="rowNameId"
				@change="handleToggleSelect" />
		</SlotOutlet>

		<!-- Expand Button -->
		<SlotOutlet v-else-if="isExpandColumn" :slots="tableSlots" :candidates="slotCandidates">
			<button @click.stop="handleExpandToggle" class="vdt-expand-btn" type="button" :aria-expanded="!!isExpanded" :aria-label="expandLabel">
				<IconExpand :class="{ 'vdt-rotate-90': isExpanded }" />
			</button>
		</SlotOutlet>

		<!-- Default Content -->
		<SlotOutlet v-else-if="slotCandidates.length" :slots="tableSlots" :candidates="slotCandidates">{{ getContent() }}</SlotOutlet>
		<template v-else>{{ getContent() }}</template>
	</td>
</template>

<script setup lang="ts">
import { computed, type Slots } from 'vue'

import type { RenderColumn } from '../../types/internal'
import type { Item } from '../../types/public'
import { generateColumnContent } from '../../utils/itemValue'
import { IconExpand } from '../icons'
import SingleSelectCheckbox from '../selections/SingleSelectCheckBox.vue'
import SlotOutlet, { type SlotCandidate } from '../SlotOutlet'

const props = defineProps<{
	column: RenderColumn
	item: Item
	index: number
	/** 跨頁的序號，從 1 起算 */
	rowNumber: number
	isSelected?: boolean
	/** 使用端傳給 DataTable 的 slot */
	tableSlots: Slots
	style?: string
	isDisabled?: boolean
	expandColumn?: string
	expandLabel?: string
	selectLabel?: string
	/** 第一個資料欄的儲存格 id，勾選框的名稱會接上它的內容 */
	rowNameId?: string
	isRowName?: boolean
	isExpanded?: boolean
	bodyItemClassName?: string | ((column: string, index: number) => string)
	getColumnStyle?: (column: string, type: 'td' | 'th') => string | undefined
	getFixedColumnClasses?: (column: string) => string[] | undefined
}>()

const emit = defineEmits<{
	(e: 'toggle-select'): void
	(e: 'toggle-expand', event: MouseEvent): void
}>()

const isDisabled = computed(() => props.isDisabled ?? false)

const cellClassName = computed(() => {
	if (typeof props.bodyItemClassName === 'function') {
		return props.bodyItemClassName(props.column.header.value, props.index)
	}
	return props.bodyItemClassName
})

const isExpandColumn = computed(
	() => props.column.kind === 'expand' || (props.column.kind === 'data' && props.column.header.value === props.expandColumn),
)

const columnStyle = computed(() => {
	if (props.getColumnStyle) {
		return props.getColumnStyle(props.column.header.value, 'td')
	}
	return undefined
})

const fixedColumnClasses = computed(() => {
	if (props.getFixedColumnClasses) {
		return props.getFixedColumnClasses(props.column.header.value) || []
	}
	return []
})

const cellStyle = computed(() => {
	// 基本樣式
	let baseStyle = props.style || ''

	// 欄寬與固定位置樣式
	if (columnStyle.value) {
		baseStyle += columnStyle.value
	}

	// 確保背景色與父元素一致
	if (fixedColumnClasses.value.length > 0) {
		// 只有在是固定列時才需要添加此樣式
		baseStyle += ' background-color: inherit;'
	}

	return baseStyle
})

// 不用 computed：使用端的列不是響應式時，就地修改後要跟著重繪更新
const getContent = () => (props.column.kind === 'index' ? props.rowNumber : generateColumnContent(props.column.header.value, props.item))

const getColumnSlots = (): SlotCandidate[] => {
	const { item, index, column } = props
	if (column.kind === 'checkbox') {
		const data = { item, index, isSelected: !!props.isSelected, isDisabled: isDisabled.value, toggleSelectItem: handleToggleSelect }
		return [{ name: 'selection-checkbox', data }]
	}
	if (isExpandColumn.value) return [{ name: 'expand-button', data: { item, expanded: !!props.isExpanded, toggle: handleExpandToggle } }]

	const { value } = column.header
	// 只有序號欄收到加上序號的複本，其餘都是使用端原本的列（[D14]）
	const row = column.kind === 'index' ? { ...item, index: props.rowNumber } : item
	const names = new Set([`item-${value}`, `item-${value.toLowerCase()}`])
	return [...Array.from(names, (name) => ({ name, data: row })), { name: 'item', data: { column: value, item: row } }]
}

const slotCandidates = computed(() => getColumnSlots().filter(({ name }) => props.tableSlots[name]))

const handleCellClick = (event: MouseEvent) => {
	if (props.column.kind === 'expand') {
		emit('toggle-expand', event)
	}
}

const handleExpandToggle = (event: MouseEvent) => {
	emit('toggle-expand', event)
}

const handleToggleSelect = () => {
	emit('toggle-select')
}
</script>
