// expand-button slot 的 toggle：點一下只切換一次，不觸發 clickRow、不選取（docs/plans/v4-api.md 的 [D25]）
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'Name', value: 'name' }]
const items = [{ id: 1, name: 'a' }]

type Toggle = (event?: unknown) => void
const mountTable = (props: Record<string, unknown>, button: (toggle: Toggle) => Record<string, unknown>) =>
	mount(DataTable, {
		props: { headers, items, itemKey: 'id', itemsSelected: [], clickRowToSelect: true, ...props },
		slots: {
			expand: 'detail',
			'expand-button': ({ toggle, expanded }: { toggle: Toggle; expanded: boolean }) =>
				h('button', { class: 'mine', ...button(toggle) }, h('span', { class: 'label' }, expanded ? 'open' : 'closed')),
		},
		attachTo: document.body,
	} as never)
type Wrapper = ReturnType<typeof mountTable>
const summary = (w: Wrapper) => ({
	state: w.get('.mine').text(),
	expandRow: w.emitted('expandRow')?.length ?? 0,
	clickRow: w.emitted('clickRow')?.length ?? 0,
	selected: w.emitted('update:itemsSelected')?.length ?? 0,
})
const untouched = { clickRow: 0, selected: 0 }

const spellings: [string, (toggle: Toggle) => Record<string, unknown>][] = [
	['toggle', (toggle) => ({ onClick: toggle })],
	['toggle($event)', (toggle) => ({ onClick: (event: Event) => toggle(event) })],
	['toggle()', (toggle) => ({ onClick: () => toggle() })],
	['toggle(value), e.g. from a switch component', (toggle) => ({ onClick: () => toggle(true) })],
]
const places: [string, Record<string, unknown>][] = [
	['own column', {}],
	['expandColumn', { expandColumn: 'name' }],
	['own column + clickRowToExpand', { clickRowToExpand: true }],
	['expandColumn + clickRowToExpand', { expandColumn: 'name', clickRowToExpand: true }],
]

let w: Wrapper
afterEach(() => {
	w.unmount()
	vi.useRealTimers()
})

describe.each(places)('%s', (_, props) => {
	it.each(spellings)('%s toggles once per click', async (_name, button) => {
		w = mountTable(props, button)
		// 點在按鈕裡的元素，事件會冒泡
		await w.get('.label').trigger('click')
		expect(summary(w)).toEqual({ state: 'open', expandRow: 1, ...untouched })
		await w.get('.label').trigger('click')
		expect(summary(w)).toEqual({ state: 'closed', expandRow: 1, ...untouched })
	})

	it('a native checkbox with `@click.stop @change="toggle()"` (docs/api/slot.md) toggles once', async () => {
		w = mount(DataTable, {
			props: { headers, items, itemKey: 'id', itemsSelected: [], clickRowToSelect: true, ...props },
			slots: {
				expand: 'detail',
				'expand-button':
					'<template #expand-button="{ expanded, toggle }"><input type="checkbox" class="mine" :checked="expanded" @click.stop @change="toggle()" /></template>',
			},
			attachTo: document.body,
		} as never) as Wrapper
		// 真實的 click：由瀏覽器接著觸發 change
		const click = async () => {
			;(w.get('.mine').element as HTMLInputElement).click()
			await nextTick()
			return (w.get('.mine').element as HTMLInputElement).checked
		}
		expect(await click()).toBe(true)
		expect(w.emitted('update:expandedKeys')).toEqual([[[1]]])
		expect(await click()).toBe(false)
		expect(w.emitted('update:expandedKeys')).toEqual([[[1]], [[]]])
		expect(summary(w)).toMatchObject(untouched)
	})

	it('works without a click, and does not swallow the next one', async () => {
		vi.useFakeTimers()
		w = mountTable(props, (toggle) => ({ onClick: () => toggle(), onFocus: () => setTimeout(toggle), onKeydown: () => toggle() }))
		await w.get('.mine').trigger('focus')
		vi.runAllTimers()
		await nextTick()
		expect(summary(w)).toEqual({ state: 'open', expandRow: 1, ...untouched })
		await w.get('.mine').trigger('keydown', { key: 'ArrowRight' })
		expect(summary(w)).toEqual({ state: 'closed', expandRow: 1, ...untouched })

		await w.get('.mine').trigger('click')
		expect(summary(w)).toEqual({ state: 'open', expandRow: 2, ...untouched })
		// 接著真正點列，照常觸發
		await w.get('.vdt-tbody-tr').trigger('click')
		expect(summary(w)).toMatchObject({ clickRow: 1, selected: 1 })
	})
})
