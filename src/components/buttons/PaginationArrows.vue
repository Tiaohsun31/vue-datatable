<template>
	<div class="vdt-pagination vdt-pagination-arrows" role="navigation" :aria-label="labels.navigation">
		<!-- Previous Page Button -->
		<button type="button" class="vdt-pagination-arrow" :disabled="isFirstPage" @click="emits('clickPrevPage')" :aria-label="labels.previous">
			<IconPrevPage></IconPrevPage>
		</button>

		<!-- Pagination Buttons (if slot provided) -->
		<slot name="buttonsPagination"></slot>

		<!-- Next Page Button -->
		<button type="button" class="vdt-pagination-arrow" :disabled="isLastPage" @click="emits('clickNextPage')" :aria-label="labels.next">
			<IconNextPage></IconNextPage>
		</button>
	</div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'

import type { PaginationLabels } from '../../types/internal'
import { IconNextPage, IconPrevPage } from '../icons'

defineProps({
	labels: {
		type: Object as PropType<PaginationLabels>,
		required: true,
	},
	isFirstPage: {
		type: Boolean,
		required: true,
		default: false,
	},
	isLastPage: {
		type: Boolean,
		required: true,
		default: false,
	},
})

const emits = defineEmits(['clickPrevPage', 'clickNextPage'])
</script>
