import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'

import DataTable from '@/index'
import type { DataTableDefaults, DataTableInstance } from '@/types/public'

// 見 docs/plans/v4-api.md 的 [D4]
const headers = [{ text: 'Id', value: 'id', sortable: true }]
const rows = (count: number) => Array.from({ length: count }, (_, i) => ({ id: i + 1 }))

const mountTable = (props: Record<string, unknown> = {}, defaults?: DataTableDefaults, slots = {}) => {
	const w = mount(DataTable as never, {
		props: { headers, items: rows(60), ...props } as never,
		slots,
		global: { plugins: defaults ? [[DataTable, { defaults }]] : [] },
	})
	const set = async (values: Record<string, unknown>) => {
		await w.setProps(values as never)
		await nextTick()
	}
	return { w, set, vm: w.vm as unknown as DataTableInstance, count: () => w.findAll('.vdt-tbody-tr').length }
}

describe('hideFooter', () => {
	it('shows every row, also with an app-wide rowsPerPage', () => {
		expect(mountTable({ hideFooter: true }).count()).toBe(60)
		expect(mountTable({ hideFooter: true }, { rowsPerPage: 10 }).count()).toBe(60)
	})

	it('still pages with a rowsPerPage of its own', () => {
		expect(mountTable({ hideFooter: true, rowsPerPage: 25 }).count()).toBe(25)
		expect(mountTable({ hideFooter: true, rowsPerPage: 25, currentPage: 3 }).count()).toBe(10)
	})

	it.each([0, NaN, undefined])('counts rowsPerPage %s as omitted', (rowsPerPage) => {
		expect(mountTable({ hideFooter: true, rowsPerPage }).count()).toBe(60)
	})

	it('shows every row when only currentPage is given, bound or not, and corrects the page', async () => {
		for (const listener of [{}, { 'onUpdate:currentPage': () => {} }]) {
			const { w, count, set } = mountTable({ hideFooter: true, currentPage: 2, ...listener })
			await set({ currentPage: 1 })
			expect(count()).toBe(60)
			expect(w.emitted('update:currentPage')).toEqual([[1]])
		}
	})

	it.each([10, 25])('starts paging after updateRowsPerPage(%d)', async (rowsPerPage) => {
		const { w, vm, count, set } = mountTable({ hideFooter: true })
		vm.updateRowsPerPage(rowsPerPage)
		await nextTick()
		expect(count()).toBe(rowsPerPage)
		expect(w.emitted('update:rowsPerPage')).toEqual([[rowsPerPage]])
		vm.updatePage(2)
		await nextTick()
		expect(w.get('.vdt-tbody-td').text()).toBe(String(rowsPerPage + 1))
		await set({ hideFooter: false })
		expect(count()).toBe(rowsPerPage)
	})

	it.each([10, 25])('starts paging once the bound value is %d', async (value) => {
		const size = ref<number>()
		const { w, vm, count, set } = mountTable({
			hideFooter: true,
			rowsPerPage: size.value,
			'onUpdate:rowsPerPage': (v: number) => (size.value = v),
		})
		vm.updateRowsPerPage(value)
		await nextTick()
		expect(count()).toBe(60)
		await set({ rowsPerPage: size.value })
		expect(count()).toBe(value)
		await set({ rowsPerPage: undefined })
		expect(count()).toBe(60)
		expect(w.emitted('update:rowsPerPage')).toHaveLength(1)
	})

	it('switches while mounted, without listing Infinity in the selector', async () => {
		const { w, vm, count, set } = mountTable({ hideFooter: true })
		await set({ hideFooter: false })
		expect(count()).toBe(25)
		expect(vm.rowsItems).toEqual([25, 50, 100])
		vm.updatePage(2)
		await set({ hideFooter: true })
		expect(count()).toBe(60)
		expect(vm.currentPaginationNumber).toBe(1)
		expect(w.emitted('update:currentPage')).toEqual([[2], [1]])
		expect(w.emitted('update:rowsPerPage')).toBeUndefined()
	})

	it('ignores the size picked in the footer while hidden, and restores it', async () => {
		const { vm, count, set } = mountTable({})
		vm.updateRowsPerPage(50)
		await nextTick()
		await set({ hideFooter: true })
		expect(count()).toBe(60)
		await set({ hideFooter: false })
		expect(count()).toBe(50)
	})

	it('also ignores a size picked in the footer after an earlier updateRowsPerPage while hidden', async () => {
		const { vm, count, set } = mountTable({ hideFooter: true })
		vm.updateRowsPerPage(10)
		await set({ hideFooter: false })
		vm.updateRowsPerPage(50)
		await nextTick()
		await set({ hideFooter: true })
		expect(count()).toBe(60)
	})

	it('keeps paging with the picked size when rowsPerPage was given', async () => {
		const { vm, count, set } = mountTable({ rowsPerPage: 25 })
		vm.updateRowsPerPage(50)
		await nextTick()
		await set({ hideFooter: true })
		expect(count()).toBe(50)
	})

	it('does not change server-side mode', async () => {
		const { w, vm, set } = mountTable({ items: rows(20), serverItemsLength: 95, serverOptions: { page: 2, rowsPerPage: 20 }, hideFooter: true })
		expect(vm).toMatchObject({ rowsPerPage: 20, currentPageFirstIndex: 21, currentPageLastIndex: 40, maxPaginationNumber: 5 })
		await set({ hideFooter: false })
		await set({ hideFooter: true })
		expect(vm.rowsPerPage).toBe(20)
		expect(w.emitted('update:serverOptions')).toBeUndefined()
		vm.updateRowsPerPage(50)
		await nextTick()
		expect(w.emitted('update:serverOptions')).toEqual([[{ page: 1, rowsPerPage: 50, sortBy: undefined, sortType: undefined }]])
	})
})

describe('rowsPerPage: Infinity', () => {
	const table = (props = {}) => mountTable({ items: rows(3), rowsPerPage: Infinity, showIndex: true, ...props }, undefined, { expand: 'details' })

	it('numbers rows and pages like a single page', () => {
		const { w, vm } = table()
		expect(w.findAll('.vdt-tbody-tr').map((row) => row.findAll('.vdt-tbody-td')[0]!.text())).toEqual(['1', '2', '3'])
		expect(w.get('.vdt-pagination-info').text()).toBe('1–3 of 3')
		expect(w.get('.vdt-pagination-page').text()).toBe('1 / 1')
		expect(w.findAll('.vdt-pagination-buttons .vdt-pagination-item')).toHaveLength(1)
		expect(vm).toMatchObject({ currentPageFirstIndex: 1, currentPageLastIndex: 3, maxPaginationNumber: 1, isFirstPage: true, isLastPage: true })
	})

	it('expands only the clicked row, without a key', async () => {
		const { w } = table()
		await w.findAll('.vdt-expand-btn')[1]!.trigger('click')
		expect(w.findAll('.vdt-expand-btn').map((button) => button.attributes('aria-expanded'))).toEqual(['false', 'true', 'false'])
		expect(w.emitted('expandRow')).toEqual([[1, { id: 2 }]])
	})

	it('shows no Infinity while there are no rows', () => {
		expect(table({ items: [], currentPage: 3 }).w.get('.vdt-pagination-info').text()).toBe('1–0 of 0')
	})

	it('works in server-side mode too', () => {
		const { vm } = table({ serverItemsLength: 3, serverOptions: { page: 1, rowsPerPage: Infinity } })
		expect(vm).toMatchObject({ currentPageFirstIndex: 1, currentPageLastIndex: 3, maxPaginationNumber: 1 })
	})
})
