import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { computed, createSSRApp, defineComponent, h, nextTick, reactive, ref, shallowRef, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'

import DataTable from '@/core/DataTable.vue'
import type { Item } from '@/types/public'

const headers = [{ text: 'Name', value: 'name' }]
// 泛型元件的型別與 h() 的參數不相容
const Table = DataTable as unknown as Component

/** 欄位名稱會被 Vue 特別處理，或與表格先前加上的暫時欄位同名 */
const createRow = () => ({
	id: 1,
	name: 'a',
	class: ['x', { y: true }],
	style: 'modern',
	key: 'k1',
	ref: 'r',
	ref_for: 'mine',
	onClick: 'z',
	index: 'own',
	checkbox: 'mine',
})

const modes: [string, Record<string, unknown>][] = [
	['no extra column', {}],
	['selection', { itemsSelected: [] }],
	['showIndex', { showIndex: true }],
	['selection and showIndex', { itemsSelected: [], showIndex: true }],
	['server-side', { itemsSelected: [], serverOptions: { page: 1, rowsPerPage: 25 }, serverItemsLength: 1 }],
]

// [D14]：交出的列就是使用端傳入的同一個物件
describe.each(modes)('DataTable hands out the source rows (%s)', (_, props) => {
	it('in every slot, without extra keys', () => {
		const row = createRow()
		const received: Record<string, any> = {}
		const record = (name: string) => (slotProps: unknown) => ((received[name] = slotProps), h('i'))
		mount(DataTable, {
			props: { headers: [...headers, { text: 'Id', value: 'id' }], items: [row], itemKey: 'id', expandedKeys: [1], ...props },
			slots: Object.fromEntries(
				[
					'item-name',
					'item',
					'expand',
					'expand-button',
					'selection-checkbox',
					'body-prepend',
					'body-append',
					'pagination',
					'footer-mobile',
				].map((name) => [name, record(name)]),
			),
		} as never)

		expect(received['item-name']).toBe(row)
		expect(received.expand).toBe(row)
		expect(received.item.item).toBe(row)
		expect(Object.keys(received.item)).toEqual(['column', 'item'])
		expect(received['expand-button'].item).toBe(row)
		expect(Object.keys(received['expand-button'])).toEqual(['item', 'expanded', 'toggle'])
		// 沒有啟用選取時不會呼叫這個 slot
		const checkbox = received['selection-checkbox']
		expect(checkbox?.item).toBe(props.itemsSelected ? row : undefined)
		expect(Object.keys(checkbox ?? {})).toEqual(props.itemsSelected ? ['item', 'index', 'isSelected', 'isDisabled', 'toggleSelectItem'] : [])
		for (const name of ['body-prepend', 'body-append', 'pagination', 'footer-mobile']) expect(received[name].items[0]).toBe(row)
		expect(row).toEqual(createRow())
	})

	it('in the `body` slot and `footer-content`', () => {
		const row = createRow()
		const received: Record<string, any> = {}
		mount(DataTable, {
			props: { headers, items: [row], itemKey: 'id', ...props },
			slots: { body: (p: object) => ((received.body = p), h('tbody')), 'footer-content': (p: object) => ((received.footer = p), h('i')) },
		} as never)
		expect(received.body.items[0]).toBe(row)
		expect(received.footer.items[0]).toBe(row)
	})

	it('to the function props', () => {
		const row = createRow()
		const received = new Set<Item>()
		const record = (item: Item) => (received.add(item), '')
		mount(DataTable, {
			props: {
				headers,
				items: [row],
				itemKey: 'id',
				bodyRowClassName: record,
				bodyExpandRowClassName: record,
				disabledRows: (item: Item) => !record(item) && false,
				...props,
			},
			slots: { expand: () => h('i') },
		} as never)
		expect([...received]).toEqual([row])
		expect([...received][0]).toBe(row)
	})

	it('accepts frozen rows', () => {
		const row = Object.freeze(createRow())
		const w = mount(DataTable, {
			props: { headers, items: [row], itemKey: 'id', expandedKeys: [1], ...props },
			slots: { 'item-name': (item: Item) => item.style, expand: (item: Item) => h('p', { class: 'detail' }, item.name) },
		} as never)
		expect(w.get('.vdt-tbody-tr').text()).toContain('modern')
		expect(w.get('.detail').text()).toBe('a')
	})
})

describe('DataTable events hand out the source rows', () => {
	const rows = () => [
		{ id: 1, name: 'a' },
		{ id: 2, name: 'b' },
	]
	const sources: [string, () => { value: Item[] }][] = [
		['ref', () => ref(rows())],
		['shallowRef', () => shallowRef(rows())],
		['reactive', () => ({ value: reactive(rows()) })],
		['frozen', () => ref(rows().map((row) => Object.freeze(row)))],
	]

	it.each(sources)('%s', async (_, create) => {
		const items = create()
		const w = mount(DataTable, {
			props: { headers, items: items.value, itemKey: 'id', itemsSelected: [], rowsPerPage: 1, searchValue: '' },
			slots: { expand: () => h('i') },
		})
		const last = (name: string) => w.emitted(name)!.at(-1)!
		const source = items.value[0]!

		await w.get('.vdt-tbody .vdt-checkbox').trigger('click')
		expect(last('selectRow')[0]).toBe(source)
		expect((last('update:itemsSelected')[0] as Item[])[0]).toBe(source)
		await w.get('.vdt-expand-btn').trigger('click')
		expect(last('expandRow')[1]).toBe(source)
		await w.setProps({ itemsSelected: [source] })
		await w.get('.vdt-tbody .vdt-checkbox').trigger('click')
		expect(last('deselectRow')[0]).toBe(source)
		await w.setProps({ itemsSelected: [] })
		await w.get('.vdt-thead .vdt-checkbox').trigger('click')
		expect((last('update:itemsSelected')[0] as Item[])[1]).toBe(items.value[1])

		await w.setProps({ searchValue: 'b' })
		expect((last('updatePageItems')[0] as Item[])[0]).toBe(items.value[1])
		expect((last('updateTotalItems')[0] as Item[])[0]).toBe(items.value[1])
	})

	it('clickRow and contextmenuRow are the exception: a copy with the row state', async () => {
		const row = createRow()
		const w = mount(DataTable, { props: { headers, items: [row], itemKey: 'id', itemsSelected: [row], showIndex: true } })
		await w.get('.vdt-tbody-tr').trigger('click')
		await w.get('.vdt-tbody-tr').trigger('contextmenu')
		for (const name of ['clickRow', 'contextmenuRow']) {
			expect(w.emitted(name)![0]![0]).toEqual({ ...createRow(), isSelected: true, indexInCurrentPage: 1 })
			expect(w.emitted(name)![0]![0]).not.toBe(row)
		}
		expect(row).toEqual(createRow())
	})
})

describe('DataTable row-number column', () => {
	const items = Array.from({ length: 3 }, (_, i) => ({ id: i + 1, name: `n${i + 1}`, index: 'own' }))
	const numbers = (w: ReturnType<typeof mount>) => w.findAll('.vdt-tbody-tr').map((row) => row.get('.vdt-tbody-td').text())

	it('shows the row number even when rows have their own `index`, and continues across pages', async () => {
		const w = mount(DataTable, { props: { headers, items, itemKey: 'id', showIndex: true, rowsPerPage: 2 } })
		expect(numbers(w)).toEqual(['1', '2'])
		await w.setProps({ items: [...items].reverse() })
		expect(numbers(w)).toEqual(['1', '2'])
		;(w.vm as unknown as { nextPage: () => void }).nextPage()
		await nextTick()
		expect(numbers(w)).toEqual(['3'])
	})

	it('`item-index` receives the row plus the row number; other columns keep the field of the row', () => {
		const w = mount(DataTable, {
			props: { headers: [{ text: 'Name', value: 'name' }], items, itemKey: 'id', showIndex: true, rowsPerPage: 1 },
			slots: {
				'item-index': (row: Item) => h('b', { class: 'number' }, `${row.index}-${row.name}`),
				'item-name': (row: Item) => h('b', { class: 'own' }, row.index),
			},
		})
		expect(w.get('.number').text()).toBe('1-n1')
		expect(w.get('.own').text()).toBe('own')
	})

	// 文件的範例寫法 item[column]：序號欄也要有值
	it('the generic `item` slot can read `item[column]` in the row-number column', () => {
		const w = mount(DataTable, {
			props: { headers, items: [{ id: 1, name: 'a' }], showIndex: true },
			slots: { item: ({ column, item }: { column: string; item: Item }) => String(item[column]) },
		})
		expect(w.findAll('.vdt-tbody-td').map((td) => td.text())).toEqual(['1', 'a'])
	})
})

describe('DataTable headers handed out are the source objects', () => {
	it('without `sortType`; `headers` still lists the checkbox, row-number and expand columns', () => {
		const source = [
			{ text: 'Name', value: 'name', sortable: true },
			{ text: 'Id', value: 'id', fixed: 'right' as const },
		]
		const received: Record<string, any> = {}
		const classNameHeaders: unknown[] = []
		mount(DataTable, {
			props: {
				headers: source,
				items: [{ id: 1, name: 'a' }],
				itemsSelected: [],
				showIndex: true,
				sortBy: 'name',
				headerItemClassName: (header: unknown) => (classNameHeaders.push(header), ''),
			},
			slots: {
				'header-name': (p: object) => ((received.name = p), h('i')),
				header: (p: { header: { value: string } }) => ((received[p.header.value] = p), h('i')),
				expand: () => h('i'),
				'body-append': (p: object) => ((received.body = p), h('tr')),
				'footer-content': (p: object) => ((received.footer = p), h('i')),
			},
		} as never)

		expect(received.name.header).toBe(source[0])
		expect(received.id.header).toBe(source[1])
		for (const name of ['name', 'id', 'index', 'expand']) expect(Object.keys(received[name])).toEqual(['header', 'index', 'sortable', 'sortType'])
		for (const { headers } of [received.body, received.footer]) {
			expect(headers.map((header: { value: string }) => header.value)).toEqual(['checkbox', 'index', 'expand', 'name', 'id'])
			expect(headers[3]).toBe(source[0])
			expect(headers.some((header: object) => 'sortType' in header)).toBe(false)
		}
		expect(classNameHeaders[3]).toBe(source[0])
		expect(Object.keys(source[0]!)).toEqual(['text', 'value', 'sortable'])
	})

	it('report `none` for a server-side column that has no matching `sortType` yet', () => {
		const received: string[] = []
		const w = mount(DataTable, {
			props: {
				headers: [
					{ text: 'Name', value: 'name', sortable: true },
					{ text: 'Id', value: 'id', sortable: true },
				],
				items: [{ id: 1, name: 'a' }],
				multiSort: true,
				serverOptions: { page: 1, rowsPerPage: 25, sortBy: ['name', 'id'], sortType: ['desc'] },
				serverItemsLength: 1,
			},
			slots: {
				header: ({ sortType }: { sortType: string }) => {
					received.push(sortType)
					return ''
				},
			},
		})
		expect(received).toEqual(['desc', 'none'])
		expect(w.findAll('th').map((th) => th.attributes('aria-sort'))).toEqual(['descending', 'none'])
	})
})

describe('DataTable columns named like the built-in ones', () => {
	const reserved = [
		{ text: 'checkbox', value: 'checkbox' },
		{ text: 'Index', value: 'index' },
		{ text: 'Expand', value: 'expand' },
	]
	const row = { id: 1, checkbox: 'mine', index: 'A-1', expand: 'yes' }

	it('are ordinary columns while the built-in ones are off', () => {
		const w = mount(DataTable, { props: { headers: reserved, items: [row] } })
		expect(w.findAll('.vdt-thead-th').map((th) => th.text())).toEqual(['checkbox', 'Index', 'Expand'])
		expect(w.findAll('.vdt-tbody-td').map((td) => td.text())).toEqual(['mine', 'A-1', 'yes'])
		expect(w.find('.vdt-checkbox').exists()).toBe(false)
	})

	it('a header text of `checkbox` stays text while selecting', () => {
		const w = mount(DataTable, { props: { headers: [{ text: 'checkbox', value: 'name' }], items: [{ name: 'a' }], itemsSelected: [] } })
		expect(w.findAll('.vdt-thead .vdt-checkbox')).toHaveLength(1)
		expect(w.findAll('.vdt-thead-th')[1]!.text()).toBe('checkbox')
	})
})

// slot 由元件直接呼叫，不經過模板的 <slot>：確認更新與預設內容的行為不變
describe('DataTable slot rendering', () => {
	const items = [
		{ id: 1, name: 'a', city: 'x' },
		{ id: 2, name: 'b', city: 'y' },
	]
	const columns = [...headers, { text: 'City', value: 'city' }]

	it('updates when the content depends on state outside the table', async () => {
		const w = mount({
			components: { DataTable },
			data: () => ({ mark: '1', columns, items }),
			template: `
				<DataTable :headers="columns" :items="items" item-key="id" :items-selected="[]" :expanded-keys="[1, 2]">
					<template #header-name>H{{ mark }}</template>
					<template #item-name="{ name }"><b class="cell">{{ name }}{{ mark }}</b></template>
					<template #item="{ column, item }"><i class="other">{{ item[column] }}{{ mark }}</i></template>
					<template #selection-checkbox><b class="box">{{ mark }}</b></template>
					<template #expand-button><b class="button">{{ mark }}</b></template>
					<template #expand="{ name }"><b class="detail">{{ name }}{{ mark }}</b></template>
				</DataTable>`,
		})
		for (const mark of ['1', '2']) {
			await w.setData({ mark })
			expect(w.findAll('.vdt-thead-th').at(-2)!.text()).toBe(`H${mark}`)
			expect(w.findAll('.cell').map((el) => el.text())).toEqual([`a${mark}`, `b${mark}`])
			expect(w.findAll('.other').map((el) => el.text())).toEqual([`x${mark}`, `y${mark}`])
			expect(w.findAll('.box').map((el) => el.text())).toEqual([mark, mark])
			expect(w.findAll('.button').map((el) => el.text())).toEqual([mark, mark])
			expect(w.findAll('.detail').map((el) => el.text())).toEqual([`a${mark}`, `b${mark}`])
		}
	})

	it('updates when a render function closes over state it read itself', async () => {
		const mark = ref('1')
		const Host = defineComponent({
			setup: () => () => {
				const text = mark.value
				return h(Table, { headers, items, itemKey: 'id' }, { 'item-name': () => h('b', { class: 'cell' }, text) } as never)
			},
		})
		const w = mount(Host)
		mark.value = '2'
		await nextTick()
		expect(w.findAll('.cell').map((el) => el.text())).toEqual(['2', '2'])
	})

	it('shows the default content where a slot renders nothing, and switches back', async () => {
		const w = mount({
			components: { DataTable },
			data: () => ({ on: true, columns, items: items.slice(0, 1) }),
			template: `
				<DataTable :headers="columns" :items="items" item-key="id" :items-selected="[]">
					<template #header="{ header }"><b v-if="on">H</b></template>
					<template #item-name="{ name }"><b v-if="on">{{ name }}!</b></template>
					<template #item="{ column, item }"><b v-if="on && column === 'city'">{{ item.city }}?</b></template>
					<template #selection-checkbox><b v-if="on">box</b></template>
					<template #expand-button><b v-if="on">open</b></template>
					<template #expand>detail</template>
				</DataTable>`,
		})
		const cells = () => w.findAll('.vdt-tbody-tr .vdt-tbody-td').map((td) => td.text())
		const heads = () => w.findAll('.vdt-thead-th').map((th) => th.text())
		for (const on of [true, false, true]) {
			await w.setData({ on })
			expect(cells()).toEqual(on ? ['box', 'open', 'a!', 'x?'] : ['', '', 'a', 'x'])
			expect(heads()).toEqual(on ? ['', 'H', 'H', 'H'] : ['', 'Toggle row details', 'Name', 'City'])
			expect(w.find('.vdt-tbody .vdt-checkbox').exists()).toBe(!on)
			expect(w.find('.vdt-expand-btn').exists()).toBe(!on)
		}
	})

	it('falls back from `item-{value}` to the lower-case name, then to `item`', () => {
		const w = mount(DataTable, {
			props: { headers: ['userName', 'City', 'zip'].map((value) => ({ text: value, value })), items: [{ userName: 'a', City: 'b', zip: 'c' }] },
			slots: { 'item-username': () => 'lower', 'item-City': () => undefined, 'item-city': () => 'second', item: () => 'generic' } as never,
		})
		expect(w.findAll('.vdt-tbody-td').map((td) => td.text())).toEqual(['lower', 'second', 'generic'])
	})

	it('renders on the server', async () => {
		const app = createSSRApp({
			render: () =>
				h(Table, { headers, items: items.map((row) => Object.freeze({ ...row, class: ['x'] })), itemsSelected: [items[0]], itemKey: 'id' }, {
					'item-name': (row: Item) => h('b', `${row.name}:${row.class.length}`),
				} as never),
		})
		expect((await renderToString(app)).match(/<b>.*?<\/b>/g)).toEqual(['<b>a:1</b>', '<b>b:1</b>'])
	})
})

// 非響應式的列就地修改後，換成新陣列時畫面要更新：列物件沒變，不能因此略過重繪
describe('DataTable with shallowRef rows edited in place', () => {
	const cases = [false, true].flatMap((selection) => [false, true].flatMap((index) => [false, true].map((slot) => ({ selection, index, slot }))))

	it.each(cases)('redraws after the array is replaced (selection: $selection, index: $index, slot: $slot)', async ({ selection, index, slot }) => {
		const items = shallowRef([
			{ id: 1, name: 'a', locked: false },
			{ id: 2, name: 'b', locked: false },
		])
		const selected = computed(() => (selection ? [items.value[0]] : null))
		const w = mount(
			defineComponent(
				() => () =>
					h(
						Table,
						{
							headers,
							items: items.value,
							itemKey: 'id',
							showIndex: index,
							expandedKeys: [1, 2],
							itemsSelected: selected.value,
							bodyRowClassName: (row: Item) => `row-${row.name}`,
							bodyExpandRowClassName: (row: Item) => `expand-${row.name}`,
							disabledRows: (row: Item) => row.locked,
						} as never,
						{
							expand: (row: Item) => h('p', { class: 'detail' }, row.name),
							...(slot ? { 'item-name': (row: Item) => h('b', row.name) } : {}),
						} as never,
					),
			),
		)
		Object.assign(items.value[0]!, { name: 'edited', locked: true })
		items.value = [...items.value]
		await nextTick()
		expect(w.findAll('.vdt-tbody-tr')[0]!.findAll('.vdt-tbody-td').at(-1)!.text()).toBe('edited')
		expect(w.findAll('.detail').map((el) => el.text())).toEqual(['edited', 'b'])
		expect(w.find('.row-edited').exists()).toBe(true)
		expect(w.find('.expand-edited').exists()).toBe(true)
		expect(w.findAll('.vdt-tbody input').map((el) => (el.element as HTMLInputElement).disabled)).toEqual(selection ? [true, false] : [])
	})
})
