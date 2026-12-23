import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'Name', value: 'name', sortable: true }]
const items = [{ name: 'Bob' }, { name: 'Alice' }]

const press = (element: Element, key: string) => {
	const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
	element.dispatchEvent(event)
	return event.defaultPrevented
}

describe('DataTable header keyboard', () => {
	it.each(['Enter', ' '])('sorts when the header cell itself has focus: %j', (key) => {
		const w = mount(DataTable, { props: { headers, items } })
		expect(press(w.get('.vdt-thead-th').element, key)).toBe(true)
		expect(w.emitted('updateSort')).toHaveLength(1)
	})

	// 攔截後，表頭 slot 裡的輸入框打不出空格，全選 checkbox 也無法用空白鍵切換
	it.each(['Enter', ' '])('leaves keys pressed inside the header content alone: %j', (key) => {
		const w = mount(DataTable, { props: { headers, items }, slots: { 'header-name': '<input class="search" />' } })
		expect(press(w.get('.search').element, key)).toBe(false)
		expect(w.emitted('updateSort')).toBeUndefined()
	})
})
