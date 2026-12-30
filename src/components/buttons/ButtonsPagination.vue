<template>
	<div class="vdt-pagination vdt-pagination-buttons">
		<!-- 以頁碼當 key：換頁後焦點留在使用者選的那一頁，不會落到同一格的其他頁碼 -->
		<template v-for="(page, i) in visiblePages" :key="page === null ? `omission-${i}` : `page-${page}`">
			<!-- 不用 <button>：Tailwind 3 等重置樣式會把按鈕背景設為透明，目前頁會變成白底白字 -->
			<div
				v-if="page !== null"
				role="button"
				tabindex="0"
				class="vdt-pagination-item"
				:class="page === currentPaginationNumber ? 'vdt-pagination-item--active' : 'vdt-pagination-item--button'"
				:aria-current="page === currentPaginationNumber ? 'page' : undefined"
				@click="changePage(page)"
				@keydown.enter.prevent="changePage(page)"
				@keydown.space.prevent="changePage(page)">
				<span class="vdt-pagination-item__label">
					{{ page }}
				</span>
			</div>

			<div v-else class="vdt-pagination-item vdt-pagination-item--omission">
				<IconEllipsis />
			</div>
		</template>
	</div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'

import { IconEllipsis } from '../icons'

const props = defineProps<{
	maxPaginationNumber: number
	currentPaginationNumber: number
}>()

const emits = defineEmits<{ updatePage: [page: number] }>()

const changePage = (page: number) => {
	if (page !== props.currentPaginationNumber) emits('updatePage', page)
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

/** 要顯示的頁碼，null 是省略號。超過 7 頁時固定佔 7 格 */
const visiblePages = computed((): (number | null)[] => {
	const max = props.maxPaginationNumber
	// server 模式的頁碼由使用端決定，可能超出總頁數：不列出不存在的頁
	const current = Math.min(props.currentPaginationNumber, max)
	if (max <= 7) return range(1, max)
	if (current <= 2 || current >= max - 1) return [...range(1, 3), null, ...range(max - 2, max)]
	if (current <= 4) return [...range(1, 5), null, max]
	if (current >= max - 3) return [1, null, ...range(max - 4, max)]
	return [1, null, current - 1, current, current + 1, null, max]
})
</script>
