import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, onMounted, reactive, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import DataTable from '@/core/DataTable.vue'
import { locales } from '@/i18n'
import { tableDefaultsKey } from '@/keys'
import type { ConfigurationIssue, DataTableInstance, Item } from '@/types/public'
import { removedEvents, removedProps, removedSlots } from '@/utils/removedApi'

type Props = Record<string, unknown>
type Slots = Record<string, () => unknown>

const headers = [{ text: 'Name', value: 'name' }]
const rows = (...ids: unknown[]): Item[] => ids.map((id, i) => ({ id, name: `row ${i}` }))
/** 超過 25 筆：不分頁才會是問題 */
const manyRows = rows(...Array.from({ length: 26 }, (_, i) => i))
const expand = { expand: () => 'details' }
const server = { serverOptions: { page: 1, rowsPerPage: 25 } }

const mountTable = (props: Props = {}, slots: Slots = {}, defaults?: Props) =>
	mount(DataTable, {
		props: { headers, items: rows(1, 2), itemKey: 'id', ...props },
		slots,
		global: { provide: { [tableDefaultsKey as symbol]: defaults } },
	} as never)
type Table = ReturnType<typeof mountTable>

const issuesOf = (w: Table): ConfigurationIssue[] => (w.vm as unknown as DataTableInstance).getConfigurationIssues()
const codes = (w: Table) => issuesOf(w).map(({ code }) => code)
const setProps = (w: Table, props: Props) => w.setProps(props as never)

let warn: ReturnType<typeof vi.spyOn>
const warnings = () => warn.mock.calls.map(([text]: unknown[]) => String(text)).filter((text: string) => text.startsWith('[vue-datatable]'))

beforeEach(() => {
	warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllEnvs()
	vi.unstubAllGlobals()
})

// 固定結果，不受 jsdom 支援的顏色影響
const stubSupports = () => vi.stubGlobal('CSS', { supports: (_: string, value: string) => /^(#|rgb|oklch|var|red$)/.test(value) })

describe('each mistake is reported, logged once, and gone when fixed', () => {
	const handler = () => {}
	const keyless = [{ name: 'a' }, { name: 'b' }]

	it.each<[string, string, string, Props, Props, Slots?]>([
		['a removed prop', 'api.removed', '"emptyMessage" prop', { emptyMessage: 'x' }, {}],
		['a removed prop in kebab-case', 'api.removed', '"rowsPerPageMessage" prop', { 'rows-per-page-message': 'x' }, {}],
		['a removed prop that is undefined', 'api.removed', '"tableClassName" prop', { tableClassName: undefined }, {}],
		['selectAll', 'api.removed', '"selectAll" event', { onSelectAll: handler }, {}],
		['updateSort from v-on="{ … }"', 'api.removed', '"updateSort" event', { 'onUpdate-sort': handler }, {}],
		['updateSort with a modifier', 'api.removed', '"updateSort" event', { onUpdateSortOnce: handler }, {}],
		[
			'fixedPosition without fixed',
			'fixedPosition.withoutFixed',
			'"name"',
			{ headers: [{ text: 'Name', value: 'name', fixedPosition: 'right' }] },
			{ headers: [{ text: 'Name', value: 'name', fixed: 'right' }] },
		],
		[
			'a header without value',
			'header.missingValue',
			'"Name", #3',
			{ headers: [{ text: 'Name', field: 'name' }, { text: 'Blank', value: '' }, { value: null }] },
			{
				headers: [
					{ text: 'Name', value: 'name' },
					{ text: 'Blank', value: '' },
				],
			},
		],
		['duplicate itemKey values', 'itemKey.duplicate', '"7"', { items: rows(7, 7, 8) }, { items: rows(7, 8, 9) }],
		['duplicates that only differ in type', 'itemKey.duplicate', '"1"', { items: rows(1, '1') }, { items: rows(1, 2) }],
		[
			'duplicate key fields without itemKey',
			'itemKey.duplicate',
			'"key" field',
			{ itemKey: undefined, items: [{ key: 'x' }, { key: 'x' }] },
			{ itemKey: undefined, items: [{ key: 'x' }, { key: 'y' }] },
		],
		['a wrong itemKey', 'itemKey.missing', '2 of 2 rows on this page have no "uid"', { itemKey: 'uid' }, { itemKey: 'id' }],
		['one row without the itemKey', 'itemKey.missing', '1 of 2', { items: rows(1, null) }, { items: rows(1, 2) }],
		[
			'bound expandedKeys without keys',
			'expandedKeys.withoutItemKey',
			'2 of 2',
			{ itemKey: undefined, items: keyless, expandedKeys: [], 'onUpdate:expandedKeys': handler },
			{ itemKey: 'name', items: keyless, expandedKeys: [], 'onUpdate:expandedKeys': handler },
			expand,
		],
		[
			'searchValue in server mode',
			'serverMode.clientOnlyOption',
			'"searchValue"',
			{ ...server, serverItemsLength: 2, searchValue: 'a' },
			{ ...server, serverItemsLength: 2 },
		],
		[
			'filterOptions in server mode',
			'serverMode.clientOnlyOption',
			'"filterOptions"',
			{ ...server, serverItemsLength: 2, filterOptions: [{ field: 'name', comparison: '=', criteria: 'a' }] },
			{ ...server, serverItemsLength: 2, filterOptions: [] },
		],
		['server mode without a total', 'serverItemsLength.missing', '"serverItemsLength"', { ...server }, { ...server, serverItemsLength: 2 }],
		[
			'clickRowToSelect alone',
			'option.missingRequirement',
			'"clickRowToSelect"',
			{ clickRowToSelect: true },
			{ clickRowToSelect: true, itemsSelected: [] },
		],
		['clickRowToExpand alone', 'option.missingRequirement', '"clickRowToExpand"', { clickRowToExpand: true }, {}],
		['expandedKeys alone', 'option.missingRequirement', '"expandedKeys"', { expandedKeys: [1] }, {}],
		['rowExpandable alone', 'option.missingRequirement', '"rowExpandable"', { rowExpandable: () => true }, {}],
		[
			'own pagination without rowsPerPage',
			'option.missingRequirement',
			'"currentPage"',
			{ items: manyRows, hideFooter: true, currentPage: 1, 'onUpdate:currentPage': handler },
			{ items: manyRows, hideFooter: true, currentPage: 1, 'onUpdate:currentPage': handler, rowsPerPage: 1 },
		],
		['an unknown locale', 'locale.unavailable', '"fr"', { locale: 'fr' }, { locale: 'zh-TW' }],
		['an unknown theme', 'theme.invalid', '"brand"', { theme: 'brand' }, { theme: '#42b883' }],
	])('%s', async (_, code, text, wrong, fixed, slots) => {
		stubSupports()
		// 父層以整組 props 重繪，才能模擬「拿掉某個 prop」
		const state = reactive<{ props: Props }>({ props: wrong })
		const table = ref<DataTableInstance>()
		mount(
			defineComponent({
				render: () => h(DataTable as never, { headers, items: rows(1, 2), itemKey: 'id', ref: table, ...state.props }, slots),
			}),
		)
		const issues = () => table.value!.getConfigurationIssues()

		expect(issues()).toEqual([{ code, message: expect.stringContaining(text) }])
		await nextTick()
		expect(warnings()).toEqual([`[vue-datatable] ${code}: ${issues()[0]!.message}`])

		state.props = fixed
		await nextTick()
		expect(issues()).toEqual([])

		state.props = { ...wrong }
		await nextTick()
		await nextTick()
		expect(issues()).toHaveLength(1)
		expect(warnings()).toHaveLength(1)
	})

	it('removed slots', async () => {
		const state = reactive({ on: true })
		const table = ref<DataTableInstance>()
		mount(
			defineComponent({
				render: () =>
					h(
						DataTable as never,
						{ headers, ref: table },
						{ ...(state.on ? { prepend: () => 'a', append: () => 'b' } : {}), $stable: false },
					),
			}),
		)
		expect(table.value!.getConfigurationIssues().map(({ message }) => message)).toEqual([
			expect.stringContaining('"prepend" slot'),
			expect.stringContaining('"append" slot'),
		])
		state.on = false
		await nextTick()
		expect(table.value!.getConfigurationIssues()).toEqual([])
	})

	it('the expand slot appears later', async () => {
		const state = reactive({ on: false })
		const table = ref<DataTableInstance>()
		mount(
			defineComponent({
				render: () => h(DataTable as never, { headers, clickRowToExpand: true, ref: table }, { ...(state.on ? expand : {}), $stable: false }),
			}),
		)
		expect(table.value!.getConfigurationIssues()).toHaveLength(1)
		state.on = true
		await nextTick()
		expect(table.value!.getConfigurationIssues()).toEqual([])
	})
})

describe('correct setups are not reported', () => {
	const bound = (name: string, value: unknown) => ({ [name]: value, [`onUpdate:${name}`]: () => {} })
	const loadingRows = [{ name: '' }, { name: '' }]
	const footer = () => 'footer'

	it.each<[string, Props, Slots?]>([
		['plain table', {}],
		['no itemKey', { itemKey: undefined, items: [{ name: 'a' }, { name: 'a' }] }],
		['no rows', { items: [] }],
		['rows with a key field instead of the itemKey value', { items: [{ key: 1 }, { key: 2 }] }],
		['placeholder rows while loading', { items: loadingRows, loading: true }],
		['duplicates on another page', { items: rows(1, 2, 1), rowsPerPage: 2 }],
		['fixed: false', { headers: [{ text: 'Name', value: 'name', fixed: false, fixedPosition: 'right' }] }],
		['fixed: undefined', { headers: [{ text: 'Name', value: 'name', fixed: undefined, fixedPosition: 'right' }] }],
		['selection turned off for now', { clickRowToSelect: true, itemsSelected: null }],
		['selection turned off with undefined', { clickRowToSelect: true, 'items-selected': undefined }],
		['server mode', { ...server, serverItemsLength: 0 }],
		['total not known yet', { ...server, serverItemsLength: undefined }],
		['server mode without a footer', { ...server, hideFooter: true }],
		['server mode with its own footer', { ...server }, { 'footer-content': footer }],
		['server mode with both footer layouts', { ...server }, { 'footer-desktop': footer, 'footer-mobile': footer }],
		['empty search and filters in server mode', { ...server, serverItemsLength: 2, searchValue: '', filterOptions: [] }],
		['search in client mode', { searchValue: 'row', filterOptions: [{ field: 'name', comparison: '=', criteria: 'row 0' }] }],
		['expansion with the slot', { clickRowToExpand: true, ...bound('expandedKeys', [1]), rowExpandable: () => true }, expand],
		['undefined expansion props without the slot', { expandedKeys: undefined, rowExpandable: undefined, clickRowToExpand: false }],
		['initial expandedKeys without keys', { itemKey: undefined, items: loadingRows, expandedKeys: [] }, expand],
		[
			'keyless rows that cannot be expanded anyway',
			{ itemKey: undefined, items: [{ key: 1 }, { group: true }], ...bound('expandedKeys', []), rowExpandable: (row: Item) => !row.group },
			expand,
		],
		[
			'keyless rows for which rowExpandable returns nothing',
			{ itemKey: undefined, items: [{ key: 1 }, { group: true }], ...bound('expandedKeys', []), rowExpandable: (row: Item) => row.children },
			expand,
		],
		['own pagination', { items: manyRows, hideFooter: true, ...bound('currentPage', 1), rowsPerPage: 1 }],
		['a footer hidden because 25 rows fit on one page', { items: manyRows.slice(1), hideFooter: true, ...bound('currentPage', 1) }],
		[
			'a footer hidden because the search leaves few rows',
			{ items: manyRows, searchValue: 'row 25', hideFooter: true, ...bound('currentPage', 1) },
		],
		['currentPage that is not bound', { items: manyRows, hideFooter: true, currentPage: 1 }],
		['currentPage bound with a footer', { items: manyRows, ...bound('currentPage', 1) }],
		[
			'currentPage bound in server mode',
			{ serverOptions: { page: 1, rowsPerPage: Infinity }, serverItemsLength: 60, hideFooter: true, ...bound('currentPage', 1) },
		],
		['color name', { theme: 'violet' }],
		['CSS color', { theme: 'rgb(1, 2, 3)' }],
		['no locale', { locale: undefined }],
	])('%s', async (_, props, slots) => {
		stubSupports()
		const w = mountTable(props, slots)
		await nextTick()
		expect(issuesOf(w)).toEqual([])
		expect(warnings()).toEqual([])
	})

	it('a locale the app added', () => {
		const custom = locales as Record<string, unknown>
		custom.fr = { emptyMessage: 'Vide' }
		try {
			expect(codes(mountTable({ locale: 'fr' }))).toEqual([])
		} finally {
			delete custom.fr
		}
		expect(codes(mountTable({ locale: 'fr' }))).toEqual(['locale.unavailable'])
	})

	// 名稱在 Object.prototype 上，不是語系
	it('does not mistake "constructor" for a locale', () => {
		expect(codes(mountTable({ locale: 'constructor' }))).toEqual(['locale.unavailable'])
	})

	it('a footer hidden because the rows fit on one page of the app-wide size', () => {
		const props = { items: manyRows, hideFooter: true, ...bound('currentPage', 1) }
		expect(codes(mountTable(props, {}, { rowsPerPage: 50 }))).toEqual([])
		expect(codes(mountTable(props, {}, { rowsPerPage: 10 }))).toEqual(['option.missingRequirement'])
	})

	it('any theme when the environment cannot check colors', () => {
		vi.stubGlobal('CSS', undefined)
		expect(codes(mountTable({ theme: 'brand' }))).toEqual([])
		vi.stubGlobal('CSS', {})
		expect(codes(mountTable({ theme: 'brand' }))).toEqual([])
	})

	it('own pagination that calls updateRowsPerPage when mounted', async () => {
		const table = ref<DataTableInstance>()
		mount(
			defineComponent({
				setup() {
					onMounted(() => table.value!.updateRowsPerPage(1))
					return () =>
						h(DataTable as never, { ref: table, headers, items: manyRows, itemKey: 'id', hideFooter: true, ...bound('currentPage', 1) })
				},
			}),
		)
		await nextTick()
		await nextTick()
		expect(table.value!.getConfigurationIssues()).toEqual([])
		expect(warnings()).toEqual([])
	})
})

describe('details', () => {
	it('lists every removed name at once, each with its replacement', async () => {
		const listeners = Object.keys(removedEvents).map((name) => `on${name[0]!.toUpperCase()}${name.slice(1)}`)
		const attributes = [...Object.keys(removedProps), ...listeners].map((name) => [name, () => {}])
		const w = mountTable(Object.fromEntries(attributes), { prepend: () => 'a', append: () => 'b' })
		const expected = Object.entries({ ...removedProps, ...removedEvents, ...removedSlots })
		const issues = issuesOf(w)
		expect(issues).toHaveLength(21)
		issues.forEach(({ code, message }, i) => {
			expect(code).toBe('api.removed')
			expect(message).toContain(`"${expected[i]![0]}"`)
			expect(message).toContain(expected[i]![1])
		})
		await nextTick()
		expect(warnings()).toHaveLength(21)
	})

	it.each(['docs/api/migration-v4.md', 'CHANGELOG.md'])('%s covers every removed name', (file) => {
		const content = readFileSync(resolve(process.cwd(), file), 'utf8')
		const text = file === 'CHANGELOG.md' ? content.slice(0, content.indexOf('## [3.3.1]')) : content
		const names = Object.keys({ ...removedProps, ...removedEvents, ...removedSlots })
		expect(names.filter((name) => !text.includes(`\`${name}\``))).toEqual([])
	})

	it('also checks app-wide defaults', () => {
		stubSupports()
		expect(codes(mountTable({}, {}, { locale: 'fr', theme: 'brand' }))).toEqual(['locale.unavailable', 'theme.invalid'])
		expect(codes(mountTable({ locale: 'en', theme: 'violet' }, {}, { locale: 'fr', theme: 'brand' }))).toEqual([])
	})

	// [D4]：全域預設值的筆數不算
	it('does not count an app-wide rowsPerPage for own pagination', () => {
		const w = mountTable({ items: manyRows, hideFooter: true, currentPage: 1, 'onUpdate:currentPage': () => {} }, {}, { rowsPerPage: 10 })
		expect(codes(w)).toEqual(['option.missingRequirement'])
	})

	it.each(['footer-desktop', 'footer-mobile'])('still needs a total when only %s is replaced', (slot) => {
		expect(codes(mountTable(server, { [slot]: () => 'footer' }))).toEqual(['serverItemsLength.missing'])
	})

	it('reports missing keys once when expandedKeys is bound too', () => {
		const w = mountTable({ itemKey: 'uid', expandedKeys: [], 'onUpdate:expandedKeys': () => {} }, expand)
		expect(codes(w)).toEqual(['itemKey.missing'])
	})

	it('checks the rows of the current page, and logs another page with the same mistake only once', async () => {
		const w = mountTable({ items: rows(1, 2, 3, 3, 4, 4), rowsPerPage: 2 })
		const { updatePage } = w.vm as unknown as DataTableInstance
		expect(issuesOf(w)).toEqual([])
		for (const [page, key] of [
			[2, '3'],
			[3, '4'],
		] as const) {
			updatePage(page)
			await nextTick()
			expect(issuesOf(w)[0]!.message).toContain(`"${key}"`)
		}
		await nextTick()
		expect(warnings()).toHaveLength(1)
	})

	it('checks the rows once loading ends', async () => {
		const w = mountTable({ items: rows(7, 7), loading: true })
		expect(issuesOf(w)).toEqual([])
		await nextTick()
		expect(warnings()).toEqual([])
		await setProps(w, { loading: false })
		await nextTick()
		expect(warnings()).toHaveLength(1)
	})

	it('follows rows edited in place', async () => {
		const items = reactive(rows(1, 2))
		const w = mountTable({ items })
		items[1]!.id = 1
		await nextTick()
		await nextTick()
		expect(codes(w)).toEqual(['itemKey.duplicate'])
		expect(warnings()).toHaveLength(1)
	})

	it('mentions only the field and the keys, at most three, and leaves the rows alone', () => {
		const items = rows(1, 1, 2, 2, 3, 3, 4, 4).map((row) => Object.freeze({ ...row, secret: 'private' }))
		const [issue] = issuesOf(mountTable({ items }))
		expect(issue!.message).toContain('"1", "2", "3", …')
		expect(issue!.message).not.toMatch(/private|row \d/)
	})

	it('logs the same mistake once per table', async () => {
		mountTable({ emptyMessage: 'x' })
		mountTable({ emptyMessage: 'x' })
		await nextTick()
		expect(warnings()).toHaveLength(2)
	})
})

describe('environments', () => {
	const countChecks = async () => {
		const rowExpandable = () => true
		const props = { itemKey: undefined, items: [{ name: 'a' }], expandedKeys: [], 'onUpdate:expandedKeys': () => {}, rowExpandable }
		// CSS.supports 只在檢查時呼叫
		const supports = vi.fn<() => boolean>(() => false)
		vi.stubGlobal('CSS', { supports })
		const w = mountTable({ ...props, theme: 'brand', emptyMessage: 'x' }, expand)
		await nextTick()
		await setProps(w, { showIndex: true })
		await nextTick()
		return { w, supports }
	}

	it('production does not check on its own, but still answers', async () => {
		vi.stubEnv('NODE_ENV', 'production')
		const { w, supports } = await countChecks()
		expect(supports).not.toHaveBeenCalled()
		expect(warnings()).toEqual([])
		expect(codes(w)).toEqual(['api.removed', 'expandedKeys.withoutItemKey', 'theme.invalid'])
		expect(warnings()).toEqual([])
	})

	it('development checks on its own', async () => {
		vi.stubEnv('NODE_ENV', 'development')
		const { supports } = await countChecks()
		expect(supports).toHaveBeenCalled()
		expect(warnings()).toHaveLength(3)
	})

	it('works without process', async () => {
		const original = globalThis.process
		vi.stubGlobal('process', undefined)
		try {
			const w = mountTable({ emptyMessage: 'x' })
			await nextTick()
			expect(codes(w)).toEqual(['api.removed'])
			expect(warnings()).toEqual([])
		} finally {
			vi.stubGlobal('process', original)
		}
	})

	it('logs nothing on the server, and once after hydration', async () => {
		const app = () => createSSRApp({ render: () => h(DataTable as never, { headers, items: rows(1, 1), itemKey: 'id', theme: 'red' }) })
		const html = await renderToString(app())
		await nextTick()
		expect(warnings()).toEqual([])

		const container = document.createElement('div')
		container.innerHTML = html
		app().mount(container)
		await nextTick()
		expect(warnings()).toEqual([expect.stringContaining('itemKey.duplicate')])
	})
})
