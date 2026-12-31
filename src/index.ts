import './styles/theme.css'
import type { App, Component, ComponentOptions, ComponentPublicInstance } from 'vue'

import DataTableComponent from './core/DataTable.vue'
import { tableDefaultsKey } from './keys'
import type { DataTableInstance, DataTablePluginOptions, DataTableProps } from './types/public'
export { createFilter } from './utils/filter'
export { locales } from './i18n'

/** Registers `<DataTable>` globally and sets app-wide defaults. Same as `app.use(DataTable, options)`. */
export const install = (app: App, options?: DataTablePluginOptions) => {
	// 以 provide 傳遞，各頁自行 import 元件（沒有用全域註冊）時也有效
	app.provide(tableDefaultsKey, options?.defaults)
	// 泛型元件的型別是函式簽章，與 app.component 的 Component 參數不相容；執行時就是元件本身
	app.component('DataTable', DataTableComponent as unknown as Component)
}

// 以下說明只給維護者看，不用 JSDoc，避免出現在使用端的型別檔
/*
 * 對外元件型別 = 泛型簽章 + 兩個相容層（3.2.0 改為泛型元件時加入，避免型別層面的破壞性變更）：
 * - `ComponentOptions`：讓既有的 `app.component('DataTable', DataTable)` 通過型別檢查。
 * - 抽象建構子：讓既有的 `InstanceType<typeof DataTable>` 仍取得實例型別。用 `abstract new`
 *   而非 `new`，是因為 vue-tsc 看到一般建構子會改走 DefineComponent 路徑，模板就推導不出列型別 T。
 */
type DataTableComponentType = typeof DataTableComponent &
	ComponentOptions &
	(abstract new () => ComponentPublicInstance<DataTableProps> & DataTableInstance) & { install: typeof install }

// 保留泛型簽章（<DataTable :items="users"> 推導列型別），並掛上 install
/** Table component. Use it directly, or register it with `app.use(DataTable, { defaults })`. Import `@tiaohsun/vue-datatable/style.css` once. */
const DataTable = Object.assign(DataTableComponent, { install }) as DataTableComponentType
export default DataTable

// 導出類型
export type {
	// 核心類型
	DataTableProps,
	DataTableInstance,
	ConfigurationIssue,
	ConfigurationIssueCode,
	DataTableDefaults,
	DataTablePluginOptions,

	// 主題相關
	TailwindColor,

	// i18n
	DataTableLocale,
	LocaleName,

	// 資料相關類型
	Item,
	Header,
	ServerOptions,

	// 功能相關類型
	SortType,
	FilterOption,

	// 功能性類型
	HeaderItemClassNameFunction,
	BodyRowClassNameFunction,
	BodyItemClassNameFunction,
	BodyRowDisabledFunction,

	// 分頁資訊（pagination slot / 事件處理用）
	PaginationInfo,

	// 過濾器相關類型
	NumberFilterOption,
	StringFilterOption,
	ArrayFilterOption,
	CustomFilterOption,

	// 事件相關類型
	ClickRowArgument,
} from './types/public'

// 插槽型別（供外部標註）
export type { DataTableSlots, DataTableSlotFunctions, FooterSlotProps } from './types/slot'

// 事件型別
export type { DataTableEmits } from './types/events'
