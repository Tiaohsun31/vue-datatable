<!-- components/table/ExpandRow.vue -->
<template>
	<tr
		class="vdt-expand-row"
		:class="[getRowClassName(), { 'bg-vdt-surface-secondary': alternating && index % 2 === 1, 'vdt-expand-row--bordered': isExpanded }]">
		<td :colspan="columnsCount" class="vdt-expand-row__cell">
			<div class="vdt-expand-row__grid" :class="{ 'vdt-expand-row__grid--open': isExpanded }">
				<div class="vdt-expand-row__inner">
					<slot :isExpanded="isExpanded" :item="item" :index="index"> </slot>
				</div>
			</div>
		</td>
	</tr>
</template>

<script setup lang="ts">
import type { Item } from '../../types/public'

const props = defineProps<{
	item: Item
	index: number
	columnsCount: number
	alternating?: boolean
	isExpanded: boolean
	bodyExpandRowClassName?: string | ((item: Item, index: number) => string)
}>()

// 不用 computed：理由同 TableBodyRow
const getRowClassName = () => {
	if (typeof props.bodyExpandRowClassName === 'function') {
		return props.bodyExpandRowClassName(props.item, props.index)
	}
	return props.bodyExpandRowClassName
}
</script>
