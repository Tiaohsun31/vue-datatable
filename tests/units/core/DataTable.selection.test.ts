import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { reactive, shallowReactive } from 'vue'

import DataTable from '@/core/DataTable.vue'
import type { Item } from '@/types/public'

const headers = [{ text: 'Name', value: 'name' }]
const rows = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, name: i < 3 ? 'a' : 'b' }))
const pick = (...ids: number[]) => rows.filter((row) => ids.includes(row.id))
const disable = (...ids: number[]) => ({ disabledRows: (row: Item) => ids.includes(row.id) })
const server = { serverOptions: { page: 1, rowsPerPage: 2 }, serverItemsLength: 6, items: rows.slice(0, 2) }

const mountTable = (selected: Item[], props: Record<string, unknown> = {}) => {
	const w = mount(DataTable, { props: { headers, items: rows, itemKey: 'id', itemsSelected: selected, ...props } as never })
	const input = () => w.get('.vdt-thead input').element as HTMLInputElement
	return {
		w,
		header: () => `${input().indeterminate ? 'part' : input().checked ? 'all' : 'none'}${input().disabled ? ' disabled' : ''}`,
		checked: () => w.findAll('.vdt-tbody input').map((el) => (el.element as HTMLInputElement).checked),
		/** 按表頭的勾選框，回傳送出的選取；沒有事件時是 undefined */
		toggleAll: async (): Promise<Item[] | undefined> => {
			await w.get('.vdt-thead .vdt-checkbox').trigger('click')
			return w.emitted('update:itemsSelected')?.at(-1)?.[0] as Item[] | undefined
		},
	}
}

// [D6]：表頭全選只影響目前範圍
describe('DataTable header checkbox', () => {
	it.each<[string, Record<string, unknown>, number[], string, number[] | undefined]>([
		['nothing selected', {}, [], 'none', [1, 2, 3, 4, 5, 6]],
		['a row of another page selected', { rowsPerPage: 2 }, [5], 'part', [5, 1, 2, 3, 4, 6]],
		['searching, a row outside selected', { searchValue: 'a' }, [5], 'none', [5, 1, 2, 3]],
		['searching, rows inside and outside selected', { searchValue: 'a' }, [1, 5], 'part', [1, 5, 2, 3]],
		['searching, every match selected', { searchValue: 'a' }, [1, 2, 3, 5], 'all', [5]],
		['filtering', { filterOptions: [{ field: 'name', comparison: '=', criteria: 'a' }] }, [5], 'none', [5, 1, 2, 3]],
		['server-side, a row of another page selected', server, [5], 'none', [5, 1, 2]],
		['server-side, the page and another row selected', server, [1, 2, 5], 'all', [5]],
		['a disabled row selected', disable(1), [1], 'none', [1, 2, 3, 4, 5, 6]],
		['a disabled row and all others selected', disable(1), [1, 2, 3, 4, 5, 6], 'all', [1]],
		['a disabled row left out', disable(1), [2, 3, 4, 5, 6], 'all', []],
		['only the current page disabled', { rowsPerPage: 2, ...disable(1, 2) }, [], 'none', [3, 4, 5, 6]],
		['server-side, the page disabled', { ...server, ...disable(1, 2) }, [1, 5], 'none disabled', undefined],
		['every row disabled and selected', disable(1, 2, 3, 4, 5, 6), [1, 2, 3, 4, 5, 6], 'none disabled', undefined],
		['no rows', { items: [] }, [5], 'none disabled', undefined],
		['no search result', { searchValue: 'zzz' }, [5], 'none disabled', undefined],
	])('%s', async (_, props, selected, header, expected) => {
		const table = mountTable(pick(...selected), props)
		expect(table.header()).toBe(header)
		expect((await table.toggleAll())?.map((row) => row.id)).toEqual(expected)
	})

	it('shows disabled rows as they are, also in the slot and in clickRow', async () => {
		const received: boolean[] = []
		const table = mountTable(pick(1, 3), disable(1, 2))
		expect(table.checked()).toEqual([true, false, true, false, false, false])
		await table.w.get('.vdt-tbody-tr').trigger('click')
		expect(table.w.emitted('clickRow')![0]![0]).toMatchObject({ id: 1, isSelected: true })

		mount(DataTable, {
			props: { headers, items: rows, itemKey: 'id', itemsSelected: pick(1), ...disable(1) },
			slots: {
				'selection-checkbox': (p: { isSelected: boolean; isDisabled: boolean }) => (received.push(p.isSelected && p.isDisabled), ''),
			} as never,
		})
		expect(received).toEqual([true, false, false, false, false, false])
	})

	it('a disabled row cannot be toggled', async () => {
		const { w } = mountTable(pick(1), { ...disable(1), clickRowToSelect: true })
		await w.get('.vdt-tbody .vdt-checkbox').trigger('click')
		await w.get('.vdt-tbody-tr').trigger('click')
		expect(w.emitted('update:itemsSelected')).toBeUndefined()
	})

	// 重新抓資料後，選取裡的是舊物件
	it('replaces rows already selected with the current ones, in place; rows outside and disabled rows are kept', async () => {
		const old = [5, 2, 1, 3].map((id) => ({ id, name: 'old' }))
		const table = mountTable(old, { searchValue: 'a', ...disable(3) })
		const result = (await table.toggleAll())!
		// 2、1 都已選取：表頭是全選，先取消
		expect(result).toEqual([old[0], old[3]])

		await table.w.setProps({ itemsSelected: [old[0]!, old[1]!, old[3]!] })
		const merged = (await table.toggleAll())!
		expect(merged.map((row) => row.id)).toEqual([5, 2, 3, 1])
		expect(merged[0]).toBe(old[0])
		expect(merged[1]).toBe(rows[1])
		expect(merged[2]).toBe(old[3])
		expect(merged[3]).toBe(rows[0])
	})

	it('uses the current row to decide whether a selected row is disabled', async () => {
		const items = [
			{ id: 1, locked: false },
			{ id: 2, locked: true },
			{ id: 3, locked: false },
		]
		// 重新抓資料前相反：1 停用、2 可以選
		const old = [
			{ id: 1, locked: true },
			{ id: 2, locked: false },
		]
		const table = mountTable(old, { items, disabledRows: (row: Item) => row.locked })
		const result = (await table.toggleAll())!
		expect(result).toHaveLength(3)
		expect(result[0]).toBe(items[0])
		expect(result[1]).toBe(old[1])
		expect(result[2]).toBe(items[2])
	})

	it('selects every row once when rows have the same content and no key', async () => {
		const same = [{ name: 'x' }, { name: 'x' }, { name: 'y' }]
		for (const selected of [[], [same[1]!], [{ name: 'x' }, { name: 'x' }]]) {
			const table = mountTable(selected, { items: same, itemKey: undefined })
			const result = (await table.toggleAll())!
			expect(result).toHaveLength(3)
			expect(new Set(result)).toEqual(new Set(same))
			expect(result.every((row) => same.includes(row as { name: string }))).toBe(true)
		}
	})
})

describe('DataTable row selection', () => {
	it('puts a newly selected row first', async () => {
		const { w } = mountTable(pick(2))
		await w.get('.vdt-tbody .vdt-checkbox').trigger('click')
		expect(w.emitted('update:itemsSelected')![0]![0]).toEqual(pick(1, 2))
	})

	// 原始物件與響應式代理要視為同一列
	it.each([
		['plain rows, plain selection', shallowReactive, shallowReactive],
		['plain rows, reactive selection', shallowReactive, reactive],
		['reactive rows, plain selection', reactive, shallowReactive],
	])('keeps a row without a key selected after a non-reactive edit and a new array (%s)', async (_, toItems, toSelected) => {
		const row = { name: 'a' }
		const { w, checked, header } = mountTable([], { items: toItems([row, { name: 'b' }]), itemKey: undefined })
		await w.setProps({ itemsSelected: toSelected([row]) } as never)
		row.name = 'z'
		await w.setProps({ items: toItems([row, { name: 'b' }]) } as never)
		expect(w.get('.vdt-tbody').text()).toContain('z')
		expect(checked()).toEqual([true, false])
		expect(header()).toBe('part')
		await w.get('.vdt-tbody .vdt-checkbox').trigger('click')
		expect(w.emitted('update:itemsSelected')!.at(-1)![0]).toEqual([])
		expect(w.emitted('deselectRow')).toHaveLength(1)
	})

	it('rows without a key that differ only in their own `checkbox` or `index` field are different rows', () => {
		const items = [
			{ name: 'a', index: 1, checkbox: true },
			{ name: 'a', index: 2, checkbox: true },
			{ name: 'a', index: 1, checkbox: false },
		]
		expect(mountTable([{ ...items[0]! }], { items, itemKey: undefined }).checked()).toEqual([true, false, false])
	})
})

describe('Rows without a key', () => {
	// 分組結果（Object.groupBy）沒有原型，直接轉成文字會拋錯
	const grouped = () => Object.assign(Object.create(null) as object, { odd: [1] })
	const uncomparable = () => [
		{ name: 'a', data: grouped() },
		{ name: 'b', data: { toString: 42 } },
		{ name: 'c', data: [grouped()] },
	]

	it('may hold values that cannot become text', async () => {
		const items = uncomparable()
		expect(mountTable(null as never, { items, itemKey: undefined, itemsSelected: null }).w.findAll('.vdt-tbody-tr')).toHaveLength(3)
		const table = mountTable([{ ...items[1]! }], { items, itemKey: undefined })
		expect(table.checked()).toEqual([false, true, false])
		expect((await table.toggleAll())?.map(({ name }) => name)).toEqual(['b', 'a', 'c'])
	})

	it('are not confused when the text of a field looks like several fields, or like a key', () => {
		const items = [{ a: 'x|b:y' }, { a: 'x', b: 'y' }, { key: 'a:x|b:y' }, { 'a:x|b': 'y' }]
		expect(mountTable([items[1]!], { items, itemKey: undefined }).checked()).toEqual([false, true, false, false])
	})

	it('are compared with the current content of the selection after the rows are replaced', async () => {
		const first = { name: 'a' }
		const items = shallowReactive([first, { name: 'b' }])
		const { w, header, checked } = mountTable(shallowReactive([first]), { items, itemKey: undefined })
		expect(checked()).toEqual([true, false])
		first.name = 'z' // 不是響應式的，表格不會知道
		await w.setProps({ items: shallowReactive([first, { name: 'a' }]) })
		expect(checked()).toEqual([true, false])
		expect(header()).toBe('part')
		await w.findAll('.vdt-tbody .vdt-checkbox')[1]!.trigger('click')
		expect(w.emitted('selectRow')).toHaveLength(1)
	})
})
