<template>
	<div class="vdt-loading">
		<div v-for="i in 4" :key="i" class="vdt-loading__ring" :class="[`vdt-loading__ring--${(i - 1) * 150}`]"></div>
	</div>
</template>

<script setup lang="ts">
defineOptions({ name: 'VdtLoading' })
</script>
