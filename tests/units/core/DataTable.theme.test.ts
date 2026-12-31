import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { mount, type VueWrapper } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { defineComponent, h, Teleport } from 'vue'

import TableFooter from '@/components/table/TableFooter.vue'
import type { ThemeMode } from '@/composables/useTheme'
import DataTable from '@/core/DataTable.vue'
import { tableDefaultsKey } from '@/keys'
import type { DataTableDefaults } from '@/types/public'
import type { FooterSlotProps } from '@/types/slot'

const mountTable = (props: Record<string, unknown> = {}) =>
	mount(DataTable, { props: { headers: [{ text: 'Name', value: 'name' }], items: [], ...props } })
const primary = (w: ReturnType<typeof mountTable>) => (w.element as HTMLElement).style.getPropertyValue('--color-vdt-primary')

describe('DataTable primary color', () => {
	// inline 主色會蓋過使用端在 :root 設定的 --color-vdt-primary / --tia-theme-primary
	it('does not set an inline primary color without the theme prop', () => {
		expect(primary(mountTable())).toBe('')
	})

	it('sets an inline primary color with the theme prop', () => {
		expect(primary(mountTable({ theme: '#42b883' }))).toBe('#42b883')
		expect(primary(mountTable({ theme: 'indigo' }))).toBe('oklch(58.5% 0.233 277.117)')
	})
})

describe('DataTable mode', () => {
	const mode = (w: VueWrapper, selector?: string) => (selector ? w.get(selector) : w).attributes('data-vdt-mode')

	it.each(['light', 'dark', 'auto'])('%s is written to the root element', (value) => {
		expect(mode(mountTable({ mode: value }))).toBe(value)
	})

	// 沒有屬性就是淺色，頁面的 .dark 與 data-tia-mode 仍可切換（見 theme.spec.ts）
	it('writes nothing when it is left out', () => {
		expect(mode(mountTable())).toBeUndefined()
	})

	// [D9]：自己的 mode ＞ 外層表格 ＞ 全域預設值
	describe('table inside another table', () => {
		const rows = { headers: [{ text: 'Name', value: 'name' }], items: [{ key: 'a', name: 'a' }], expandedKeys: ['a'] }
		const mountNested = (outer: ThemeMode | undefined, inner: ThemeMode | undefined, defaults: DataTableDefaults = {}, slot = 'expand') =>
			mount(DataTable, {
				props: { ...rows, mode: outer },
				slots: { [slot]: () => h(DataTable as never, { ...rows, class: 'inner', mode: inner }) },
				global: { provide: { [tableDefaultsKey as symbol]: defaults } },
			} as never)

		it.each<[string, ThemeMode | undefined, ThemeMode | undefined, ThemeMode | undefined, ThemeMode | undefined]>([
			['own mode first', 'dark', 'light', 'dark', 'light'],
			['then the outer table, before the default', 'dark', undefined, 'light', 'dark'],
			["then the outer table, also when it is 'auto'", 'auto', undefined, 'light', 'auto'],
			['then the default, through the outer table', undefined, undefined, 'dark', 'dark'],
			['nothing when nothing is set', undefined, undefined, undefined, undefined],
		])('%s', (_, outer, inner, defaultMode, expected) => {
			expect(mode(mountNested(outer, inner, { mode: defaultMode }), '.inner')).toBe(expected)
		})

		it.each(['item-name', 'header-name', 'body-append', 'footer-content', 'empty-message'])('also in the %s slot', async (slot) => {
			const w = mountNested('dark', undefined, { mode: 'light' }, slot)
			if (slot === 'empty-message') await w.setProps({ items: [] } as never)
			expect(mode(w, '.inner')).toBe('dark')
		})

		it('follows the outer table when its mode changes', async () => {
			const w = mountNested('dark', undefined)
			await w.setProps({ mode: 'light' } as never)
			expect(mode(w, '.inner')).toBe('light')
		})

		// 對話框移到 body 之後，CSS 變數不再繼承自外層表格
		it('works in a teleported dialog', () => {
			const w = mount(DataTable, {
				props: { ...rows, mode: 'dark' },
				slots: { 'item-name': () => h(Teleport, { to: 'body' }, h(DataTable as never, { ...rows, class: 'in-dialog' })) },
			} as never)
			expect(document.body.querySelector('.in-dialog')!.getAttribute('data-vdt-mode')).toBe('dark')
			w.unmount()
		})

		it('does not reach a table next to it', () => {
			const w = mount(
				defineComponent({
					render: () => [h(DataTable as never, { ...rows, mode: 'dark' }), h(DataTable as never, { ...rows, class: 'next' })],
				}),
			)
			expect(mode(w, '.next')).toBeUndefined()
		})
	})
})

describe('TableFooter shadow', () => {
	const footer: FooterSlotProps = {
		rowsPerPage: 10,
		rowsItems: [10],
		rowsPerPageMessage: '',
		rowsOfPageSeparatorMessage: '',
		hideRowsPerPage: false,
		hidePaginationInfo: false,
		buttonsPagination: true,
		currentPageFirstIndex: 1,
		currentPageLastIndex: 1,
		totalItemsLength: 1,
		currentPaginationNumber: 1,
		maxPaginationNumber: 1,
		isFirstPage: true,
		isLastPage: true,
		nextPage: () => {},
		prevPage: () => {},
		updatePage: () => {},
		updateRowsPerPage: () => {},
		items: [],
		headers: [],
		selectedItems: [],
		multipleSelectStatus: 'noneSelected',
	}
	const props = { footer, paginationLabels: { navigation: '', previous: '', next: '' }, selectPage: () => {} }

	it('uses a class that the shipped CSS defines', () => {
		const css = readFileSync(resolve(process.cwd(), 'src/styles/components.css'), 'utf8')
		const added = mount(TableFooter, { props: { ...props, showShadow: true } })
			.classes()
			.filter((name) => !mount(TableFooter, { props }).classes().includes(name))

		expect(added).toHaveLength(1)
		expect(css).toContain(`.${added[0]} {`)
	})
})
