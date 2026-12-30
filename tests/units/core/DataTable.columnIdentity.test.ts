// 每一欄以自己的身分記錄，不靠位置，也不靠可能重複的 Header.value
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'

import DataTable from '@/core/DataTable.vue'
import type { Header } from '@/types/public'

const items = [{ id: 1, a: 'A', b: 'B', index: 'own index', checkbox: 'own checkbox', expand: 'own expand' }]
const column = (value: string, extra: object = {}): Header => ({ text: value, value, width: 100, ...extra })

const mountTable = (headers: Header[], props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) =>
	mount(DataTable, { props: { headers, items, itemKey: 'id', ...props }, slots } as never)

describe('Columns that are added, removed or moved', () => {
	const slots = {
		item: ({ column: name }: { column: string }) => h('input', { name }),
		header: ({ header }: { header: Header }) => h('input', { name: header.value }),
	}

	it.each(['tbody', 'thead'])('%s: a cell keeps its own content instead of taking that of its neighbour', async (part) => {
		const w = mountTable([column('a'), column('b')], {}, slots)
		const input = (name: string) => w.get(part).get<HTMLInputElement>(`input[name="${name}"]`).element
		input('a').value = 'typed in a'
		const b = input('b')

		await w.setProps({ headers: [column('b')] } as never)
		expect(input('b')).toBe(b)
		expect(input('b').value).toBe('')

		await w.setProps({ headers: [column('id'), column('b')] } as never)
		expect(input('b')).toBe(b)
	})

	it('renders every column when several headers share a value', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
		const w = mountTable([column('a'), column('a'), column('b')])
		const cells = () => w.findAll('.vdt-tbody-td').map((cell) => cell.text())
		expect(cells()).toEqual(['A', 'A', 'B'])
		await w.setProps({ headers: [column('b'), column('a'), column('a')] } as never)
		expect(cells()).toEqual(['B', 'A', 'A'])
		expect(warn.mock.calls.flat().join()).not.toContain('Duplicate keys')
		warn.mockRestore()
	})
})

describe('A header with the same value as a built-in column', () => {
	const headers = [column('a', { fixed: 'left' }), column('b'), column('index'), column('checkbox'), column('expand')]
	const w = mountTable(headers, { showIndex: true, itemsSelected: [] }, { expand: () => 'details' })
	const isFixed = (selector: string) => w.findAll(selector).map((cell) => (cell.attributes('style') ?? '').includes('sticky'))
	// 勾選、序號、展開鈕、a 固定，其餘是一般欄位
	const expected = [true, true, true, true, false, false, false, false]

	it('is not pinned along with it', () => {
		expect(isFixed('.vdt-thead-th')).toEqual(expected)
		expect(isFixed('.vdt-tbody-tr .vdt-tbody-td')).toEqual(expected)
		expect(w.findAll('.vdt-tbody-tr .vdt-tbody-td').map((cell) => cell.classes('fixed-column'))).toEqual(expected)
	})

	it('does not get the shadow of the last pinned column', () => {
		const headless = mountTable([column('b'), column('index')], { showIndex: true, itemsSelected: [], fixedCheckbox: true, hideHeader: true })
		expect(headless.findAll('.fixed-left-shadow')).toHaveLength(1)
		const pinnedIndex = mountTable([column('index', { fixed: 'left' }), column('b')], { showIndex: true })
		expect(pinnedIndex.findAll('.vdt-thead-th').map((cell) => cell.classes('vdt-thead-th--fixed-left'))).toEqual([false, true, false])
		expect(pinnedIndex.findAll('.vdt-tbody-td').map((cell) => cell.classes('fixed-left-shadow'))).toEqual([false, true, false])
		// 兩欄各有自己的位置：序號欄 60px 之後才是同名的欄位
		expect(pinnedIndex.findAll('.vdt-tbody-td').map((cell) => /left: \d+px/.exec(cell.attributes('style') ?? '')?.[0])).toEqual([
			'left: 0px',
			'left: 60px',
			undefined,
		])
	})
})
