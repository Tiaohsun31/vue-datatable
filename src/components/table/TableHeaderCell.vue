<template>
	<th
		:style="columnStyle"
		class="vdt-thead-th group"
		:class="[
			{
				'vdt-thead-th--sortable': header.sortable,
				'vdt-thead-th--fixed-left': fixedColumn?.isEdge && fixedColumn.position === 'left',
				'vdt-thead-th--fixed-right': fixedColumn?.isEdge && fixedColumn.position === 'right',
			},
			header.sortable && {
				'vdt-thead-th--sorted': column.sortType !== 'none',
			},
			typeof headerItemClassName === 'string' ? headerItemClassName : headerItemClassName(header, index + 1),
		]"
		:aria-sort="ariaSort"
		:tabindex="header.sortable ? 0 : undefined"
		@click="handleHeaderClick"
		@keydown.enter.self.prevent="handleHeaderClick"
		@keydown.space.self.prevent="handleHeaderClick">
		<!-- Checkbox Header -->
		<MultipleSelectCheckBox
			v-if="column.kind === 'checkbox'"
			:disabled="!hasSelectableRow"
			:status="multipleSelectStatus"
			:label="selectAllLabel"
			@change="$emit('toggleSelectAll', $event)" />

		<!-- Regular Header Content -->
		<div v-else class="vdt-thead-th__content">
			<!-- Header Slots -->
			<SlotOutlet :slots="tableSlots" :candidates="slotCandidates">
				<!-- 展開鈕欄的表頭畫面上留白，名稱只給螢幕報讀器 -->
				<span v-if="column.kind === 'expand'" class="vdt-visually-hidden">{{ expandColumnLabel }}</span>
				<span v-else>{{ header.text }}</span>
			</SlotOutlet>

			<!-- Sort Icon -->
			<HeaderSortIcon v-if="header.sortable" :sort-type="column.sortType" />

			<!-- Multi Sort Number -->
			<span v-if="multiSort && isMultiSorting(column.field)" class="vdt-sort-badge">
				{{ getMultiSortNumber(column.field) }}
			</span>
		</div>
	</th>
</template>

<script setup lang="ts">
import { type PropType, computed, type Slots } from 'vue'

import type { FixedColumn } from '../../composables/useFixedColumn'
import type { RenderColumn, MultipleSelectStatus } from '../../types/internal'
import type { Header } from '../../types/public'
import { HeaderSortIcon } from '../icons'
import MultipleSelectCheckBox from '../selections/MultipleSelectCheckBox.vue'
import SlotOutlet from '../SlotOutlet'

const props = defineProps({
	/** 使用端傳給 DataTable 的 slot */
	tableSlots: { type: Object as PropType<Slots>, required: true },
	column: {
		type: Object as PropType<RenderColumn>,
		required: true,
	},
	index: {
		type: Number,
		required: true,
	},
	columnStyle: String,
	fixedColumn: Object as PropType<FixedColumn>,
	headerItemClassName: {
		type: [String, Function] as PropType<string | ((header: Header, columnNumber: number) => string)>,
		default: '',
	},
	hasSelectableRow: Boolean,
	multipleSelectStatus: {
		type: String as PropType<MultipleSelectStatus>,
		default: 'noneSelected',
	},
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
})

const emit = defineEmits<{
	(e: 'headerClick', column: RenderColumn): void
	(e: 'toggleSelectAll', checked: boolean): void
}>()

const header = computed(() => props.column.header)

// 無障礙：可排序欄位回報 aria-sort
const ariaSort = computed<'ascending' | 'descending' | 'none' | undefined>(() => {
	if (!header.value.sortable) return undefined
	return ({ asc: 'ascending', desc: 'descending', none: 'none' } as const)[props.column.sortType]
})

// 只用第一個有提供的 slot；它沒有輸出內容時顯示表頭文字
const slotCandidates = computed(() => {
	const { field } = props.column
	const name = [`header-${field}`, `header-${field.toLowerCase()}`, 'header'].find((name) => props.tableSlots[name])
	return name
		? [{ name, data: { header: header.value, index: props.index, sortable: !!header.value.sortable, sortType: props.column.sortType } }]
		: []
})

const handleHeaderClick = () => {
	if (header.value.sortable) emit('headerClick', props.column)
}
</script>
