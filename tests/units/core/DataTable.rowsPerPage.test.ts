import { mount } from '@vue/test-utils'
import { afterEach, describe, it, expect } from 'vitest'

import DataTable from '@/core/DataTable.vue'

const headers = [{ text: 'Name', value: 'name' }]
const items = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, name: `row-${i + 1}` }))

let unmount = () => {}
afterEach(() => unmount())

/** 掛到 document：焦點與跨元素的 id 參照才有作用 */
const mountSelector = (props: Record<string, unknown> = {}) => {
	const w = mount(DataTable, { props: { headers, items, itemKey: 'id', ...props }, attachTo: document.body })
	unmount = () => w.unmount()
	const button = w.get('.vdt-rows-select')
	const menu = () => w.find('.vdt-rows-menu')
	return {
		w,
		button,
		isOpen: () => button.attributes('aria-expanded') === 'true',
		/** 目前以鍵盤移到的選項；同時確認 aria-activedescendant 指得到它 */
		active: () => {
			const id = menu().attributes('aria-activedescendant')
			const option = id ? document.getElementById(id) : null
			expect(w.findAll('.vdt-rows-option--active').map((el) => el.element)).toEqual(option ? [option] : [])
			return option?.textContent?.trim()
		},
		press: async (key: string) => {
			const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
			document.activeElement!.dispatchEvent(event)
			await w.vm.$nextTick()
			return event
		},
		size: () => w.findAll('.vdt-tbody-tr').length,
	}
}

const nameOf = (element: Element) =>
	(element.getAttribute('aria-labelledby') ?? '')
		.split(' ')
		.map((id) => document.getElementById(id)?.textContent?.trim())
		.join(' ')

describe('rows-per-page selector', () => {
	it('is named after its message and shows the current value', async () => {
		const { button, w } = mountSelector({ locale: 'zh-TW' })
		expect(nameOf(button.element)).toBe('每頁筆數： 25')
		await button.trigger('click')
		expect(nameOf(w.get('.vdt-rows-menu').element)).toBe('每頁筆數：')
	})

	it('picks an option with the keyboard and returns the focus to the button', async () => {
		const { button, isOpen, active, press, size } = mountSelector()
		await button.trigger('click')
		expect(active()).toBe('25')

		await press('ArrowDown')
		expect(active()).toBe('50')
		await press('Enter')
		expect(isOpen()).toBe(false)
		expect(size()).toBe(50)
		expect(document.activeElement).toBe(button.element)
	})

	it('opens with the arrow keys, picks with Space, and does not scroll the page', async () => {
		const { button, isOpen, active, press, size } = mountSelector()
		;(button.element as HTMLElement).focus()
		for (const key of ['ArrowDown', 'ArrowUp']) {
			expect((await press(key)).defaultPrevented).toBe(true)
			expect(isOpen()).toBe(true)
			expect(active()).toBe('25')
			await press('Escape')
		}
		await press('ArrowDown')
		for (const key of ['ArrowDown', ' ']) expect((await press(key)).defaultPrevented).toBe(true)
		expect(size()).toBe(50)
	})

	it('starts from the current value', async () => {
		const { button, active, press } = mountSelector({ rowsPerPage: 50 })
		await button.trigger('click')
		expect(active()).toBe('50')
		await press('ArrowUp')
		expect(active()).toBe('25')
	})

	it('moves to the ends with Home / End and stops there', async () => {
		const { button, active, press } = mountSelector()
		await button.trigger('click')
		await press('ArrowUp')
		expect(active()).toBe('25')
		await press('End')
		expect(active()).toBe('100')
		await press('ArrowDown')
		expect(active()).toBe('100')
		await press('Home')
		expect(active()).toBe('25')
	})

	it('closes with Escape without changing the value; an open menu keeps the key from an outer dialog', async () => {
		const { w, button, isOpen, press, size } = mountSelector()
		const outer: string[] = []
		const listener = (event: KeyboardEvent) => outer.push(event.key)
		document.body.addEventListener('keydown', listener)
		try {
			await button.trigger('click')
			await press('ArrowDown')
			await press('Escape')
			expect(isOpen()).toBe(false)
			expect(size()).toBe(25)
			expect(w.emitted('update:rowsPerPage')).toBeUndefined()
			expect(document.activeElement).toBe(button.element)
			expect(outer).not.toContain('Escape')

			await press('Escape')
			expect(outer).toContain('Escape')
		} finally {
			document.body.removeEventListener('keydown', listener)
		}
	})

	it('closes when the focus leaves', async () => {
		const { w, button, isOpen, press } = mountSelector()
		await button.trigger('click')
		await press('ArrowDown')
		;(w.get('.vdt-footer-desktop .vdt-pagination-item--button').element as HTMLElement).focus()
		await w.vm.$nextTick()
		expect(isOpen()).toBe(false)
		expect(w.emitted('update:rowsPerPage')).toBeUndefined()
	})

	it('still works with the mouse', async () => {
		const { w, button, isOpen, size } = mountSelector()
		await button.trigger('click')
		await w.findAll('.vdt-rows-option')[1].trigger('click')
		expect(isOpen()).toBe(false)
		expect(size()).toBe(50)
	})

	it('keeps showing the bound value after a veto, and starts from it the next time', async () => {
		const { w, button, active, press } = mountSelector({ rowsPerPage: 25, 'onUpdate:rowsPerPage': () => {} })
		await button.trigger('click')
		await press('End')
		await press('Enter')
		expect(w.emitted('update:rowsPerPage')).toEqual([[100]])
		expect(button.text()).toBe('25')
		await button.trigger('click')
		expect(active()).toBe('25')
	})

	it('gives every table its own ids', () => {
		const w = mount({
			components: { DataTable },
			data: () => ({ headers, items }),
			template: '<div><DataTable v-for="n in 2" :key="n" :headers="headers" :items="items" /></div>',
		})
		const ids = w.findAll('.vdt-footer [id]').map((el) => el.attributes('id'))
		expect(ids).toHaveLength(4)
		expect(new Set(ids).size).toBe(4)
	})
})

describe('rows-per-page options that change', () => {
	it('keeps the option you moved to while the menu is open', async () => {
		const { w, button, active, press, isOpen, size } = mountSelector({ rowsPerPage: 25, rowsItems: [5, 10, 15, 20, 25, 30] })
		;(button.element as HTMLElement).focus()
		await button.trigger('click')
		await w.vm.$nextTick()
		await w.setProps({ rowsItems: [25, 50] })
		expect(active()).toBe('25')
		await press('ArrowDown')
		await w.setProps({ rowsItems: [10, 25, 50] })
		expect(active()).toBe('50')
		// 移到的選項不見了：回到目前的筆數
		await w.setProps({ rowsItems: [10, 25] })
		expect(active()).toBe('25')
		await press('ArrowUp')
		await press('Enter')
		expect(isOpen()).toBe(false)
		expect(size()).toBe(10)
	})

	it('always lists the number on display, also one set with updateRowsPerPage', async () => {
		const { w } = mountSelector({ rowsPerPage: 25, rowsItems: [25, 50] })
		const vm = w.vm as unknown as { rowsItems: number[]; updateRowsPerPage: (n: number) => void }
		vm.updateRowsPerPage(8)
		await w.vm.$nextTick()
		expect(vm.rowsItems).toEqual([8, 25, 50])
		// 使用者換成其他筆數後仍選得回來
		vm.updateRowsPerPage(25)
		vm.updateRowsPerPage(50)
		await w.vm.$nextTick()
		expect(vm.rowsItems).toEqual([8, 25, 50])
		await w.setProps({ rowsItems: [10, 20] })
		expect(vm.rowsItems).toContain(50)
	})
})
