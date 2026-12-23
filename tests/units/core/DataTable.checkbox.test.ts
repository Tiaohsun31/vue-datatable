import { mount } from '@vue/test-utils'
import { describe, it, expect, vi } from 'vitest'
import { nextTick } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'Name', value: 'name' }]
const items = [
	{ id: 1, name: 'a' },
	{ id: 2, name: 'b' },
]

const mountTable = (itemsSelected: typeof items) => mount(DataTable, { props: { headers, items, itemKey: 'id', itemsSelected } })
type Wrapper = ReturnType<typeof mountTable>
const native = (w: Wrapper, area: string) => w.get(`${area} input`).element as HTMLInputElement

// 對 input 呼叫 click() 等同在它上面按空白鍵
describe('DataTable built-in checkbox native state', () => {
	it('goes back to the prop value when the parent ignores the change', async () => {
		const w = mountTable([])
		native(w, '.vdt-tbody').click()
		await nextTick()
		expect(w.emitted('update:itemsSelected')).toHaveLength(1)
		expect(native(w, '.vdt-tbody').checked).toBe(false)
	})

	it('keeps the partial state when the parent ignores select-all', async () => {
		const w = mountTable([items[0]])
		native(w, '.vdt-thead').click()
		await nextTick()
		expect(native(w, '.vdt-thead').indeterminate).toBe(true)
	})

	it('does not leak native input / change events', () => {
		const w = mountTable([])
		const listener = vi.fn<() => void>()
		for (const type of ['input', 'change']) w.element.addEventListener(type, listener)
		document.body.append(w.element)
		native(w, '.vdt-tbody').click()
		w.unmount()
		expect(listener).not.toHaveBeenCalled()
	})
})
