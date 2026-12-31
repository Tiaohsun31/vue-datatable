import { camelize, getCurrentInstance, nextTick, onMounted, onUpdated, type Ref, type Slots } from 'vue'

import { locales } from '../i18n'
import type { ConfigurationIssue, DataTableProps, Item } from '../types/public'
import { getExplicitKey } from '../utils/itemKey'
import { removedEvents, removedProps, removedSlots } from '../utils/removedApi'
import { type IsBound, isPropPassed } from './useIsBound'
import { isValidTheme } from './useTheme'

export interface UseConfigurationIssuesOptions {
	props: DataTableProps
	slots: Slots
	isBound: IsBound
	/** 套用全域預設值後的值 */
	locale: Ref<string | null | undefined>
	theme: Ref<string | null | undefined>
	/** 有頁尾時會用的每頁筆數，包含全域預設值 */
	defaultRowsPerPage: Ref<number>
	isServerSideMode: Ref<boolean>
	pageItems: Ref<Item[]>
	rowsPerPage: Ref<number>
	/** 搜尋與篩選後的筆數 */
	totalItemsLength: Ref<number>
}

/** 內建的每頁筆數。不超過它或全域預設值時，本來就只有一頁，隱藏頁尾不影響換頁 */
const SINGLE_PAGE_ROWS = 25

/** subject：同一個 code 可能同時有多個問題（例如兩個已移除的 prop），警告時用來分辨 */
type Issue = ConfigurationIssue & { subject?: string }

// 使用端不一定有 Node 的型別，只宣告用到的部分
declare const process: { env: { NODE_ENV?: string } }

/** 不能用 import.meta.env.DEV：建置本套件時就會換成 false。瀏覽器直接載入 dist 時沒有 process */
const isDevelopment = (): boolean => {
	try {
		return process.env.NODE_ENV !== 'production'
	} catch {
		return false
	}
}

/** 訊息最多列出 3 個，避免警告過長 */
const joinList = (values: string[]): string => values.slice(0, 3).join(', ') + (values.length > 3 ? ', …' : '')
const quoteList = (values: string[]): string => joinList(values.map((value) => `"${value}"`))

/**
 * 設定錯誤提示（見 docs/plans/v4-api.md 的 [D22]）。只在確定寫錯時提示：「沒有某個 prop」指完全沒傳，
 * 所以 `:items-selected="canSelect ? selected : null"` 不算。
 * 每次呼叫都重新檢查，不放進 computed：vnode、slots 與 locales 都不是響應式的。
 */
export default function useConfigurationIssues(options: UseConfigurationIssuesOptions) {
	const { props, slots, isBound, locale, theme, defaultRowsPerPage, isServerSideMode, pageItems, rowsPerPage, totalItemsLength } = options
	const instance = getCurrentInstance()!
	const isPassed = (name: keyof DataTableProps) => isPropPassed(instance.vnode.props ?? {}, name)

	const findRemovedApi = (): Issue[] => {
		const names = Object.keys(instance.vnode.props ?? {}).map(camelize)
		// @select-all.once 會變成 onSelectAllOnce
		const events = names.map((name) => name.replace(/(Once|Capture|Passive)+$/, ''))
		const toIssues = (kind: string, removed: Record<string, string>, isUsed: (name: string) => boolean): Issue[] =>
			Object.entries(removed)
				.filter(([name]) => isUsed(name))
				.map(([name, replacement]) => ({
					code: 'api.removed',
					subject: `${kind} ${name}`,
					message: `The "${name}" ${kind} was removed in v4 and has no effect. ${replacement} See docs/api/migration-v4.md in the package.`,
				}))
		return [
			...toIssues('prop', removedProps, (name) => names.includes(name)),
			...toIssues('event', removedEvents, (name) => events.includes(`on${name[0]!.toUpperCase()}${name.slice(1)}`)),
			...toIssues('slot', removedSlots, (name) => !!slots[name]),
		]
	}

	const findHeaderIssues = (): Issue[] => {
		const headers = props.headers ?? []
		const issues: Issue[] = []

		// 空字串是正常寫法（例如放按鈕的欄位）。沒有 text 時以第幾欄說明
		const nameless = headers.flatMap(({ text, value }, index) => (value == null ? [text ? `"${text}"` : `#${index + 1}`] : []))
		if (nameless.length) {
			const message = `Some headers have no "value", so their columns are empty (columns: ${joinList(nameless)}). Set "value" to the field of the rows to show, or to any unique name for a column you fill with a slot.`
			issues.push({ code: 'header.missingValue', message })
		}

		const unpinned = headers.filter((header) => header.fixedPosition && !('fixed' in header)).map(({ value }) => value)
		if (unpinned.length) {
			const message = `"fixedPosition" has no effect without "fixed" (columns: ${quoteList(unpinned)}). Use fixed: 'left' or fixed: 'right' instead.`
			issues.push({ code: 'fixedPosition.withoutFixed', message })
		}
		return issues
	}

	const findRowIssues = (): Issue[] => {
		// 載入中可能是暫時的占位列
		if (props.loading) return []
		const { itemKey, rowExpandable } = props
		const rows = pageItems.value
		const isKeyless = (item: Item) => getExplicitKey(item, itemKey) === undefined
		const issues: Issue[] = []

		const seen = new Set<string>()
		const duplicates = new Set<string>()
		for (const item of rows) {
			if (isKeyless(item)) continue
			const key = String(getExplicitKey(item, itemKey))
			if (seen.has(key)) duplicates.add(key)
			seen.add(key)
		}
		if (duplicates.size) {
			const source = itemKey ? `itemKey "${itemKey}"` : 'the "key" field of the rows'
			const message = `Several rows on this page have the same key (${source}): ${quoteList([...duplicates])}. They are selected and expanded together. Use a field that is unique.`
			issues.push({ code: 'itemKey.duplicate', message })
		}

		if (itemKey) {
			const count = rows.filter(isKeyless).length
			const message = `${count} of ${rows.length} rows on this page have no "${itemKey}" value (itemKey), so they are identified by content or position. Check the field name; nested paths are not supported.`
			if (count) issues.push({ code: 'itemKey.missing', message })
		} else if (isBound('expandedKeys') && slots.expand) {
			// 有 itemKey 而列沒有值的，上面已經提示。本來就不能展開的列不算
			const count = rows.filter((item) => isKeyless(item) && (!rowExpandable || rowExpandable(item))).length
			const message = `${count} of ${rows.length} rows on this page have no key, so they cannot be expanded while "expandedKeys" is bound. Set itemKey to a unique field.`
			if (count) issues.push({ code: 'expandedKeys.withoutItemKey', message })
		}
		return issues
	}

	const findServerModeIssues = (): Issue[] => {
		if (!isServerSideMode.value) return []
		const ignored = [...(props.searchValue ? ['searchValue'] : []), ...(props.filterOptions?.length ? ['filterOptions'] : [])]
		const issues = ignored.map((name): Issue => {
			const message = `"${name}" is ignored in server-side mode (serverOptions). Send it to your API and pass the matching rows as items.`
			return { code: 'serverMode.clientOnlyOption', subject: name, message }
		})
		// 自己做頁尾的可能沒有總筆數，例如後端只提供上一頁與下一頁
		const hasBuiltInFooter = !props.hideFooter && !slots['footer-content'] && !(slots['footer-desktop'] && slots['footer-mobile'])
		if (hasBuiltInFooter && !isPassed('serverItemsLength')) {
			const message =
				'Server-side mode needs "serverItemsLength" (the total row count): without it the footer shows 0 rows and cannot change pages.'
			issues.push({ code: 'serverItemsLength.missing', message })
		}
		return issues
	}

	const findMissingRequirements = (): Issue[] => {
		const issues: Issue[] = []
		const add = (option: string, message: string) => issues.push({ code: 'option.missingRequirement', subject: option, message })

		if (props.clickRowToSelect && !isPassed('itemsSelected')) {
			add('clickRowToSelect', '"clickRowToSelect" has no effect without "itemsSelected". Add v-model:items-selected with an array.')
		}
		if (!slots.expand) {
			const used = {
				clickRowToExpand: props.clickRowToExpand,
				expandedKeys: props.expandedKeys != null,
				rowExpandable: props.rowExpandable != null,
			}
			for (const [option, isUsed] of Object.entries(used)) {
				if (isUsed) add(option, `"${option}" has no effect without the "expand" slot.`)
			}
		}
		// 呼叫過 updateRowsPerPage 的已經有分頁。資料少時才隱藏頁尾（:hide-footer="rows.length <= 25"）是正常寫法
		const showsAllRows = !isServerSideMode.value && props.hideFooter && rowsPerPage.value === Infinity
		const hasSeveralPages = totalItemsLength.value > Math.max(SINGLE_PAGE_ROWS, defaultRowsPerPage.value)
		if (showsAllRows && hasSeveralPages && isBound('currentPage') && !isPassed('rowsPerPage')) {
			const message =
				'"currentPage" is bound, but "hideFooter" shows every row on one page. To page with your own controls, pass "rowsPerPage" to this table.'
			add('currentPage', message)
		}
		return issues
	}

	const findUnknownNames = (): Issue[] => {
		const issues: Issue[] = []
		// 使用端可以自行加進 locales，所以看目前的內容
		if (locale.value && !Object.hasOwn(locales, locale.value)) {
			const message = `Locale "${locale.value}" is not available, so the built-in texts are in English. Available: ${Object.keys(locales).join(', ')}. For another language, remove "locale" and pass "localeOverrides", or add it to "locales".`
			issues.push({ code: 'locale.unavailable', message })
		}
		if (theme.value && !isValidTheme(theme.value)) {
			const message = `Theme "${theme.value}" is neither a built-in color name nor a CSS color this browser supports, so parts in the primary color lose it (the default color is not used).`
			issues.push({ code: 'theme.invalid', message })
		}
		return issues
	}

	const findIssues = (): Issue[] => [
		...findRemovedApi(),
		...findHeaderIssues(),
		...findRowIssues(),
		...findServerModeIssues(),
		...findMissingRequirements(),
		...findUnknownNames(),
	]

	const getConfigurationIssues = (): ConfigurationIssue[] => findIssues().map(({ code, message }) => ({ code, message }))

	// 正式環境不自動檢查，只有使用端呼叫時才檢查
	if (isDevelopment()) {
		const warned = new Set<string>()
		const warn = () => {
			for (const { code, subject, message } of findIssues()) {
				const id = `${code} ${subject}`
				if (warned.has(id)) continue
				warned.add(id)
				console.warn(`[vue-datatable] ${code}: ${message}`)
			}
		}
		// 等父層的 onMounted 執行完：可能在那裡呼叫 updateRowsPerPage。這兩個 hook 在 SSR 不執行
		const schedule = () => void nextTick(warn)
		onMounted(schedule)
		onUpdated(schedule)
	}

	return { getConfigurationIssues }
}
