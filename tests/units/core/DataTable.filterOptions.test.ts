import { inspect } from 'node:util'

import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { nextTick, reactive } from 'vue'

import DataTable from '@/core/DataTable.vue'
import type { DataTableInstance, NumberFilterOption, StringFilterOption } from '@/types/public'

const headers = [{ text: 'Name', value: 'name' }]
const items = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, name: `row-${i + 1}`, age: i + 1 }))

const mountTable = (props: Record<string, unknown> = {}) =>
	mount(DataTable, {
		props: { headers, items, itemKey: 'id', rowsPerPage: 2, rowsItems: [2], currentPage: 2, ...props },
		slots: { expand: '<div class="detail">detail</div>' },
	})

type Wrapper = ReturnType<typeof mountTable>
const names = (w: Wrapper) => w.findAll('.vdt-tbody-tr').map((r) => r.findAll('.vdt-tbody-td')[1].text())
const expandedStates = (w: Wrapper) => w.findAll('.vdt-expand-btn').map((b) => b.attributes('aria-expanded'))
const atLeast = (criteria: number): (NumberFilterOption & { criteria: number })[] => [{ field: 'age', comparison: '>=', criteria }]

// 模板寫 :filter-options="[…]" 時，父層每次重繪都會傳入新陣列
describe('DataTable filterOptions written inline', () => {
	it('keeps the page and expanded rows when the content is the same', async () => {
		const w = mountTable({ filterOptions: atLeast(1) })
		await w.findAll('.vdt-expand-btn')[0].trigger('click')

		await w.setProps({ filterOptions: atLeast(1) })
		expect(names(w)).toEqual(['row-3', 'row-4'])
		expect(expandedStates(w)).toEqual(['true', 'false'])
	})

	it('keeps expanded rows when searchField is a new array with the same fields', async () => {
		const w = mountTable({ searchField: ['name'] })
		await w.findAll('.vdt-expand-btn')[0].trigger('click')

		await w.setProps({ searchField: ['name'] })
		expect(expandedStates(w)).toEqual(['true', 'false'])
	})

	it('returns to page 1 and collapses rows when the content changes', async () => {
		const w = mountTable({ filterOptions: atLeast(1) })
		await w.findAll('.vdt-expand-btn')[0].trigger('click')

		await w.setProps({ filterOptions: atLeast(2) })
		expect(names(w)).toEqual(['row-2', 'row-3'])
		expect(expandedStates(w)).toEqual(['false', 'false'])
	})

	it('returns to page 1 when the old options are edited in place and then replaced', async () => {
		const filterOptions = atLeast(1)
		const w = mountTable({ filterOptions })

		filterOptions[0].criteria = 2
		await w.setProps({ filterOptions: [...filterOptions] })
		expect(names(w)).toEqual(['row-2', 'row-3'])
	})

	it('returns to page 1 when reactive options are edited in place', async () => {
		const filterOptions = reactive(atLeast(1))
		const w = mountTable({ filterOptions })

		filterOptions[0].criteria = 2
		await nextTick()
		expect(names(w)).toEqual(['row-2', 'row-3'])
	})
})

// [D19]：= 與 != 的條件接受字串、數字與布林值
describe('DataTable filterOptions with = and !=', () => {
	const rows = [
		{ id: 1, name: 'a', level: 1, active: true, note: null },
		{ id: 2, name: 'b', level: 2, active: false, note: 'x' },
		{ id: 3, name: 'c', level: 2, active: true },
	]
	const matched = (option: StringFilterOption) => {
		const w = mountTable({ items: rows, rowsPerPage: 10, currentPage: 1, filterOptions: [option] })
		return names(w).join('')
	}

	it.each<[string, StringFilterOption, string]>([
		['string', { field: 'name', comparison: '=', criteria: 'a' }, 'a'],
		['number', { field: 'level', comparison: '=', criteria: 2 }, 'bc'],
		['number, !=', { field: 'level', comparison: '!=', criteria: 2 }, 'a'],
		['boolean', { field: 'active', comparison: '=', criteria: false }, 'b'],
		['boolean, !=', { field: 'active', comparison: '!=', criteria: false }, 'ac'],
		['the type matters', { field: 'level', comparison: '=', criteria: '2' }, ''],
		["'' finds null and missing values", { field: 'note', comparison: '=', criteria: '' }, 'ac'],
		["!= '' finds the others", { field: 'note', comparison: '!=', criteria: '' }, 'b'],
	])('%s', (_, option, expected) => {
		expect(matched(option)).toBe(expected)
	})

	// 文件寫明找空值要用 ''：比對前空值已轉成 ''
	it('null never matches', () => {
		expect(matched({ field: 'note', comparison: '=', criteria: null as never })).toBe('')
	})
})

describe('number filters', () => {
	const count = (value: unknown, option: Pick<NumberFilterOption, 'comparison' | 'criteria'>) => {
		const filterOptions = [{ field: 'v', ...option }] as NumberFilterOption[]
		const wrapper = mount(DataTable, {
			props: { headers: [{ text: 'V', value: 'v' }], items: [{ id: 1, v: value }], itemKey: 'id', filterOptions },
		})
		return (wrapper.vm as unknown as DataTableInstance).totalItemsLength
	}
	// 每個數字都落在其中一邊：兩邊都不符合，才是「不是數字」
	const matches = (value: unknown) => count(value, { comparison: '>', criteria: 0 }) + count(value, { comparison: '<=', criteria: 0 })

	const named = (values: unknown[]) => values.map((value) => [inspect(value), value] as const)

	it.each(named([12, '12', '12.5', ' 12 ', '1e1', '-3', 0, '0', 10n]))('compares %s as a number', (_, value) => {
		expect(matches(value)).toBe(1)
		expect(count(value, { comparison: 'between', criteria: [-3, 12.5] })).toBe(1)
	})

	it.each(
		named(['12px', '50%', '1,234', '2026-12-31', '10e', 'N/A', '', '  ', null, undefined, true, [12], [23, 12], new Date(), Object.create(null)]),
	)('never matches %s', (_, value) => {
		expect(matches(value)).toBe(0)
		expect(count(value, { comparison: 'between', criteria: [-1e9, 1e9] })).toBe(0)
	})

	it('converts objects that have a text of their own, such as decimal numbers', () => {
		expect(count({ toString: () => '12.5' }, { comparison: '>', criteria: 12 })).toBe(1)
	})

	// 未使用 TypeScript 的使用端可能這樣寫
	it('between without a range matches nothing', () => {
		expect(count(10, { comparison: 'between', criteria: 10 } as never)).toBe(0)
	})
})
