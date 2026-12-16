// server-side 模式的行為規格：docs/api/reference.md〈Server-side paging and sorting〉寫的每一條都在這裡鎖住
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import DataTable from '../core/DataTable.vue'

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

	it('does not add serverOptions.rowsPerPage to rowsItems (unlike client-side mode)', () => {
		const server = mountServer({ rowsItems: undefined })
		expect((server.vm as unknown as Exposed).rowsPerPageOptions).toEqual([25, 50, 100])

		const client = mount(DataTable, { props: { headers, items: page(1), rowsPerPage: 20 } })
		expect((client.vm as unknown as Exposed).rowsPerPageOptions).toEqual([20, 25, 50, 100])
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
})
