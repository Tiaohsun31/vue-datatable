import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'

import TableFooter from '@/components/table/TableFooter.vue'
import DataTable from '@/core/DataTable.vue'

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
	it("'auto' renders the same as leaving it out", () => {
		expect(mountTable({ mode: 'auto' }).attributes()).toEqual(mountTable().attributes())
		expect(mountTable({ mode: 'auto' }).attributes('data-vdt-mode')).toBeUndefined()
	})

	it.each(['light', 'dark'])('%s is written to the root element', (mode) => {
		expect(mountTable({ mode }).attributes('data-vdt-mode')).toBe(mode)
	})
})

describe('TableFooter shadow', () => {
	const props = {
		rowsPerPage: 10,
		rowsItems: [10],
		rowsPerPageMessage: '',
		rowsOfPageSeparatorMessage: '',
		paginationLabels: { navigation: '', previous: '', next: '' },
		currentPageFirstIndex: 1,
		currentPageLastIndex: 1,
		totalItemsLength: 1,
		currentPaginationNumber: 1,
		maxPaginationNumber: 1,
		isFirstPage: true,
		isLastPage: true,
	}

	it('uses a class that the shipped CSS defines', () => {
		const css = readFileSync(resolve(process.cwd(), 'src/styles/components.css'), 'utf8')
		const added = mount(TableFooter, { props: { ...props, showShadow: true } })
			.classes()
			.filter((name) => !mount(TableFooter, { props }).classes().includes(name))

		expect(added).toHaveLength(1)
		expect(css).toContain(`.${added[0]} {`)
	})
})
