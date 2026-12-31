import { mount } from '@vue/test-utils'
import { afterEach, describe, it, expect } from 'vitest'
import { h } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'Name', value: 'name' }]
const items = [
	{ id: 1, name: 'Alice' },
	{ id: 2, name: 'Bob' },
]

interface CheckboxSlotProps {
	isSelected: boolean
	toggleSelectItem: () => void
}

let w: ReturnType<typeof mountTable>

function mountTable(checkbox?: (props: CheckboxSlotProps) => unknown) {
	return mount(DataTable, {
		attachTo: document.body, // change 與 label 轉發的 click 只在掛到 document 時觸發
		props: {
			headers,
			items,
			itemKey: 'id',
			clickRowToSelect: true,
			itemsSelected: [],
			'onUpdate:itemsSelected': (value: unknown) => w.setProps({ itemsSelected: value as never }),
		},
		slots: checkbox ? { 'selection-checkbox': checkbox as never } : {},
	})
}

const click = async (selector: string) => {
	;(w.find('.vdt-tbody-tr').get(selector).element as HTMLElement).click()
	await w.vm.$nextTick()
}
const updates = () => (w.emitted('update:itemsSelected') ?? []).map(([value]) => (value as { id: number }[]).map((i) => i.id))

afterEach(() => w.unmount())

describe('DataTable clickRowToSelect', () => {
	it('toggles once per click on the row or the built-in checkbox', async () => {
		w = mountTable()
		await click('.vdt-tbody-td:last-child')
		await click('.vdt-checkbox')
		await click('.vdt-tbody-td:last-child')
		expect(updates()).toEqual([[1], [], [1]])
	})

	const customCheckboxes: Record<string, (props: CheckboxSlotProps) => unknown> = {
		'@click': ({ toggleSelectItem }) => h('button', { class: 'custom', onClick: toggleSelectItem }),
		'native @change': ({ isSelected, toggleSelectItem }) =>
			h('input', { class: 'custom', type: 'checkbox', checked: isSelected, onChange: toggleSelectItem }),
		'label with native @change': ({ isSelected, toggleSelectItem }) =>
			h('label', [h('span', { class: 'custom' }), h('input', { type: 'checkbox', checked: isSelected, onChange: toggleSelectItem })]),
		// 只顯示狀態、靠點列切換：不能因為點在 checkbox 欄就不選取
		'display only': ({ isSelected }) => h('input', { class: 'custom', type: 'checkbox', checked: isSelected }),
		'display only with label': ({ isSelected }) =>
			h('label', [h('span', { class: 'custom' }), h('input', { type: 'checkbox', checked: isSelected })]),
	}

	it.each(Object.entries(customCheckboxes))('toggles once per click on a custom checkbox: %s', async (_, checkbox) => {
		w = mountTable(checkbox)
		await click('.custom')
		expect(updates()).toEqual([[1]])
		await click('.custom')
		expect(updates()).toEqual([[1], []])
		await click('.vdt-tbody-td:last-child')
		expect(updates()).toEqual([[1], [], [1]])
	})

	it('keyboard toggle still works after the same element was clicked', async () => {
		w = mountTable(({ toggleSelectItem }) => h('span', { class: 'custom', tabindex: 0, onKeydown: toggleSelectItem }))
		await click('.custom') // 沒有 click 處理，由點列切換
		await w.find('.custom').trigger('keydown', { key: ' ' })
		expect(updates()).toEqual([[1], []])
	})

	it('still emits clickRow when a custom checkbox is clicked', async () => {
		w = mountTable(customCheckboxes['@click'])
		await click('.custom')
		expect(w.emitted('clickRow')).toHaveLength(1)
	})
})

describe('DataTable clickRowToSelect without a selection', () => {
	it.each([undefined, null])('does nothing while itemsSelected is %s; clickRow still fires', async (itemsSelected) => {
		w = mountTable()
		await w.setProps({ itemsSelected })
		await click('.vdt-tbody-td:last-child')
		expect(updates()).toEqual([])
		expect(w.emitted('selectRow')).toBeUndefined()
		expect(w.emitted('clickRow')).toHaveLength(1)

		await w.setProps({ itemsSelected: [] })
		await click('.vdt-tbody-td:last-child')
		expect(updates()).toEqual([[1]])
	})
})
