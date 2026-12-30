import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { h, nextTick } from 'vue'

import DataTable from '@/core/DataTable.vue'
import type { Item } from '@/types/public'

const headers = [{ text: 'N', value: 'n' }]
const items = Array.from({ length: 12 }, (_, i) => ({ n: i + 1 }))

// [D16]：6 個頁尾 slot 共用 FooterSlotProps
describe('DataTable footer slots', () => {
	const NAMES = ['pagination', 'pagination-info', 'rows-per-page', 'footer-mobile', 'footer-desktop', 'footer-content']
	type FooterProps = Record<string, unknown> & {
		rowsPerPage: number
		nextPage: () => void
		prevPage: () => void
		updatePage: (page: number) => void
		updateRowsPerPage: (n: number) => void
	}

	/** 掛載一個頁尾 slot，回傳它最近一次收到的參數 */
	const mountSlot = (name: string, props: Record<string, unknown> = {}) => {
		const received: { props?: FooterProps } = {}
		const w = mount(DataTable, {
			props: { headers, items, rowsPerPage: 5, rowsItems: [5, 10], itemsSelected: [], ...props },
			slots: { [name]: (p: FooterProps) => ((received.props = p), h('i')) },
		} as never)
		return { w, slot: () => received.props! }
	}

	it.each(NAMES)('%s receives the full footer state and nothing else', (name) => {
		const { slot } = mountSlot(name, { theme: 'violet', currentPage: 2, itemsSelected: [items[0]] })
		expect(slot()).toEqual({
			currentPaginationNumber: 2,
			maxPaginationNumber: 3,
			isFirstPage: false,
			isLastPage: false,
			currentPageFirstIndex: 6,
			currentPageLastIndex: 10,
			totalItemsLength: 12,
			rowsPerPage: 5,
			rowsItems: [5, 10],
			rowsPerPageMessage: 'rows per page:',
			rowsOfPageSeparatorMessage: 'of',
			hideRowsPerPage: false,
			hidePaginationInfo: false,
			buttonsPagination: true,
			nextPage: expect.any(Function),
			prevPage: expect.any(Function),
			updatePage: expect.any(Function),
			updateRowsPerPage: expect.any(Function),
			items: items.slice(5, 10).map((item) => expect.objectContaining(item)),
			headers: [expect.objectContaining({ value: 'checkbox' }), expect.objectContaining(headers[0]!)],
			selectedItems: [items[0]],
			multipleSelectStatus: 'partSelected',
			theme: 'violet',
		})
	})

	it.each(NAMES)('the methods of %s change the page and the rows per page', async (name) => {
		const { w, slot } = mountSlot(name)
		const page = () => slot().currentPaginationNumber
		slot().nextPage()
		await nextTick()
		expect(page()).toBe(2)
		slot().updatePage(3)
		await nextTick()
		expect(page()).toBe(3)
		slot().prevPage()
		await nextTick()
		expect(page()).toBe(2)
		slot().updateRowsPerPage(10)
		await nextTick()
		expect(slot()).toMatchObject({ rowsPerPage: 10, currentPaginationNumber: 1 })
		expect(w.findAll('.vdt-tbody-tr')).toHaveLength(10)
	})
})

describe('DataTable body slot', () => {
	it('body slot receives the current page rows as `items`', () => {
		const w = mount(DataTable, {
			props: { headers, items, rowsPerPage: 5 },
			slots: {
				body: (p: { items: Item[] }) => h('tbody', h('tr', h('td', { class: 'body-slot' }, p.items.map((i) => i.n).join(',')))),
			},
		})
		expect(w.get('.body-slot').text()).toBe('1,2,3,4,5')
	})

	it('body slot receives nothing but `items`', () => {
		let keys: string[] = []
		mount(DataTable, { props: { headers, items }, slots: { body: (p: object) => ((keys = Object.keys(p)), h('tbody')) } })
		expect(keys).toEqual(['items'])
	})
})

describe('DataTable slots that appear after mount', () => {
	it.each([
		['body', '<tbody><tr><td class="mine" /></tr></tbody>'],
		['pagination-info', '<i class="mine" />'],
		['footer-desktop', '<i class="mine" />'],
		['footer-content', '<i class="mine" />'],
	])('%s', async (name, content) => {
		const w = mount({
			components: { DataTable },
			data: () => ({ show: false, headers, items }),
			template: `<DataTable :headers="headers" :items="items"><template v-if="show" #${name}>${content}</template></DataTable>`,
		})
		await w.setData({ show: true })
		expect(w.findAll('.mine')).toHaveLength(1)
		await w.setData({ show: false })
		expect(w.findAll('.mine')).toHaveLength(0)
	})
})

describe('DataTable cell slots', () => {
	// [D17]：3.x 會在每一列的 <tr> 內插入這兩個 slot 的內容
	it('ignores the removed `prepend` and `append` slots', () => {
		const w = mount(DataTable, { props: { headers, items }, slots: { prepend: '<td class="old" />', append: '<td class="old" />' } as never })
		expect(w.findAll('.old')).toHaveLength(0)
	})

	it('item-{value} works for dot-path columns via a dynamic slot name', () => {
		const w = mount(DataTable, {
			props: {
				headers: [{ text: 'City', value: 'address.city' }],
				items: [{ id: 1, address: { city: 'Taipei' } }],
			},
			slots: {
				'item-address.city': (row: Item) => h('b', { class: 'city' }, row.address.city.toUpperCase()),
			},
		})
		expect(w.get('.city').text()).toBe('TAIPEI')
	})
})

describe('DataTable header slot', () => {
	it('receives `sortable` as a boolean, also when the header does not set it', () => {
		const received: unknown[] = []
		mount(DataTable, {
			props: { headers: [...headers, { text: 'M', value: 'm', sortable: true }], items },
			slots: { header: (p: { sortable: boolean }) => (received.push(p.sortable), h('i')) },
		})
		expect(received).toEqual([false, true])
	})

	/** 每一欄 slot 收到的 sortType；header-{value} 與 header 都要有 */
	const sortTypes = (props: Record<string, unknown>) => {
		const received: Record<string, unknown> = {}
		const record = (p: { header: { value: string }; sortType: string }) => ((received[p.header.value] = p.sortType), h('i'))
		const columns = ['a', 'b', 'c'].map((value) => ({ text: value, value, sortable: value !== 'c' }))
		const w = mount(DataTable, {
			props: { headers: columns, items: [{ a: 1, b: 2, c: 3 }], ...props },
			slots: { 'header-a': record, header: record, expand: () => h('i') },
		})
		return { received, w }
	}

	it('receives `sortType`, which follows the clicks; `none` when not sorted or not sortable', async () => {
		const { received, w } = sortTypes({ mustSort: false })
		expect(received).toEqual({ a: 'none', b: 'none', c: 'none', expand: 'none' })
		const header = w.findAll('.vdt-thead-th').find((th) => th.attributes('aria-sort'))!
		for (const expected of ['asc', 'desc', 'none']) {
			await header.trigger('click')
			expect(received.a).toBe(expected)
		}
	})

	it.each([
		['client', { sortBy: 'b', sortType: 'desc' }, { a: 'none', b: 'desc', c: 'none' }],
		['client, multiSort', { multiSort: true, sortBy: ['a', 'b'], sortType: ['desc', 'asc'] }, { a: 'desc', b: 'asc', c: 'none' }],
		['server', { serverOptions: { page: 1, rowsPerPage: 5, sortBy: 'a', sortType: 'desc' } }, { a: 'desc', b: 'none', c: 'none' }],
		[
			'server, multiSort',
			{ multiSort: true, serverOptions: { page: 1, rowsPerPage: 5, sortBy: ['b', 'a'], sortType: ['desc', 'asc'] } },
			{ a: 'asc', b: 'desc', c: 'none' },
		],
		['a column that is not sortable', { sortBy: 'c', sortType: 'asc' }, { a: 'none', b: 'none', c: 'none' }],
	])('`sortType`: %s', (_, props, expected) => {
		expect(sortTypes(props).received).toMatchObject(expected)
	})
})

describe('DataTable customize-headers slot', () => {
	const slots = { 'customize-headers': () => h('thead', { class: 'custom' }, h('tr', h('th', 'Custom'))) }

	it.each([undefined, true])('replaces the built-in header (hideHeader: %s)', (hideHeader) => {
		const w = mount(DataTable, { props: { headers, items, hideHeader }, slots })
		expect(w.findAll('thead').map((el) => el.classes())).toEqual([['custom']])
	})

	it('lets the body cells keep the column width, since there is no built-in header cell to do it (WebKit)', () => {
		const wideHeaders = [{ text: 'N', value: 'n', width: 300 }]
		const cellStyle = (options: object) =>
			mount(DataTable, { props: { headers: wideHeaders, items }, ...options })
				.get('.vdt-tbody-td')
				.attributes('style')
		expect(cellStyle({ slots })).toContain('--vdt-column-min-width: 300px')
		expect(cellStyle({}) ?? '').not.toContain('--vdt-column-min-width')
	})

	it('lets the table keep the total width when the body is replaced too (WebKit)', () => {
		const wide = [
			{ text: 'N', value: 'n', width: 300 },
			{ text: 'M', value: 'm' },
			{ text: 'O', value: 'o', width: 200 },
		]
		const tableStyle = (extra: object, hideHeader = false) =>
			mount(DataTable, { props: { headers: wide, items, hideHeader }, slots: extra })
				.get('.vdt-table')
				.attributes('style')
		const body = () => h('tbody')
		expect(tableStyle({ ...slots, body })).toContain('--vdt-table-min-width: 500px')
		expect(tableStyle({ body }, true)).toContain('--vdt-table-min-width: 500px')
		expect(tableStyle({ body })).toBeUndefined()
		expect(tableStyle(slots)).toBeUndefined()
	})

	it('handles slots that appear after mount', async () => {
		const w = mount({
			components: { DataTable },
			data: () => ({ show: false, headers: [{ text: 'N', value: 'n', width: 300 }], items: [{ n: 1 }] }),
			template: `
				<DataTable :headers="headers" :items="items" click-row-to-expand>
					<template v-if="show" #customize-headers><thead class="custom"></thead></template>
					<template v-if="show" #expand>detail</template>
				</DataTable>`,
		})
		await w.setData({ show: true })
		expect(w.findAll('thead').map((el) => el.classes())).toEqual([['custom']])
		expect(w.findAll('.vdt-tbody-td').at(-1)!.attributes('style')).toContain('--vdt-column-min-width: 300px')

		await w.get('.vdt-tbody-tr').trigger('click')
		expect(w.get('.vdt-expand-btn').attributes('aria-expanded')).toBe('true')

		await w.setData({ show: false })
		expect(w.find('.vdt-expand-btn').exists()).toBe(false)
		expect(w.find('.vdt-thead').exists()).toBe(true)
	})
})
