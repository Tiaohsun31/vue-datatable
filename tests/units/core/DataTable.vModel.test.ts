import { mount } from '@vue/test-utils'
import { describe, it, expect, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, reactive, ref, watch } from 'vue'
import { renderToString } from 'vue/server-renderer'

import DataTable from '@/index'
import type { DataTableDefaults, FilterOption } from '@/types/public'

// 見 docs/plans/v4-api.md 的 [D2]
type Instance = {
	currentPaginationNumber: number
	rowsPerPage: number
	rowsItems: number[]
	updatePage: (page: number) => void
	nextPage: () => void
	updateRowsPerPage: (option: number) => void
}
type State = Record<string, unknown>
type Handler = (value: never, state: State) => void

const MODELS = ['currentPage', 'rowsPerPage', 'sortBy', 'sortType'] as const
type Model = (typeof MODELS)[number]

const headers = [
	{ text: 'Id', value: 'id', sortable: true },
	{ text: 'Group', value: 'group', sortable: true },
]
// group 與 id 的順序相反，每兩列同一組
const rows = (count: number) => Array.from({ length: count }, (_, i) => ({ id: i + 1, group: 9 - Math.floor(i / 2) }))

interface Options {
	/** 以 v-model 綁定的 prop；值可以換成自訂的處理函式，用來擋下或改寫 */
	bind?: Partial<Record<Model, true | Handler>>
	defaults?: DataTableDefaults
}

/** 掛載使用端：state 的內容當成 props 傳入，log 依序記錄送出的 update: 事件 */
const mountHost = (initial: State, { bind = {}, defaults }: Options = {}) => {
	const state = reactive<State>({ headers, items: rows(10), itemKey: 'id', rowsItems: [2, 5], rowsPerPage: 2, ...initial })
	const log: unknown[][] = []
	const table = ref<Instance>()
	const listeners: Record<string, unknown> = {}
	for (const name of MODELS) {
		if (!(name in bind)) continue
		listeners[`onUpdate:${name}`] = (value: never) => {
			log.push([name, value])
			const handler = bind[name]
			if (handler === true) state[name] = value
			else handler?.(value, state)
		}
	}
	const host = defineComponent({ setup: () => () => h(DataTable as never, { ref: table, ...state, ...listeners }) })
	const w = mount(host, { global: { plugins: defaults ? [[DataTable, { defaults }]] : [] } })
	const ids = () => w.findAll('.vdt-tbody-tr').map((row) => Number(row.findAll('.vdt-tbody-td')[0]!.text()))
	const sorts = () => w.findAll('.vdt-thead-th').map((th) => th.attributes('aria-sort'))
	const clickHeader = (index: number) => w.findAll('.vdt-thead-th')[index]!.trigger('click')
	const set = async (values: State) => {
		Object.assign(state, values)
		await nextTick()
	}
	return { w, state, log, table: () => table.value!, ids, sorts, clickHeader, set }
}

const accept = { currentPage: true, rowsPerPage: true, sortBy: true, sortType: true } as const
const ignore = () => {}

describe('binding detection', () => {
	const mountTemplate = (template: string, setup: () => State = () => ({})) =>
		mount({
			components: { DataTable: DataTable as never },
			setup: () => ({ headers, items: rows(10), page: ref(1), onUpdate: () => {}, ...setup() }),
			template,
		})
	const base = ':headers="headers" :items="items" :rows-per-page="2"'
	const firstId = (w: ReturnType<typeof mount>) => w.get('.vdt-tbody-td').text()

	it.each([
		['v-model', `<DataTable ${base} v-model:current-page="page" />`],
		['camelCase', `<DataTable ${base} v-model:currentPage="page" />`],
		['prop and event', `<DataTable ${base} :current-page="page" @update:current-page="onUpdate" />`],
		['v-bind object in kebab-case', `<DataTable ${base} v-bind="{ 'current-page': page, 'onUpdate:current-page': onUpdate }" />`],
		['dynamic argument', `<DataTable ${base} v-model:[name]="page" />`],
	])('follows the prop with %s', async (_, template) => {
		const w = mountTemplate(template, () => ({ name: 'current-page' }))
		;(w.vm as unknown as { page: number }).page = 3
		await nextTick()
		expect(firstId(w)).toBe('5')
	})

	it('follows the prop through a wrapper component', async () => {
		const Wrapper = defineComponent({ setup: () => () => h(DataTable as never, { headers, items: rows(10), rowsPerPage: 2 }) })
		const page = ref(1)
		const w = mount({ components: { Wrapper }, setup: () => ({ page }), template: '<Wrapper v-model:current-page="page" />' })
		page.value = 3
		await nextTick()
		expect(firstId(w)).toBe('5')
	})

	it.each([
		['prop only', `<DataTable ${base} :current-page="page" />`],
		['listener is undefined', `<DataTable ${base} :current-page="page" v-bind="{ 'onUpdate:currentPage': undefined }" />`],
	])('reads the prop once with %s', async (_, template) => {
		const w = mountTemplate(template)
		;(w.vm as unknown as { page: number }).page = 3
		await nextTick()
		expect(firstId(w)).toBe('1')
	})

	it('emits without a binding, so the host can only listen', async () => {
		const w = mount(DataTable, { props: { headers, items: rows(10), rowsPerPage: 2, rowsItems: [2, 5], currentPage: 2 } })
		await w.findAll('.vdt-thead-th')[0]!.trigger('click')
		;(w.vm as unknown as Instance).updateRowsPerPage(5)
		await nextTick()
		expect(w.emitted('update:sortBy')).toEqual([['id']])
		expect(w.emitted('update:rowsPerPage')).toEqual([[5]])
		expect(w.emitted('update:currentPage')).toEqual([[1]])
	})
})

describe('v-model:current-page', () => {
	it('pages both ways without echoing the value of the host', async () => {
		const t = mountHost({ currentPage: 2 }, { bind: accept })
		expect(t.ids()).toEqual([3, 4])
		await t.set({ currentPage: 4 })
		expect(t.ids()).toEqual([7, 8])
		expect(t.log).toEqual([])
		t.table().nextPage()
		await nextTick()
		expect(t.state.currentPage).toBe(5)
		expect(t.ids()).toEqual([9, 10])
		expect(t.log).toEqual([['currentPage', 5]])
	})

	it('stays on the page while the host ignores the event, and asks again', async () => {
		const t = mountHost({ currentPage: 1 }, { bind: { currentPage: ignore } })
		t.table().updatePage(3)
		await nextTick()
		t.table().updatePage(3)
		await nextTick()
		expect(t.ids()).toEqual([1, 2])
		expect(t.log).toEqual([
			['currentPage', 3],
			['currentPage', 3],
		])
	})

	it('lets the host replace the page', async () => {
		const t = mountHost({ currentPage: 1 }, { bind: { currentPage: (page: number, s) => (s.currentPage = page + 1) } })
		t.table().updatePage(3)
		await nextTick()
		expect(t.ids()).toEqual([7, 8])
	})

	it('goes back to the current page when an earlier request is still pending', async () => {
		// 以網址保存狀態時，router.push 之後才會存回
		const t = mountHost({ currentPage: 1 }, { bind: { currentPage: ignore } })
		t.table().updatePage(2)
		t.table().updatePage(1)
		expect(t.log).toEqual([
			['currentPage', 2],
			['currentPage', 1],
		])
	})

	it.each([
		[0, 1],
		[-2, 1],
		[NaN, 1],
		[1.5, 1],
		[9, 5],
	])('corrects %d to %d and notifies after mounting', async (currentPage, expected) => {
		for (const bind of [accept, { currentPage: ignore }]) {
			const t = mountHost({ currentPage }, { bind })
			expect(t.table().currentPaginationNumber).toBe(expected)
			await nextTick()
			expect(t.ids()[0]).toBe((expected - 1) * 2 + 1)
			expect(t.log).toEqual([['currentPage', expected]])
		}
		const unbound = mount(DataTable, { props: { headers, items: rows(10), rowsPerPage: 2, currentPage } })
		expect(unbound.get('.vdt-tbody-td').text()).toBe(String((expected - 1) * 2 + 1))
		expect(unbound.emitted('update:currentPage')).toEqual([[expected]])
	})

	it('corrects a value set later', async () => {
		const t = mountHost({ currentPage: 2 }, { bind: accept })
		await t.set({ currentPage: 0 })
		await nextTick()
		expect(t.state.currentPage).toBe(1)
		await t.set({ currentPage: 99 })
		await nextTick()
		expect(t.state.currentPage).toBe(5)
	})

	it('keeps the page quietly until the first rows arrive', async () => {
		const t = mountHost({ currentPage: 4, items: [] }, { bind: accept })
		await nextTick()
		expect(t.log).toEqual([])
		await t.set({ items: rows(10) })
		expect(t.ids()).toEqual([7, 8])
		await t.set({ items: rows(3) })
		expect(t.log).toEqual([['currentPage', 2]])
	})

	it('shows page 1 for an invalid page without rows, and notifies once rows arrive', async () => {
		const t = mountHost({ currentPage: NaN, items: [] }, { bind: accept })
		await nextTick()
		expect(t.table().currentPaginationNumber).toBe(1)
		expect(t.log).toEqual([])
		await t.set({ items: rows(10) })
		expect(t.log).toEqual([['currentPage', 1]])
	})

	it('returns to the page of the host when it refused the correction', async () => {
		const t = mountHost({ currentPage: 5 }, { bind: { currentPage: ignore } })
		await t.set({ items: rows(4) })
		expect(t.ids()).toEqual([3, 4])
		await t.set({ items: rows(10) })
		expect(t.ids()).toEqual([9, 10])
	})

	it('does not return to the old page without a binding', async () => {
		const w = mount(DataTable, { props: { headers, items: rows(10), rowsPerPage: 2, currentPage: 5 } })
		await w.setProps({ items: rows(4) })
		await w.setProps({ items: rows(10) })
		expect(w.get('.vdt-tbody-td').text()).toBe('3')
		expect(w.emitted('update:currentPage')).toEqual([[2]])
	})

	it('allows jumping to a page that only exists after the pending items update', async () => {
		const w = mount(DataTable, { props: { headers, items: rows(4), rowsPerPage: 2 } })
		const updated = w.setProps({ items: rows(10) })
		;(w.vm as unknown as Instance).updatePage(5)
		await updated
		expect(w.get('.vdt-tbody-td').text()).toBe('9')
		expect(w.emitted('update:currentPage')).toEqual([[5]])
	})

	it('reports the requested page and then the correction when it does not exist', async () => {
		const t = mountHost({ currentPage: 1 }, { bind: accept })
		t.table().updatePage(9)
		await nextTick()
		await nextTick()
		expect(t.ids()).toEqual([9, 10])
		expect(t.log).toEqual([
			['currentPage', 9],
			['currentPage', 5],
		])
	})

	it('blocks only the user while loading', async () => {
		const t = mountHost({ currentPage: 2, loading: true }, { bind: accept })
		t.table().nextPage()
		t.table().updatePage(4)
		expect(t.log).toEqual([])
		await t.set({ currentPage: 3 })
		expect(t.ids()).toEqual([5, 6])
	})
})

describe('back to page 1', () => {
	const filterOptions: FilterOption[] = [{ field: 'id', comparison: '>', criteria: 1 }]
	const changes: [string, State][] = [
		['searchValue', { searchValue: '1' }],
		['filterOptions', { filterOptions }],
		['rowsPerPage', { rowsPerPage: 5 }],
	]

	it.each(changes)('notifies when the host changes %s, also while loading', async (_, change) => {
		for (const loading of [false, true]) {
			const t = mountHost({ currentPage: 2, loading }, { bind: accept })
			await t.set(change)
			await nextTick()
			expect(t.state.currentPage).toBe(1)
			expect(t.table().currentPaginationNumber).toBe(1)
			expect(t.log).toEqual([['currentPage', 1]])
		}
	})

	it.each(changes)('uses the page the host gives in the same update as %s', async (_, change) => {
		for (const loading of [false, true]) {
			// 40 列：搜尋後仍不只一頁，才分得出是使用端的頁碼還是回到第 1 頁
			const t = mountHost({ currentPage: 3, items: rows(40), loading }, { bind: accept })
			await t.set({ ...change, currentPage: 2 })
			await nextTick()
			expect(t.table().currentPaginationNumber).toBe(2)
			expect(t.log).toEqual([])
		}
	})

	// 沒有綁定時，loading 期間曾經停在原頁
	it.each(changes.slice(0, 2))('goes back while loading without a binding: %s', async (_, change) => {
		const w = mount(DataTable, { props: { headers, items: rows(40), rowsPerPage: 2, currentPage: 3, loading: true } })
		await w.setProps(change)
		expect((w.vm as unknown as Instance).currentPaginationNumber).toBe(1)
		expect(w.emitted('update:currentPage')).toEqual([[1]])
	})

	it('goes back while loading without a binding when the user changes rows per page', async () => {
		const w = mount(DataTable, { props: { headers, items: rows(40), rowsPerPage: 2, rowsItems: [2, 5], currentPage: 3, loading: true } })
		const vm = w.vm as unknown as Instance
		vm.updateRowsPerPage(5)
		await nextTick()
		expect(vm.currentPaginationNumber).toBe(1)
	})

	it('goes back without a binding even if the currentPage prop changes too', async () => {
		const w = mount(DataTable, { props: { headers, items: rows(40), rowsPerPage: 2, currentPage: 3 } })
		await w.setProps({ searchValue: '1', currentPage: 2 })
		expect((w.vm as unknown as Instance).currentPaginationNumber).toBe(1)
	})

	it('goes back when the searched field changes while searching', async () => {
		const t = mountHost({ currentPage: 2, items: rows(40), searchValue: '1', searchField: 'id' }, { bind: accept })
		await t.set({ searchField: '' })
		await nextTick()
		expect(t.state.currentPage).toBe(1)
	})
})

describe('v-model:rows-per-page', () => {
	it('emits rows per page, then the page, in the same tick', async () => {
		const t = mountHost({ currentPage: 3 }, { bind: accept })
		const onChange = vi.fn<() => void>()
		watch([() => t.state.rowsPerPage, () => t.state.currentPage], onChange)
		t.table().updateRowsPerPage(5)
		expect(t.log).toEqual([
			['rowsPerPage', 5],
			['currentPage', 1],
		])
		await nextTick()
		await nextTick()
		expect(t.ids()).toEqual([1, 2, 3, 4, 5])
		expect(t.log).toHaveLength(2)
		expect(onChange).toHaveBeenCalledOnce()
	})

	it('emits only what changed', async () => {
		const t = mountHost({ currentPage: 1 }, { bind: accept })
		t.table().updateRowsPerPage(5)
		await nextTick()
		t.table().updateRowsPerPage(5)
		expect(t.log).toEqual([['rowsPerPage', 5]])
	})

	it('does not ask for page 1 when the user returns to the current value after a refusal', async () => {
		const t = mountHost({ currentPage: 3 }, { bind: { rowsPerPage: ignore, currentPage: ignore } })
		t.table().updateRowsPerPage(5)
		t.table().updateRowsPerPage(2)
		expect(t.log).toEqual([
			['rowsPerPage', 5],
			['currentPage', 1],
			['rowsPerPage', 2],
		])
	})

	it('keeps rows and page while the host ignores the event', async () => {
		const t = mountHost({ currentPage: 3 }, { bind: { rowsPerPage: ignore, currentPage: ignore } })
		t.table().updateRowsPerPage(5)
		await nextTick()
		expect(t.ids()).toEqual([5, 6])
		expect(t.table().rowsPerPage).toBe(2)
	})

	// 只綁 rowsPerPage：頁碼等筆數真的改變才套用
	it('keeps an unbound page until the host accepts the rows per page', async () => {
		const pages: number[] = []
		const refused = mountHost({ currentPage: 3 }, { bind: { rowsPerPage: ignore } })
		refused.table().updateRowsPerPage(5)
		await nextTick()
		expect(refused.table().currentPaginationNumber).toBe(3)

		const accepted = mountHost({ currentPage: 2, 'onUpdate:currentPage': undefined }, { bind: { rowsPerPage: true } })
		watch(
			() => accepted.table().currentPaginationNumber,
			(page) => pages.push(page),
			{ flush: 'sync' },
		)
		accepted.table().updateRowsPerPage(5)
		expect(accepted.table().currentPaginationNumber).toBe(2)
		await nextTick()
		expect(accepted.ids()).toEqual([1, 2, 3, 4, 5])
		expect(pages).toEqual([1])
	})

	it('accepts a value stored later without asking for page 1 again', async () => {
		const t = mountHost({ currentPage: 2, items: rows(20) }, { bind: { rowsPerPage: ignore, currentPage: ignore } })
		t.table().updateRowsPerPage(5)
		await nextTick()
		await t.set({ rowsPerPage: 5 })
		expect(t.ids()).toEqual([6, 7, 8, 9, 10])
		expect(t.log).toEqual([
			['rowsPerPage', 5],
			['currentPage', 1],
		])
	})

	// 換頁後，先前送出的筆數不再算數
	it.each([
		['updatePage', (table: Instance) => table.updatePage(3)],
		['nextPage', (table: Instance) => table.nextPage()],
	])('treats the same value as a change by the host after %s', async (_, changePage) => {
		// 頁碼也擋下，才不會因為使用端改了頁碼而清掉紀錄（見下一個測試）
		const t = mountHost({ currentPage: 2, items: rows(20) }, { bind: { rowsPerPage: ignore, currentPage: ignore } })
		t.table().updateRowsPerPage(5)
		changePage(t.table())
		await nextTick()
		t.log.length = 0
		await t.set({ rowsPerPage: 5 })
		expect(t.log).toEqual([['currentPage', 1]])
	})

	it('treats the same value as a change by the host after the host changed the page', async () => {
		const t = mountHost({ currentPage: 2, items: rows(40) }, { bind: { rowsPerPage: ignore, currentPage: true } })
		t.table().updateRowsPerPage(5) // 擋下筆數，頁碼變成 1
		await nextTick()
		await t.set({ currentPage: 4 })
		t.log.length = 0
		await t.set({ rowsPerPage: 5 })
		await nextTick()
		expect(t.log).toEqual([['currentPage', 1]])
		expect(t.ids()).toEqual([1, 2, 3, 4, 5])
	})

	it('keeps the page the host stores together with the rows per page', async () => {
		// 例如換筆數時停在原本看的資料附近
		const t = mountHost({ currentPage: 3, items: rows(40) }, { bind: { rowsPerPage: true, currentPage: (_: number, s) => (s.currentPage = 2) } })
		t.table().updateRowsPerPage(5)
		await nextTick()
		await nextTick()
		expect(t.ids()).toEqual([6, 7, 8, 9, 10])
		expect(t.log).toHaveLength(2)
	})

	it('uses the app-wide default, then 25, when the bound value is undefined', async () => {
		const items = rows(40)
		const own = mountHost({ items, rowsPerPage: undefined }, { bind: accept })
		expect(own.ids()).toHaveLength(25)
		const t = mountHost({ items, rowsPerPage: undefined }, { bind: accept, defaults: { rowsPerPage: 20 } })
		expect(t.ids()).toHaveLength(20)
		expect(t.log).toEqual([])
		await t.set({ rowsPerPage: 5 })
		expect(t.ids()).toHaveLength(5)
		await t.set({ rowsPerPage: undefined })
		expect(t.ids()).toHaveLength(20)
	})

	it('ignores later changes of the app-wide default', async () => {
		const defaults = reactive<DataTableDefaults>({ rowsPerPage: 20 })
		for (const rowsPerPage of [undefined, 5]) {
			defaults.rowsPerPage = 20
			const t = mountHost({ items: rows(40), rowsPerPage }, { bind: accept, defaults })
			const options = [...t.table().rowsItems]
			defaults.rowsPerPage = 10
			await nextTick()
			expect(t.ids()).toHaveLength(rowsPerPage ?? 20)
			expect(t.table().rowsItems).toEqual(options)
		}
	})

	it.each([0, -1, NaN])('treats %d as omitted, bound or not', async (rowsPerPage) => {
		for (const bind of [accept, {}]) {
			const t = mountHost({ items: rows(40), rowsPerPage }, { bind })
			await nextTick()
			expect(t.ids()).toHaveLength(25)
			expect(t.table().rowsItems).toEqual([2, 5, 25])
			expect(t.log).toEqual([])
		}
	})

	it('shows every row with Infinity', async () => {
		expect(mountHost({ items: rows(40), rowsPerPage: Infinity }).ids()).toHaveLength(40)
		const t = mountHost({ items: rows(40), rowsPerPage: 2, currentPage: 3 }, { bind: accept })
		await t.set({ rowsPerPage: Infinity, currentPage: 2 })
		await nextTick()
		expect(t.ids()).toHaveLength(40)
	})

	it('ignores an invalid value from a custom selector', async () => {
		const t = mountHost({}, { bind: accept })
		t.table().updateRowsPerPage(0)
		await nextTick()
		expect(t.log).toEqual([])
		expect(t.ids()).toEqual([1, 2])
	})

	it('keeps the mounted value and the last value of the host in the selector', async () => {
		const t = mountHost({ rowsPerPage: 3 }, { bind: accept })
		expect(t.table().rowsItems).toEqual([2, 3, 5])
		await t.set({ rowsPerPage: 4 })
		t.table().updateRowsPerPage(5)
		await nextTick()
		expect(t.table().rowsItems).toEqual([2, 3, 4, 5])
	})

	it('does not list a value that is not applied without a binding', async () => {
		const t = mountHost({ rowsPerPage: 2 })
		await t.set({ rowsPerPage: 3 })
		expect(t.table().rowsItems).toEqual([2, 5])
		expect(t.ids()).toEqual([1, 2])
	})
})

describe('v-model:sort-by and v-model:sort-type', () => {
	it('sorts both ways: sortBy, then sortType', async () => {
		const t = mountHost({ sortBy: '', sortType: 'desc' }, { bind: accept })
		await t.clickHeader(1)
		expect(t.log).toEqual([
			['sortBy', 'group'],
			['sortType', 'asc'],
		])
		expect(t.ids()).toEqual([9, 10])
		await t.clickHeader(1)
		expect(t.log.slice(2)).toEqual([['sortType', 'desc']])
		t.log.length = 0
		await t.set({ sortBy: 'id' })
		expect(t.ids()).toEqual([10, 9])
		expect(t.log).toEqual([])
	})

	it('does not report the direction again after the host changed it', async () => {
		const t = mountHost({ sortBy: 'id', sortType: 'asc' }, { bind: accept })
		await t.clickHeader(0)
		await t.set({ sortType: 'asc' })
		t.log.length = 0
		await t.clickHeader(1)
		expect(t.log.map(([name]) => name)).toEqual(['sortBy'])
	})

	it("clears a single sort with '' and keeps the direction", async () => {
		const t = mountHost({ sortBy: 'id', sortType: 'desc' }, { bind: accept })
		await t.clickHeader(0)
		expect(t.log).toEqual([['sortBy', '']])
		expect(t.ids()).toEqual([1, 2])
		expect(t.state.sortType).toBe('desc')
	})

	it('keeps column and direction while the host ignores the events', async () => {
		for (const bind of [{ sortBy: ignore }, { sortBy: ignore, sortType: ignore }]) {
			const t = mountHost({ sortBy: 'id', sortType: 'desc' }, { bind })
			await t.clickHeader(1)
			expect(t.sorts()).toEqual(['descending', 'none'])
			expect(t.ids()).toEqual([10, 9])
			await t.clickHeader(1)
			expect(t.log.filter(([name]) => name === 'sortBy')).toEqual([
				['sortBy', 'group'],
				['sortBy', 'group'],
			])
		}
	})

	it('still toggles the current column after the host refused another one', async () => {
		const t = mountHost({ sortBy: 'id', sortType: 'desc', mustSort: true }, { bind: { sortBy: ignore } })
		await t.clickHeader(1)
		await t.clickHeader(0)
		expect(t.sorts()).toEqual(['ascending', 'none'])
	})

	it('keeps the clicked direction when only sortBy is stored back', async () => {
		const t = mountHost({ sortBy: '', sortType: 'desc' }, { bind: { sortBy: true } })
		await t.clickHeader(0)
		await nextTick()
		expect(t.sorts()).toEqual(['ascending', 'none'])
	})

	it('keeps the clicked direction when sortBy is stored later', async () => {
		const t = mountHost({ sortBy: '', sortType: 'desc' }, { bind: { sortBy: ignore } })
		await t.clickHeader(0)
		await nextTick()
		await t.set({ sortBy: 'id' })
		expect(t.sorts()).toEqual(['ascending', 'none'])
	})

	it('returns to the sortType prop when the host changes only sortBy, and reports it', async () => {
		const w = mount(DataTable, {
			props: {
				headers,
				items: rows(10),
				sortBy: 'id',
				sortType: 'asc' as const,
				'onUpdate:sortBy': (v: unknown) => w.setProps({ sortBy: v as string } as never),
			},
		})
		await w.findAll('.vdt-thead-th')[0]!.trigger('click')
		await nextTick()
		expect(w.findAll('.vdt-thead-th')[0]!.attributes('aria-sort')).toBe('descending')
		await w.setProps({ sortBy: 'group' })
		expect(w.findAll('.vdt-thead-th')[1]!.attributes('aria-sort')).toBe('ascending')
		expect(w.emitted('update:sortType')).toEqual([['desc'], ['asc']])
		await w.setProps({ sortBy: 'id' })
		await w.setProps({ sortBy: 'group' })
		expect(w.emitted('update:sortType')).toHaveLength(2)
		// 之後只改 sortType prop 沒有作用：沒有綁定的只當初始值
		await w.setProps({ sortType: 'desc' })
		expect(w.findAll('.vdt-thead-th')[1]!.attributes('aria-sort')).toBe('ascending')
	})

	it('sorts by several columns with arrays only', async () => {
		const t = mountHost({ sortBy: '', sortType: 'asc', multiSort: true }, { bind: accept })
		await t.clickHeader(1)
		await t.clickHeader(0)
		await t.clickHeader(0)
		expect(t.state).toMatchObject({ sortBy: ['group', 'id'], sortType: ['asc', 'desc'] })
		expect(t.ids()).toEqual([10, 9])
		await t.clickHeader(0)
		await t.clickHeader(1)
		await t.clickHeader(1)
		expect(t.state).toMatchObject({ sortBy: [], sortType: [] })
		expect(t.log.filter(([, value]) => !Array.isArray(value))).toEqual([])
	})

	it.each([true, false])('applies one direction to every column and fills the missing ones, bound: %s', (bound) => {
		const sorts = (sortBy: unknown, sortType?: unknown) => mountHost({ sortBy, sortType, multiSort: true }, { bind: bound ? accept : {} }).sorts()
		expect(sorts(['group', 'id'], 'desc')).toEqual(['descending', 'descending'])
		expect(sorts(['group', 'id'], ['desc'])).toEqual(['ascending', 'descending'])
		expect(sorts(['group'])).toEqual(['none', 'ascending'])
		expect(sorts('group')).toEqual(['none', 'ascending'])
	})

	it('adds to a sort given as a string', async () => {
		const t = mountHost({ sortBy: 'group', multiSort: true })
		await t.clickHeader(0)
		expect(t.sorts()).toEqual(['ascending', 'ascending'])
	})

	it('does not reset the sort when the template passes a new array with the same content', async () => {
		const t = mountHost({ sortBy: ['id'], sortType: ['asc'], multiSort: true }, { bind: { sortBy: true } })
		await t.clickHeader(0)
		await t.set({ sortBy: ['id'], borderCell: true })
		expect(t.sorts()).toEqual(['descending', 'none'])
	})

	it('follows a bound array changed in place, and does not share its own arrays', async () => {
		const t = mountHost({ sortBy: ['group'], sortType: ['asc'], multiSort: true }, { bind: accept })
		;(t.state.sortBy as string[]).push('id')
		;(t.state.sortType as string[]).push('desc')
		await nextTick()
		expect(t.sorts()).toEqual(['descending', 'ascending'])

		const listened: string[][] = []
		const w = mount(DataTable, {
			props: { headers, items: rows(10), multiSort: true, 'onUpdate:sortBy': (v: unknown) => listened.push(v as string[]) },
		})
		await w.findAll('.vdt-thead-th')[0]!.trigger('click')
		listened[0]!.push('group')
		// 切換 multiSort 會重新整理排序狀態
		await w.setProps({ multiSort: false })
		await w.setProps({ multiSort: true })
		expect(w.findAll('.vdt-thead-th').map((th) => th.attributes('aria-sort'))).toEqual(['ascending', 'none'])
	})

	// 沒有綁定的 sortBy 只當初始值：使用端之後改成單一欄位，不能蓋掉使用者點出來的多欄排序
	it('ignores a sortBy changed later without a binding', async () => {
		const w = mount(DataTable, { props: { headers, items: rows(10), multiSort: true } })
		await w.findAll('.vdt-thead-th')[1]!.trigger('click')
		await w.setProps({ sortBy: 'group' })
		await w.findAll('.vdt-thead-th')[0]!.trigger('click')
		await w.setProps({ sortBy: 'id' })
		expect(w.findAll('.vdt-thead-th').map((th) => th.attributes('aria-sort'))).toEqual(['ascending', 'ascending'])
	})
})

// [D5]：規則比照每頁筆數
describe('back to page 1 after sorting', () => {
	const sort = { sortBy: 'id', sortType: 'asc' }

	it('emits sortBy, sortType, then the page, and does not go back again when stored', async () => {
		const t = mountHost({ currentPage: 3, sortBy: 'id', sortType: 'desc' }, { bind: accept })
		await t.clickHeader(1)
		expect(t.log).toEqual([
			['sortBy', 'group'],
			['sortType', 'asc'],
			['currentPage', 1],
		])
		expect(t.ids()).toEqual([9, 10])
		t.table().updatePage(2)
		await nextTick()
		await nextTick()
		expect(t.ids()).toEqual([7, 8])
		expect(t.log).toHaveLength(4)
	})

	it.each([
		['toggling', { sortBy: 'id', sortType: 'asc' }, [10, 9]],
		['clearing', { sortBy: 'id', sortType: 'desc' }, [1, 2]],
		['adding a column', { sortBy: ['group'], sortType: ['asc'], multiSort: true }, [9, 10]],
		['toggling one of several', { sortBy: ['group', 'id'], sortType: ['asc', 'asc'], multiSort: true }, [10, 9]],
	])('goes back when %s, bound or not', async (_, state, expected) => {
		for (const bind of [accept, {}]) {
			const t = mountHost({ currentPage: 3, ...state }, { bind })
			await t.clickHeader(0)
			expect(t.ids()).toEqual(expected)
			expect(t.table().currentPaginationNumber).toBe(1)
		}
	})

	it('goes back while loading, and stays quiet on page 1', async () => {
		const t = mountHost({ currentPage: 2, loading: true, ...sort }, { bind: accept })
		await t.clickHeader(0)
		expect(t.state.currentPage).toBe(1)
		t.log.length = 0
		await t.clickHeader(1)
		expect(t.log.map(([name]) => name)).toEqual(['sortBy', 'sortType'])
	})

	it('renders the sorted first page once', async () => {
		const onItems = vi.fn<(rows: { id: number }[]) => void>()
		const t = mountHost({ currentPage: 3, onUpdatePageItems: onItems })
		await t.clickHeader(1)
		expect(onItems.mock.calls.map(([items]) => items.map(({ id }) => id))).toEqual([[9, 10]])
	})

	it('keeps an unbound page while the host refuses the sort', async () => {
		for (const bind of [{ sortBy: ignore }, { sortBy: ignore, sortType: ignore }]) {
			const t = mountHost({ currentPage: 3, sortBy: 'id', sortType: 'desc' }, { bind })
			await t.clickHeader(1)
			expect(t.ids()).toEqual([6, 5])
			expect(t.table().currentPaginationNumber).toBe(3)
		}
	})

	it('goes to page 1 once the host stores the sort later', async () => {
		const t = mountHost({ currentPage: 3, ...sort }, { bind: { sortBy: ignore } })
		await t.clickHeader(1)
		await t.set({ sortBy: 'group' })
		expect(t.ids()).toEqual([9, 10])
		expect(t.table().currentPaginationNumber).toBe(1)
	})

	it('changes an unbound page at once when part of the sort is not bound', async () => {
		// sortBy 沒有綁定，立即生效；方向由使用端擋下
		const t = mountHost({ currentPage: 3, ...sort }, { bind: { sortType: ignore } })
		await t.clickHeader(1)
		expect(t.ids()).toEqual([9, 10])
	})

	it('still stores page 1 when only the sort is refused and the page is bound', async () => {
		const t = mountHost({ currentPage: 3, ...sort }, { bind: { sortBy: ignore, sortType: ignore, currentPage: true } })
		await t.clickHeader(1)
		await nextTick()
		expect(t.state).toMatchObject({ currentPage: 1, sortBy: 'id' })
		expect(t.ids()).toEqual([1, 2])
	})

	it.each([
		['column', { sortBy: '' }, 'id', 'asc'],
		['direction', { sortBy: 'id' }, 'id', 'desc'],
	])('does not ask for page 1 again when the %s is stored later', async (_, state, sortBy, sortType) => {
		const refuse = { currentPage: ignore, sortBy: ignore, sortType: ignore }
		const t = mountHost({ currentPage: 3, sortType: 'asc', ...state }, { bind: refuse })
		await t.clickHeader(0)
		expect(t.log.at(-1)).toEqual(['currentPage', 1])
		t.log.length = 0
		await t.set({ sortBy, sortType })
		expect(t.log).toEqual([])
	})

	it('asks for page 1 when the host chooses another direction after refusing a column', async () => {
		const t = mountHost({ currentPage: 3, ...sort }, { bind: { currentPage: ignore, sortBy: ignore, sortType: ignore } })
		await t.clickHeader(1)
		t.log.length = 0
		await t.set({ sortType: 'desc' })
		expect(t.log).toEqual([['currentPage', 1]])
	})

	it.each([
		['sortBy', { sortBy: 'group' }],
		['sortType', { sortType: 'desc' }],
		['both', { sortBy: 'group', sortType: 'desc' }],
		['sortBy to none', { sortBy: '' }],
	])('goes back when the host changes %s, unless it gives a page too', async (_, change) => {
		const t = mountHost({ currentPage: 3, ...sort }, { bind: accept })
		await t.set(change)
		await nextTick()
		expect(t.log).toEqual([['currentPage', 1]])
		expect(t.table().currentPaginationNumber).toBe(1)

		const given = mountHost({ currentPage: 3, ...sort }, { bind: accept })
		await given.set({ ...change, currentPage: 2 })
		await nextTick()
		expect(given.log).toEqual([])
		expect(given.table().currentPaginationNumber).toBe(2)
	})

	it('reports a direction reset by the host before the page', async () => {
		const events: string[] = []
		const listen = { 'onUpdate:sortType': () => events.push('sortType'), 'onUpdate:currentPage': () => events.push('currentPage') }
		const w = mount(DataTable, {
			props: { headers, items: rows(10), rowsPerPage: 2, sortBy: 'id', ...listen, 'onUpdate:sortBy': () => {} },
		})
		await w.findAll('.vdt-thead-th')[0]!.trigger('click') // 降冪；方向與頁碼都沒有綁定
		;(w.vm as unknown as Instance).updatePage(3)
		await nextTick()
		events.length = 0
		await w.setProps({ sortBy: 'group' })
		expect(events).toEqual(['sortType', 'currentPage'])
		expect((w.vm as unknown as Instance).currentPaginationNumber).toBe(1)
	})

	it('does not go back when the order cannot change', async () => {
		const t = mountHost({ currentPage: 3, sortBy: '', sortType: 'asc' }, { bind: accept })
		await t.set({ sortType: 'desc' })
		await nextTick()
		const multi = mountHost({ currentPage: 3, sortBy: ['id'], sortType: ['asc'], multiSort: true }, { bind: accept })
		await multi.set({ sortBy: ['id'], sortType: ['asc'], borderCell: true })
		await nextTick()
		expect([t.log, multi.log]).toEqual([[], []])
	})

	// 換頁後，先前被擋下的排序不再算數
	it.each([
		['the user', (t: ReturnType<typeof mountHost>) => t.table().updatePage(4)],
		['the host', (t: ReturnType<typeof mountHost>) => t.set({ currentPage: 4 })],
	])('treats a refused sort as a change by the host after %s changed the page', async (_, changePage) => {
		const t = mountHost({ currentPage: 2, ...sort }, { bind: { sortBy: ignore, sortType: ignore, currentPage: ignore } })
		await t.clickHeader(1)
		await changePage(t)
		await nextTick()
		t.log.length = 0
		await t.set({ sortBy: 'group' })
		expect(t.log).toEqual([['currentPage', 1]])
	})

	it('keeps the clicked direction when sortBy is stored after a page change', async () => {
		const t = mountHost({ currentPage: 1, sortBy: '', sortType: 'desc' }, { bind: { sortBy: ignore } })
		await t.clickHeader(0)
		t.table().updatePage(2)
		await t.set({ sortBy: 'id' })
		await nextTick()
		expect(t.sorts()).toEqual(['ascending', 'none'])
	})
})

// [D18]：實例成員全部唯讀，換頁與改筆數一律用方法
describe('instance members', () => {
	const serverProps = { items: rows(2), serverItemsLength: 10, serverOptions: { page: 1, rowsPerPage: 2 } }

	it.each([
		['without a binding', {}, {}],
		['with a binding', { currentPage: 1 }, { bind: accept }],
		['while loading', { loading: true }, {}],
		['in server-side mode', serverProps, {}],
	])('cannot be assigned %s', async (_, props, options) => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
		const onServerOptions = vi.fn<() => void>()
		const events: unknown[] = []
		const listen = { onUpdatePageItems: () => events.push('updatePageItems'), 'onUpdate:serverOptions': onServerOptions }
		const t = mountHost({ ...props, ...listen }, options)
		t.table().currentPaginationNumber = 3
		t.table().rowsPerPage = 5
		await nextTick()
		expect(t.table()).toMatchObject({ currentPaginationNumber: 1, rowsPerPage: 2 })
		expect(t.ids()).toEqual([1, 2])
		expect([...t.log, ...events]).toEqual([])
		expect(onServerOptions).not.toHaveBeenCalled()
		expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
			expect.stringContaining('computed value is readonly'),
			expect.stringContaining('computed value is readonly'),
		])
		warn.mockRestore()
	})

	it('uses the same names as the footer slots, without the 3.x names', () => {
		const table = mountHost({ currentPage: 2, items: rows(10) }).table() as unknown as Record<string, unknown>
		expect(table).toMatchObject({ totalItemsLength: 10, rowsItems: [2, 5], rowsPerPage: 2, currentPaginationNumber: 2, maxPaginationNumber: 5 })
		const oldNames = ['clientItemsLength', 'rowsPerPageOptions', 'rowsPerPageActiveOption', 'updateRowsPerPageActiveOption', 'props']
		expect(oldNames.filter((name) => table[name] !== undefined)).toEqual([])
	})

	it('keeps the page asked for right after changing rows per page, without a binding', async () => {
		const w = mount(DataTable, { props: { headers, items: rows(10), rowsPerPage: 2, rowsItems: [2, 3], currentPage: 3 } })
		const vm = w.vm as unknown as Instance
		vm.updateRowsPerPage(3)
		vm.updatePage(2)
		await nextTick()
		expect(w.findAll('.vdt-tbody-tr')).toHaveLength(3)
		expect(w.get('.vdt-tbody-td').text()).toBe('4')
		expect(w.emitted('update:rowsPerPage')).toEqual([[3]])
		expect(w.emitted('update:currentPage')).toEqual([[1], [2]])
	})

	it('keeps the page asked for right after changing rows per page, with a binding', async () => {
		const t = mountHost({ currentPage: 1 }, { bind: accept })
		t.table().updatePage(3)
		expect(t.table().currentPaginationNumber).toBe(1)
		await nextTick()
		expect(t.ids()).toEqual([5, 6])
		t.table().updateRowsPerPage(5)
		t.table().updatePage(2)
		await nextTick()
		expect(t.state).toMatchObject({ rowsPerPage: 5, currentPage: 2 })
		expect(t.ids()).toEqual([6, 7, 8, 9, 10])
	})

	it.each([
		['without a binding', {}],
		['with a binding', { bind: accept }],
	])('updatePage does nothing while loading, %s', async (_, options) => {
		const t = mountHost({ currentPage: 1, loading: true }, options)
		t.table().updatePage(3)
		await nextTick()
		expect(t.log).toEqual([])
		expect(t.ids()).toEqual([1, 2])
	})

	it('the methods ask the host in server-side mode', async () => {
		const w = mount(DataTable, { props: { headers, ...serverProps, rowsItems: [2, 5] } })
		const vm = w.vm as unknown as Instance
		vm.updatePage(3)
		await nextTick()
		expect(vm.currentPaginationNumber).toBe(1)
		vm.updateRowsPerPage(5)
		await nextTick()
		const sort = { sortBy: undefined, sortType: undefined }
		expect(w.emitted('update:serverOptions')).toEqual([[{ page: 3, rowsPerPage: 2, ...sort }], [{ page: 1, rowsPerPage: 5, ...sort }]])
	})
})

describe('server-side mode', () => {
	it('ignores the four props and does not emit their events', async () => {
		const initial = { currentPage: 0, rowsPerPage: 7, sortBy: 'id', sortType: 'desc' }
		const serverOptions = { page: 2, rowsPerPage: 2 }
		const t = mountHost({ ...initial, items: rows(2), serverItemsLength: 10, serverOptions }, { bind: accept })
		await t.set({ currentPage: 3, rowsPerPage: 5, sortBy: 'group', sortType: 'asc', searchValue: 'x' })
		expect(t.sorts()).toEqual(['none', 'none'])
		expect(t.ids()).toEqual([1, 2])
		expect(t.table().currentPaginationNumber).toBe(2)
		expect(t.table().rowsPerPage).toBe(2)
		expect(t.table().rowsItems).toEqual([2, 5])
		await t.clickHeader(0)
		t.table().nextPage()
		t.table().updateRowsPerPage(5)
		await nextTick()
		expect(t.log).toEqual([])
	})
})

describe('SSR', () => {
	it('renders the corrected page and rows without emitting', async () => {
		const onEvent = vi.fn<() => void>()
		const listeners = Object.fromEntries(MODELS.map((name) => [`onUpdate:${name}`, onEvent]))
		const props = { headers, items: rows(10), rowsPerPage: 2, currentPage: 9, sortBy: 'id', sortType: 'desc' }
		const app = createSSRApp(defineComponent({ render: () => h(DataTable as never, { ...props, ...listeners }) }))
		const html = await renderToString(app)
		const body = document.createElement('div')
		body.innerHTML = html
		expect([...body.querySelectorAll('.vdt-tbody-tr')].map((tr) => tr.querySelector('td')!.textContent!.trim())).toEqual(['2', '1'])
		expect(onEvent).not.toHaveBeenCalled()
	})

	it('hydrates without a mismatch, then notifies', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
		const error = vi.spyOn(console, 'error').mockImplementation(() => {})
		const page = ref(9)
		const create = () =>
			createSSRApp(
				defineComponent({
					render: () =>
						h(DataTable as never, {
							headers,
							items: rows(10),
							rowsPerPage: 2,
							currentPage: page.value,
							'onUpdate:currentPage': (v: number) => (page.value = v),
						}),
				}),
			)
		const el = document.createElement('div')
		el.innerHTML = await renderToString(create())
		expect(page.value).toBe(9)
		const app = create()
		app.mount(el)
		expect(page.value).toBe(5)
		await nextTick()
		expect(el.querySelector('.vdt-tbody-td')!.textContent!.trim()).toBe('9')
		expect([...warn.mock.calls, ...error.mock.calls]).toEqual([])
		app.unmount()
		vi.restoreAllMocks()
	})
})
