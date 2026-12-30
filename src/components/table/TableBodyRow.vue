<!-- components/table/BodyRow.vue -->
<template>
	<tr
		class="vdt-tbody-tr"
		:class="[
			{ 'bg-vdt-surface': !alternating || index % 2 === 0 },
			{ 'bg-vdt-surface-secondary': alternating && index % 2 === 1 },
			{ 'hover:bg-vdt-interactive-hover': !noHover },
			{ 'vdt-tbody-tr--border-cell': borderCell },
			{ 'vdt-tbody-tr--border-row': borderRow },
			getRowClassName(),
		]"
		@click.capture="$emit('click-capture', $event)"
		@click="handleRowClick"
		@dblclick="handleRowDoubleClick"
		@contextmenu="handleContextMenu">
		<template v-for="(column, columnIndex) in columns" :key="columnIndex">
			<TableBodyCell
				:column="column"
				:item="item"
				:index="index"
				:row-number="rowNumber"
				:is-selected="isSelected"
				:table-slots="tableSlots"
				:get-column-style="getColumnStyle"
				:get-fixed-column-classes="getFixedColumnClasses"
				:is-disabled="isDisabled"
				:is-expandable="isExpandable"
				:expand-label="expandLabel"
				:is-expanded="isExpanded"
				:select-label="selectLabel"
				:row-name-id="rowNameId"
				:is-row-name="columnIndex === rowNameIndex"
				:body-item-class-name="bodyItemClassName"
				@toggle-expand="(source) => $emit('toggle-expand', source, index, item)"
				@toggle-select="() => $emit('toggle-select', item)" />
		</template>
	</tr>
</template>

<script setup lang="ts">
import { computed, useId, type Slots } from 'vue'

import type { RenderColumn } from '../../types/internal'
import type { Item } from '../../types/public'
import TableBodyCell from './TableBodyCell.vue'

const props = defineProps<{
	item: Item
	index: number
	/** 跨頁的序號，從 1 起算 */
	rowNumber: number
	isSelected?: boolean
	/** 使用端傳給 DataTable 的 slot */
	tableSlots: Slots
	columns: RenderColumn[]
	alternating?: boolean
	noHover?: boolean
	borderRow?: boolean
	borderCell?: boolean
	bodyRowClassName?: string | ((item: Item, index: number) => string)
	isExpanded?: boolean
	isExpandable?: boolean
	isDisabled?: boolean
	expandLabel?: string
	selectLabel?: string
	getColumnStyle?: (column: string, type: 'td' | 'th') => string | undefined
	getFixedColumnClasses?: (column: string) => string[] | undefined
	bodyItemClassName?: string | ((column: string, index: number) => string)
}>()

const emit = defineEmits<{
	(e: 'click-capture', event: MouseEvent): void
	(e: 'click', event: MouseEvent, item: Item, index: number): void
	(e: 'dblclick', event: MouseEvent, item: Item, index: number): void
	(e: 'contextmenu', event: MouseEvent, item: Item): void
	(e: 'toggle-expand', source: unknown, index: number, item: Item): void
	(e: 'toggle-select', item: Item): void
}>()

// 不用 computed：使用端的列不是響應式時，就地修改後要跟著重繪更新
const getRowClassName = () => {
	if (typeof props.bodyRowClassName === 'function') {
		return props.bodyRowClassName(props.item, props.index)
	}
	return props.bodyRowClassName
}

// 勾選框的名稱要聽得出是哪一列：接上第一個資料欄的內容。放展開鈕的欄位沒有資料文字，略過
const rowNameIndex = computed(() =>
	props.columns.some(({ kind }) => kind === 'checkbox')
		? props.columns.findIndex(({ kind, hasExpandButton }) => kind === 'data' && !hasExpandButton)
		: -1,
)
const rowId = `vdt-row-name-${useId()}`
const rowNameId = computed(() => (rowNameIndex.value === -1 ? undefined : rowId))

const handleRowClick = (event: MouseEvent) => {
	emit('click', event, props.item, props.index)
}

const handleRowDoubleClick = (event: MouseEvent) => {
	emit('dblclick', event, props.item, props.index)
}

const handleContextMenu = (event: MouseEvent) => {
	emit('contextmenu', event, props.item)
}
</script>
