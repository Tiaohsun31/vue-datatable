<template>
	<span :key="sortType" class="vdt-sort-icon" :class="{ 'vdt-sort-icon--inactive': sortType === 'none' }">
		<IconSortNone v-if="sortType === 'none'" />
		<IconSort v-else :class="{ 'vdt-rotate-180': sortType === 'desc' }" />
	</span>
</template>

<script setup lang="ts">
import IconSort from './IconSort.vue'
import IconSortNone from './IconSortNone.vue'

defineProps<{
	sortType: 'asc' | 'desc' | 'none'
}>()
</script>
