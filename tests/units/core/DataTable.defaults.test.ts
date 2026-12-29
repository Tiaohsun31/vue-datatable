import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, reactive } from 'vue'
import { renderToString } from 'vue/server-renderer'

import DataTable, { locales, type DataTableDefaults } from '@/index'

const headers = [{ text: 'Name', value: 'name' }]
const items = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, name: `row-${i + 1}` }))

const mountTable = (defaults?: DataTableDefaults, props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) =>
	mount(DataTable, {
		props: { headers, items, itemKey: 'id', ...props },
		slots,
		global: { plugins: defaults ? [[DataTable, { defaults }]] : [] },
	} as never)

type Wrapper = ReturnType<typeof mountTable>
const rowClasses = (w: Wrapper) => w.findAll('.vdt-tbody-tr')[1].classes()
const footerText = (w: Wrapper) => w.get('.vdt-rows-per-page').text()

describe('app-wide defaults', () => {
	it('applies to tables that do not set the prop', () => {
		const w = mountTable({
			theme: 'rgb(1, 2, 3)',
			mode: 'light',
			alternating: false,
			noHover: true,
			borderRow: false,
			borderCell: true,
			fixedHeader: true,
			locale: 'zh-TW',
			rowsPerPage: 3,
			rowsItems: [3, 6],
		})
		expect(w.attributes('data-vdt-mode')).toBe('light')
		expect(w.attributes('style')).toContain('--color-vdt-primary: rgb(1, 2, 3)')
		expect(w.get('.vdt-thead').classes()).toContain('vdt-thead--sticky')
		expect(w.get('.vdt-thead-tr').classes()).toContain('vdt-thead-tr--border-cell')
		expect(rowClasses(w)).toEqual(['vdt-tbody-tr', 'bg-vdt-surface', 'vdt-tbody-tr--border-cell'])
		expect(footerText(w)).toContain('每頁筆數')
		expect(w.findAll('.vdt-tbody-tr')).toHaveLength(3)
		expect((w.vm as unknown as { rowsPerPageOptions: number[] }).rowsPerPageOptions).toEqual([3, 6])
	})

	it('changes nothing when no defaults are given', () => {
		const plain = mountTable()
		const installed = mountTable({})
		expect(rowClasses(plain)).toEqual(['vdt-tbody-tr', 'bg-vdt-surface-secondary', 'hover:bg-vdt-interactive-hover', 'vdt-tbody-tr--border-row'])
		expect(footerText(plain)).toContain('rows per page')
		expect(plain.attributes('data-vdt-mode')).toBeUndefined()
		expect(rowClasses(installed)).toEqual(rowClasses(plain))
	})

	it('lets the prop win, including an explicit false', () => {
		const w = mountTable(
			{ alternating: true, borderCell: true, noHover: true, mode: 'dark', rowsPerPage: 3 },
			{ alternating: false, borderCell: false, noHover: false, mode: 'light', rowsPerPage: 5 },
		)
		expect(rowClasses(w)).toEqual(['vdt-tbody-tr', 'bg-vdt-surface', 'hover:bg-vdt-interactive-hover', 'vdt-tbody-tr--border-row'])
		expect(w.attributes('data-vdt-mode')).toBe('light')
		expect(w.findAll('.vdt-tbody-tr')).toHaveLength(5)
	})

	it('lets true win over a false default, also as an attribute on a globally registered table', () => {
		const w = mount(
			{ data: () => ({ headers, items }), template: '<DataTable :headers="headers" :items="items" alternating :border-cell="true" />' },
			{ global: { plugins: [[DataTable, { defaults: { alternating: false, borderCell: false, mode: 'light' } }]] } },
		)
		const classes = w.findAll('.vdt-tbody-tr')[1].classes()
		expect(classes).toContain('bg-vdt-surface-secondary')
		expect(classes).toContain('vdt-tbody-tr--border-cell')
		expect(w.attributes('data-vdt-mode')).toBe('light')
	})

	it('does not share the built-in rows-per-page choices between tables', () => {
		const options = (w: Wrapper) => (w.vm as unknown as { rowsPerPageOptions: number[] }).rowsPerPageOptions
		options(mountTable()).push(200)
		expect(options(mountTable())).toEqual([25, 50, 100])
	})

	it('inherits when the prop is explicitly undefined', () => {
		const w = mountTable({ alternating: false, mode: 'dark' }, { alternating: undefined, mode: undefined })
		expect(rowClasses(w)).toContain('bg-vdt-surface')
		expect(w.attributes('data-vdt-mode')).toBe('dark')
	})

	it('does not treat null as omitted, so untyped callers keep the 3.2 behavior', () => {
		expect(rowClasses(mountTable(undefined, { alternating: null }))).toContain('bg-vdt-surface')
		expect(rowClasses(mountTable({ borderRow: true }, { borderRow: null }))).not.toContain('vdt-tbody-tr--border-row')
	})

	it("lets a table go back to following the system with mode='auto'", () => {
		expect(mountTable({ mode: 'light' }, { mode: 'auto' }).attributes('data-vdt-mode')).toBeUndefined()
		expect(mountTable({ mode: 'auto' }).attributes('data-vdt-mode')).toBeUndefined()
		expect(mountTable({ mode: 'auto' }, { mode: 'light' }).attributes('data-vdt-mode')).toBe('light')
	})

	it('falls back to the built-in value when a default is undefined', () => {
		const w = mountTable({ alternating: undefined, locale: undefined, rowsPerPage: undefined })
		expect(rowClasses(w)).toContain('bg-vdt-surface-secondary')
		expect(footerText(w)).toContain('rows per page')
		expect(w.findAll('.vdt-tbody-tr')).toHaveLength(8)
	})

	it('follows a reactive defaults object', async () => {
		const defaults = reactive<DataTableDefaults>({ mode: 'light', locale: 'en' })
		const w = mountTable(defaults)
		defaults.mode = 'dark'
		defaults.locale = 'zh-TW'
		defaults.alternating = false
		await nextTick()
		expect(w.attributes('data-vdt-mode')).toBe('dark')
		expect(footerText(w)).toContain('每頁筆數')
		expect(rowClasses(w)).toContain('bg-vdt-surface')
	})

	it('reaches tables nested in the expand slot', async () => {
		const nested = () => h(DataTable as never, { class: 'nested', headers, items })
		const w = mountTable({ mode: 'light' }, {}, { expand: nested })
		expect(w.get('.nested').attributes('data-vdt-mode')).toBe('light')
	})

	it('passes the resolved theme to the footer-content slot', () => {
		const w = mountTable({ theme: 'violet' }, {}, { 'footer-content': (p: { theme?: string }) => h('i', { class: 'theme' }, p.theme) })
		expect(w.get('.theme').text()).toBe('violet')
	})

	it('keeps apps separate and works in SSR', async () => {
		const render = (mode?: 'light' | 'dark') => {
			const app = createSSRApp(defineComponent({ render: () => h(DataTable as never, { headers, items }) }))
			app.use(DataTable, { defaults: { mode } })
			return renderToString(app)
		}
		const [light, dark, none] = await Promise.all([render('light'), render('dark'), render()])
		expect(light).toContain('data-vdt-mode="light"')
		expect(dark).toContain('data-vdt-mode="dark"')
		expect(none).not.toContain('data-vdt-mode')
	})
})

describe('app-wide localeOverrides', () => {
	const defaults: DataTableDefaults = { locale: 'zh-TW', localeOverrides: { rowsPerPageMessage: '每頁顯示', emptyMessage: '沒有資料' } }
	const emptyText = (w: Wrapper) => w.get('.vdt-empty').text()

	it('merges key by key with the overrides of the table', () => {
		const w = mountTable(defaults, { items: [], localeOverrides: { emptyMessage: '沒有訂單' } })
		expect(emptyText(w)).toBe('沒有訂單')
		expect(footerText(w)).toContain('每頁顯示')
	})

	it('is ignored by a table that uses another locale', () => {
		const w = mountTable(defaults, { items: [], locale: 'en' })
		expect(emptyText(w)).toBe('No Available Data')
		expect(footerText(w)).toContain('rows per page')
	})

	it('treats `en` and `en-US` as the same locale, also after the host replaced one of the packs', () => {
		const localeOverrides = { rowsPerPageMessage: 'Rows:' }
		expect(footerText(mountTable({ locale: 'en', localeOverrides }, { locale: 'en-US' }))).toContain('Rows:')
		expect(footerText(mountTable({ locale: 'en-US', localeOverrides }, { locale: 'en' }))).toContain('Rows:')
		expect(footerText(mountTable({ localeOverrides }, { locale: 'en-US' }))).toContain('Rows:')
		expect(footerText(mountTable({ locale: 'en-US', localeOverrides }, { locale: 'ja-JP' }))).toContain('表示件数')

		const builtIn = locales['en-US']
		locales['en-US'] = { ...builtIn, emptyMessage: 'Nothing' }
		try {
			const w = mountTable({ locale: 'en', localeOverrides }, { locale: 'en-US', items: [] })
			expect(footerText(w)).toContain('Rows:')
			expect(w.get('.vdt-empty').text()).toBe('Nothing')
		} finally {
			locales['en-US'] = builtIn
		}
	})

	it('applies to the built-in locale when the defaults do not set one', () => {
		const overrides = { localeOverrides: { emptyMessage: 'Nothing here' } }
		expect(emptyText(mountTable(overrides, { items: [] }))).toBe('Nothing here')
		expect(emptyText(mountTable(overrides, { items: [], locale: 'zh-TW' }))).toBe('無可用資料')
	})

	it('is not inherited when the table passes null', () => {
		expect(emptyText(mountTable(defaults, { items: [], localeOverrides: null }))).toBe('無可用資料')
	})

	it('still gives the single message props the highest priority', () => {
		expect(emptyText(mountTable(defaults, { items: [], emptyMessage: 'prop' }))).toBe('prop')
	})

	it('skips undefined keys, in the table and in the defaults', () => {
		expect(emptyText(mountTable(defaults, { items: [], localeOverrides: { emptyMessage: undefined } }))).toBe('沒有資料')
		expect(emptyText(mountTable({ localeOverrides: { emptyMessage: undefined } }, { items: [] }))).toBe('No Available Data')
	})
})
