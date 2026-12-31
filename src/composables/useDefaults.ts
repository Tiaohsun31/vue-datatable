import { computed, type ComputedRef, inject, provide, type Ref } from 'vue'

import { defaultLocale, locales } from '../i18n'
import { tableDefaultsKey, tableModeKey } from '../keys'
import type { DataTableDefaults, DataTableLocale, LocaleName } from '../types/public'
import { isValidRowsPerPage } from '../utils/pagination'

type SettingKey = Exclude<keyof DataTableDefaults, 'localeOverrides'>

/**
 * 可由 app.use(DataTable, { defaults }) 設定的 prop 與內建預設值（見 docs/plans/v4-api.md 的 [D1]）。
 * 這些 prop 在 DataTable.vue 的預設值必須是 undefined，才能分辨「沒傳」與「明確傳 false」。
 */
const createBuiltIn = () =>
	({
		theme: undefined,
		mode: undefined,
		alternating: true,
		noHover: false,
		borderRow: true,
		borderCell: false,
		fixedHeader: false,
		showScrollHint: false,
		locale: defaultLocale,
		rowsPerPage: 25,
		rowsItems: [25, 50, 100],
	}) satisfies { [K in SettingKey]: DataTableDefaults[K] }

type BuiltIn = ReturnType<typeof createBuiltIn>

/** 內建值是 undefined 的（theme、mode）解析後仍可能沒有值 */
type Setting<K extends SettingKey> = BuiltIn[K] extends undefined ? DataTableDefaults[K] : NonNullable<DataTableDefaults[K]>

/** 略過值為 undefined 的 key：`{ emptyMessage: 條件 ? '…' : undefined }` 不應該把文字變成空白 */
const omitUndefined = (overrides: Partial<DataTableLocale> | null | undefined): Partial<DataTableLocale> =>
	Object.fromEntries(Object.entries(overrides ?? {}).filter(([, value]) => value !== undefined))

/** `en` 與 `en-US` 是同一個語系的兩個名稱（en-US 是為了與姊妹套件共用同一個語系值） */
const isSameLocale = (a: LocaleName, b: LocaleName): boolean => {
	const normalize = (name: LocaleName) => (name === 'en-US' ? 'en' : name)
	return normalize(a) === normalize(b)
}

/** 優先序：元件的 prop ＞ 全域預設值 ＞ 內建預設值。只有 mode 在全域之前先看外層表格 */
export default function useDefaults(props: DataTableDefaults) {
	// 可能是使用端傳入的 reactive 物件：在 computed 內讀取，變更才會即時反映
	const defaults = inject(tableDefaultsKey, undefined)
	// 每個表格各自一份：rowsItems 會經實例與 slot props 交給使用端，共用的話改一個會影響全部
	const builtIn = createBuiltIn()

	const setting = <K extends SettingKey>(key: K, outer?: Ref<DataTableDefaults[K]>): ComputedRef<Setting<K>> =>
		// 只有 undefined 才往下找。不用 ??：null 不是「沒傳」，沿用 3.2 的行為（布林 prop 傳 null 等於 false）
		computed(() => [props[key], outer?.value, defaults?.[key], builtIn[key]].find((value) => value !== undefined) as Setting<K>)

	// 全域值只在掛載時讀一次；之後改變不影響已掛載的表格
	const defaultRowsPerPage = defaults?.rowsPerPage
	/** 表格自己有沒有傳有效的筆數：隱藏頁尾時只有這樣才分頁（[D4]） */
	const hasOwnRowsPerPage = computed(() => isValidRowsPerPage(props.rowsPerPage))
	/** 沒有給有效的筆數時使用的值；server 模式不看 rowsPerPage prop，也用這個 */
	const fallbackRowsPerPage = isValidRowsPerPage(defaultRowsPerPage) ? Number(defaultRowsPerPage) : builtIn.rowsPerPage
	const rowsPerPage = computed(() => (isValidRowsPerPage(props.rowsPerPage) ? Number(props.rowsPerPage) : fallbackRowsPerPage))

	// slot 裡的表格沿用外層的 mode，否則深色表格展開後裡面會是淺色。
	// 用 provide 而不靠 CSS 繼承：Teleport 到別處的對話框裡，表格的 DOM 不在外層表格底下
	const mode = setting('mode', inject(tableModeKey, undefined))
	provide(tableModeKey, mode)

	const locale = setting('locale')

	const localeMessages = computed(() => {
		// 全域文字只屬於全域的語系：表格改用其他語系時不沿用，否則會混入另一種語言。傳 null 同樣不沿用
		const inheritsOverrides = props.localeOverrides !== null && isSameLocale(locale.value, defaults?.locale ?? defaultLocale)
		return {
			// 以英文墊底：使用端自行加進 locales 的語系可能沒有較新的 key
			...locales[defaultLocale],
			...omitUndefined(locales[locale.value]),
			...omitUndefined(inheritsOverrides ? defaults?.localeOverrides : undefined),
			...omitUndefined(props.localeOverrides),
		} as Required<DataTableLocale> // 內建的英文一定有全部的 key（由測試確認）
	})

	return {
		theme: setting('theme'),
		mode,
		locale,
		alternating: setting('alternating'),
		noHover: setting('noHover'),
		borderRow: setting('borderRow'),
		borderCell: setting('borderCell'),
		fixedHeader: setting('fixedHeader'),
		showScrollHint: setting('showScrollHint'),
		rowsPerPage,
		fallbackRowsPerPage,
		hasOwnRowsPerPage,
		rowsItems: setting('rowsItems'),
		localeMessages,
	}
}
