import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { defineComponent, h, nextTick, reactive, ref, shallowRef, type Component, type Ref } from 'vue'

import DataTable from '@/core/DataTable.vue'
import type { Item } from '@/types/public'

const headers = [{ text: 'Name', value: 'name' }]
// 泛型元件的型別與 h() 的參數不相容
const Table = DataTable as unknown as Component

// 只有列或順序改變，或直接修改響應式的列，才觸發
describe('DataTable updatePageItems / updateTotalItems', () => {
	const rows = () => [
		{ id: 1, name: 'b' },
		{ id: 2, name: 'a' },
		{ id: 3, name: 'c' },
	]
	type Rows = Ref<Item[]>
	const mountRows = (items: Rows, props: Record<string, unknown> = {}) => {
		const state = reactive<Record<string, unknown>>({ headers: [{ ...headers[0], sortable: true }], itemKey: 'id', rowsPerPage: 2, ...props })
		const log: string[] = []
		const w = mount(
			defineComponent(
				() => () =>
					h(Table, {
						...state,
						items: items.value,
						onUpdatePageItems: (value: Item[]) => log.push(`page ${value.map((row) => row.id)}`),
						onUpdateTotalItems: (value: Item[]) => log.push(`total ${value.map((row) => row.id)}`),
					} as never),
			),
		)
		return { w, state, log }
	}

	it('stay silent when a row is selected or disabled, or the row numbers are switched on', async () => {
		const items = ref(rows())
		const { state, log } = mountRows(items, { itemsSelected: [] })
		state.itemsSelected = [items.value[0]]
		await nextTick()
		state.disabledRows = () => true
		await nextTick()
		state.showIndex = true
		await nextTick()
		expect(log).toEqual([])
	})

	it.each([
		['ref', ref],
		['shallowRef', shallowRef],
	])('stay silent when the array is new but rows and order are the same (%s)', async (_, create) => {
		const items = create(rows()) as Rows
		const { log } = mountRows(items)
		items.value = [...items.value]
		await nextTick()
		expect(log).toEqual([])
	})

	it('fire when the rows are new objects with the same content', async () => {
		const items = ref(rows()) as Rows
		const { log } = mountRows(items)
		items.value = rows()
		await nextTick()
		expect(log).toEqual(['page 1,2', 'total 1,2,3'])
	})

	it('hand out an array the handler may change without affecting the next comparison', async () => {
		const items = ref(rows()) as Rows
		let count = 0
		const change = (value: Item[]) => {
			count += 1
			value.length = 0
		}
		mount(
			defineComponent(
				() => () => h(Table, { headers, itemKey: 'id', items: items.value, onUpdatePageItems: change, onUpdateTotalItems: change } as never),
			),
		)
		items.value = rows()
		await nextTick()
		expect(count).toBe(2)
		items.value = [...items.value]
		await nextTick()
		expect(count).toBe(2)
	})

	it('fire once for an in-place edit, a push and a shallowRef array that was mutated and then replaced', async () => {
		const items = ref(rows()) as Rows
		const { log } = mountRows(items, { rowsPerPage: 25 })
		items.value[0]!.name = 'z'
		await nextTick()
		expect(log.splice(0)).toEqual(['page 1,2,3', 'total 1,2,3'])
		items.value.push({ id: 4, name: 'd' })
		await nextTick()
		expect(log.splice(0)).toEqual(['page 1,2,3,4', 'total 1,2,3,4'])

		const shallow = shallowRef(rows()) as Rows
		const second = mountRows(shallow, { rowsPerPage: 25 })
		shallow.value.push({ id: 4, name: 'd' })
		shallow.value = [...shallow.value]
		await nextTick()
		expect(second.log).toEqual(['page 1,2,3,4', 'total 1,2,3,4'])
	})

	it('a page change only fires updatePageItems; sorting fires both', async () => {
		const { w, log } = mountRows(ref(rows()) as Rows)
		;(w.findComponent(Table).vm as unknown as { nextPage: () => void }).nextPage()
		await nextTick()
		expect(log.splice(0)).toEqual(['page 3'])
		await w.get('.vdt-thead-th').trigger('click')
		expect(log).toContain('total 2,1,3')
	})

	it('updateTotalItems is client-side only', async () => {
		const items = ref(rows()) as Rows
		const { log } = mountRows(items, { serverOptions: { page: 1, rowsPerPage: 3 }, serverItemsLength: 9 })
		items.value = rows().reverse()
		await nextTick()
		items.value[0]!.name = 'z'
		await nextTick()
		expect(log).toEqual(['page 3,2,1', 'page 3,2,1'])
	})

	it('changing the payload array does not affect the table or later events', async () => {
		const items = rows()
		const w = mount(DataTable, {
			props: { headers, items, itemKey: 'id', searchValue: 'a', onUpdateTotalItems: (value: Item[]) => void value.splice(0) },
		})
		await w.setProps({ searchValue: '' })
		expect(w.findAll('.vdt-tbody-tr')).toHaveLength(3)
		await w.setProps({ items: [...items] })
		expect(w.emitted('updateTotalItems')).toHaveLength(1)
	})

	it('updating state in the handler does not loop when the template creates a new array on every render', async () => {
		const source = rows()
		const seen = shallowRef<Item[]>([])
		const search = ref('')
		let count = 0
		const w = mount(
			defineComponent(() => () => [
				h('p', seen.value.length),
				h(Table, {
					headers,
					itemKey: 'id',
					items: source.filter((row) => row.name.includes(search.value)),
					onUpdatePageItems: (value: Item[]) => {
						if ((count += 1) > 20) return
						seen.value = value
					},
				} as never),
			]),
		)
		search.value = 'a'
		await nextTick()
		await nextTick()
		expect(count).toBe(1)
		expect(w.get('p').text()).toBe('1')
	})
})
