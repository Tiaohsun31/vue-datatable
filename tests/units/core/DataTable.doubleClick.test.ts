import { mount, type DOMWrapper } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [
	{ text: 'Name', value: 'name' },
	{ text: '', value: 'actions' },
]
const items = [
	{ id: 1, name: 'a' },
	{ id: 2, name: 'b' },
]

const button = (className: string, onClick: (event: MouseEvent) => void) => h('button', { class: className, onClick })

const mountTable = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) =>
	mount(DataTable, {
		props: { headers, items, itemKey: 'id', itemsSelected: [], clickEventType: 'double', ...props },
		slots: { expand: 'details', ...slots },
	} as never)

/** 瀏覽器雙擊時的事件順序 */
const doubleClick = async (target: Omit<DOMWrapper<Element>, 'exists'>) => {
	await target.trigger('click', { detail: 1 })
	await target.trigger('click', { detail: 2 })
	await target.trigger('dblclick', { detail: 2 })
}

describe('DataTable clickEventType="double"', () => {
	it('fires clickRow once for a double click on the row, and not for a single click', async () => {
		const w = mountTable()
		await w.get('.vdt-tbody-tr').trigger('click')
		expect(w.emitted('clickRow')).toBeUndefined()
		await doubleClick(w.findAll('.vdt-tbody-td')[2]!)
		expect(w.emitted('clickRow')).toHaveLength(1)
		expect(w.emitted('clickRow')![0]![0]).toMatchObject({ id: 1, name: 'a' })
	})

	it('fires for a dblclick without clicks, as dispatched in tests', async () => {
		const w = mountTable()
		await w.get('.vdt-tbody-tr').trigger('dblclick')
		expect(w.emitted('clickRow')).toHaveLength(1)
	})

	it('does not fire for an element that stops the click and replaces the row object', async () => {
		const slots = {
			'item-actions': ({ id }: { id: number }) =>
				button('star', (event) => {
					event.stopPropagation()
					void w.setProps({ items: (w.props('items') as typeof items).map((row) => (row.id === id ? { ...row } : row)) })
				}),
		}
		const w = mountTable({}, slots)
		await doubleClick(w.get('.star'))
		expect(w.emitted('clickRow')).toBeUndefined()
	})

	it('fires for such a dblclick on another row, after a click that did not reach the row', async () => {
		const w = mountTable()
		await w.get('.vdt-tbody .vdt-checkbox').trigger('click')
		await w.findAll('.vdt-tbody-tr')[1]!.trigger('dblclick')
		expect(w.emitted('clickRow')).toHaveLength(1)
	})

	// 點擊沒有傳到列時不算點列，雙擊也一樣
	it.each([
		['the built-in checkbox', '.vdt-tbody .vdt-checkbox', {}],
		['the built-in expand button', '.vdt-expand-btn', {}],
		['a custom expand button', '.custom', { 'expand-button': (p: { toggle: () => void }) => button('custom', () => p.toggle()) }],
		['an element that stops the click', '.custom', { 'item-actions': () => button('custom', (event) => event.stopPropagation()) }],
		['an element with the class `checkbox`', '.checkbox', { 'item-actions': () => h('i', { class: 'checkbox' }) }],
		['an element with the class `expand-button`', '.expand-button', { 'item-actions': () => h('i', { class: 'expand-button' }) }],
	])('does not fire for %s, but still does for the row afterwards', async (_, selector, slots) => {
		const w = mountTable({}, slots)
		await doubleClick(w.get(selector))
		expect(w.emitted('clickRow')).toBeUndefined()

		await doubleClick(w.findAll('.vdt-tbody-td')[2]!)
		expect(w.emitted('clickRow')).toHaveLength(1)
	})

	// 與單擊一致：自訂的勾選框照常觸發 clickRow
	it.each(['single', 'double'])('fires for a custom checkbox (%s)', async (clickEventType) => {
		const slots = { 'selection-checkbox': (p: { toggleSelectItem: () => void }) => button('custom', () => p.toggleSelectItem()) }
		const w = mountTable({ clickEventType }, slots)
		if (clickEventType === 'single') await w.get('.custom').trigger('click')
		else await doubleClick(w.get('.custom'))
		expect(w.emitted('clickRow')).toHaveLength(1)
	})
})
