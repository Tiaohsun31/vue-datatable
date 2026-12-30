import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [
	{ text: 'A', value: 'a', sortable: true },
	{ text: 'B', value: 'b' },
]
const items = Array.from({ length: 200 }, (_, i) => ({ id: i + 1, a: `a${i}`, b: `b${i}` }))

const mountTable = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) =>
	mount(DataTable, {
		props: { headers, items, itemKey: 'id', rowsPerPage: 5, rowsItems: [5, 10], ...props },
		slots,
		attachTo: document.body,
	} as never)

describe('DataTable markup', () => {
	it('writes an id on the table only when `tableNodeId` is given', () => {
		expect(mountTable().get('table').attributes()).not.toHaveProperty('id')
		expect(mountTable({ tableNodeId: 'users' }).get('table').attributes('id')).toBe('users')
	})

	it('hides every icon from assistive technology: the names are on the controls', async () => {
		const w = mountTable({ itemsSelected: items.slice(0, 1), currentPage: 20 }, { expand: () => 'details' })
		await w.get('.vdt-rows-select').trigger('click')
		const icons = w.findAll('svg')
		expect(icons.length).toBeGreaterThan(10)
		expect(icons.filter((icon) => icon.attributes('aria-hidden') !== 'true').map((icon) => icon.html())).toEqual([])
		w.unmount()
	})

	// 使用端以「點外面就關閉」的選單需要收到點擊
	it.each([0, 1])('lets a click on a header reach the page (column %i)', async (column) => {
		const onClick = vi.fn<() => void>()
		document.addEventListener('click', onClick)
		const w = mountTable()
		await w.findAll('.vdt-thead-th')[column].trigger('click')
		expect(onClick).toHaveBeenCalledTimes(1)
		document.removeEventListener('click', onClick)
		w.unmount()
	})
})

describe('Rows while scrolling sideways', () => {
	it('are not rendered again when only the shadows change', async () => {
		const renderCell = vi.fn<(row: { a: string }) => ReturnType<typeof h>>(({ a }) => h('b', a))
		const bodyRowClassName = vi.fn<() => string>(() => '')
		const w = mountTable({ bodyRowClassName }, { 'item-a': renderCell })
		await nextTick()
		renderCell.mockClear()
		bodyRowClassName.mockClear()

		const container = w.get('.vdt-table-container')
		container.element.scrollLeft = 50
		await container.trigger('scroll')
		expect(container.classes()).toContain('vdt-table-container--shadow-left')
		expect(renderCell).not.toHaveBeenCalled()
		expect(bodyRowClassName).not.toHaveBeenCalled()

		// 使用端重繪時照舊更新
		await w.setProps({ noHover: true } as never)
		expect(renderCell).toHaveBeenCalledTimes(5)
		w.unmount()
	})
})
