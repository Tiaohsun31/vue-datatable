import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'

import DataTable from '../core/DataTable.vue'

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
})
