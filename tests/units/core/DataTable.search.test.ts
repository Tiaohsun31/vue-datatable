import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { nextTick, reactive } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [
	{ text: 'Name', value: 'name' },
	{ text: 'City', value: 'city' },
]
const items = [
	{ id: 1, name: 'Paris Hilton', city: 'New York' },
	{ id: 2, name: 'Bob', city: 'Paris' },
	{ id: 3, name: 'Carol', city: 'Tokyo' },
]

const mountTable = (props: Record<string, unknown> = {}) => mount(DataTable, { props: { headers, items, itemKey: 'id', ...props } })
const names = (w: ReturnType<typeof mountTable>) => w.findAll('.vdt-tbody-tr').map((r) => r.findAll('.vdt-tbody-td')[0].text())

describe('DataTable searchValue', () => {
	const people = [
		{ name: 'Ann', city: null },
		{ name: 'Bob', city: undefined },
		{ name: 'Nullman', city: 'Undefined Town' },
	]

	it.each([
		['null', 'contains', ['Nullman']],
		['undefined', 'contains', ['Nullman']],
		['^null', 'regex', ['Nullman']],
		['ann', 'contains', ['Ann']],
	])('does not match empty fields when searching %s in every field (%s)', (searchValue, searchType, expected) => {
		const w = mountTable({ items: people, searchValue, searchType })
		expect(names(w)).toEqual(expected)
	})
})

describe('DataTable searchField', () => {
	it('searches the new field after searchField changes', async () => {
		const w = mountTable({ searchField: 'name', searchValue: 'paris' })
		expect(names(w)).toEqual(['Paris Hilton'])

		await w.setProps({ searchField: 'city' })
		expect(names(w)).toEqual(['Bob'])

		await w.setProps({ searchField: ['name', 'city'] })
		expect(names(w)).toEqual(['Paris Hilton', 'Bob'])
	})

	const many = Array.from({ length: 6 }, (_, i) => ({ id: i, name: `match-${i}`, city: i === 0 ? 'match' : 'other' }))
	const paged = { items: many, rowsPerPage: 2, rowsItems: [2], searchValue: 'match' }

	it('returns to page 1 when searchField changes during a search', async () => {
		const w = mountTable({ ...paged, searchField: 'name', currentPage: 3 })
		expect(names(w)).toEqual(['match-4', 'match-5'])

		await w.setProps({ searchField: 'city' })
		expect(names(w)).toEqual(['match-0'])
	})

	// 模板寫 :search-field="['name']" 時，父層每次重繪都會傳入新陣列
	it('keeps the page when searchField is a new array with the same fields', async () => {
		const w = mountTable({ ...paged, searchField: ['name'], currentPage: 2 })
		await w.setProps({ searchField: ['name'] })
		expect(names(w)).toEqual(['match-2', 'match-3'])
	})

	it('keeps the page when searchField changes without a search value', async () => {
		const w = mountTable({ ...paged, searchValue: '', searchField: 'name', currentPage: 2 })
		await w.setProps({ searchField: 'city' })
		expect(names(w)).toEqual(['match-2', 'match-3'])
	})

	it('searches all fields when searchField is null', () => {
		expect(names(mountTable({ searchField: null, searchValue: 'tokyo' }))).toEqual(['Carol'])
	})

	it.each([['name'], [''], [['name', 'city']]])(
		'searches the current value after an item is edited in place: searchField %j',
		async (searchField) => {
			const editable = reactive(items.map((item) => ({ ...item })))
			const w = mountTable({ items: editable, searchField, searchValue: 'bob' })
			expect(names(w)).toEqual(['Bob'])

			editable[1].name = 'Dave'
			await nextTick()
			expect(names(w)).toEqual([])

			editable[2].name = 'Bob'
			await nextTick()
			expect(names(w)).toEqual(['Bob'])
		},
	)
})

it('skips a field that cannot become text, and still searches the others', () => {
	const w = mountTable({
		items: [
			{ id: 1, name: 'hello', hidden: { toString: 42 } },
			{ id: 2, name: 'bye', hidden: [Object.create(null)] },
			{ id: 3, name: 'date', hidden: { toString: () => 'Hello again' } },
		],
		searchValue: 'hello',
	})
	expect(names(w)).toEqual(['hello', 'date'])
})
