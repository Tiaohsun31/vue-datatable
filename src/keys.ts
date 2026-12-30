import type { InjectionKey, Ref } from 'vue'

import type { DataTableDefaults, DataTableProps } from './types/public'

/** 全域預設值，由 app.use(DataTable, { defaults }) 提供 */
export const tableDefaultsKey: InjectionKey<DataTableDefaults | undefined> = Symbol('vdt-defaults')

/** 外層表格的 mode，供 slot 裡的表格沿用（docs/plans/v4-api.md 的 [D9]） */
export const tableModeKey: InjectionKey<Ref<DataTableProps['mode']>> = Symbol('vdt-mode')
