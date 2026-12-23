<template>
	<div class="vdt-checkbox" :class="!disabled ? 'vdt-checkbox--clickable' : 'vdt-checkbox--disabled'" @click.stop="handleClick">
		<input
			ref="input"
			type="checkbox"
			class="vdt-checkbox__native"
			:checked="isChecked"
			:disabled="disabled"
			:indeterminate.prop="isPartial"
			:aria-checked="isPartial ? 'mixed' : isChecked"
			@input.stop
			@change.stop />
		<div class="vdt-checkbox__box" :class="{ 'vdt-checkbox__box--checked': isChecked || isPartial }">
			<!-- Checkmark for checked state -->
			<svg v-show="isChecked && !isPartial" class="vdt-checkbox__icon" fill="none" viewBox="1 1 24 24" stroke="currentColor" stroke-width="3">
				<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
			</svg>

			<!-- Minus sign for partial state -->
			<svg v-show="isPartial" class="vdt-checkbox__icon" fill="none" viewBox="1 1 24 24" stroke="currentColor">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M20 12H4" />
			</svg>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from 'vue'

const props = withDefaults(
	defineProps<{
		checked: boolean
		partial: boolean
		disabled?: boolean
	}>(),
	{
		checked: false,
		partial: false,
		disabled: false,
	},
)

const isChecked = computed(() => props.checked)
const isPartial = computed(() => props.partial)

const emit = defineEmits(['change'])

const input = useTemplateRef('input')

const handleClick = (event: MouseEvent) => {
	// 空白鍵會直接點在 input 上。不能取消它的預設行為，否則瀏覽器會在重繪之後把 checked 還原成點擊前的值
	if (event.target !== input.value) event.preventDefault()
	if (props.disabled) return
	emit('change')
	void nextTick(syncNativeState)
}

/** 原生 input 會自行切換；以 props 為準重新同步，父層沒有採用這次變更時才不會不一致 */
const syncNativeState = () => {
	if (!input.value) return
	input.value.checked = props.checked
	input.value.indeterminate = props.partial
}
</script>
