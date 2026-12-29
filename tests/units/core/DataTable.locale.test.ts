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
	])('follows locale %s', (locale, expected) => {
		expect(labels({ locale })).toEqual(expected)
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
})
