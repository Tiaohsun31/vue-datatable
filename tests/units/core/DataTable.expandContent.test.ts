// 展開內容的建立、保留與移除（docs/plans/v4-api.md 的 [D13]）
import { mount, type VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, ref, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'

import DataTable from '@/core/DataTable.vue'
import type { DataTableInstance } from '@/types/public'

// 泛型元件的型別與 h() 的參數不相容
const Table = DataTable as unknown as Component

interface Row {
	id: number
	name: string
}
const headers = [{ text: 'Name', value: 'name', sortable: true }]
const rows = (from: number, count: number): Row[] => Array.from({ length: count }, (_, i) => ({ id: from + i, name: `r${from + i}` }))

// 內容記得自己是為哪一列建立的，套到別列時看得出來
let created: string[] = []
const Detail = defineComponent({
	props: { name: { type: String, required: true } },
	setup(props) {
		const owner = props.name
		created.push(owner)
		return () => h('i', { class: 'detail' }, `${props.name}<${owner}`)
	},
})
const expand = (row: Row) => h(Detail, { name: row.name })

const mountTable = (props: Record<string, unknown> = {}) =>
	mount(DataTable, {
		props: { headers, items: rows(1, 4), itemKey: 'id', ...props },
		slots: { expand },
	} as never) as unknown as VueWrapper<DataTableInstance>
type Wrapper = ReturnType<typeof mountTable>

const toggle = (w: Wrapper, index: number) => w.findAll('.vdt-expand-btn')[index]!.trigger('click')
const openRows = (w: Wrapper) => w.findAll('.vdt-expand-btn').flatMap((button, i) => (button.attributes('aria-expanded') === 'true' ? [i] : []))
/** 每一列的展開內容；沒有內容是空字串 */
const contents = (w: Wrapper) => w.findAll('.vdt-expand-row').map((row) => row.text())

beforeEach(() => {
	created = []
})

describe('first expansion', () => {
	it('creates the content only when a row is expanded', async () => {
		const w = mountTable()
		expect(created).toEqual([])
		expect(contents(w)).toEqual(['', '', '', ''])

		await toggle(w, 1)
		expect(created).toEqual(['r2'])
		expect(contents(w)).toEqual(['', 'r2<r2', '', ''])
	})

	it('keeps the content after the user collapses the row', async () => {
		const w = mountTable()
		await toggle(w, 1)
		const element = w.get('.detail').element
		await toggle(w, 1)
		expect(openRows(w)).toEqual([])
		expect(w.get('.detail').element).toBe(element)
		await toggle(w, 1)
		expect(w.get('.detail').element).toBe(element)
		expect(created).toEqual(['r2'])
	})

	// 動畫由 CSS 的 transition 產生：外框要先以收合的樣式存在，展開時只換 class
	it('opens the wrapper that was already there, so that the first expansion is animated', async () => {
		const w = mountTable()
		const wrapper = w.findAll('.vdt-expand-row__grid')[1]!
		await toggle(w, 1)
		expect(w.findAll('.vdt-expand-row__grid')[1]!.element).toBe(wrapper.element)
		expect(wrapper.classes()).toContain('vdt-expand-row__grid--open')
	})

	it('renders rows expanded from the start in SSR, and nothing for the others', async () => {
		const html = await renderToString(
			createSSRApp({
				render: () =>
					h(Table, { headers, items: rows(1, 3), itemKey: 'id', expandedKeys: [2], hideFooter: true } as never, { expand } as never),
			}),
		)
		expect(html.match(/<i class="detail">.*?<\/i>/g)).toEqual(['<i class="detail">r2&lt;r2</i>'])
		expect(html.match(/aria-expanded="\w+"/g)).toEqual(['aria-expanded="false"', 'aria-expanded="true"', 'aria-expanded="false"'])
		expect(html.match(/vdt-expand-row__grid--open/g)).toHaveLength(1)
	})
})

// 沒有 itemKey 時列元件沿用同一個位置，最容易把內容套到別列
describe.each([
	['with itemKey', 'id'],
	['without itemKey', undefined],
])('collapsing automatically removes the content (%s)', (_, itemKey) => {
	const withContent = async (props: Record<string, unknown> = {}) => {
		const w = mountTable({ itemKey, ...props })
		await toggle(w, 0) // 展開中
		await toggle(w, 1)
		await toggle(w, 1) // 手動收合，內容保留
		expect(contents(w).slice(0, 2)).toEqual(['r1<r1', 'r2<r2'])
		created = []
		return w
	}
	/** 收合後的狀態，以及再展開第一列時建立的內容 */
	const reopen = async (w: Wrapper) => {
		const collapsed = { open: openRows(w), contents: w.findAll('.detail').length, created: [...created] }
		await toggle(w, 0)
		return { ...collapsed, detail: w.get('.detail').text() }
	}
	const rebuilt = (name: string) => ({ open: [], contents: 0, created: [], detail: `${name}<${name}` })

	it('page change', async () => {
		const w = await withContent({ rowsPerPage: 2 })
		w.vm.updatePage(2)
		await nextTick()
		expect(await reopen(w)).toEqual(rebuilt('r3'))
	})

	it('sort', async () => {
		const w = await withContent()
		await w.findAll('.vdt-thead-th').at(-1)!.trigger('click')
		expect(await reopen(w)).toEqual(rebuilt('r1'))
	})

	it('search', async () => {
		const w = await withContent()
		await w.setProps({ searchValue: 'r' })
		expect(await reopen(w)).toEqual(rebuilt('r1'))
	})

	it('filter', async () => {
		const w = await withContent()
		await w.setProps({ filterOptions: [{ field: 'id', comparison: '>', criteria: 1 }] })
		expect(await reopen(w)).toEqual(rebuilt('r2'))
	})

	describe('server-side reload', () => {
		const server = { serverOptions: { page: 1, rowsPerPage: 2 }, serverItemsLength: 8, items: rows(1, 2) }

		it('when loading ends', async () => {
			const w = await withContent(server)
			await w.setProps({ loading: true })
			expect(openRows(w)).toEqual([0])
			await w.setProps({ loading: false })
			expect(await reopen(w)).toEqual(rebuilt('r1'))
		})

		it('as soon as the new rows arrive, before loading ends', async () => {
			const w = await withContent(server)
			await w.setProps({ loading: true })
			await w.setProps({ items: rows(3, 2) })
			expect(openRows(w)).toEqual([])
			expect(contents(w)).toEqual(['', ''])
			await w.setProps({ loading: false })
			expect(await reopen(w)).toEqual(rebuilt('r3'))
		})

		it('once per load: rows expanded after the new rows arrived stay open when loading ends', async () => {
			const w = await withContent(server)
			await w.setProps({ loading: true })
			await w.setProps({ items: rows(3, 2) })
			await toggle(w, 1)
			await w.setProps({ loading: false })
			expect(contents(w)).toEqual(['', 'r4<r4'])
			expect(openRows(w)).toEqual([1])

			await w.setProps({ loading: true })
			await w.setProps({ loading: false })
			expect(openRows(w)).toEqual([])
		})

		it('once per load, also when the page changes; the page number only follows when loading ends', async () => {
			const w = await withContent(server)
			await w.setProps({ serverOptions: { page: 2, rowsPerPage: 2 }, loading: true })
			await w.setProps({ items: rows(3, 2) })
			expect(openRows(w)).toEqual([])
			await toggle(w, 1)
			await w.setProps({ loading: false })
			expect(w.vm.currentPaginationNumber).toBe(2)
			expect(openRows(w)).toEqual([1])
			expect(contents(w)).toEqual(['', 'r4<r4'])

			// 收合後不留下記錄：回到第 1 頁時沒有展開的列
			await toggle(w, 1)
			await w.setProps({ serverOptions: { page: 1, rowsPerPage: 2 }, loading: true })
			await w.setProps({ items: rows(1, 2), loading: false })
			expect(openRows(w)).toEqual([])
		})

		it('when the host changes the page together with the rows per page, without waiting for loading', async () => {
			const w = await withContent({ ...server, serverOptions: { page: 2, rowsPerPage: 2 } })
			await w.setProps({ serverOptions: { page: 1, rowsPerPage: 4 } })
			expect(openRows(w)).toEqual([])
			await toggle(w, 0)
			await w.setProps({ serverOptions: { page: 1, rowsPerPage: 2 } })
			expect(openRows(w)).toEqual([0])
		})

		it('the new rows replace the content of the reactive array in place', async () => {
			const items = ref(rows(1, 2))
			const w = await withContent({ ...server, items: items.value })
			await w.setProps({ loading: true })
			items.value.splice(0, 2, ...rows(3, 2))
			await nextTick()
			expect(openRows(w)).toEqual([])
			expect(contents(w)).toEqual(['', ''])
		})

		it('not for the same rows in a new array', async () => {
			const w = await withContent(server)
			await w.setProps({ loading: true })
			await w.setProps({ items: [...server.items] })
			expect(openRows(w)).toEqual([0])
			expect(created).toEqual([])
		})

		it('not for new rows while nothing is loading, e.g. after editing one', async () => {
			const w = await withContent(server)
			await w.setProps({ items: server.items.map((row) => ({ ...row, name: `${row.name}*` })) })
			expect(openRows(w)).toEqual([0])
			expect(contents(w)[0]).toBe('r1*<r1')
		})
	})
})

describe('rows that change without an automatic collapse', () => {
	it('client-side: `loading` does not matter, the host may only be refreshing its rows', async () => {
		const w = mountTable()
		await toggle(w, 0)
		await w.setProps({ loading: true })
		await w.setProps({ items: rows(1, 5) })
		await w.setProps({ loading: false })
		expect(contents(w)).toEqual(['r1<r1', '', '', '', ''])
		expect(openRows(w)).toEqual([0])
	})

	it('with itemKey, the content moves with its row', async () => {
		const w = mountTable()
		await toggle(w, 0)
		await toggle(w, 1)
		await toggle(w, 1)
		await w.setProps({ items: [...rows(9, 1), ...rows(1, 4)] })
		expect(openRows(w)).toEqual([1])
		expect(contents(w)).toEqual(['', 'r1<r1', 'r2<r2', '', ''])

		await w.setProps({ items: rows(2, 3) })
		expect(openRows(w)).toEqual([])
		expect(contents(w)).toEqual(['r2<r2', '', ''])
	})

	it('without itemKey, a collapsed position drops the content when another row takes it', async () => {
		const w = mountTable({ itemKey: undefined })
		await toggle(w, 1)
		await toggle(w, 1)
		await w.setProps({ items: [...rows(9, 1), ...rows(1, 4)] })
		expect(contents(w)).toEqual(['', '', '', '', ''])
		await toggle(w, 1)
		expect(contents(w)[1]).toBe('r1<r1')
	})

	it('without itemKey, a collapsed row keeps the content when it is still the same object', async () => {
		const items = rows(1, 4)
		const w = mountTable({ itemKey: undefined, items })
		await toggle(w, 1)
		await toggle(w, 1)
		// 換成響應式代理也是同一列
		await w.setProps({ items: ref([...items]).value })
		expect(contents(w)[1]).toBe('r2<r2')
	})

	it('without itemKey, no other row takes over when the host changes the rows per page but keeps the page', async () => {
		const w = mountTable({ itemKey: undefined, items: rows(1, 8), currentPage: 2, rowsPerPage: 2 })
		await toggle(w, 0)
		expect(contents(w)).toEqual(['r3<r3', ''])
		await w.setProps({ rowsPerPage: 3, 'onUpdate:currentPage': () => {}, 'onUpdate:rowsPerPage': () => {} } as never)
		expect(contents(w)).toEqual(['', '', ''])
	})

	it('without itemKey, the expanded position stays and keeps its content', async () => {
		const w = mountTable({ itemKey: undefined })
		await toggle(w, 0)
		await w.setProps({ items: [...rows(9, 1), ...rows(1, 4)] })
		expect(openRows(w)).toEqual([0])
		expect(contents(w)[0]).toBe('r9<r1')
	})

	it.each(['id', undefined])('rows per page changed on page 1 keeps rows expanded (itemKey=%s)', async (itemKey) => {
		const w = mountTable({ itemKey, items: rows(1, 6), rowsPerPage: 4, rowsItems: [2, 4] })
		await toggle(w, 1)
		await toggle(w, 3)
		await toggle(w, 2)
		await toggle(w, 2)
		w.vm.updateRowsPerPage(2)
		await nextTick()
		expect(openRows(w)).toEqual([1])

		created = []
		w.vm.updateRowsPerPage(4)
		await nextTick()
		expect(openRows(w)).toEqual([1, 3])
		// 一直在畫面上的沿用，離開過的重新建立；收合的不再建立
		expect(contents(w)).toEqual(['', 'r2<r2', '', 'r4<r4'])
		expect(created).toEqual(['r4'])
	})

	it.each(['id', undefined])('toggling hideFooter keeps rows expanded (itemKey=%s)', async (itemKey) => {
		const w = mountTable({ itemKey, items: rows(1, 30), hideFooter: true })
		await toggle(w, 0)
		await toggle(w, 27)
		await w.setProps({ hideFooter: false })
		expect(openRows(w)).toEqual([0])
		await w.setProps({ hideFooter: true })
		expect(openRows(w)).toEqual([0, 27])
		expect(w.findAll('.detail').map((detail) => detail.text())).toEqual(['r1<r1', 'r28<r28'])
	})
})

describe('the expand slot appears or disappears', () => {
	it('leaves no empty row behind, and expands again when it returns', async () => {
		const show = ref(true)
		const w = mount(
			defineComponent({
				setup: () => () =>
					h(Table, { headers, items: rows(1, 2), itemKey: 'id' } as never, { ...(show.value ? { expand } : {}), $stable: false } as never),
			}),
		) as unknown as Wrapper
		await toggle(w, 0)
		show.value = false
		await nextTick()
		expect(w.findAll('.vdt-expand-row')).toHaveLength(0)
		show.value = true
		await nextTick()
		expect(openRows(w)).toEqual([0])
		expect(contents(w)).toEqual(['r1<r1', ''])
	})
})

describe('expandColumn', () => {
	const columns = [
		{ text: 'Name', value: 'name' },
		{ text: 'Id', value: 'id' },
	]

	it('can change while a row is expanded', async () => {
		const w = mountTable({ headers: columns, expandColumn: 'name' })
		await toggle(w, 1)
		await w.setProps({ expandColumn: 'id' })
		expect(w.get('.vdt-tbody-tr').findAll('.vdt-tbody-td')[1]!.find('.vdt-expand-btn').exists()).toBe(true)
		await w.setProps({ expandColumn: '' })
		expect(w.get('.vdt-tbody-tr').findAll('.vdt-tbody-td')).toHaveLength(3)
		expect(openRows(w)).toEqual([1])
		expect(created).toEqual(['r2'])
	})

	it('is an ordinary column without the expand slot', async () => {
		const w = mount(DataTable, {
			props: { headers: columns, items: rows(1, 1), itemKey: 'id', expandColumn: 'name', itemsSelected: [] },
			slots: { 'item-id': 'custom' },
		})
		expect(w.find('.vdt-expand-btn').exists()).toBe(false)
		expect(w.findAll('.vdt-tbody-td').map((cell) => cell.text())).toEqual(['', 'r1', 'custom'])
		// 勾選框的名稱接上這一欄的內容
		const name = w.findAll('.vdt-tbody-td')[1]!
		expect(w.get('.vdt-tbody-td [aria-labelledby]').attributes('aria-labelledby')).toContain(name.attributes('id'))
	})

	it.each([true, false])('a column whose value is an empty string is not the expand column (expand slot: %s)', (hasSlot) => {
		const w = mount(DataTable, {
			props: { headers: [{ text: 'Actions', value: '' }, ...columns], items: rows(1, 1), itemKey: 'id' },
			slots: hasSlot ? { expand: 'detail' } : {},
		})
		expect(w.findAll('.vdt-expand-btn')).toHaveLength(hasSlot ? 1 : 0)
	})
})
