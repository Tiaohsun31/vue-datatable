import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'

import DataTable from '@/core/DataTable.vue'
import { locales } from '@/i18n'

const headers = [{ text: 'Name', value: 'name' }]
const items = Array.from({ length: 5 }, (_, i) => ({ id: i + 1, name: `row-${i + 1}` }))

const labels = (props: Record<string, unknown> = {}) => {
	const w = mount(DataTable, { props: { headers, items, rowsPerPage: 2, ...props }, slots: { expand: 'detail' } })
	const label = (selector: string) => [...new Set(w.findAll(selector).map((el) => el.attributes('aria-label')))]
	return {
		pagination: label('[role="navigation"]'),
		arrows: label('.vdt-pagination-arrow'),
		expand: label('.vdt-expand-btn'),
	}
}

/** 展開鈕欄的表頭：畫面上留白，只給螢幕報讀器 */
const expandHeader = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) =>
	mount(DataTable, { props: { headers, items, ...props }, slots: { expand: 'detail', ...slots } } as never).findAll('.vdt-thead-th')[0]!

describe('DataTable accessible labels', () => {
	it('keeps the English labels by default', () => {
		expect(labels()).toEqual({
			pagination: ['Pagination navigation'],
			arrows: ['Previous page', 'Next page'],
			expand: ['Toggle row details'],
		})
	})

	it.each([
		['zh-TW', { pagination: ['分頁導覽'], arrows: ['上一頁', '下一頁'], expand: ['展開或收合詳細資料'] }],
		['zh-CN', { pagination: ['分页导航'], arrows: ['上一页', '下一页'], expand: ['展开或收起详细信息'] }],
		['en-US', { pagination: ['Pagination navigation'], arrows: ['Previous page', 'Next page'], expand: ['Toggle row details'] }],
		['ja-JP', { pagination: ['ページ移動'], arrows: ['前のページ', '次のページ'], expand: ['詳細の表示を切り替え'] }],
		['ko-KR', { pagination: ['페이지 탐색'], arrows: ['이전 페이지', '다음 페이지'], expand: ['상세 정보 펼치기/접기'] }],
	])('follows locale %s', (locale, expected) => {
		expect(labels({ locale })).toEqual(expected)
	})

	it('names the header of the expand column, hidden from view, unless the host fills it', () => {
		expect(expandHeader().get('.vdt-visually-hidden').text()).toBe('Toggle row details')
		expect(expandHeader({ locale: 'zh-TW' }).text()).toBe('展開或收合詳細資料')
		expect(expandHeader({ localeOverrides: { expandRowLabel: 'Details' } }).text()).toBe('Details')
		expect(expandHeader({}, { 'header-expand': 'More' }).text()).toBe('More')
		// expandColumn 指定的欄位有自己的表頭文字
		expect(expandHeader({ expandColumn: 'name' }).text()).toBe('Name')
	})

	it('can be overridden, and falls back when a custom locale does not have them', () => {
		// 3.2 以前自建的完整語系物件沒有這些 key
		const custom = { emptyMessage: 'なし', rowsPerPageMessage: '行数', rowsOfPageSeparatorMessage: '/' }
		expect(labels({ localeOverrides: custom }).arrows).toEqual(['Previous page', 'Next page'])
		expect(labels({ localeOverrides: { ...custom, nextPageLabel: '次へ' } }).arrows).toEqual(['Previous page', '次へ'])
	})

	it('every built-in locale has every key', () => {
		const keys = Object.keys(locales.en).sort()
		for (const pack of Object.values(locales)) expect(Object.keys(pack).sort()).toEqual(keys)
	})

	it('falls back to English for a locale the host added to `locales` without the newer keys', () => {
		const added = locales as Record<string, unknown>
		added.ja = { emptyMessage: 'なし', rowsPerPageMessage: '行数', rowsOfPageSeparatorMessage: '/' }
		try {
			expect(labels({ locale: 'ja' }).arrows).toEqual(['Previous page', 'Next page'])
		} finally {
			delete added.ja
		}
	})

	it('uses the pack the host put in `locales` instead of the built-in one', () => {
		const builtIn = locales['ja-JP']
		locales['ja-JP'] = { emptyMessage: 'なし', rowsPerPageMessage: '行数', rowsOfPageSeparatorMessage: '/', nextPageLabel: '次へ' }
		try {
			// 沒有提供的 key 用英文，不混入內建的日文
			expect(labels({ locale: 'ja-JP' }).arrows).toEqual(['Previous page', '次へ'])
		} finally {
			locales['ja-JP'] = builtIn
		}
	})

	it('`en` and `en-US` are the same pack', () => {
		expect(locales['en-US']).toBe(locales.en)
	})
})

describe('DataTable checkbox labels', () => {
	const checkboxHeaders = [
		{ text: 'Name', value: 'name' },
		{ text: 'City', value: 'city' },
	]
	const people = [
		{ id: 1, name: 'Alice', city: 'Taipei' },
		{ id: 2, name: 'Bob', city: 'Tokyo' },
	]
	const mountTable = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) =>
		mount(DataTable, {
			props: { headers: checkboxHeaders, items: people, itemKey: 'id', itemsSelected: [], ...props },
			slots,
			attachTo: document.body,
		} as never)

	/** 依 aria-labelledby、aria-label 的順序算出名稱（只涵蓋這裡用到的規則） */
	const names = (props?: Record<string, unknown>, slots?: Record<string, unknown>) => {
		const w = mountTable(props, slots)
		const result = w.findAll('.vdt-checkbox__native').map(({ element }) => {
			const ids = element.getAttribute('aria-labelledby')?.split(' ')
			const text = (el: Element | null) => el?.getAttribute('aria-label') ?? el?.textContent?.trim()
			return (ids ? ids.map((id) => text(document.getElementById(id))) : [text(element)]).filter(Boolean).join(' ')
		})
		w.unmount()
		return result
	}

	it.each([
		['en', ['Select all', 'Select row Alice', 'Select row Bob']],
		['en-US', ['Select all', 'Select row Alice', 'Select row Bob']],
		['zh-TW', ['全選', '選取此列 Alice', '選取此列 Bob']],
		['zh-CN', ['全选', '选择此行 Alice', '选择此行 Bob']],
		['ja-JP', ['すべて選択', 'この行を選択 Alice', 'この行を選択 Bob']],
		['ko-KR', ['전체 선택', '이 행 선택 Alice', '이 행 선택 Bob']],
	])('names the row after its first data column: %s', (locale, expected) => {
		expect(names({ locale })).toEqual(expected)
	})

	it('skips the special columns, and follows the displayed order', () => {
		const slots = { expand: () => 'detail' }
		expect(names({ showIndex: true }, slots)[1]).toBe('Select row Alice')
		expect(names({ expandColumn: 'name' }, slots)[1]).toBe('Select row Taipei')
		expect(names({ headers: [checkboxHeaders[0], { ...checkboxHeaders[1], fixed: 'left' }] })[1]).toBe('Select row Taipei')
	})

	it('uses what the cell slot shows', () => {
		expect(names({}, { 'item-name': (row: { id: number }) => `No. ${row.id}` })[1]).toBe('Select row No. 1')
	})

	it('falls back to the label alone when there is no text to add', () => {
		expect(names({ items: [{ id: 1, city: 'Taipei' }] })[1]).toBe('Select row')
		expect(names({ headers: [] })[1]).toBe('Select row')
	})

	it('can be overridden, and existing full custom locales keep the built-in text', () => {
		const custom = { emptyMessage: 'x', rowsPerPageMessage: 'x', rowsOfPageSeparatorMessage: 'x' }
		expect(names({ localeOverrides: custom })[0]).toBe('Select all')
		expect(names({ localeOverrides: { selectAllLabel: 'All users', selectRowLabel: 'Pick' } })).toEqual(['All users', 'Pick Alice', 'Pick Bob'])
	})

	it('adds no ids to the cells when selection is off', () => {
		const w = mountTable({ itemsSelected: null })
		expect(w.findAll('td[id]')).toHaveLength(0)
		w.unmount()
	})
})

it('falls back to English for a text that a locale of the host leaves undefined', () => {
	const original = locales['ja-JP']
	const rest = { ...original }
	delete rest.selectRowLabel
	locales['ja-JP'] = { ...rest, selectAllLabel: undefined }
	try {
		const w = mount(DataTable, { props: { headers, items, itemsSelected: [], locale: 'ja-JP' } } as never)
		expect(w.get('.vdt-thead input').attributes('aria-label')).toBe('Select all')
		expect(w.get('.vdt-tbody input').attributes('aria-label')).toContain('Select')
		expect(w.get('.vdt-pagination-info').text()).toContain('1–5')
	} finally {
		locales['ja-JP'] = original
	}
})
