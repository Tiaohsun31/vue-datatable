<template>
	<div class="vdt-pagination-info">
		{{ `${currentPageFirstIndex}–${currentPageLastIndex}` }}
		{{ rowsOfPageSeparatorMessage }} {{ totalItemsLength }}
	</div>
</template>

<script setup lang="ts">
defineProps<{
	currentPageFirstIndex: number
	currentPageLastIndex: number
	totalItemsLength: number
	rowsOfPageSeparatorMessage: string
}>()
</script>
