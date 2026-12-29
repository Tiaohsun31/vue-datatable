// 使用端型別測試：安裝方式與公開型別。不執行，只由 pnpm type-check 檢查
import { createApp } from 'vue'

import DataTable, { install, type DataTableDefaults, type DataTableInstance } from '../../src/index'

const app = createApp({})
app.component('DataTable', DataTable)
app.use(DataTable)
app.use(DataTable, { defaults: { locale: 'zh-TW', rowsPerPage: 10 } })
install(app, { defaults: { theme: 'indigo' } })

// @ts-expect-error 不能設定成全域預設值的 prop
export const notAllowed: DataTableDefaults = { items: [] }
// @ts-expect-error 型別不符
export const wrongType: DataTableDefaults = { rowsPerPage: '10' }

export const goToFirstPage = (table: DataTableInstance) => table.updatePage(1)
