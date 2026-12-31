// expandedKeys 與 rowExpandable（docs/plans/v4-api.md 的 [D25]）
import { mount, type VueWrapper } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, type Component } from 'vue'

import DataTable from '@/core/DataTable.vue'
import type { DataTableInstance } from '@/types/public'

// 泛型元件的型別與 h() 的參數不相容
const Table = DataTable as unknown as Component

type Row = Record<string, unknown>
type Key = string | number
const headers = [{ text: 'Name', value: 'name', sortable: true }]
const rows = (from: number, count: number): Row[] => Array.from({ length: count }, (_, i) => ({ id: from + i, name: `r${from + i}` }))
const expand = (row: Row) => h('i', { class: 'detail' }, String(row.name))

const mountTable = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) =>
	mount(DataTable, {
		props: { headers, items: rows(1, 4), itemKey: 'id', ...props },
		slots: { expand, ...slots },
	} as never) as unknown as VueWrapper<DataTableInstance>
type Wrapper = ReturnType<typeof mountTable>

/** 使用端：state 是傳給表格的 props，accept 決定要存回什麼（預設 v-model）；log 依序記下事件 */
const mountHost = (props: Record<string, unknown> = {}, accept: (keys: Key[]) => Key[] | undefined = (keys) => keys) => {
	const log: unknown[][] = []
	const state = reactive<Record<string, unknown>>({ headers, items: rows(1, 4), itemKey: 'id', expandedKeys: [] as Key[], ...props })
	const w = mount(
		defineComponent({
			setup: () => () =>
				h(
					Table,
					{
						...state,
						'onUpdate:expandedKeys': (keys: Key[]) => {
							log.push(['keys', [...keys]])
							const next = accept(keys)
							if (next) state.expandedKeys = next
						},
						onExpandRow: (index: number, row: Row) => log.push(['expandRow', index, row.id]),
						onClickRow: () => log.push(['clickRow']),
						'onUpdate:currentPage': (page: number) => {
							if ('currentPage' in state) state.currentPage = page
						},
					} as never,
					{ expand } as never,
				),
		}),
	)
	return { w: w as unknown as Wrapper, state, log }
}

const table = (w: Wrapper) => w.findComponent(Table).vm as unknown as DataTableInstance
const toggle = (w: Wrapper, index: number) => w.findAll('.vdt-expand-btn')[index]!.trigger('click')
/** 展開中的列的名稱，依畫面順序；同時確認展開鈕與內容一致 */
const open = (w: Wrapper): string[] => {
	const contents = w.findAll('.vdt-expand-row__grid--open').map((content) => content.text())
	expect(w.findAll('.vdt-expand-btn[aria-expanded="true"]')).toHaveLength(contents.length)
	return contents
}
const clickRow = (w: Wrapper, index: number) => w.findAll('.vdt-tbody-tr')[index]!.trigger('click')

describe('v-model:expanded-keys', () => {
	it('expands from outside without `expandRow`, and puts newly expanded keys last', async () => {
		const { w, state, log } = mountHost({ expandedKeys: [3] })
		expect(open(w)).toEqual(['r3'])
		state.expandedKeys = [4, 2]
		await nextTick()
		expect(open(w)).toEqual(['r2', 'r4'])
		expect(log).toEqual([])

		await toggle(w, 0)
		expect(state.expandedKeys).toEqual([4, 2, 1])
		expect(open(w)).toEqual(['r1', 'r2', 'r4'])
		expect(log).toEqual([
			['keys', [4, 2, 1]],
			['expandRow', 0, 1],
		])

		await toggle(w, 3)
		expect(state.expandedKeys).toEqual([2, 1])
		expect(log.slice(2)).toEqual([['keys', [2, 1]]])
	})

	it('follows a reactive array edited in place', async () => {
		const { w, state } = mountHost({ expandedKeys: [1] })
		;(state.expandedKeys as Key[]).push(2)
		await nextTick()
		expect(open(w)).toEqual(['r1', 'r2'])
	})

	it('does not edit the array of the host', async () => {
		const keys = Object.freeze([1])
		const { w, state } = mountHost({ expandedKeys: keys })
		await toggle(w, 1)
		await toggle(w, 0)
		expect(keys).toEqual([1])
		expect(state.expandedKeys).toEqual([2])
	})

	it('the host can refuse or rewrite the change', async () => {
		const refused = mountHost({ expandedKeys: [1] }, () => undefined)
		await toggle(refused.w, 1)
		await toggle(refused.w, 0)
		expect(open(refused.w)).toEqual(['r1'])
		// expandRow 代表使用者要求展開，擋下時仍會觸發
		expect(refused.log).toEqual([
			['keys', [1, 2]],
			['expandRow', 1, 2],
			['keys', []],
		])

		const single = mountHost({}, (keys) => keys.slice(-1))
		await toggle(single.w, 1)
		await toggle(single.w, 0)
		expect(open(single.w)).toEqual(['r1'])
		await toggle(single.w, 0)
		expect(open(single.w)).toEqual([])
	})

	it('treats undefined as nothing expanded', async () => {
		const { w, state } = mountHost({ expandedKeys: undefined })
		await toggle(w, 0)
		expect(open(w)).toEqual(['r1'])
		state.expandedKeys = undefined
		await nextTick()
		expect(open(w)).toEqual([])
	})

	it('matches text and numbers, sends the original values and leaves the others as they are', async () => {
		const { w, state } = mountHost({ expandedKeys: ['1', 'gone', 1] })
		expect(open(w)).toEqual(['r1'])
		await toggle(w, 1)
		expect(state.expandedKeys).toEqual(['1', 'gone', 1, 2])
		await toggle(w, 0)
		expect(state.expandedKeys).toEqual(['gone', 2])
	})

	it('uses the `key` field of rows without itemKey', async () => {
		const { w, state } = mountHost({
			itemKey: undefined,
			items: [
				{ key: 0, name: 'zero' },
				{ key: 'b', name: 'b' },
			],
			expandedKeys: ['0'],
		})
		expect(open(w)).toEqual(['zero'])
		await toggle(w, 1)
		await toggle(w, 0)
		await toggle(w, 0)
		expect(state.expandedKeys).toEqual(['b', 0])
	})

	it('rows without a key have no expand button and do not expand', async () => {
		const items = [{ id: null, name: 'none' }, { name: 'missing' }, { id: 0, name: 'zero' }]
		const { w, log } = mountHost({ items, clickRowToExpand: true, expandedKeys: ['null', 'undefined'] })
		expect(w.findAll('.vdt-tbody-tr').map((row) => row.find('.vdt-expand-btn').exists())).toEqual([false, false, true])
		await clickRow(w, 0)
		expect(open(w)).toEqual([])
		expect(log).toEqual([['clickRow']])
	})

	it('expands rows with the same key together', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {}) // Vue 提醒 key 重複
		const { w } = mountHost({
			items: [
				{ id: 1, name: 'a' },
				{ id: 1, name: 'b' },
			],
		})
		await toggle(w, 0)
		expect(open(w)).toEqual(['a', 'b'])
		vi.restoreAllMocks()
	})

	describe('never collapses automatically', () => {
		it('on page change, sort, search and filter', async () => {
			const { w, state, log } = mountHost({ rowsPerPage: 2, rowsItems: [2], currentPage: 1, expandedKeys: [1, 3] })
			table(w).updatePage(2)
			await nextTick()
			expect(open(w)).toEqual(['r3'])
			await w.findAll('.vdt-thead-th').at(-1)!.trigger('click')
			expect(open(w)).toEqual(['r1'])
			state.searchValue = 'r'
			await nextTick()
			state.filterOptions = [{ field: 'id', comparison: '<', criteria: 4 }]
			await nextTick()
			expect(open(w)).toEqual(['r1'])
			expect(state.expandedKeys).toEqual([1, 3])
			expect(log).toEqual([])
		})

		it('on a server-side reload; collapsed content also stays while its row is on screen', async () => {
			const { w, state, log } = mountHost({
				serverOptions: { page: 1, rowsPerPage: 2 },
				serverItemsLength: 4,
				items: rows(1, 2),
				expandedKeys: [1, 2, 3],
			})
			await toggle(w, 1)
			log.length = 0
			state.loading = true
			await nextTick()
			state.items = [...rows(1, 3)]
			await nextTick()
			expect(open(w)).toEqual(['r1', 'r3'])
			state.loading = false
			await nextTick()
			expect(open(w)).toEqual(['r1', 'r3'])
			expect(w.findAll('.detail')).toHaveLength(3)
			expect(log).toEqual([])
		})
	})
})

describe('without a binding', () => {
	it('ignores the array of the host after mounting, also when edited in place', async () => {
		const expandedKeys = reactive<Key[]>([1])
		const w = mountTable({ expandedKeys })
		expandedKeys.push(2)
		await nextTick()
		expect(open(w)).toEqual(['r1'])
		await w.setProps({ expandedKeys: [3] } as never)
		expect(open(w)).toEqual(['r1'])
	})

	it('the prop is only the initial value; events are still sent', async () => {
		const w = mountTable({ expandedKeys: [2] })
		expect(open(w)).toEqual(['r2'])
		await w.setProps({ expandedKeys: [3] })
		expect(open(w)).toEqual(['r2'])
		await toggle(w, 0)
		expect(open(w)).toEqual(['r1', 'r2'])
		expect(w.emitted('update:expandedKeys')).toEqual([[[2, 1]]])
	})

	it('collapsing automatically sends `[]`, only when something was expanded', async () => {
		const w = mountTable({ rowsPerPage: 2 })
		w.vm.updatePage(2)
		await nextTick()
		expect(w.emitted('update:expandedKeys')).toBeUndefined()
		await toggle(w, 0)
		w.vm.updatePage(1)
		await nextTick()
		expect(w.emitted('update:expandedKeys')).toEqual([[[3]], [[]]])
	})

	it('rows without a key are remembered by position, apart from the keys of others', async () => {
		// 第 2 個位置（index 1）與 id 是 1 的列、'1' 都不能混在一起
		const items = [{ id: 1, name: 'keyed' }, { name: 'second' }, { id: null, name: 'third' }]
		const w = mountTable({ items, expandedKeys: [2, '2'] })
		expect(open(w)).toEqual([])
		await toggle(w, 1)
		expect(open(w)).toEqual(['second'])
		expect(w.emitted('update:expandedKeys')).toBeUndefined()
		expect(w.emitted('expandRow')).toEqual([[1, items[1]]])
		await toggle(w, 0)
		expect(open(w)).toEqual(['keyed', 'second'])
		expect(w.emitted('update:expandedKeys')).toEqual([[[2, '2', 1]]])
		await toggle(w, 1)
		expect(open(w)).toEqual(['keyed'])
	})

	describe('rows expanded from the start survive the first load', () => {
		const server = { serverOptions: { page: 1, rowsPerPage: 2 }, serverItemsLength: 4, items: [], expandedKeys: [1] }

		it('server-side: the rows arrive before loading ends', async () => {
			const w = mountTable({ ...server, loading: true })
			await w.setProps({ items: rows(1, 2) })
			expect(open(w)).toEqual(['r1'])
			await w.setProps({ loading: false })
			expect(open(w)).toEqual(['r1'])
			expect(w.emitted('update:expandedKeys')).toBeUndefined()

			await w.setProps({ loading: true })
			expect(open(w)).toEqual(['r1'])
			await w.setProps({ items: rows(1, 2) })
			expect(open(w)).toEqual([])
			await w.setProps({ loading: false })
			// 同一次載入只送一次
			expect(w.emitted('update:expandedKeys')).toEqual([[[]]])
		})

		it('server-side: an empty first result does not count', async () => {
			const w = mountTable({ ...server, loading: true })
			await w.setProps({ loading: false })
			await w.setProps({ loading: true })
			await w.setProps({ items: rows(1, 2), loading: false })
			expect(open(w)).toEqual(['r1'])
			await w.setProps({ loading: true })
			await w.setProps({ loading: false })
			expect(open(w)).toEqual([])
		})

		it('server-side: the page changed before the first rows arrive', async () => {
			const w = mountTable({ ...server, loading: true })
			await w.setProps({ serverOptions: { page: 2, rowsPerPage: 2 }, items: rows(1, 2) })
			await w.setProps({ loading: false })
			expect(w.vm.currentPaginationNumber).toBe(2)
			expect(open(w)).toEqual(['r1'])
		})

		it('server-side: rows present at mount count as loaded', async () => {
			const w = mountTable({ ...server, items: rows(1, 2) })
			expect(open(w)).toEqual(['r1'])
			await w.setProps({ loading: true })
			await w.setProps({ loading: false })
			expect(open(w)).toEqual([])
		})

		it('client-side: a search set before or together with the first rows', async () => {
			const w = mountTable({ items: [], expandedKeys: [3] })
			await w.setProps({ searchValue: 'r' })
			await w.setProps({ items: rows(1, 4), searchValue: 'r3' })
			expect(open(w)).toEqual(['r3'])
			await w.setProps({ searchValue: 'r' })
			expect(open(w)).toEqual([])
		})

		it.each([true, false])('client-side: page 9 of 2 is corrected (rows present at mount: %s)', async (isPresent) => {
			const w = mountTable({ items: isPresent ? rows(1, 4) : [], currentPage: 9, rowsPerPage: 2, rowsItems: [2], expandedKeys: [3] })
			await w.setProps({ items: rows(1, 4) })
			expect(w.emitted('update:currentPage')).toEqual([[2]])
			expect(open(w)).toEqual(['r3'])
			expect(w.emitted('update:expandedKeys')).toBeUndefined()
			// 只有第一次例外
			w.vm.updatePage(1)
			await nextTick()
			expect(w.emitted('update:expandedKeys')).toEqual([[[]]])
		})
	})
})

describe('rowExpandable', () => {
	it('any falsy result means not expandable, e.g. `row.details?.length`', () => {
		const items = [
			{ id: 1, name: 'a', details: ['x'] },
			{ id: 2, name: 'b', details: [] },
			{ id: 3, name: 'c' },
		]
		const w = mountTable({ items, expandedKeys: [1, 2, 3], rowExpandable: (row: { details?: unknown[] }) => row.details?.length })
		expect(open(w)).toEqual(['a'])
	})

	const rowExpandable = (row: Row) => row.id !== 2

	it('hides the button (also the slot) and ignores row clicks; the key stays', async () => {
		const w = mountTable(
			{ rowExpandable, clickRowToExpand: true, expandedKeys: [2, 1] },
			{ 'expand-button': () => h('b', { class: 'vdt-expand-btn', 'aria-expanded': 'true' }) },
		)
		expect(w.findAll('.vdt-tbody-tr').map((row) => row.find('b').exists())).toEqual([true, false, true, true])
		await clickRow(w, 1)
		expect(w.findAll('.detail').map((detail) => detail.text())).toEqual(['r1'])
		expect(w.emitted('expandRow')).toBeUndefined()
		expect(w.emitted('clickRow')).toHaveLength(1)
		await clickRow(w, 2)
		expect(w.emitted('update:expandedKeys')).toEqual([[[2, 1, 3]]])
	})

	it('the empty cell behaves like an ordinary one', async () => {
		const w = mountTable({ rowExpandable, itemsSelected: [], clickRowToSelect: true })
		const cell = w.findAll('.vdt-tbody-tr')[1]!.findAll('.vdt-tbody-td')[1]!
		expect(cell.text()).toBe('')
		expect(cell.classes()).not.toContain('vdt-tbody-td--clickable')
		await cell.trigger('click')
		expect(w.emitted('clickRow')).toHaveLength(1)
		expect(w.emitted('selectRow')).toHaveLength(1)
	})

	it('leaves the cell of `expandColumn` empty', () => {
		const w = mountTable({ rowExpandable, expandColumn: 'name' }, { 'item-name': 'custom', item: 'custom' })
		expect(w.findAll('.vdt-tbody-td').map((cell) => [cell.text(), cell.find('.vdt-expand-btn').exists()])).toEqual([
			['', true],
			['', false],
			['', true],
			['', true],
		])
	})

	it('a row that stops being expandable loses its content without events, and expands again afterwards', async () => {
		const w = mountTable({ expandedKeys: [2] })
		await toggle(w, 0)
		await toggle(w, 0)
		const sent = w.emitted('update:expandedKeys')!.length
		await w.setProps({ rowExpandable: () => false })
		expect(open(w)).toEqual([])
		expect(w.findAll('.detail')).toHaveLength(0)
		await w.setProps({ rowExpandable: undefined })
		expect(open(w)).toEqual(['r2'])
		// 收合的列不會因此重新建立內容
		expect(w.findAll('.detail')).toHaveLength(1)
		expect(w.emitted('update:expandedKeys')).toHaveLength(sent)
	})

	it('receives the rows of the host, and follows rows edited in place', async () => {
		const items = reactive(rows(1, 2))
		const received = new Set<unknown>()
		const w = mountTable({
			items,
			rowExpandable: (row: Row) => {
				received.add(row)
				return !row.locked
			},
		})
		expect([...received]).toEqual([items[0], items[1]])
		expect(received.has(items[0])).toBe(true)
		items[0]!.locked = true
		await nextTick()
		expect(w.findAll('.vdt-expand-btn')).toHaveLength(1)
	})

	// 在模板裡直接寫函式：每次重繪都是新函式，使用端又在事件裡更新狀態
	it('written inline does not repeat events or loop', async () => {
		let renders = 0
		const log: string[] = []
		const state = reactive({ expandedKeys: [1] as Key[], count: 0 })
		const record = (name: string) => () => {
			log.push(name)
			state.count++
		}
		const w = mount(
			defineComponent({
				setup: () => () => {
					renders++
					return h(
						Table,
						{
							headers,
							items: rows(1, 4),
							itemKey: 'id',
							title: String(state.count),
							expandedKeys: [...state.expandedKeys],
							rowExpandable: (row: Row) => row.id !== 3,
							'onUpdate:expandedKeys': (keys: Key[]) => {
								state.expandedKeys = keys
								record('keys')()
							},
							onExpandRow: record('expandRow'),
						} as never,
						{ expand } as never,
					)
				},
			}),
		) as unknown as Wrapper
		await toggle(w, 1)
		await nextTick()
		expect(open(w)).toEqual(['r1', 'r2'])
		expect(log).toEqual(['keys', 'expandRow'])
		expect(renders).toBe(2)
	})
})

it('disabled rows can be expanded', async () => {
	const { w, state } = mountHost({ disabledRows: () => true, clickRowToExpand: true, itemsSelected: [] })
	await toggle(w, 0)
	await clickRow(w, 1)
	expect(state.expandedKeys).toEqual([1, 2])
})

it('nested tables are independent', async () => {
	const outer: Key[][] = []
	const inner: Key[][] = []
	const w = mount(DataTable, {
		props: { headers, items: rows(1, 2), itemKey: 'id', expandedKeys: [1], 'onUpdate:expandedKeys': (keys: Key[]) => outer.push(keys) },
		slots: {
			expand: () =>
				h(
					Table,
					{
						class: 'inner',
						headers,
						items: rows(1, 2),
						itemKey: 'id',
						clickRowToExpand: true,
						'onUpdate:expandedKeys': (keys: Key[]) => inner.push(keys),
					} as never,
					{ expand } as never,
				),
		},
	} as never)
	await w.get('.inner .vdt-expand-btn').trigger('click')
	await w.findAll('.inner .vdt-tbody-tr')[1]!.trigger('click')
	expect(inner).toEqual([[1], [1, 2]])
	expect(outer).toEqual([])
	expect(w.findAll('.inner .detail')).toHaveLength(2)
})

describe('Automatic collapse and the search', () => {
	const keys = (w: Wrapper) => w.emitted('update:expandedKeys')

	it.each([
		['searchField', { searchField: ['name'] }],
		['searchType', { searchType: 'regex' }],
		['searchValue', { searchValue: 'zzz' }],
		['filterOptions', { filterOptions: [{ field: 'name', comparison: '=', criteria: 'r1' }] }],
		['sortBy', { sortBy: 'name' }],
	])('server-side mode ignores a changed %s', async (_, props) => {
		const w = mountTable({ expandedKeys: [1], serverOptions: { page: 1, rowsPerPage: 10 }, serverItemsLength: 4 })
		await w.setProps(props as never)
		expect(w.findAll('.detail')).toHaveLength(1)
		expect(keys(w)).toBeUndefined()
	})

	it.each([{ searchField: ['name'] }, { searchType: 'regex' }])('%j changes nothing while the search is empty', async (props) => {
		const w = mountTable({ expandedKeys: [3], rowsPerPage: 2, rowsItems: [2], currentPage: 2 })
		await w.setProps(props as never)
		expect(w.findAll('.detail')).toHaveLength(1)
		expect(w.emitted('update:currentPage')).toBeUndefined()
	})

	it.each([{ searchField: ['name', 'id'] }, { searchType: 'regex' }])('%j during a search collapses and goes back to page 1', async (props) => {
		const w = mountTable({ expandedKeys: [3], rowsPerPage: 2, rowsItems: [2], currentPage: 2, searchValue: 'r', searchField: 'name' })
		expect(w.findAll('.detail')).toHaveLength(1)
		await w.setProps(props as never)
		expect(w.findAll('.detail')).toHaveLength(0)
		expect(keys(w)).toEqual([[[]]])
		expect(w.emitted('update:currentPage')).toEqual([[1]])
	})
})
