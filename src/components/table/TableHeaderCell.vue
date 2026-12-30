<!-- components/table/TableHeaderCell.vue -->
<template>
	<th
		:style="columnStyle"
		class="vdt-thead-th group"
		:class="[
			{
				'vdt-thead-th--sortable': header.sortable,
				'vdt-thead-th--fixed-left': header.value === lastLeftFixedColumn,
				'vdt-thead-th--fixed-right': header.value === firstRightFixedColumn,
			},
			header.sortable && {
				'vdt-thead-th--sorted': header.sortType && ['desc', 'asc'].includes(header.sortType),
			},
			typeof headerItemClassName === 'string' ? headerItemClassName : headerItemClassName(header as Header, index + 1),
		]"
		:aria-sort="ariaSort"
		:tabindex="header.sortable ? 0 : undefined"
		@click.stop="handleHeaderClick(header)"
		@keydown.enter.self.prevent="handleHeaderClick(header)"
		@keydown.space.self.prevent="handleHeaderClick(header)">
		<!-- Checkbox Header -->
		<MultipleSelectCheckBox
			v-if="header.text === 'checkbox'"
			:disabled="areAllVisibleRowsDisabled"
			:status="multipleSelectStatus"
			:label="selectAllLabel"
			@change="$emit('toggleSelectAll', $event)" />

		<!-- Regular Header Content -->
		<div v-else class="vdt-thead-th__content">
			<!-- Header Slots -->
			<slot :name="getHeaderSlotName(header)" v-bind="{ header, index, sortable: !!header.sortable, sortType: header.sortType || 'none' }">
				<span>{{ header.text }}</span>
			</slot>

			<!-- Sort Icon -->
			<HeaderSortIcon v-if="header.sortable" :sort-type="header.sortType || 'none'" />

			<!-- Multi Sort Number -->
			<span v-if="multiSort && isMultiSorting(header.value)" class="vdt-sort-badge">
				{{ getMultiSortNumber(header.value) }}
			</span>
		</div>
	</th>
</template>

<script setup lang="ts">
import { type PropType, computed, useSlots } from 'vue'

import type { HeaderForRender, MultipleSelectStatus } from '../../types/internal'
import type { Header } from '../../types/public'
import { HeaderSortIcon } from '../icons'
import MultipleSelectCheckBox from '../selections/MultipleSelectCheckBox.vue'

const props = defineProps({
	header: {
		type: Object as PropType<HeaderForRender>,
		required: true,
	},
	index: {
		type: Number,
		required: true,
	},
	columnStyle: String,
	// lastFixedColumn: String,
	lastLeftFixedColumn: String,
	firstRightFixedColumn: String,
	headerItemClassName: {
		type: [String, Function] as PropType<string | ((header: Header, columnNumber: number) => string)>,
		default: '',
	},
	areAllVisibleRowsDisabled: Boolean,
	multipleSelectStatus: {
		type: String as PropType<MultipleSelectStatus>,
		default: 'noneSelected',
	},
	selectAllLabel: String,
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
	(e: 'headerClick', header: HeaderForRender): void
	(e: 'toggleSelectAll', checked: boolean): void
}>()

const slots = useSlots()

// 無障礙：可排序欄位回報 aria-sort
const ariaSort = computed<'ascending' | 'descending' | 'none' | undefined>(() => {
	if (!props.header.sortable) return undefined
	if (props.header.sortType === 'asc') return 'ascending'
	if (props.header.sortType === 'desc') return 'descending'
	return 'none'
})

const getHeaderSlotName = (header: Header) => {
	const slotNames = [`header-${header.value}`, `header-${header.value.toLowerCase()}`, 'header']

	return slotNames.find((name) => slots[name]) || 'header'
}

const handleHeaderClick = (header: HeaderForRender) => {
	if (header.sortable && header.sortType) {
		emit('headerClick', header)
	}
}
</script>
