import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { h } from 'vue'

import DataTable from '@/core/DataTable.vue'
import type { Header } from '@/types/public'

const items = [{ a: 'A', b: 'B', c: 'C', d: 'D' }]
const column = (value: string, extra: object = {}): Header => ({ text: value, value, width: 100, ...extra })

const mountTable = (headers: Header[], props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) =>
	mount(DataTable, { props: { headers, items, ...props }, slots } as never)

/** 每一欄的名稱與固定位置，依畫面順序 */
const layout = (headers: Header[], props: Record<string, unknown> = {}) =>
	mountTable(headers, props)
		.findAll('.vdt-thead-th')
		.map((th) => `${th.text() || '□'}${/(left|right): \d+px/.exec(th.attributes('style') ?? '')?.[0].replace(/^/, ' ') ?? ''}`)

describe('Header.fixed', () => {
	it.each([
		['left', { fixed: 'left' }, { fixed: true }],
		['left (fixedPosition)', { fixed: 'left' }, { fixed: true, fixedPosition: 'left' }],
		['right', { fixed: 'right' }, { fixed: true, fixedPosition: 'right' }],
	])('%s: the direction gives the same result as the old form', (_, current, old) => {
		const render = (extra: object) =>
			mountTable([column('a'), column('b', extra), column('c')])
				.get('table')
				.html()
		expect(render(current)).toBe(render(old))
	})

	it('orders left, normal, right when both forms are mixed; within a side it follows `headers`', () => {
		expect(
			layout([
				column('a', { fixed: 'right' }),
				column('b', { fixed: true }),
				column('c'),
				column('d', { fixed: true, fixedPosition: 'right' }),
				column('e', { fixed: 'left' }),
			]),
		).toEqual(['b left: 0px', 'e left: 100px', 'c', 'a right: 100px', 'd right: 0px'])
	})

	it('wins over fixedPosition when they disagree', () => {
		expect(layout([column('a'), column('b', { fixed: 'left', fixedPosition: 'right' })])).toEqual(['b left: 0px', 'a'])
		expect(layout([column('a', { fixed: 'right', fixedPosition: 'left' }), column('b')])).toEqual(['b', 'a right: 0px'])
	})

	it('does nothing when only fixedPosition is set', () => {
		expect(layout([column('a', { fixedPosition: 'right' }), column('b')])).toEqual(['a', 'b'])
	})

	// 先前這一欄會整個消失
	it('treats an unknown fixedPosition as left instead of dropping the column', () => {
		expect(layout([column('a'), column('b', { fixed: true, fixedPosition: 'top' })])).toEqual(['b left: 0px', 'a'])
	})

	it('passes the header to slots and headerItemClassName as it was written', () => {
		const received: unknown[] = []
		const seen = (header: Header) => received.push([header.value, header.fixed, header.fixedPosition])
		mountTable(
			[column('a', { fixed: 'right' }), column('b', { fixed: true, fixedPosition: 'right' })],
			{ headerItemClassName: (header: Header) => (seen(header), '') },
			{ header: ({ header }: { header: Header }) => (seen(header), h('i')) },
		)
		expect(received).toHaveLength(4)
		expect(new Set(received.map((value) => JSON.stringify(value)))).toEqual(new Set(['["a","right",null]', '["b",true,"right"]']))
	})
})

// [D8]、[D12]：寬度固定宣告為 36px，內容或使用端的 class 較寬時由瀏覽器撐開（見 columns.spec.ts）
describe('checkbox, row-number and expand columns', () => {
	const slots = { expand: () => h('i') }
	const props = { itemsSelected: [], showIndex: true }

	it('are pinned together, in order, when any header is fixed', () => {
		const styles = mountTable([column('a'), column('b', { fixed: 'right' })], props, slots)
			.findAll('.vdt-thead-th')
			.map((th) => /left: \d+px/.exec(th.attributes('style') ?? '')?.[0])
		expect(styles).toEqual(['left: 0px', 'left: 36px', 'left: 96px', undefined, undefined])
	})

	it('are not pinned otherwise', () => {
		expect(mountTable([column('a')], props, slots).html()).not.toContain('sticky')
	})

	it('declare a width of 36px for the checkbox and the expand button, not the 100px of other columns', () => {
		const widths = mountTable([column('a', { fixed: true, width: undefined })], props, slots)
			.findAll('col')
			.map((col) => (col.element as HTMLElement).style.width)
		expect(widths).toEqual(['36px', '60px', '36px', '100px'])
	})
})

describe('pinned checkbox column', () => {
	it('is pinned automatically when any header is fixed, on either side', () => {
		for (const fixed of [true, 'left', 'right']) {
			expect(layout([column('a'), column('b', { fixed })], { itemsSelected: [] })[0]).toBe('□ left: 0px')
		}
	})

	it('needs fixedCheckbox only when no header is fixed', () => {
		expect(layout([column('a')], { itemsSelected: [] })).toEqual(['□', 'a'])
		expect(layout([column('a')], { itemsSelected: [], fixedCheckbox: true })).toEqual(['□ left: 0px', 'a'])
	})
})
