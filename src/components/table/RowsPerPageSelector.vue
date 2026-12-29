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
					<svg
						:class="{ 'vdt-rows-caret-up': showList }"
						xmlns="http://www.w3.org/2000/svg"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
					</svg>
				</span>
			</button>

			<!-- Dropdown Menu：焦點停在選單，以 aria-activedescendant 標示目前移到的選項 -->
			<Transition name="vdt-fade">
				<ul
					v-if="showList"
					ref="list"
					class="vdt-rows-menu"
					:class="{ 'vdt-rows-menu--top': showInsideOfTable }"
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
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
							</svg>
						</span>
					</li>
				</ul>
			</Transition>
		</div>
	</div>
</template>

<script setup lang="ts">
import { inject, nextTick, onBeforeUnmount, onMounted, ref, useId, useTemplateRef } from 'vue'

import { dataTableKey } from '../../keys'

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

const wrap = useTemplateRef('wrap')
const button = useTemplateRef('button')
const list = useTemplateRef('list')

// State
const showList = ref(false)
const showInsideOfTable = ref(false)
/** 以鍵盤移到的選項；按下 Enter 或空白鍵才會選取 */
const activeIndex = ref(-1)

// Inject data table ref from parent
const dataTable = inject(dataTableKey)

const openList = async () => {
	if (showList.value) return
	if (dataTable?.value) {
		const { bottom } = dataTable.value.getBoundingClientRect()
		showInsideOfTable.value = window.innerHeight - bottom <= 100
	}
	activeIndex.value = props.rowsItems.indexOf(props.modelValue)
	showList.value = true
	await nextTick()
	list.value?.focus({ preventScroll: true })
	scrollToActive()
}

const closeList = () => {
	button.value?.focus({ preventScroll: true })
	showList.value = false
}

const selectRows = (value: number) => {
	emit('update:modelValue', value)
	closeList()
}

/** 選項很多時選單會捲動，移到的選項要看得到 */
const scrollToActive = () => {
	// jsdom 沒有 scrollIntoView
	list.value?.children[activeIndex.value]?.scrollIntoView?.({ block: 'nearest' })
}

const moveTo = async (index: number) => {
	activeIndex.value = Math.min(Math.max(index, 0), props.rowsItems.length - 1)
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

// 點擊或焦點移到選單以外就關閉。只認自己的元素：同一頁可能有其他表格的選單
const closeIfOutside = (target: EventTarget | null) => {
	if (!wrap.value?.contains(target as Node | null)) showList.value = false
}
const handleClickOutside = (event: MouseEvent) => closeIfOutside(event.target)
const handleFocusOut = (event: FocusEvent) => closeIfOutside(event.relatedTarget)

// Setup event listeners
onMounted(() => {
	document.addEventListener('click', handleClickOutside)
})

onBeforeUnmount(() => {
	document.removeEventListener('click', handleClickOutside)
})
</script>
