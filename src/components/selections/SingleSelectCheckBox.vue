<template>
	<BaseCheckbox
		:checked="checked"
		:disabled="disabled"
		:partial="false"
		:label="label"
		:label-suffix-id="labelSuffixId"
		@change="emits('change')" />
</template>

<script setup lang="ts">
import BaseCheckbox from './BaseCheckbox.vue'

const { checked = true, disabled = false } = defineProps<{ checked: boolean; disabled: boolean; label?: string; labelSuffixId?: string }>()

const emits = defineEmits(['change'])
</script>
