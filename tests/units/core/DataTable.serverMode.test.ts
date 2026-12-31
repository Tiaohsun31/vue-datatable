// server-side 模式的行為規格：docs/api/reference.md〈Server-side paging and sorting〉寫的每一條都在這裡鎖住
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, reactive } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'N', value: 'n', sortable: true }]
const page = (p: number, size = 20) => Array.from({ length: size }, (_, i) => ({ id: (p - 1) * size + i, n: i }))

type Exposed = {
	nextPage: () => void
	updateRowsPerPage: (n: number) => void
	rowsItems: number[]
	currentPaginationNumber: number
}

const mountServer = (props: Record<string, unknown> = {}) =>
	mount(DataTable, {
		props: {
			headers,
			items: page(1),
			serverOptions: { page: 1, rowsPerPage: 20 },
			serverItemsLength: 95,
			rowsItems: [20, 50],
			itemKey: 'id',
			...props,
		},
	})

const lastServerOptions = (w: ReturnType<typeof mount>) => w.emitted('update:serverOptions')?.at(-1)?.[0]

describe('DataTable server-side mode', () => {
	it('does not emit update:serverOptions on mount (the first fetch is up to the host)', async () => {
		const w = mountServer()
		await nextTick()
		expect(w.emitted('update:serverOptions')).toBeUndefined()
	})

	it('next page emits the next page number', async () => {
		const w = mountServer()
		;(w.vm as unknown as Exposed).nextPage()
		expect(lastServerOptions(w)).toMatchObject({ page: 2, rowsPerPage: 20 })
	})

	it('changing rows per page goes back to page 1', async () => {
		const w = mountServer({ serverOptions: { page: 3, rowsPerPage: 20 } })
		;(w.vm as unknown as Exposed).updateRowsPerPage(50)
		await nextTick()
		expect(lastServerOptions(w)).toMatchObject({ page: 1, rowsPerPage: 50 })
	})

	it('sorting goes back to page 1 in the same event', async () => {
		const w = mountServer({ serverOptions: { page: 3, rowsPerPage: 20 } })
		await w.get('.vdt-thead-th').trigger('click')
		expect(w.emitted('update:serverOptions')).toEqual([[{ page: 1, rowsPerPage: 20, sortBy: 'n', sortType: 'asc' }]])
	})

	it('clears the sort with undefined after desc; with mustSort it goes back to asc', async () => {
		const serverOptions = { page: 3, rowsPerPage: 20, sortBy: 'n', sortType: 'desc' }
		const w = mountServer({ serverOptions })
		await w.get('.vdt-thead-th').trigger('click')
		// 兩個欄位都要在，使用端以 { ...舊, ...新 } 合併時才會清掉
		expect(lastServerOptions(w)).toStrictEqual({ page: 1, rowsPerPage: 20, sortBy: undefined, sortType: undefined })

		const w2 = mountServer({ mustSort: true, serverOptions })
		await w2.get('.vdt-thead-th').trigger('click')
		expect(lastServerOptions(w2)).toMatchObject({ page: 1, sortBy: 'n', sortType: 'asc' })
	})

	it.each([{}, { sortBy: null, sortType: null }])('sends undefined, not null, when paging without a sort: %o', async (sort) => {
		const w = mountServer({ serverOptions: { page: 1, rowsPerPage: 20, ...sort } })
		;(w.vm as unknown as Exposed).nextPage()
		expect(lastServerOptions(w)).toStrictEqual({ page: 2, rowsPerPage: 20, sortBy: undefined, sortType: undefined })
	})

	describe('rows-per-page options', () => {
		const options = (w: ReturnType<typeof mount>) => (w.vm as unknown as Exposed).rowsItems

		it('adds a missing serverOptions.rowsPerPage, like client-side mode', () => {
			expect(options(mountServer({ rowsItems: undefined }))).toEqual([20, 25, 50, 100])

			const client = mount(DataTable, { props: { headers, items: page(1), rowsPerPage: 20 } })
			expect(options(client)).toEqual([20, 25, 50, 100])
		})

		it('does not duplicate a size that is already listed', () => {
			expect(options(mountServer({ rowsItems: [20, 50] }))).toEqual([20, 50])
		})

		it('keeps the added size after the user picks another one', async () => {
			const w = mountServer({
				rowsItems: undefined,
				'onUpdate:serverOptions': (serverOptions: unknown) => w.setProps({ serverOptions } as never),
			})
			;(w.vm as unknown as Exposed).updateRowsPerPage(50)
			await nextTick()
			await nextTick()
			expect(w.props('serverOptions')).toMatchObject({ rowsPerPage: 50 })
			expect(options(w)).toEqual([20, 25, 50, 100])
		})

		it('keeps the original size when the host replaces the picked one', async () => {
			const w = mountServer({ rowsItems: undefined })
			;(w.vm as unknown as Exposed).updateRowsPerPage(100)
			await w.setProps({ serverOptions: { page: 1, rowsPerPage: 40 } })
			expect(options(w)).toEqual([20, 25, 40, 50, 100])
		})

		it('keeps a size set by the host after mount', async () => {
			const w = mountServer({ rowsItems: undefined })
			await w.setProps({ serverOptions: { page: 1, rowsPerPage: 30 } })
			await w.setProps({ serverOptions: { page: 1, rowsPerPage: 50 } })
			expect(options(w)).toEqual([20, 25, 30, 50, 100])
		})

		it('follows rowsItems changed by the host, replaced or in place', async () => {
			const rowsItems = reactive([20, 50])
			const w = mountServer({ rowsItems })
			rowsItems.splice(0, 1)
			await nextTick()
			expect(options(w)).toEqual([20, 50])

			await w.setProps({ rowsItems: [10, 20] })
			expect(options(w)).toEqual([10, 20])

			await w.setProps({ serverOptions: { page: 1, rowsPerPage: 10 } })
			await w.setProps({ rowsItems: [20, 50] })
			expect(options(w)).toEqual([10, 20, 50])
		})
	})

	it('header select-all selects only the rows of the current page', async () => {
		const w = mountServer({ itemsSelected: [] })
		await w.get('.vdt-thead-th .vdt-checkbox').trigger('click')
		expect((w.emitted('update:itemsSelected')!.at(-1)![0] as unknown[]).length).toBe(20)
	})

	it('keeps itemsSelected when the page changes (clearing it is up to the host)', async () => {
		const selected = page(1).slice(0, 2)
		const w = mountServer({ itemsSelected: selected })
		await w.setProps({ serverOptions: { page: 2, rowsPerPage: 20 }, items: page(2), loading: true })
		await w.setProps({ loading: false })
		expect(w.emitted('update:itemsSelected')).toBeUndefined()
	})

	it('syncs the displayed page only when loading goes true -> false', async () => {
		const w = mountServer()
		const exposed = w.vm as unknown as Exposed
		await w.setProps({ serverOptions: { page: 2, rowsPerPage: 20 }, items: page(2) })
		expect(exposed.currentPaginationNumber).toBe(1)
		await w.setProps({ loading: true })
		await w.setProps({ loading: false })
		expect(exposed.currentPaginationNumber).toBe(2)
	})

	it('follows serverOptions.rowsPerPage changed by the host, without emitting it back', async () => {
		const w = mountServer({ rowsItems: [20, 50] })
		await w.setProps({ serverOptions: { page: 1, rowsPerPage: 50 } })
		const exposed = w.vm as unknown as { rowsPerPage: number; maxPaginationNumber: number }
		expect(exposed.rowsPerPage).toBe(50)
		expect(exposed.maxPaginationNumber).toBe(2)
		expect(w.emitted('update:serverOptions')).toBeUndefined()
	})

	it('shows the page set together with rowsPerPage, even without toggling loading', async () => {
		const w = mountServer({ serverOptions: { page: 5, rowsPerPage: 20 } })
		await w.setProps({ serverOptions: { page: 1, rowsPerPage: 50 } })
		expect(w.get('.vdt-pagination-info').text()).toContain('1–50')
		expect((w.vm as unknown as Exposed).currentPaginationNumber).toBe(1)
	})

	it('still emits every choice the user makes after the host changed rowsPerPage', async () => {
		const w = mountServer({ rowsItems: [20, 50] })
		const choose = async (n: number) => {
			;(w.vm as unknown as Exposed).updateRowsPerPage(n)
			await nextTick()
			return lastServerOptions(w)
		}
		await w.setProps({ serverOptions: { page: 1, rowsPerPage: 50 } })
		// 使用端不套用事件的值時（只傳 :server-options），來回切換也要每次都送出
		expect(await choose(20)).toMatchObject({ page: 1, rowsPerPage: 20 })
		expect(await choose(50)).toMatchObject({ page: 1, rowsPerPage: 50 })
		expect(await choose(20)).toMatchObject({ page: 1, rowsPerPage: 20 })
		expect(w.emitted('update:serverOptions')).toHaveLength(3)
	})

	it('emits once per choice when the host applies it (v-model)', async () => {
		const w = mountServer({ rowsItems: [20, 50], 'onUpdate:serverOptions': (serverOptions: unknown) => w.setProps({ serverOptions } as never) })
		for (const n of [50, 20, 50]) {
			;(w.vm as unknown as Exposed).updateRowsPerPage(n)
			await nextTick()
			await nextTick()
			expect(lastServerOptions(w)).toMatchObject({ rowsPerPage: n })
		}
		expect(w.emitted('update:serverOptions')).toHaveLength(3)
	})

	describe('multiSort', () => {
		const sortHeaders = [...headers, { text: 'Id', value: 'id', sortable: true }]
		const clickSecond = async (serverOptions: Record<string, unknown>) => {
			const w = mountServer({ headers: sortHeaders, multiSort: true, serverOptions: { page: 1, rowsPerPage: 20, ...serverOptions } })
			await w.findAll('.vdt-thead-th')[1].trigger('click')
			return lastServerOptions(w)
		}

		it('goes back to page 1, and clears with empty arrays', async () => {
			expect(await clickSecond({ page: 3, sortBy: ['n', 'id'], sortType: ['asc', 'asc'] })).toMatchObject({
				page: 1,
				sortType: ['asc', 'desc'],
			})
			expect(await clickSecond({ page: 3, sortBy: ['id'], sortType: ['desc'] })).toStrictEqual({
				page: 1,
				rowsPerPage: 20,
				sortBy: [],
				sortType: [],
			})
		})

		it('emits arrays even when serverOptions has no initial sort', async () => {
			expect(await clickSecond({})).toMatchObject({ sortBy: ['id'], sortType: ['asc'] })
		})

		it('keeps an initial sort given as a string', async () => {
			expect(await clickSecond({ sortBy: 'n', sortType: 'desc' })).toMatchObject({ sortBy: ['n', 'id'], sortType: ['desc', 'asc'] })
		})

		it.each([{ sortBy: 'n' }, { sortBy: '', sortType: 'asc' }, { sortBy: ['n', 'x'], sortType: 'desc' }])(
			'ignores an incomplete sort, as the header shows it unsorted: %o',
			async (sort) => {
				expect(await clickSecond(sort)).toMatchObject({ sortBy: ['id'], sortType: ['asc'] })
			},
		)
	})
})

// 例如刪除資料後總頁數變少，使用端還沒改 page
describe('DataTable server-side mode: the page is beyond the last page', () => {
	const mountBeyond = (props: Record<string, unknown> = {}) =>
		mountServer({ serverOptions: { page: 12, rowsPerPage: 10 }, rowsItems: [10], serverItemsLength: 80, items: page(1, 2), ...props })
	const pages = (w: ReturnType<typeof mountServer>) => w.findAll('.vdt-pagination-buttons > div').map((item) => item.text() || '…')
	const arrows = (w: ReturnType<typeof mountServer>) => w.get('.vdt-footer-desktop').findAll('.vdt-pagination-arrow')

	it('lists only pages that exist, none of them current', async () => {
		const w = mountBeyond()
		expect(pages(w)).toEqual(['1', '2', '3', '…', '6', '7', '8'])
		expect(w.find('[aria-current="page"]').exists()).toBe(false)
		await w.findAll('.vdt-pagination-item--button').at(-1)!.trigger('click')
		expect(lastServerOptions(w)).toMatchObject({ page: 8 })
	})

	it('has no next page; previous goes to the last page', async () => {
		const w = mountBeyond()
		expect(arrows(w).map((arrow) => arrow.attributes('disabled') !== undefined)).toEqual([false, true])
		;(w.vm as unknown as Exposed).nextPage()
		expect(w.emitted('update:serverOptions')).toBeUndefined()
		await arrows(w)[0].trigger('click')
		expect(lastServerOptions(w)).toMatchObject({ page: 8 })
	})

	it('shows 0–0 when there are no rows, not a range that runs backwards', () => {
		expect(mountBeyond({ items: [] }).get('.vdt-pagination-info').text()).toBe('0–0 of 80')
		// 頁碼有效、資料還在載入時照舊顯示範圍
		expect(
			mountBeyond({ items: [], serverOptions: { page: 2, rowsPerPage: 10 } })
				.get('.vdt-pagination-info')
				.text(),
		).toBe('11–20 of 80')
	})

	it('still pages normally on the last page and one before it', () => {
		const w = mountBeyond({ serverOptions: { page: 8, rowsPerPage: 10 } })
		expect(arrows(w).map((arrow) => arrow.attributes('disabled') !== undefined)).toEqual([false, true])
		;(w.vm as unknown as Exposed & { prevPage: () => void }).prevPage()
		expect(lastServerOptions(w)).toMatchObject({ page: 7 })
	})
})

// 表頭的方向、順位、slot 收到的值與下一次送出的排序，必須是同一份
describe('DataTable server-side multiSort with values that do not match', () => {
	const columns = ['a', 'b'].map((value) => ({ text: value, value, sortable: true }))
	const mountSorted = (sort: Record<string, unknown>) =>
		mount(DataTable, {
			props: { headers: columns, items: [], multiSort: true, serverItemsLength: 0, serverOptions: { page: 1, rowsPerPage: 20, ...sort } },
			slots: { header: (props: { sortType: unknown }) => JSON.stringify(props.sortType) },
		} as never)

	it.each([
		['a direction is missing', { sortBy: ['a', 'b'], sortType: ['asc'] }, ['"asc"1', '"none"'], [['a'], ['desc']]],
		[
			'the first direction is missing',
			{ sortBy: ['a', 'b'], sortType: [undefined, 'desc'] },
			['"none"', '"desc"1'],
			[
				['b', 'a'],
				['desc', 'asc'],
			],
		],
		['only the direction is a list', { sortBy: 'a', sortType: ['desc'] }, ['"none"', '"none"'], [['a'], ['asc']]],
		['only the column is a list', { sortBy: ['a'], sortType: 'desc' }, ['"none"', '"none"'], [['a'], ['asc']]],
		['both are text, as without multiSort', { sortBy: 'a', sortType: 'asc' }, ['"asc"1', '"none"'], [['a'], ['desc']]],
	])('%s', async (_, sort, texts, next) => {
		const w = mountSorted(sort)
		const cells = w.findAll('.vdt-thead-th')
		expect(cells.map((th) => th.text())).toEqual(texts)
		const directions: Record<string, string> = { '"asc"1': 'ascending', '"desc"1': 'descending', '"none"': 'none' }
		expect(cells.map((th) => th.attributes('aria-sort'))).toEqual(texts.map((text) => directions[text]))
		await cells[0]!.trigger('click')
		expect(lastServerOptions(w)).toMatchObject({ sortBy: next[0], sortType: next[1] })
	})
})
