import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'Name', value: 'name' }]
const rows = (count: number) => Array.from({ length: count }, (_, i) => ({ id: i + 1, name: `row-${i + 1}` }))

const mountTable = (props: Record<string, unknown> = {}) =>
	mount(DataTable, { props: { headers, items: rows(6), itemKey: 'id', rowsPerPage: 2, rowsItems: [2], currentPage: 3, ...props } })

type Wrapper = ReturnType<typeof mountTable>
const names = (w: Wrapper) => w.findAll('.vdt-tbody-tr').map((r) => r.text())

describe('DataTable page out of range', () => {
	it('falls back to the last page when items shrink', async () => {
		const w = mountTable()
		await w.setProps({ items: rows(3) })
		expect(names(w)).toEqual(['row-3'])
		// 只通知使用端一次，不會先送出空的一頁
		expect(w.emitted('updatePageItems')).toHaveLength(1)
	})

	it('falls back while loading is still true', async () => {
		const w = mountTable({ loading: true })
		await w.setProps({ items: rows(3) })
		await w.setProps({ loading: false })
		expect(names(w)).toEqual(['row-3'])
	})

	it('falls back when a searchType change leaves fewer results', async () => {
		const w = mountTable({ items: [...rows(6), { id: 7, name: 'row.' }], searchValue: 'row.', searchType: 'regex' })
		expect(names(w)).toEqual(['row-5', 'row-6'])
		await w.setProps({ searchType: 'contains' })
		expect(names(w)).toEqual(['row.'])
	})

	it('falls back when the initial currentPage does not exist', () => {
		expect(names(mountTable({ currentPage: 9 }))).toEqual(['row-5', 'row-6'])
	})

	it('falls back when updatePage is called with a page that does not exist', async () => {
		const w = mountTable({ currentPage: 1 })
		;(w.vm as unknown as { updatePage: (page: number) => void }).updatePage(9)
		await nextTick()
		expect(names(w)).toEqual(['row-5', 'row-6'])
	})

	// 重新整理資料時常先清空 items 再載入
	it('keeps the page while items are temporarily empty', async () => {
		const w = mountTable()
		await w.setProps({ items: [] })
		await w.setProps({ items: rows(6) })
		expect(names(w)).toEqual(['row-5', 'row-6'])
	})

	it('leaves the page to the host in server-side mode', async () => {
		const w = mountTable({ items: rows(2), serverItemsLength: 6, serverOptions: { page: 3, rowsPerPage: 2 } })
		await w.setProps({ serverItemsLength: 2 })
		expect((w.vm as unknown as { currentPaginationNumber: number }).currentPaginationNumber).toBe(3)
		expect(w.emitted('update:serverOptions')).toBeUndefined()
	})
})

describe('DataTable page buttons', () => {
	const mountPages = (total: number, currentPage = 1) =>
		mount(DataTable, {
			props: { headers: [{ text: 'N', value: 'n' }], items: Array.from({ length: total }, (_, n) => ({ n })), rowsPerPage: 1, currentPage },
			attachTo: document.body,
		})

	it('are exposed as buttons and mark the current page', async () => {
		const w = mountPages(3)
		const pages = () => w.findAll('.vdt-pagination-item')
		const expected = ['1', '2', '3'].map((page) => ['button', '0', page])
		expect(pages().map((el) => [el.attributes('role'), el.attributes('tabindex'), el.text()])).toEqual(expected)
		expect(pages().map((el) => el.attributes('aria-current'))).toEqual(['page', undefined, undefined])

		await pages()[1]!.trigger('click')
		expect(pages().map((el) => el.attributes('aria-current'))).toEqual([undefined, 'page', undefined])
		w.unmount()
	})

	it.each(['enter', 'space'])('change the page with %s', async (key) => {
		const w = mountPages(3)
		await w.findAll('.vdt-pagination-item')[2]!.trigger(`keydown.${key}`)
		expect(w.get('.vdt-pagination-item[aria-current]').text()).toBe('3')
		w.unmount()
	})

	it('does not make the ellipsis focusable', () => {
		const w = mountPages(12)
		const omissions = w.findAll('.vdt-pagination-item--omission')
		expect(omissions.map((el) => [el.attributes('role'), el.attributes('tabindex')])).toEqual([[undefined, undefined]])
		w.unmount()
	})

	it.each([
		[1, 3],
		[1, 10],
		[3, 5],
		[6, 7],
		[6, 12],
		[10, 8],
	])('keeps the focus on the chosen page: %i to %i of 12', async (from, to) => {
		const w = mountPages(12, from)
		const target = w.findAll('.vdt-pagination-item').find((el) => el.text() === String(to))
		;(target!.element as HTMLElement).focus()
		await target!.trigger('click')
		expect(document.activeElement?.textContent?.trim()).toBe(String(to))
		expect(document.activeElement?.getAttribute('aria-current')).toBe('page')
		w.unmount()
	})
})

describe('Clicking the current page', () => {
	const pageButton = (w: Wrapper, page: number) => w.findAll('.vdt-pagination-item').find((el) => el.text() === String(page))!

	// [D2]：以網址保存頁碼時，點擊後過一會兒才存回
	it.each(['click', 'keydown.enter'])('takes back a page change the host has not stored yet (%s)', async (event) => {
		const w = mountTable({ currentPage: 1, 'onUpdate:currentPage': () => {} })
		await pageButton(w, 2).trigger(event)
		await pageButton(w, 1).trigger(event)
		expect(w.emitted('update:currentPage')).toEqual([[2], [1]])
	})

	it('emits nothing otherwise, in both modes', async () => {
		const bound = mountTable({ currentPage: 2, 'onUpdate:currentPage': () => {} })
		await pageButton(bound, 2).trigger('click')
		expect(bound.emitted('update:currentPage')).toBeUndefined()

		const server = mountTable({ serverOptions: { page: 2, rowsPerPage: 2 }, serverItemsLength: 6 })
		await pageButton(server, 2).trigger('click')
		expect(server.emitted('update:serverOptions')).toBeUndefined()
	})

	it('goes back in server-side mode when serverOptions already has another page', async () => {
		const w = mountTable({ serverOptions: { page: 1, rowsPerPage: 2 }, serverItemsLength: 6 })
		// 使用端沒有切換 loading，畫面仍是第 1 頁
		await w.setProps({ serverOptions: { page: 2, rowsPerPage: 2 } })
		await pageButton(w, 1).trigger('click')
		expect(w.emitted('update:serverOptions')).toEqual([[expect.objectContaining({ page: 1 })]])
	})
})
