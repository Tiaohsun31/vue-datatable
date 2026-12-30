import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { h, nextTick } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'N', value: 'n' }]
const rows = (length: number, from = 1) => Array.from({ length }, (_, i) => ({ n: `row ${from + i}` }))
const server = (page: number, serverItemsLength?: number) => ({ serverOptions: { page, rowsPerPage: 25 }, serverItemsLength })

type Range = { currentPageFirstIndex: number; currentPageLastIndex: number }

/** 掛載後依序套用 updates，回傳內建頁尾的文字，以及 slot 與實例拿到的範圍 */
const readFooter = async (props: Record<string, unknown>, updates: Record<string, unknown>[] = []) => {
	const received: { range?: Range } = {}
	const pick = ({ currentPageFirstIndex, currentPageLastIndex }: Range) => [currentPageFirstIndex, currentPageLastIndex]
	const slots = { 'pagination-info': (p: Range) => ((received.range = p), h('i')) }
	const builtIn = mount(DataTable, { props: { headers, ...props } } as never)
	const custom = mount(DataTable, { props: { headers, ...props }, slots } as never)
	for (const w of [builtIn, custom]) {
		for (const update of updates) await w.setProps(update as never)
		await nextTick()
	}
	return {
		desktop: builtIn.get('.vdt-pagination-info').text().replace(/\s+/g, ' '),
		mobile: builtIn.get('.vdt-pagination-page').text(),
		slot: pick(received.range!),
		instance: pick(builtIn.vm as unknown as Range),
	}
}

describe('DataTable footer without rows', () => {
	it.each([
		['client mode', { items: [] }],
		['client mode, every row on one page', { items: [], rowsPerPage: Infinity }],
		['client mode, nothing matches the search', { items: rows(30), searchValue: 'none' }],
		['client mode, nothing matches the filter', { items: rows(30), filterOptions: [{ field: 'n', comparison: '=', criteria: 'none' }] }],
		['server mode', { items: [], ...server(1, 0) }],
	])('%s: the range is 0–0', async (_, props) => {
		expect(await readFooter(props)).toEqual({ desktop: '0–0 of 0', mobile: '1', slot: [0, 0], instance: [0, 0] })
	})

	// client 模式沒有資料時保留頁碼（使用端重新整理時常先清空 items）
	it.each([
		['client mode', { items: [], currentPage: 3 }],
		['server mode', { items: [], ...server(3, 0) }],
	])('%s on a later page: the range is 0–0 and the page is kept', async (_, props) => {
		expect(await readFooter(props)).toEqual({ desktop: '0–0 of 0', mobile: '3', slot: [0, 0], instance: [0, 0] })
	})

	it('follows the rows when they are cleared and loaded again', async () => {
		const items = rows(60)
		const page2 = { desktop: '26–50 of 60', mobile: '2 / 3', slot: [26, 50], instance: [26, 50] }
		expect(await readFooter({ items, currentPage: 2 })).toEqual(page2)
		expect(await readFooter({ items, currentPage: 2 }, [{ items: [] }])).toMatchObject({ desktop: '0–0 of 0', mobile: '2' })
		expect(await readFooter({ items, currentPage: 2 }, [{ items: [] }, { items }])).toEqual(page2)
	})
})

describe('DataTable footer with rows', () => {
	it.each([
		['client mode, first page', { items: rows(30) }, '1–25 of 30', '1 / 2', [1, 25]],
		['client mode, last page', { items: rows(30), currentPage: 2 }, '26–30 of 30', '2 / 2', [26, 30]],
		['server mode, first page', { items: rows(25), ...server(1, 30) }, '1–25 of 30', '1 / 2', [1, 25]],
		['server mode, last page', { items: rows(5, 26), ...server(2, 30) }, '26–30 of 30', '2 / 2', [26, 30]],
	])('%s', async (_, props, desktop, mobile, range) => {
		expect(await readFooter(props)).toEqual({ desktop, mobile, slot: range, instance: range })
	})
})

// 後端不提供總筆數時，總筆數是 0 但有資料：自訂頁尾與序號要能照常使用
describe('DataTable footer in server mode without a total', () => {
	it('keeps the first index and the row numbers', async () => {
		const props = { items: rows(25, 51), ...server(3), showIndex: true }
		const { slot, instance, mobile } = await readFooter(props)
		expect(slot[0]).toBe(51)
		expect(instance[0]).toBe(51)
		expect(mobile).toBe('3')

		const w = mount(DataTable, { props: { headers, ...props } } as never)
		expect(w.get('tbody tr td').text()).toBe('51')
	})
})
