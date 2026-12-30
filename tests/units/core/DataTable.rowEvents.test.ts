import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { reactive } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'Name', value: 'name' }]
const items = [
	{ id: 1, name: 'a' },
	{ id: 2, name: 'b' },
]

describe('DataTable row events', () => {
	it('clickRow and contextmenuRow report the same payload', async () => {
		const w = mount(DataTable, { props: { headers, items, itemKey: 'id', showIndex: true, itemsSelected: [items[1]] } })
		const row = w.findAll('.vdt-tbody-tr')[1]
		await row.trigger('click')
		await row.trigger('contextmenu')

		const expected = { id: 2, name: 'b', isSelected: true, indexInCurrentPage: 2 }
		expect(w.emitted('clickRow')![0][0]).toEqual(expected)
		expect(w.emitted('contextmenuRow')![0][0]).toEqual(expected)
	})
})

// [D15]：3.x 另外送出 selectAll 與 updateSort，內容與 update: 事件重複
describe('DataTable emits one set of events', () => {
	it('for sorting and select-all', async () => {
		const events: string[] = []
		const names = ['selectAll', 'updateSort', 'update:itemsSelected', 'update:sortBy', 'update:sortType']
		const listeners = Object.fromEntries(names.map((name) => [`on${name[0]!.toUpperCase()}${name.slice(1)}`, () => events.push(name)]))
		const sortable = [{ text: 'Name', value: 'name', sortable: true }]
		const w = mount(DataTable, { props: { headers: sortable, items, itemKey: 'id', itemsSelected: [], sortType: 'desc', ...listeners } })
		await w.get('.vdt-thead .vdt-checkbox').trigger('click')
		await w.findAll('.vdt-thead-th')[1]!.trigger('click')
		expect(events).toEqual(['update:itemsSelected', 'update:sortBy', 'update:sortType'])
	})
})

// 渲染複本會加上 checkbox / index；使用者自己的同名欄位要原樣交回
describe('DataTable rows that already have `index` or `checkbox` fields', () => {
	const headers = [{ text: 'Name', value: 'name' }]
	const items = [
		{ id: 1, name: 'a', index: 'A-1', checkbox: 'mine' },
		{ id: 2, name: 'b', index: 'B-2', checkbox: 'mine' },
	]

	it.each([true, false])('row selection returns the complete row, like select-all (showIndex: %s)', async (showIndex) => {
		const w = mount(DataTable, { props: { headers, items, itemKey: 'id', showIndex, itemsSelected: [] } })
		await w.get('.vdt-tbody .vdt-checkbox').trigger('click')
		expect(w.emitted('update:itemsSelected')!.at(-1)![0]).toEqual([items[0]])
		expect(w.emitted('selectRow')!.at(-1)![0]).toEqual(items[0])

		await w.setProps({ itemsSelected: [items[0]!] })
		await w.get('.vdt-tbody .vdt-checkbox').trigger('click')
		expect(w.emitted('deselectRow')!.at(-1)![0]).toEqual(items[0])
	})

	it('clickRowToSelect returns the complete row too', async () => {
		const w = mount(DataTable, { props: { headers, items, itemKey: 'id', showIndex: true, clickRowToSelect: true, itemsSelected: [] } })
		await w.get('.vdt-tbody-tr').trigger('click')
		expect(w.emitted('update:itemsSelected')!.at(-1)![0]).toEqual([items[0]])
	})

	it('does not add the fields to rows without them', async () => {
		const plain = [{ id: 1, name: 'a' }]
		const w = mount(DataTable, { props: { headers, items: plain, itemKey: 'id', showIndex: true, itemsSelected: [] } })
		await w.get('.vdt-tbody .vdt-checkbox').trigger('click')
		expect(w.emitted('selectRow')![0]![0]).toEqual({ id: 1, name: 'a' })
		// 回傳的是複本：修改選取結果不會動到使用端的 items
		expect(w.emitted('selectRow')![0]![0]).not.toBe(plain[0])
	})

	it('clickRow and contextmenuRow keep them', async () => {
		const w = mount(DataTable, { props: { headers, items, itemKey: 'id', showIndex: true, itemsSelected: [] } })
		const row = w.findAll('.vdt-tbody-tr')[1]!
		await row.trigger('click')
		await row.trigger('contextmenu')
		const expected = { ...items[1], isSelected: false, indexInCurrentPage: 2 }
		expect(w.emitted('clickRow')![0]![0]).toEqual(expected)
		expect(w.emitted('contextmenuRow')![0]![0]).toEqual(expected)
	})
})

// 沒有 itemKey 時以內容識別，內容 key 以物件參考快取：原始列被原地修改後，快取會過期
describe('DataTable selection by content after an in-place edit', () => {
	it('toggles the edited row instead of adding duplicates', async () => {
		const items = reactive([{ name: 'a' }, { name: 'b' }])
		const w = mount(DataTable, {
			props: {
				headers,
				items,
				itemsSelected: [],
				'onUpdate:itemsSelected': (rows: unknown) => w.setProps({ itemsSelected: rows as typeof items }),
			},
		})
		const toggle = async () => {
			await w.get('.vdt-tbody .vdt-checkbox').trigger('click')
			return w.props('itemsSelected')
		}
		await toggle()
		await toggle()
		items[0]!.name = 'edited'
		await w.vm.$nextTick()
		expect(await toggle()).toEqual([{ name: 'edited' }])
		expect(await toggle()).toEqual([])
		expect(await toggle()).toEqual([{ name: 'edited' }])
	})
})
