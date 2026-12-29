// server-side 模式的行為規格：docs/api/reference.md〈Server-side paging and sorting〉寫的每一條都在這裡鎖住
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, reactive } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'N', value: 'n', sortable: true }]
const page = (p: number, size = 20) => Array.from({ length: size }, (_, i) => ({ id: (p - 1) * size + i, n: i }))

type Exposed = {
	nextPage: () => void
	updateRowsPerPageActiveOption: (n: number) => void
	rowsPerPageOptions: number[]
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
		;(w.vm as unknown as Exposed).updateRowsPerPageActiveOption(50)
		await nextTick()
		expect(lastServerOptions(w)).toMatchObject({ page: 1, rowsPerPage: 50 })
	})

	it('sorting keeps the current page', async () => {
		const w = mountServer({ serverOptions: { page: 3, rowsPerPage: 20 } })
		await w.get('.vdt-thead-th').trigger('click')
		expect(lastServerOptions(w)).toEqual({ page: 3, rowsPerPage: 20, sortBy: 'n', sortType: 'asc' })
	})

	it('with mustSort (default) a sorted column cycles asc -> desc -> asc; with mustSort=false it clears to null', async () => {
		const w = mountServer({ serverOptions: { page: 1, rowsPerPage: 20, sortBy: 'n', sortType: 'desc' } })
		await w.get('.vdt-thead-th').trigger('click')
		expect(lastServerOptions(w)).toMatchObject({ sortBy: 'n', sortType: 'asc' })

		const w2 = mountServer({ mustSort: false, serverOptions: { page: 1, rowsPerPage: 20, sortBy: 'n', sortType: 'desc' } })
		await w2.get('.vdt-thead-th').trigger('click')
		expect(lastServerOptions(w2)).toMatchObject({ sortBy: null, sortType: null })
	})

	describe('rows-per-page options', () => {
		const options = (w: ReturnType<typeof mount>) => (w.vm as unknown as Exposed).rowsPerPageOptions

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
			;(w.vm as unknown as Exposed).updateRowsPerPageActiveOption(50)
			await nextTick()
			await nextTick()
			expect(w.props('serverOptions')).toMatchObject({ rowsPerPage: 50 })
			expect(options(w)).toEqual([20, 25, 50, 100])
		})

		it('keeps the original size when the host replaces the picked one', async () => {
			const w = mountServer({ rowsItems: undefined })
			;(w.vm as unknown as Exposed).updateRowsPerPageActiveOption(100)
			await w.setProps({ serverOptions: { page: 1, rowsPerPage: 40 } })
			expect(options(w)).toEqual([20, 40, 25, 50, 100])
		})

		it('keeps a size set by the host after mount', async () => {
			const w = mountServer({ rowsItems: undefined })
			await w.setProps({ serverOptions: { page: 1, rowsPerPage: 30 } })
			await w.setProps({ serverOptions: { page: 1, rowsPerPage: 50 } })
			expect(options(w)).toEqual([20, 30, 25, 50, 100])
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
		const exposed = w.vm as unknown as { rowsPerPageActiveOption: number; maxPaginationNumber: number }
		expect(exposed.rowsPerPageActiveOption).toBe(50)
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
			;(w.vm as unknown as Exposed).updateRowsPerPageActiveOption(n)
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
			;(w.vm as unknown as Exposed).updateRowsPerPageActiveOption(n)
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
