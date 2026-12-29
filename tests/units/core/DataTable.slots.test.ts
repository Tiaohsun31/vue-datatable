import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { h } from 'vue'

import DataTable from '@/core/DataTable.vue'
import type { Item } from '@/types/public'

const headers = [{ text: 'N', value: 'n' }]
const items = Array.from({ length: 12 }, (_, i) => ({ n: i + 1 }))

describe('DataTable footer slots', () => {
	it('pagination-info receives the documented firstIndex / lastIndex / total / separator', () => {
		const w = mount(DataTable, {
			props: { headers, items, rowsPerPage: 5 },
			slots: {
				'pagination-info': (p) => h('span', { class: 'info' }, `${p.firstIndex}-${p.lastIndex}|${p.total}|${p.separator}`),
			},
		})
		expect(w.get('.info').text()).toBe('1-5|12|of')
	})

	it('pagination-info keeps the long field names for existing users', () => {
		const w = mount(DataTable, {
			props: { headers, items, rowsPerPage: 5 },
			slots: {
				'pagination-info': (p) => h('span', { class: 'info' }, `${p.currentPageFirstIndex}-${p.currentPageLastIndex}|${p.totalItemsLength}`),
			},
		})
		expect(w.get('.info').text()).toBe('1-5|12')
	})

	it('footer slots do not receive internal props', () => {
		let received: Record<string, unknown> = {}
		mount(DataTable, { props: { headers, items }, slots: { 'footer-desktop': (p) => ((received = { ...p }), h('i')) } })
		expect(received.currentPaginationNumber).toBe(1)
		expect(received).not.toHaveProperty('paginationLabels')
	})

	it('rows-per-page receives current / options / update', async () => {
		const w = mount(DataTable, {
			props: { headers, items, rowsPerPage: 5, rowsItems: [5, 10] },
			slots: {
				'rows-per-page': (p: { current: number; options: number[]; update: (n: number) => void }) =>
					h('button', { class: 'rpp', onClick: () => p.update(10) }, `${p.current}/${p.options.join(',')}`),
			},
		})
		expect(w.get('.rpp').text()).toBe('5/5,10')
		await w.get('.rpp').trigger('click')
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

	it('body slot keeps the numeric keys for existing users', () => {
		const w = mount(DataTable, {
			props: { headers, items, rowsPerPage: 5 },
			slots: {
				body: (p: Record<number, Item>) => h('tbody', h('tr', h('td', { class: 'body-slot' }, String(p[0].n)))),
			},
		})
		expect(w.get('.body-slot').text()).toBe('1')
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
