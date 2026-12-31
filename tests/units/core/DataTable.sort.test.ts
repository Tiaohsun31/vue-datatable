import { mount } from '@vue/test-utils'
import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import DataTable from '@/core/DataTable.vue'
import type { Header, Item } from '@/types/public'

const headers = [
	{ text: 'Name', value: 'name', sortable: true },
	{ text: 'Age', value: 'age', sortable: true },
]
const items = [
	{ name: 'Carol', age: 30 },
	{ name: 'Alice', age: 30 },
	{ name: 'Bob', age: 20 },
]

const names = (w: ReturnType<typeof mount>) => w.findAll('.vdt-tbody-tr').map((r) => r.findAll('.vdt-tbody-td')[0].text())
const mountTable = (props: Record<string, unknown>) => mount(DataTable as never, { props: { headers, items, ...props } as never })
const clickHeader = (w: ReturnType<typeof mount>, index: number) => w.findAll('.vdt-thead-th')[index]!.trigger('click')

describe('DataTable sorting', () => {
	it('single-column sort by name ascending', async () => {
		const w = mount(DataTable, { props: { headers, items } })
		await w.findAll('.vdt-thead-th')[0].trigger('click')
		expect(names(w)).toEqual(['Alice', 'Bob', 'Carol'])
	})

	it('multi-column sort: age then name', async () => {
		const w = mount(DataTable, {
			props: { headers, items, multiSort: true, sortBy: [], sortType: [] },
		})
		const ths = w.findAll('.vdt-thead-th')
		await ths[1].trigger('click') // age asc (primary)
		await ths[0].trigger('click') // name asc (secondary)
		// 20 之後，30 的兩筆依名字升冪：Bob, Alice, Carol
		expect(names(w)).toEqual(['Bob', 'Alice', 'Carol'])
	})
})

// [D7]
describe('mustSort', () => {
	const source = ['Carol', 'Alice', 'Bob']

	it('returns to the original order on the third click by default', async () => {
		const w = mountTable({})
		const seen: string[][] = []
		for (let i = 0; i < 3; i += 1) {
			await clickHeader(w, 0)
			seen.push(names(w))
		}
		expect(seen).toEqual([['Alice', 'Bob', 'Carol'], ['Carol', 'Bob', 'Alice'], source])
		expect(w.findAll('.vdt-thead-th')[0]!.attributes('aria-sort')).toBe('none')
	})

	it('clears a column that starts in descending order on the first click', async () => {
		const w = mountTable({ sortBy: 'name', sortType: 'desc' })
		await clickHeader(w, 0)
		expect(names(w)).toEqual(source)
	})

	it('removes only the clicked column when sorting by several', async () => {
		const w = mountTable({ multiSort: true, sortBy: ['age', 'name'], sortType: ['asc', 'desc'] })
		await clickHeader(w, 1)
		await clickHeader(w, 1)
		expect(w.findAll('.vdt-thead-th').map((th) => th.attributes('aria-sort'))).toEqual(['descending', 'none'])
		expect(names(w)).toEqual(['Carol', 'Bob', 'Alice'])
	})

	it('never clears the sort with mustSort', async () => {
		const w = mountTable({ mustSort: true, sortBy: 'name', sortType: 'desc' })
		await clickHeader(w, 0)
		expect(names(w)).toEqual(['Alice', 'Bob', 'Carol'])
	})
})

// [D27]，比較規則的細節在 utils/compareValues.test.ts
describe('empty values', () => {
	const people = [
		{ name: 'a', city: { zip: 2 }, joined: new Date('2020-01-01') },
		{ name: 'd', joined: new Date('2020-01-01') },
		{ name: 'b', city: { zip: 1 }, joined: new Date('2019-01-01') },
		{ name: 'c', city: null },
	]
	const columns = ['name', 'city.zip', 'joined'].map((value) => ({ text: value, value, sortable: true }))
	const sorted = (props: Record<string, unknown>) => names(mountTable({ headers: columns, items: people, ...props }))

	it('are last in both directions, also for a missing parent of a nested field', () => {
		expect(sorted({ sortBy: 'city.zip', sortType: 'asc' })).toEqual(['b', 'a', 'd', 'c'])
		expect(sorted({ sortBy: 'city.zip', sortType: 'desc' })).toEqual(['a', 'b', 'd', 'c'])
	})

	it('are equal, like the same time, so the next column decides', () => {
		const multi = (sortBy: string[], sortType: string[]) => sorted({ multiSort: true, sortBy, sortType })
		expect(multi(['city.zip', 'name'], ['asc', 'asc'])).toEqual(['b', 'a', 'c', 'd'])
		expect(multi(['city.zip', 'name'], ['desc', 'desc'])).toEqual(['a', 'b', 'd', 'c'])
		expect(multi(['joined', 'name'], ['asc', 'desc'])).toEqual(['b', 'd', 'a', 'c'])
	})
})

// [D26]
describe('Header.sort', () => {
	// 由其他欄位組成的欄位，本身沒有值
	const total: Header = { text: 'Total', value: 'total', sortable: true, sort: (a, b) => a.price * a.count - b.price * b.count }
	const orders = [
		{ name: 'x', price: 5, count: 2, group: 1 },
		{ name: 'y', price: 1, count: 3, group: 2 },
		{ name: 'z', price: 2, count: 5, group: 1 },
	]
	const orderHeaders: Header[] = [{ text: 'Name', value: 'name', sortable: true }, total, { text: 'Group', value: 'group', sortable: true }]
	const sorted = (props: Record<string, unknown>) => names(mountTable({ headers: orderHeaders, items: orders, ...props }))

	it('sorts whole rows, reversed when descending; equal rows keep their order', () => {
		expect(sorted({ sortBy: 'total', sortType: 'asc' })).toEqual(['y', 'x', 'z'])
		expect(sorted({ sortBy: 'total', sortType: 'desc' })).toEqual(['x', 'z', 'y'])
	})

	it('gets the rows of the host and does not reorder items', () => {
		const rows = [...orders]
		const received = new Set<Item>()
		const header = { ...total, sort: (a: Item, b: Item) => (received.add(a).add(b), a.price - b.price) }
		mountTable({ headers: [header], items: rows, sortBy: 'total' })
		expect([...received].every((row) => orders.includes(row as never))).toBe(true)
		expect(received.size).toBe(3)
		expect(rows).toEqual(orders)
	})

	it('is mixed with default sorting in multiSort; 0 or NaN falls through to the next column', () => {
		const multi = (sortBy: string[], sortType: string[], extra = {}) => sorted({ multiSort: true, sortBy, sortType, ...extra })
		expect(multi(['total', 'name'], ['desc', 'desc'])).toEqual(['z', 'x', 'y'])
		expect(multi(['group', 'total'], ['desc', 'asc'])).toEqual(['y', 'x', 'z'])
		const broken = orderHeaders.map((header) => (header === total ? { ...total, sort: () => NaN } : header))
		expect(multi(['total', 'name'], ['asc', 'desc'], { headers: broken })).toEqual(['z', 'y', 'x'])
	})

	it('leaves empty values to the function', () => {
		const sort = (a: Item, b: Item) => (a.v ?? -1) - (b.v ?? -1)
		const rows = [{ v: 1 }, { v: null }, { v: 0 }]
		const w = mountTable({ headers: [{ text: '', value: 'v', sort }], items: rows, sortBy: 'v' })
		expect(names(w)).toEqual(['', '0', '1'])
	})

	it('keeps `this` for a function written as a method', () => {
		const header = {
			text: 'Name',
			value: 'name',
			order: ['z', 'x', 'y'],
			sort(a: Item, b: Item) {
				return this.order.indexOf(a.name) - this.order.indexOf(b.name)
			},
		}
		expect(sorted({ headers: [header], sortBy: 'name' })).toEqual(['z', 'x', 'y'])
	})

	it('uses the default order for a sortBy without a header, and does not make a header clickable', async () => {
		expect(sorted({ sortBy: 'price' })).toEqual(['y', 'z', 'x'])
		const w = mountTable({ headers: [{ ...total, sortable: false }], items: orders })
		await clickHeader(w, 0)
		expect(w.emitted('update:sortBy')).toBeUndefined()
	})

	it('is ignored in server-side mode', () => {
		const serverOptions = { page: 1, rowsPerPage: 10, sortBy: 'total', sortType: 'asc' }
		expect(sorted({ serverOptions, serverItemsLength: 3 })).toEqual(['x', 'y', 'z'])
	})

	it('applies a changed function without leaving the page or collapsing rows', async () => {
		const w = mount(DataTable as never, {
			props: {
				headers: orderHeaders,
				items: orders,
				itemKey: 'name',
				sortBy: 'total',
				rowsPerPage: 1,
				rowsItems: [1],
				currentPage: 2,
			} as never,
			slots: { expand: 'details' },
		})
		await w.get('.vdt-expand-btn').trigger('click')
		const reversed = orderHeaders.map((header) => (header === total ? { ...total, sort: (a: Item, b: Item) => b.price - a.price } : header))
		await w.setProps({ headers: reversed } as never)
		expect(w.findAll('.vdt-tbody-tr')[0]!.text()).toContain('z')
		await w.setProps({ headers: orderHeaders } as never)
		expect(w.findAll('.vdt-tbody-tr')[0]!.text()).toContain('x')
		expect(w.get('.vdt-expand-btn').attributes('aria-expanded')).toBe('true')
		expect(w.emitted('update:currentPage')).toBeUndefined()
	})

	it('does not loop when the function is written in the template and events update the host', async () => {
		const renders = vi.fn<() => void>()
		const visible = ref<unknown[]>([])
		const tick = ref(0)
		const host = defineComponent({
			setup: () => () => {
				renders()
				return h('div', [
					String(visible.value.length + tick.value),
					h(DataTable as never, {
						headers: [{ ...total, sort: (a: Item, b: Item) => b.price - a.price }],
						items: orders,
						sortBy: 'total',
						onUpdatePageItems: (rows: unknown[]) => (visible.value = rows),
						onUpdateTotalItems: (rows: unknown[]) => (visible.value = rows),
					}),
				])
			},
		})
		mount(host)
		for (let i = 0; i < 3; i += 1) {
			tick.value += 1
			await nextTick()
			await nextTick()
		}
		expect(renders).toHaveBeenCalledTimes(4)
		expect(visible.value).toEqual([])
	})
})

// [D28]
describe('sort icon', () => {
	it('is different for unsorted, ascending and descending, and missing when not sortable', async () => {
		const w = mountTable({ headers: [headers[0], { text: 'Age', value: 'age' }] })
		const icon = () => w.findAll('.vdt-thead-th')[0]!.get('.vdt-sort-icon')
		const seen = [icon().html()]
		expect(icon().classes()).toContain('vdt-sort-icon--inactive')
		for (let i = 0; i < 2; i += 1) {
			await clickHeader(w, 0)
			expect(icon().classes()).not.toContain('vdt-sort-icon--inactive')
			seen.push(icon().html())
		}
		const paths = seen.map((html) => html.match(/ d="([^"]+)"/)![1])
		expect(new Set(seen).size).toBe(3)
		expect(paths[0]).not.toBe(paths[1])
		expect(w.findAll('.vdt-thead-th')[1]!.find('.vdt-sort-icon').exists()).toBe(false)
	})
})
