<template>
	<thead v-if="columns.length && !hideHeader" class="vdt-thead" :class="{ 'vdt-thead--sticky': fixedHeader }">
		<tr class="vdt-thead-tr" :class="[{ 'vdt-thead-tr--border-cell': borderCell }]">
			<TableHeaderCell
				v-for="(column, index) in columns"
				:key="column.key"
				:column="column"
				:index="index"
				:column-style="getColumnStyle(column, 'th')"
				:fixed-column="fixedColumns.get(column.key)"
				:header-item-class-name="headerItemClassName"
				:has-selectable-row="hasSelectableRow"
				:table-slots="tableSlots"
				:multiple-select-status="multipleSelectStatus"
				:select-all-label="selectAllLabel"
				:expand-column-label="expandColumnLabel"
				:multi-sort="multiSort"
				:is-multi-sorting="isMultiSorting"
				:get-multi-sort-number="getMultiSortNumber"
				@header-click="handleHeaderClick"
				@toggle-select-all="toggleSelectAll" />
		</tr>
	</thead>
</template>

<script setup lang="ts">
import { type PropType, type Slots } from 'vue'

import type { FixedColumn } from '../../composables/useFixedColumn'
import type { RenderColumn, MultipleSelectStatus } from '../../types/internal'
import type { Header } from '../../types/public'
import TableHeaderCell from './TableHeaderCell.vue'

defineProps({
	/** 使用端傳給 DataTable 的 slot */
	tableSlots: { type: Object as PropType<Slots>, required: true },
	columns: {
		type: Array as PropType<RenderColumn[]>,
		required: true,
	},
	hideHeader: Boolean,
	fixedHeader: Boolean,
	borderCell: Boolean,
	fixedColumns: { type: Map as PropType<Map<string, FixedColumn>>, required: true },
	headerItemClassName: {
		type: [String, Function] as PropType<string | ((header: Header, columnNumber: number) => string)>,
		default: '',
	},
	hasSelectableRow: Boolean,
	multipleSelectStatus: String as PropType<MultipleSelectStatus>,
	selectAllLabel: String,
	expandColumnLabel: String,
	multiSort: Boolean,
	isMultiSorting: {
		type: Function as PropType<(headerText: string) => boolean>,
		required: true,
	},
	getMultiSortNumber: {
		type: Function as PropType<(headerText: string) => number | false>,
		required: true,
	},
	getColumnStyle: {
		type: Function as PropType<(column: RenderColumn, type: 'td' | 'th') => string | undefined>,
		required: true,
	},
})

const emit = defineEmits<{
	(e: 'headerClick', column: RenderColumn): void
	(e: 'toggleSelectAll', checked: boolean): void
}>()

const handleHeaderClick = (column: RenderColumn) => {
	emit('headerClick', column)
}

const toggleSelectAll = (checked: boolean) => {
	emit('toggleSelectAll', checked)
}
</script>
