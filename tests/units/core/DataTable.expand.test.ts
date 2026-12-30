import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'Name', value: 'name' }]
const items = Array.from({ length: 5 }, (_, i) => ({ id: i + 1, name: `row-${i + 1}` }))

const mountTable = (props: Record<string, unknown> = {}) =>
	mount(DataTable, {
		props: { headers, items, itemKey: 'id', rowsPerPage: 2, rowsItems: [2], ...props },
		slots: { expand: '<div class="detail">detail</div>' },
	})

type Wrapper = ReturnType<typeof mountTable>
const expandedStates = (w: Wrapper) => w.findAll('.vdt-expand-btn').map((b) => b.attributes('aria-expanded'))

describe('DataTable row expansion', () => {
	it.each([1, 2])('expand button opens and closes a row on page %i', async (currentPage) => {
		const w = mountTable({ currentPage })

		await w.findAll('.vdt-expand-btn')[1].trigger('click')
		expect(expandedStates(w)).toEqual(['false', 'true'])

		await w.findAll('.vdt-expand-btn')[1].trigger('click')
		expect(expandedStates(w)).toEqual(['false', 'false'])
		expect(w.emitted('expandRow')).toHaveLength(1)
	})

	it('clickRowToExpand opens and closes a row on page 2', async () => {
		const w = mountTable({ currentPage: 2, clickRowToExpand: true })

		await w.findAll('.vdt-tbody-tr')[0].trigger('click')
		expect(expandedStates(w)).toEqual(['true', 'false'])

		await w.findAll('.vdt-tbody-tr')[0].trigger('click')
		expect(expandedStates(w)).toEqual(['false', 'false'])
	})

	it('expandRow reports the index across pages', async () => {
		const w = mountTable({ currentPage: 2 })
		await w.findAll('.vdt-expand-btn')[1].trigger('click')

		const [index, item] = w.emitted('expandRow')![0] as [number, { id: number }]
		expect(index).toBe(3)
		expect(item.id).toBe(4)
	})

	it('expands the clicked row when another row has identical content', async () => {
		const w = mountTable({ itemKey: undefined, items: [{ name: 'same' }, { name: 'same' }] })
		await w.findAll('.vdt-expand-btn')[1].trigger('click')
		expect(expandedStates(w)).toEqual(['false', 'true'])
	})

	it('keeps the same row expanded when rows are inserted, removed or edited', async () => {
		const w = mountTable({ rowsPerPage: 10 })
		await w.findAll('.vdt-expand-btn')[0].trigger('click')

		await w.setProps({ items: [{ id: 9, name: 'new' }, ...items] })
		expect(expandedStates(w).slice(0, 3)).toEqual(['false', 'true', 'false'])

		await w.setProps({ items: items.map((item) => ({ ...item, name: 'edited' })) })
		expect(expandedStates(w).slice(0, 2)).toEqual(['true', 'false'])

		await w.setProps({ items: items.slice(1) })
		expect(expandedStates(w)).not.toContain('true')
	})

	it('can collapse the expanded row after it moved', async () => {
		const w = mountTable({ rowsPerPage: 10 })
		await w.findAll('.vdt-expand-btn')[0].trigger('click')
		await w.setProps({ items: [{ id: 9, name: 'new' }, ...items] })
		await w.findAll('.vdt-expand-btn')[1].trigger('click')
		expect(expandedStates(w)).not.toContain('true')
		expect(w.emitted('expandRow')).toHaveLength(1)
	})

	it('clickRowToExpand does nothing without the expand slot', async () => {
		const w = mount(DataTable, { props: { headers, items, itemKey: 'id', clickRowToExpand: true } })
		await w.findAll('.vdt-tbody-tr')[0].trigger('click')
		expect(w.emitted('expandRow')).toBeUndefined()
		expect(w.find('.vdt-expand-row').exists()).toBe(false)
		expect(w.emitted('clickRow')).toHaveLength(1)
	})

	it.each([true, false])('expanded content has the same background as its row (alternating=%s)', (alternating) => {
		const w = mountTable({ rowsPerPage: 10, alternating })
		const isSecondary = (selector: string) => w.findAll(selector).map((row) => row.classes().includes('bg-vdt-surface-secondary'))
		expect(isSecondary('.vdt-tbody-tr')).toEqual([false, alternating, false, alternating, false])
		expect(isSecondary('.vdt-expand-row')).toEqual(isSecondary('.vdt-tbody-tr'))
	})

	// [D10]：3.x 會讀這個欄位，在列還沒展開時就顯示載入條
	it('treats `expandLoading` as ordinary data of the host', () => {
		const html = (extra: object) => mountTable({ items: [{ id: 1, name: 'a', ...extra }] }).html()
		expect(html({ expandLoading: true })).toBe(html({}))
	})

	it('server-side mode collapses all rows after a reload', async () => {
		const w = mountTable({ serverOptions: { page: 1, rowsPerPage: 2 }, serverItemsLength: 5, items: items.slice(0, 2) })
		await w.findAll('.vdt-expand-btn')[0].trigger('click')
		await w.setProps({ loading: true })
		expect(expandedStates(w)).toEqual(['true', 'false'])
		await w.setProps({ loading: false })
		expect(expandedStates(w)).toEqual(['false', 'false'])
	})
})
