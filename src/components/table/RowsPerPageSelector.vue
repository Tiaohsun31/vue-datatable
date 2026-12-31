<template>
	<div class="vdt-rows-per-page">
		<span :id="messageId">{{ message }}</span>
		<div ref="wrap" class="vdt-rows-select-wrap">
			<!-- Custom Select Button -->
			<!-- mousedown.prevent：Safari 點按鈕不會聚焦它，選單會先因失去焦點關閉，接著的 click 又打開 -->
			<button
				ref="button"
				type="button"
				class="vdt-rows-select"
				:class="{ 'vdt-rows-select--open': showList }"
				@mousedown.prevent
				@click="showList ? closeList() : openList()"
				@keydown.down.prevent="openList"
				@keydown.up.prevent="openList"
				aria-haspopup="listbox"
				:aria-expanded="showList"
				:aria-labelledby="`${messageId} ${valueId}`">
				<!-- Selected Value -->
				<span :id="valueId" class="vdt-rows-select__value">{{ modelValue }}</span>

				<!-- Dropdown Icon -->
				<span class="vdt-rows-select__caret">
					<IconCaretDown :class="{ 'vdt-rows-caret-up': showList }" />
				</span>
			</button>

			<!-- Dropdown Menu：焦點停在選單，以 aria-activedescendant 標示目前移到的選項 -->
			<Transition name="vdt-fade">
				<ul
					v-if="showList"
					ref="list"
					class="vdt-rows-menu"
					:class="{ 'vdt-rows-menu--top': opensUpward }"
					tabindex="-1"
					role="listbox"
					:aria-labelledby="messageId"
					:aria-activedescendant="activeIndex === -1 ? undefined : optionId(activeIndex)"
					@keydown="handleListKeydown"
					@focusout="handleFocusOut">
					<li
						v-for="(item, index) in rowsItems"
						:id="optionId(index)"
						:key="item"
						class="vdt-rows-option"
						:class="{ 'vdt-rows-option--selected': item === modelValue, 'vdt-rows-option--active': index === activeIndex }"
						role="option"
						:aria-selected="item === modelValue"
						@click="selectRows(item)">
						<!-- Option Text -->
						<span>{{ item }}</span>

						<!-- Selected Indicator -->
						<span v-if="item === modelValue" class="vdt-rows-option__check">
							<IconCheck />
						</span>
					</li>
				</ul>
			</Transition>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, useTemplateRef } from 'vue'

import { IconCaretDown, IconCheck } from '../icons'

const props = defineProps({
	modelValue: {
		type: Number,
		required: true,
	},
	rowsItems: {
		type: Array as () => number[],
		required: true,
	},
	message: {
		type: String,
		default: 'Rows per page:',
	},
})

const emit = defineEmits<{
	(e: 'update:modelValue', value: number): void
}>()

const id = `vdt-rows-${useId()}`
const messageId = `${id}-message`
const valueId = `${id}-value`
const optionId = (index: number) => `${id}-option-${index}`

// 變數不能與模板的 ref 同名：Vue 3.5.18 以前的開發模式會出現唯讀警告
const wrapRef = useTemplateRef('wrap')
const buttonRef = useTemplateRef('button')
const listRef = useTemplateRef('list')

/** 選單與按鈕的間距加上陰影的邊線（px） */
const MENU_GAP = 6

// State
const showList = ref(false)
const opensUpward = ref(false)
/** 以鍵盤移到的選項；按下 Enter 或空白鍵才會選取。記筆數而不是位置：選單開著時選項可能改變 */
const activeValue = ref<number>()
/** 移到的選項不見了就回到目前的筆數 */
const activeIndex = computed(() => {
	const index = props.rowsItems.indexOf(activeValue.value!)
	return index === -1 ? props.rowsItems.indexOf(props.modelValue) : index
})

/** 下方放不下選單，而且上方的空間較多 */
const shouldOpenUpward = () => {
	if (!buttonRef.value || !listRef.value) return false
	const { top, bottom } = buttonRef.value.getBoundingClientRect()
	const below = window.innerHeight - bottom
	return below < listRef.value.offsetHeight + MENU_GAP && top > below
}

const openList = async () => {
	if (showList.value) return
	opensUpward.value = false
	activeValue.value = props.modelValue
	showList.value = true
	await nextTick()
	opensUpward.value = shouldOpenUpward()
	listRef.value?.focus({ preventScroll: true })
	scrollToActive()
}

const closeList = () => {
	buttonRef.value?.focus({ preventScroll: true })
	showList.value = false
}

const selectRows = (value: number) => {
	emit('update:modelValue', value)
	closeList()
}

/** 選項很多時選單會捲動，移到的選項要看得到 */
const scrollToActive = () => {
	// jsdom 沒有 scrollIntoView
	listRef.value?.children[activeIndex.value]?.scrollIntoView?.({ block: 'nearest' })
}

const moveTo = async (index: number) => {
	activeValue.value = props.rowsItems[Math.min(Math.max(index, 0), props.rowsItems.length - 1)]
	await nextTick()
	scrollToActive()
}

const handleListKeydown = (event: KeyboardEvent) => {
	const actions: Record<string, () => void> = {
		ArrowDown: () => moveTo(activeIndex.value + 1),
		ArrowUp: () => moveTo(activeIndex.value - 1),
		Home: () => moveTo(0),
		End: () => moveTo(props.rowsItems.length - 1),
		Enter: selectActive,
		' ': selectActive,
		Escape: closeList,
	}
	const action = actions[event.key]
	if (!action) return
	event.preventDefault()
	// 只關閉選單，不連同外層的對話框一起關閉
	if (event.key === 'Escape') event.stopPropagation()
	action()
}

const selectActive = () => {
	const value = props.rowsItems[activeIndex.value]
	if (value === undefined) closeList()
	else selectRows(value)
}

// 只認自己的元素：同一頁可能有其他表格的選單
const handleClickOutside = (event: MouseEvent) => {
	if (!wrapRef.value?.contains(event.target as Node | null)) showList.value = false
}
// 焦點離開選單就關閉，包含以 Shift+Tab 回到按鈕
const handleFocusOut = (event: FocusEvent) => {
	if (!listRef.value?.contains(event.relatedTarget as Node | null)) showList.value = false
}

// Setup event listeners
onMounted(() => {
	document.addEventListener('click', handleClickOutside)
})

onBeforeUnmount(() => {
	document.removeEventListener('click', handleClickOutside)
})
</script>
