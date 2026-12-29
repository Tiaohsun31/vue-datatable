<!-- components/table/TableBodyCell.vue -->
<template>
	<td
		:id="isRowName ? rowNameId : undefined"
		class="vdt-tbody-td"
		:class="[{ 'vdt-tbody-td--clickable': column === 'expand' && expandColumn === '' }, ...fixedColumnClasses, cellClassName]"
		:style="cellStyle"
		:data-vdt-checkbox-cell="column === 'checkbox' ? '' : undefined"
		@click="handleCellClick">
		<!-- Selection Checkbox -->
		<template v-if="column === 'checkbox'">
			<slot name="selection-checkbox" v-bind="{ item, index, isSelected: !!item.checkbox, isDisabled, toggleSelectItem: handleToggleSelect }">
				<SingleSelectCheckbox
					:checked="!!item.checkbox"
					:disabled="isDisabled"
					:label="selectLabel"
					:label-suffix-id="rowNameId"
					@change="handleToggleSelect" />
			</slot>
		</template>

		<!-- Expand Button -->
		<template v-else-if="isExpandColumn">
			<slot name="expand-button" v-bind="{ item, expanded: isExpanded, toggle: handleExpandToggle }">
				<button @click.stop="handleExpandToggle" class="vdt-expand-btn" type="button" :aria-expanded="!!isExpanded" :aria-label="expandLabel">
					<IconExpand :class="{ 'vdt-rotate-90': isExpanded }" />
				</button>
			</slot>
		</template>

		<!-- Default Content -->
		<template v-else>
			<slot :name="`item-${column}`" v-bind="item">
				<slot :name="`item-${column.toLowerCase()}`" v-bind="item">
					<slot name="item" v-bind="{ column, item }">
						{{ generateColumnContent(column, item) }}
					</slot>
				</slot>
			</slot>
		</template>
	</td>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { Item } from '../../types/public'
import { generateColumnContent } from '../../utils/itemValue'
import { IconExpand } from '../icons'
import SingleSelectCheckbox from '../selections/SingleSelectCheckBox.vue'

const props = defineProps<{
	column: string
	item: Item
	index: number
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
		return props.bodyItemClassName(props.column, props.index)
	}
	return props.bodyItemClassName
})

const isExpandColumn = computed(() => props.column === 'expand' || props.column === props.expandColumn)

const columnStyle = computed(() => {
	if (props.getColumnStyle) {
		return props.getColumnStyle(props.column, 'td')
	}
	return undefined
})

const fixedColumnClasses = computed(() => {
	if (props.getFixedColumnClasses) {
		return props.getFixedColumnClasses(props.column) || []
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

const handleCellClick = (event: MouseEvent) => {
	if (isExpandColumn.value && props.expandColumn === '') {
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
