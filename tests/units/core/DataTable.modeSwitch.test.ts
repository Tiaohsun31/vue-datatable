import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { reactive } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [
	{ text: 'Id', value: 'id', sortable: true },
	{ text: 'Name', value: 'name' },
]
const items = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, name: `n${i + 1}` }))

interface Vm {
	currentPaginationNumber: number
	rowsPerPage: number
	isFirstPage: boolean
	isLastPage: boolean
	nextPage: () => void
}

/**
 * 使用端以 v-model 綁定 bound 列出的 prop，並記錄所有事件。
 * 模板逐一寫出 props：Vue 依撰寫的順序更新，用 v-bind 物件的話順序會固定
 */
const mountBound = (initial: Record<string, unknown>, bound: string[]) => {
	const state = reactive<Record<string, unknown>>({ headers, items, itemKey: 'id', ...initial })
	const events: [string, unknown][] = []
	const update = (name: string, value: unknown) => {
		events.push([name, value])
		if (bound.includes(name)) state[name] = value
	}
	const props = Object.keys(state).map((name) => `:${name}="state.${name}"`)
	const listeners = ['currentPage', 'rowsPerPage', 'sortBy', 'sortType', 'serverOptions'].map(
		(name) => `@update:${name}="update('${name}', $event)"`,
	)
	const template = `<DataTable ${[...props, ...listeners].join(' ')} />`
	const w = mount({ components: { DataTable }, setup: () => ({ state, update }), template })
	const ids = () => w.findAll('.vdt-tbody-tr').map((row) => Number(row.get('td').text()))
	return { w, state, events, ids, vm: w.findComponent(DataTable).vm as unknown as Vm }
}

describe('DataTable switched from client-side to server-side mode', () => {
	it.each([
		['the footer stays hidden', { hideFooter: true }, {}],
		['the footer appears at the same time', { hideFooter: true }, { hideFooter: false }],
		['the footer is shown', {}, {}],
	])('shows the page of serverOptions without emitting: %s', async (_, before, after) => {
		const { w, state, events, vm } = mountBound({ serverOptions: null, serverItemsLength: 100, ...before }, ['serverOptions'])
		Object.assign(state, { serverOptions: { page: 3, rowsPerPage: 25 }, ...after })
		await w.vm.$nextTick()
		expect(events).toEqual([])
		expect([vm.currentPaginationNumber, vm.rowsPerPage]).toEqual([3, 25])
	})

	it('still emits the first choice the user makes afterwards', async () => {
		const { w, state, events } = mountBound({ serverOptions: null, serverItemsLength: 100 }, ['serverOptions'])
		state.serverOptions = { page: 3, rowsPerPage: 50 }
		await w.vm.$nextTick()
		const table = w.findComponent(DataTable).vm as unknown as { updateRowsPerPage: (n: number) => void }
		for (const rowsPerPage of [25, 50]) {
			table.updateRowsPerPage(rowsPerPage)
			await w.vm.$nextTick()
			expect(events.at(-1)).toEqual(['serverOptions', expect.objectContaining({ page: 1, rowsPerPage })])
		}
		expect(events).toHaveLength(2)
	})
})

describe('DataTable switched from server-side to client-side mode', () => {
	const bound = ['serverOptions', 'currentPage', 'rowsPerPage', 'sortBy', 'sortType']
	const server = { serverOptions: { page: 4, rowsPerPage: 25 }, serverItemsLength: 100 }
	const client = { currentPage: 1, rowsPerPage: 10, sortBy: '', sortType: 'asc' }
	const next = { currentPage: 2, rowsPerPage: 5, sortBy: 'id', sortType: 'desc' }
	const expected = [95, 94, 93, 92, 91]

	it('uses the bound values changed before the switch', async () => {
		const { w, state, events, ids } = mountBound({ ...server, ...client }, bound)
		Object.assign(state, next)
		await w.vm.$nextTick()
		state.serverOptions = null
		await w.vm.$nextTick()
		expect(ids()).toEqual(expected)
		expect(events).toEqual([])
	})

	// props 依使用端寫的順序更新，結果不能因此不同
	it.each([
		['serverOptions first', { ...server, ...client }],
		['serverOptions last', { ...client, ...server }],
	])('uses the bound values changed together with the switch: %s', async (_, initial) => {
		const { w, state, events, ids } = mountBound(initial, bound)
		Object.assign(state, next, { serverOptions: null })
		await w.vm.$nextTick()
		expect(ids()).toEqual(expected)
		expect(events).toEqual([])
	})

	it.each([
		['serverOptions first', { ...server, ...client }],
		['serverOptions last', { ...client, ...server }],
	])('keeps a page given before the switch when the sort changes with it: %s', async (_, initial) => {
		const { w, state, events, ids } = mountBound(initial, bound)
		state.currentPage = 2
		await w.vm.$nextTick()
		Object.assign(state, { sortBy: 'id', sortType: 'desc', rowsPerPage: 5, serverOptions: null })
		await w.vm.$nextTick()
		expect(ids()).toEqual(expected)
		expect(events).toEqual([])
	})

	it('uses bound values that did not change', async () => {
		const { w, state, events, ids } = mountBound({ ...server, ...client }, bound)
		state.serverOptions = null
		await w.vm.$nextTick()
		expect(ids()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
		expect(events).toEqual([])
	})

	it('keeps the displayed page when nothing is bound', async () => {
		const { w, state, ids } = mountBound(server, [])
		state.serverOptions = null
		await w.vm.$nextTick()
		expect(ids()[0]).toBe(76)
	})

	const sorted = (sort: object) => ({ ...server, serverOptions: { page: 1, rowsPerPage: 10, ...sort } })
	const sorts = (w: ReturnType<typeof mountBound>['w']) => w.findAll('.vdt-thead-th').map((th) => th.attributes('aria-sort'))

	it.each([
		['one column', {}, { sortBy: 'id', sortType: 'desc' }],
		['multiSort', { multiSort: true }, { sortBy: ['id'], sortType: ['desc'] }],
		['multiSort given as text', { multiSort: true }, { sortBy: 'id', sortType: 'desc' }],
	])('keeps the displayed sort when nothing is bound: %s', async (_, props, sort) => {
		const { w, state, events, ids } = mountBound({ ...sorted(sort), ...props }, [])
		state.serverOptions = null
		await w.vm.$nextTick()
		expect(sorts(w)[0]).toBe('descending')
		expect(ids().slice(0, 3)).toEqual([100, 99, 98])
		expect(events).toEqual([])
	})

	it('shows no sort when none was displayed, also after an earlier client-side sort', async () => {
		const { w, state, ids } = mountBound({ serverOptions: null, serverItemsLength: 100, rowsPerPage: 10 }, [])
		await w.get('.vdt-thead-th').trigger('click')
		await w.get('.vdt-thead-th').trigger('click')
		expect(ids()[0]).toBe(100)
		state.serverOptions = { page: 1, rowsPerPage: 10 }
		await w.vm.$nextTick()
		state.serverOptions = null
		await w.vm.$nextTick()
		expect(sorts(w)[0]).toBe('none')
		expect(ids()[0]).toBe(1)
	})

	it.each([
		['sortBy, to the same column: keeps the displayed direction', { sortBy: 'id' }, 'descending'],
		['sortBy, to no column', { sortBy: '' }, 'none'],
		['sortType', { sortType: 'asc' }, 'ascending'],
	])('takes the bound part of the sort and keeps the rest: %s', async (_, props, expected) => {
		const { w, state, events } = mountBound({ ...sorted({ sortBy: 'id', sortType: 'desc' }), ...props }, Object.keys(props))
		state.serverOptions = null
		await w.vm.$nextTick()
		expect(sorts(w)[0]).toBe(expected)
		expect(events).toEqual([])
	})
})

// 沒有使用 TypeScript、直接取自網址時可能是字串
describe('DataTable serverOptions with numbers as text', () => {
	it('works like numbers', async () => {
		const { w, events, vm } = mountBound(
			{
				items: items.slice(0, 10),
				serverOptions: { page: '2', rowsPerPage: '10' },
				serverItemsLength: 25,
				rowsItems: [10, 20],
				showIndex: true,
			},
			[],
		)
		expect(w.get('.vdt-tbody-tr td').text()).toBe('11')
		expect(w.get('.vdt-footer-desktop').text()).toContain('11–20')
		expect([vm.isFirstPage, vm.isLastPage]).toEqual([false, false])
		vm.nextPage()
		expect(events).toEqual([['serverOptions', expect.objectContaining({ page: 3, rowsPerPage: 10 })]])
	})
})
