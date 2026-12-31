// 使用端型別測試：安裝方式與公開型別。不執行，只由 pnpm type-check 檢查
import { createApp } from 'vue'

import DataTable, {
	createFilter,
	install,
	locales,
	type BodyRowDisabledFunction,
	type ConfigurationIssue,
	type ConfigurationIssueCode,
	type DataTableDefaults,
	type DataTableEmits,
	type DataTableInstance,
	type DataTableLocale,
	type DataTableProps,
	type DataTableSlots,
	type FilterOption,
	type FooterSlotProps,
	type Header,
	type LocaleName,
	type NumberFilterOption,
	type ServerOptions,
} from '../../src/index'

const app = createApp({})
app.component('DataTable', DataTable)
app.use(DataTable)
app.use(DataTable, { defaults: { locale: 'zh-TW', rowsPerPage: 10 } })
install(app, { defaults: { theme: 'indigo' } })
app.use(DataTable, { defaults: { mode: 'auto', locale: 'ja-JP' } })

// @ts-expect-error 不能設定成全域預設值的 prop
export const notAllowed: DataTableDefaults = { items: [] }
// @ts-expect-error 型別不符
export const wrongType: DataTableDefaults = { rowsPerPage: '10' }
// @ts-expect-error 沒有這個模式
export const wrongMode: DataTableDefaults = { mode: 'system' }

export const localeNames: LocaleName[] = ['en', 'en-US', 'zh-TW', 'zh-CN', 'ja-JP', 'ko-KR']
// @ts-expect-error 沒有內建的語系
export const wrongLocale: LocaleName = 'fr-FR'
// 3.x 自建的完整語系物件沒有新的 key，仍要通過
export const fullLocale: DataTableLocale = { emptyMessage: '', rowsPerPageMessage: '', rowsOfPageSeparatorMessage: '' }
locales['ja-JP'] = fullLocale

export const fixedForms: Header[] = [
	{ text: '', value: 'a', fixed: 'left' },
	{ text: '', value: 'b', fixed: 'right' },
	{ text: '', value: 'c', fixed: true },
	{ text: '', value: 'd', fixed: true, fixedPosition: 'right' },
]
// @ts-expect-error 只有左右兩側
export const wrongSide: Header = { text: '', value: 'a', fixed: 'top' }

// 先定義好的欄位也能標註列型別；沒有標註時 sort 的參數是一般的 Item
export const typedSort: Header<{ price: number; count: number }> = { text: '', value: 'total', sort: (a, b) => a.price * a.count - b.price * b.count }
export const untypedSort: Header = { text: '', value: 'total', sort: (a, b) => a.price - b.price }
// @ts-expect-error 列沒有這個欄位
export const wrongSort: Header<{ price: number }> = { text: '', value: 'total', sort: (a, b) => a.cost - b.price }

// 設定錯誤提示：代碼是固定的聯集，寫錯時報錯
export const getProblems = (table: DataTableInstance, component: InstanceType<typeof DataTable>): string[] => {
	const issues: ConfigurationIssue[] = [...table.getConfigurationIssues(), ...component.getConfigurationIssues()]
	const ignored: ConfigurationIssueCode = 'itemKey.missing'
	// @ts-expect-error 沒有這個代碼
	const wrong = issues.filter(({ code }) => code === 'itemKey.wrong')
	// @ts-expect-error 只有 code 與 message
	const severity = issues.map((issue) => issue.severity)
	return [...issues.filter(({ code }) => code !== ignored).map(({ message }) => message), ...wrong.map(String), ...severity]
}

export const goToFirstPage = (table: DataTableInstance) => table.updatePage(1)

// v4 移除的 prop 與事件。模板裡寫了不存在的名稱時，vue-tsc 預設不報錯，所以在這裡檢查
type Expect<T extends true> = T
type Missing<Keys extends string, From> = Keys & keyof From extends never ? true : Keys & keyof From
type RemovedProps =
	| 'wrapperClassName'
	| 'containerClassName'
	| 'tableClassName'
	| 'headerClassName'
	| 'bodyClassName'
	| 'footerClassName'
	| 'mobileFooterClasses'
	| 'desktopFooterClasses'
	| 'rowsPerPageMessage'
	| 'rowsOfPageSeparatorMessage'
	| 'emptyMessage'
	| 'checkboxColumnWidth'
	| 'expandColumnWidth'
	| 'preventContextMenuRow'
	| 'fixedIndex'
	| 'fixedExpand'
	| 'expandTransition'
type RemovedMembers = 'clientItemsLength' | 'rowsPerPageOptions' | 'rowsPerPageActiveOption' | 'updateRowsPerPageActiveOption' | 'props'
export type Removed = [
	Expect<Missing<RemovedProps, DataTableProps>>,
	Expect<Missing<'selectAll' | 'updateSort', DataTableEmits>>,
	Expect<Missing<RemovedMembers, DataTableInstance>>,
	Expect<Missing<'sortType', Header>>,
	Expect<Missing<'rawProps' | 'total' | 'current' | 'options' | 'paginationInfo' | 'pagination', FooterSlotProps>>,
	Expect<Missing<'prepend' | 'append', DataTableSlots>>,
	// @ts-expect-error 上面的檢查本身要能抓到還存在的名稱
	Expect<Missing<'items', DataTableProps>>,
]
// @ts-expect-error 移除的型別
export type { FooterContentSlotProps } from '../../src/index'
// @ts-expect-error 移除的型別
export type { FooterPaginationSlotProps } from '../../src/index'
// @ts-expect-error 移除的型別
export type { FooterPaginationInfoSlotProps } from '../../src/index'
// @ts-expect-error 移除的型別
export type { FooterRowsPerPageSlotProps } from '../../src/index'
// @ts-expect-error 移除的型別
export type { SimpleFilterOption } from '../../src/index'
// @ts-expect-error 移除的型別
export type { TextDirection } from '../../src/index'
// @ts-expect-error 移除的型別
export type { UpdateSortArgument } from '../../src/index'
// @ts-expect-error 移除的型別
export type { ServerOptionsComputed } from '../../src/index'

export const setMembers = (table: DataTableInstance, component: InstanceType<typeof DataTable>) => {
	table.updateRowsPerPage(table.rowsItems[0]!)
	component.updatePage(component.currentPaginationNumber + 1)
	// @ts-expect-error 唯讀
	table.currentPaginationNumber = 2
	// @ts-expect-error 唯讀
	table.rowsPerPage = 10
	// @ts-expect-error 唯讀
	table.updatePage = () => {}
	// @ts-expect-error 唯讀
	component.currentPaginationNumber = 2
}

// 6 個頁尾 slot 的參數是同一個型別
interface Row {
	id: number
}
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
type FooterSlots = 'pagination' | 'pagination-info' | 'rows-per-page' | 'footer-mobile' | 'footer-desktop' | 'footer-content'
export type FooterSlotsAreSame = Expect<Same<{ [K in FooterSlots]: DataTableSlots<Row>[K] }, Record<FooterSlots, FooterSlotProps<Row>>>>

// reference.md 與 filterOptions.md 的寫法
export const filters = (status: string | number | boolean): FilterOption[] => {
	const list: FilterOption[] = []
	list.push({ field: 'status', comparison: '=', criteria: status })
	list.push(createFilter.string('level', '!=', 2), createFilter.string('active', '=', true), createFilter.number('age', 'between', [1, 5]))
	return [...list, { field: 'note', comparison: '=', criteria: '' }, { field: 'age', comparison: '>=', criteria: 18 }]
}
// @ts-expect-error 沒有這個比較方式
export const wrongComparison: FilterOption = { field: 'age', comparison: '=>', criteria: 18 }
// @ts-expect-error 找空值用 ''
export const nullCriteria: FilterOption = { field: 'note', comparison: '=', criteria: null }
// @ts-expect-error 大小比較只接受數字
export const wrongCriteria: FilterOption = { field: 'age', comparison: '>=', criteria: '18' }

// between 只接受 [最小, 最大]，其他只接受單一數字
export const range: NumberFilterOption = { field: 'age', comparison: 'between', criteria: [1, 5] }
export const numberFilter = (comparison: '>' | '<=', min: number): NumberFilterOption => createFilter.number('age', comparison, min)
// @ts-expect-error 少了範圍
export const betweenOne: NumberFilterOption = { field: 'age', comparison: 'between', criteria: 10 }
// @ts-expect-error 多了範圍
export const atLeastRange: FilterOption = { field: 'age', comparison: '>=', criteria: [1, 5] }
// @ts-expect-error 少了範圍
createFilter.number('age', 'between', 10)
// @ts-expect-error 多了範圍
createFilter.number('age', '>=', [1, 5])

export const disabled: BodyRowDisabledFunction<Row> = (row) => row.id === 1
// @ts-expect-error 執行時沒有第二個參數
export const disabledWithIndex: BodyRowDisabledFunction<Row> = (row, index: number) => row.id === index

// server 模式的 payload 就是 ServerOptions：不會是 null，清除排序時是 undefined
export type ServerPayload = Expect<Same<DataTableEmits['update:serverOptions'], [options: ServerOptions]>>
