// 使用端傳入的值不完美時（API 還沒回傳、清除搜尋框、網址參數、重複的 id），表格仍要能用
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import DataTable from '@/core/DataTable.vue'
import DataTablePlugin from '@/index'
import type { ServerOptions } from '@/types/public'

const headers = [
	{ text: 'N', value: 'n', sortable: true },
	{ text: 'C', value: 'c', sortable: true },
]
const rows = (count: number) => Array.from({ length: count }, (_, i) => ({ id: i + 1, n: `n${i + 1}`, c: `c${i + 1}` }))

const mountTable = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) =>
	mount(DataTable, { props: { headers, items: rows(3), itemKey: 'id', ...props }, slots } as never)
type Table = ReturnType<typeof mountTable>
const names = (w: Table) => w.findAll('.vdt-tbody-tr').map((row) => row.get('.vdt-tbody-td').text())
const set = (w: Table, props: Record<string, unknown>) => w.setProps(props as never)

// 傳 null 給必填的 prop 時 Vue 會警告，重複的 id 由本套件警告；這裡只看結果
beforeEach(() => void vi.spyOn(console, 'warn').mockImplementation(() => {}))
afterEach(() => void vi.restoreAllMocks())

describe('null from the host', () => {
	it.each([null, undefined])('items: %s shows the empty message, then the rows once they arrive', async (items) => {
		const w = mountTable({ items })
		expect(w.find('.vdt-empty').exists()).toBe(true)
		expect(w.get('.vdt-pagination-info').text()).toBe('0–0 of 0')
		await set(w, { items: rows(2) })
		expect(names(w)).toEqual(['n1', 'n2'])
		await set(w, { items: null })
		expect(names(w)).toEqual([])
	})

	it('items: null works in server-side mode', () => {
		expect(
			mountTable({ items: null, serverOptions: { page: 1, rowsPerPage: 10 }, serverItemsLength: 0 })
				.find('.vdt-empty')
				.exists(),
		).toBe(true)
	})

	it('serverItemsLength: null counts as 0', () => {
		const w = mountTable({ items: [], serverOptions: { page: 1, rowsPerPage: 10 }, serverItemsLength: null })
		expect(w.get('.vdt-pagination-info').text()).toBe('0–0 of 0')
	})

	it('headers: null draws no columns, and the check for mistakes still works', async () => {
		const w = mountTable({ headers: null })
		expect(w.findAll('.vdt-thead-th')).toHaveLength(0)
		expect((w.vm as unknown as { getConfigurationIssues: () => unknown[] }).getConfigurationIssues()).toEqual([])
		await set(w, { headers })
		expect(names(w)).toEqual(['n1', 'n2', 'n3'])
	})

	it('searchValue: null and undefined show every row', async () => {
		const w = mountTable({ searchValue: 'n1' })
		expect(names(w)).toEqual(['n1'])
		await set(w, { searchValue: null })
		expect(names(w)).toHaveLength(3)
	})
})

describe('A header without value', () => {
	const broken = [
		{ text: 'N', value: 'n' },
		{ text: 'Wrong', field: 'c', sortable: true },
	]

	it.each([
		['client-side', {}],
		['server-side', { serverOptions: { page: 1, rowsPerPage: 10 }, serverItemsLength: 3 }],
	])('leaves its cells empty and draws the other columns (%s)', async (_, props) => {
		const bodyItemClassName = vi.fn<(column: string) => string>((column) => column.toUpperCase())
		const w = mountTable({ headers: broken, multiSort: true, bodyItemClassName, ...props })
		expect(w.findAll('.vdt-thead-th').map((th) => th.text())).toEqual(['N', 'Wrong'])
		expect(names(w)).toEqual(['n1', 'n2', 'n3'])
		expect(w.findAll('.vdt-tbody-tr')[0].findAll('.vdt-tbody-td')[1].text()).toBe('')
		expect(bodyItemClassName).toHaveBeenCalledWith('', 0)
		await w.findAll('.vdt-thead-th')[1].trigger('click')
		expect(names(w)).toEqual(['n1', 'n2', 'n3'])
	})

	it('still renders its generic slots', () => {
		const w = mountTable({ headers: broken }, { header: () => 'H', item: ({ column }: { column: string }) => `[${column}]` })
		expect(w.findAll('.vdt-thead-th').map((th) => th.text())).toEqual(['H', 'H'])
		expect(names(w)).toEqual(['[n]', '[n]', '[n]'])
	})
})

describe('searchValue', () => {
	it.each(['contains', 'regex'])('a number is searched as text (%s)', (searchType) => {
		expect(names(mountTable({ searchValue: 2, searchType, searchField: 'n' }))).toEqual(['n2'])
		expect(names(mountTable({ searchValue: 0, searchType, searchField: 'n' }))).toEqual([])
	})

	const nested = [
		{ id: 1, n: 'a', meta: { city: 'x' }, tags: ['red', { name: 'y' }] },
		{ id: 2, n: 'an object', meta: null, tags: [] },
	]
	it('does not match "[object Object]" of nested data, but still matches lists and dates', () => {
		expect(names(mountTable({ items: nested, searchValue: 'object' }))).toEqual(['an object'])
		expect(names(mountTable({ items: nested, searchValue: 'object', searchField: ['meta', 'n'] }))).toEqual(['an object'])
		expect(names(mountTable({ items: nested, searchValue: 'object', searchField: 'meta' }))).toEqual([])
		expect(names(mountTable({ items: nested, searchValue: 'red' }))).toEqual(['a'])
		expect(names(mountTable({ items: [{ id: 1, n: 'a', at: new Date(2031, 0, 1) }], searchValue: '2031' }))).toEqual(['a'])
	})
})

describe('Rows with the same id', () => {
	const items = rows(12).map((row, i) => ({ ...row, id: i % 3 }))
	const next = (w: Table) => w.findAll('.vdt-footer-desktop .vdt-pagination-arrow')[1].trigger('click')

	it.each([
		['without', {}],
		['with', { expand: () => 'details' }],
	])('shows only the rows of the current page after paging and sorting (%s expand slot)', async (_, slots) => {
		const w = mountTable({ items, rowsPerPage: 4, rowsItems: [4] }, slots)
		const column = (part: string) => w.findAll('.vdt-tbody-tr').map((row) => row.findAll('.vdt-tbody-td').at(-1)!.text() === part)
		const cells = () => w.findAll('.vdt-tbody-tr').map((row) => row.findAll('.vdt-tbody-td').at(-1)!.text())
		expect(column('c1')[0]).toBe(true)
		await next(w)
		expect(cells()).toEqual(['c5', 'c6', 'c7', 'c8'])
		await next(w)
		expect(cells()).toEqual(['c9', 'c10', 'c11', 'c12'])
		await w.findAll('.vdt-thead-th.vdt-thead-th--sortable')[1].trigger('click')
		expect(cells()).toEqual(['c1', 'c10', 'c11', 'c12'])
	})

	it('still moves a row together with its id when ids are unique', async () => {
		const w = mountTable()
		const first = w.findAll('.vdt-tbody-tr')[0].element
		await set(w, { items: rows(3).reverse() })
		expect(w.findAll('.vdt-tbody-tr')[2].element).toBe(first)
	})
})

describe('serverOptions', () => {
	const mountServer = (options: object, props: Record<string, unknown> = {}) =>
		mountTable({ serverOptions: { page: 2, rowsPerPage: 10, ...options }, serverItemsLength: 80, rowsItems: [10, 25], ...props })
	const last = (w: Table) => w.emitted('update:serverOptions')?.at(-1)?.[0] as ServerOptions & Record<string, unknown>
	const api = (w: Table) =>
		w.vm as unknown as Record<'updatePage' | 'updateRowsPerPage', (value: unknown) => void> & Record<'nextPage' | 'prevPage', () => void>

	it('keeps the fields the host added, on every kind of change', async () => {
		const filters = { city: 'x' }
		const w = mountServer({ keyword: 'abc', filters })
		api(w).nextPage()
		expect(last(w)).toMatchObject({ page: 3, keyword: 'abc' })
		expect(last(w).filters).toEqual(filters)
		await w.get('.vdt-thead-th').trigger('click')
		expect(last(w)).toMatchObject({ page: 1, sortBy: 'n', sortType: 'asc', keyword: 'abc' })
		api(w).updateRowsPerPage(25)
		await nextTick()
		expect(last(w)).toMatchObject({ page: 1, rowsPerPage: 25, keyword: 'abc' })
	})

	it.each([0, -3, Number.NaN, undefined])('page %s: counts as page 1, as in client-side mode', (page) => {
		const w = mountServer({ page })
		expect(w.get('.vdt-footer-desktop .vdt-pagination-arrow').attributes()).toHaveProperty('disabled')
		api(w).prevPage()
		expect(last(w)).toBeUndefined()
		api(w).nextPage()
		expect(last(w).page).toBe(2)
	})

	it.each([undefined, null, 0, 0.5, Number.NaN])('rowsPerPage %s: sends the number on display', async (rowsPerPage) => {
		const w = mountServer({ rowsPerPage })
		api(w).nextPage()
		expect(last(w)).toMatchObject({ page: 3, rowsPerPage: 25 })
		await w.get('.vdt-thead-th').trigger('click')
		expect(last(w)).toMatchObject({ page: 1, rowsPerPage: 25, sortBy: 'n' })
	})

	it('uses the default, not the client-side rowsPerPage prop, whenever rowsPerPage is invalid', async () => {
		const w = mountServer({ page: 1, rowsPerPage: 0 }, { rowsPerPage: 5 })
		expect(w.get('.vdt-pagination-info').text()).toBe('1–25 of 80')
		await set(w, { serverOptions: { page: 1, rowsPerPage: 10 } })
		await set(w, { serverOptions: { page: 2, rowsPerPage: 0 } })
		expect(w.get('.vdt-pagination-info').text()).toBe('26–50 of 80')
		expect(last(w)).toBeUndefined()
	})

	it('uses the app-wide default for an invalid rowsPerPage', () => {
		const w = mount(DataTable, {
			props: { headers, items: rows(3), serverOptions: { page: 1, rowsPerPage: 0 }, serverItemsLength: 80 },
			global: { plugins: [[DataTablePlugin, { defaults: { rowsPerPage: 50 } }]] },
		} as never)
		expect(w.get('.vdt-pagination-info').text()).toBe('1–50 of 80')
	})

	it('sends numbers, as in client-side mode', async () => {
		const w = mountServer({})
		api(w).updatePage('3')
		expect(last(w).page).toBe(3)
		api(w).updatePage(-1)
		expect(last(w).page).toBe(1)
		api(w).updateRowsPerPage('25')
		await nextTick()
		expect(last(w).rowsPerPage).toBe(25)
	})

	it.each([0, -1, 0.5, 2.5, Number.NaN, null, ''])(
		'rowsPerPage %j falls back to the default instead of drawing endless pages',
		async (rowsPerPage) => {
			const w = mountServer({ page: 1, rowsPerPage })
			expect(w.get('.vdt-pagination-info').text()).toBe('1–25 of 80')
			await set(w, { serverOptions: { page: 1, rowsPerPage: 10 } })
			expect(w.get('.vdt-pagination-info').text()).toBe('1–10 of 80')
			expect(w.emitted('update:serverOptions')).toBeUndefined()
		},
	)

	it.each([0, -1, 2.5, Number.NaN, null, ''])('ignores %j passed to updateRowsPerPage', async (value) => {
		const w = mountServer({})
		api(w).updateRowsPerPage(value)
		await nextTick()
		expect(last(w)).toBeUndefined()
	})

	it.each([
		[
			'sortType is shorter: the column without a direction is not sorted',
			{ sortBy: ['a', 'b'], sortType: ['desc'] },
			['a', 'n'],
			['desc', 'asc'],
		],
		['sortType is longer: the extra direction is dropped', { sortBy: ['a'], sortType: ['desc', 'desc'] }, ['a', 'n'], ['desc', 'asc']],
	])('multiSort, %s', async (_, options, sortBy, sortType) => {
		const w = mountServer(options, { multiSort: true })
		await w.get('.vdt-thead-th').trigger('click')
		expect(last(w)).toMatchObject({ sortBy, sortType })
	})
})

describe('Clicks on a row', () => {
	const mountInside = (wrapperClass: string, slots = {}) => {
		const wrapper = document.createElement('div')
		wrapper.className = wrapperClass
		document.body.append(wrapper)
		return mount(DataTable, { props: { headers, items: rows(2), itemKey: 'id' }, slots, attachTo: wrapper } as never)
	}

	it.each(['checkbox', 'expand-button'])('fire clickRow when the page around the table uses the class "%s"', async (name) => {
		const w = mountInside(name)
		await w.get('.vdt-tbody-td').trigger('click')
		expect(w.emitted('clickRow')).toHaveLength(1)
		w.unmount()
	})

	it.each(['checkbox', 'expand-button'])('are still ignored inside an element with the class "%s" in the row', async (name) => {
		const w = mountInside('', { 'item-n': `<i class="${name}"><b>x</b></i>` })
		await w.get('.vdt-tbody-td b').trigger('click')
		expect(w.emitted('clickRow')).toBeUndefined()
		w.unmount()
	})
})

describe('Rows-per-page options', () => {
	it.each([
		[30, [25, 50, 100], [25, 30, 50, 100]],
		[10, [25, 50], [10, 25, 50]],
		[200, [25, 50], [25, 50, 200]],
		[20, [100, 50, 25], [20, 100, 50, 25]],
	])('a missing %i is added in order', (rowsPerPage, rowsItems, expected) => {
		expect((mountTable({ rowsPerPage, rowsItems }).vm as unknown as { rowsItems: number[] }).rowsItems).toEqual(expected)
	})
})

describe('A rowsPerPage that is not a whole number', () => {
	const range = (w: Table) => w.get('.vdt-pagination-info').text()

	it.each([0.5, 2.5])('%d counts as not set, in client-side mode', async (rowsPerPage) => {
		const w = mountTable({ items: rows(60), rowsPerPage })
		expect(range(w)).toBe('1–25 of 60')
		;(w.vm as unknown as { updateRowsPerPage: (n: number) => void }).updateRowsPerPage(rowsPerPage)
		await nextTick()
		expect(range(w)).toBe('1–25 of 60')
		expect(w.emitted('update:rowsPerPage')).toBeUndefined()
	})

	it('Infinity still shows every row', () => {
		expect(range(mountTable({ items: rows(60), rowsPerPage: Infinity }))).toBe('1–60 of 60')
	})
})
