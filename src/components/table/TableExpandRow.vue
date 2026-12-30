<!-- components/table/ExpandRow.vue -->
<template>
	<!-- 收合時也保留外框：第一次展開的動畫要從收合的樣式開始 -->
	<tr
		class="vdt-expand-row"
		:class="[getRowClassName(), { 'bg-vdt-surface-secondary': alternating && index % 2 === 1, 'vdt-expand-row--bordered': isExpanded }]">
		<td :colspan="columnsCount" class="vdt-expand-row__cell">
			<div class="vdt-expand-row__grid" :class="{ 'vdt-expand-row__grid--open': isExpanded }">
				<div class="vdt-expand-row__inner">
					<slot v-if="hasContent" />
				</div>
			</div>
		</td>
	</tr>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import type { Item } from '../../types/public'

const props = defineProps<{
	item: Item
	index: number
	columnsCount: number
	alternating?: boolean
	isExpanded: boolean
	isExpandable: boolean
	/** 沒有 key 的列才有值，改變時表示同一個位置換了一列 */
	rowIdentity?: Item
	/** 自動收合的次數 */
	collapseCount: number
	bodyExpandRowClassName?: string | ((item: Item, index: number) => string)
}>()

// 第一次展開才建立內容，使用者收合後保留；自動收合、不能再展開，或位置換了一列時移除（[D13]）
const hasContent = ref(false)
watch(
	() => [props.isExpanded, props.isExpandable, props.rowIdentity, props.collapseCount] as const,
	([isExpanded, isExpandable, identity, count], previous) => {
		const [, , oldIdentity, oldCount] = previous ?? []
		if (isExpanded) hasContent.value = true
		else if (!isExpandable || identity !== oldIdentity || count !== oldCount) hasContent.value = false
	},
	{ immediate: true },
)

// 不用 computed：理由同 TableBodyRow
const getRowClassName = () => {
	if (typeof props.bodyExpandRowClassName === 'function') {
		return props.bodyExpandRowClassName(props.item, props.index)
	}
	return props.bodyExpandRowClassName
}
</script>
