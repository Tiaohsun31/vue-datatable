// 使用端型別測試：安裝方式與公開型別。不執行，只由 pnpm type-check 檢查
import { createApp } from 'vue'

import DataTable, {
	install,
	locales,
	type DataTableDefaults,
	type DataTableInstance,
	type DataTableLocale,
	type Header,
	type LocaleName,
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

export const goToFirstPage = (table: DataTableInstance) => table.updatePage(1)
