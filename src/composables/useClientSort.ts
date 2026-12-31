import { ref, type Ref, computed, watch } from 'vue'

import type { DataTableEmitFn } from '../types/events'
import type { ClientSortOptions, SortedColumn } from '../types/internal'
import type { SortType } from '../types/public'
import { createSentValue } from '../utils/sentValue'
import type { IsBound } from './useIsBound'

export interface UseClientSortOptions {
	isBound: IsBound
	isServerSideMode: Ref<boolean>
	/** server 模式畫面上的排序 */
	serverSort: Ref<SortedColumn[]>
	sortBy: Ref<string | string[]>
	sortType: Ref<SortType | SortType[]>
	multiSort: Ref<boolean>
	/** 使用者改變排序後呼叫。deferred：有綁定，要等使用端存回才真的改變 */
	onSortRequest: (options: { deferred: boolean }) => void
	/** 使用端存回了剛送出的排序，畫面因此改變 */
	onSortStored: () => void
	emits: DataTableEmitFn
}

type SortBy = string | string[]
type SortTypes = SortType | SortType[]
interface Sort {
	by: SortBy
	type: SortTypes
}

/** 以內容比較：模板寫 :sort-by="['a']" 時，每次重繪都會傳入新陣列 */
const toKey = (value: unknown): string => JSON.stringify(value) ?? ''
const isSame = (a: unknown, b: unknown): boolean => toKey(a) === toKey(b)

/** 陣列一律複製：不改動使用端的陣列，使用端改動事件送出的陣列也不影響表格 */
const copy = <V extends SortBy | SortTypes>(value: V): V => (Array.isArray(value) ? ([...value] as V) : value)

const toDirection = (type: unknown): SortType => (type === 'desc' ? 'desc' : 'asc')

/** 整理成目前模式的格式：多欄一律是陣列，單一方向套用到每一欄，缺少的當成升冪；單欄一律是字串 */
const normalize = ({ by, type }: Sort, isMultiSort: boolean): Sort => {
	if (!isMultiSort) return { by: typeof by === 'string' ? by : '', type: toDirection(type) }
	const columns = [by]
		.flat()
		.map((column, index) => ({ column, type: toDirection(Array.isArray(type) ? type[index] : type) }))
		.filter(({ column }) => column)
	return { by: columns.map(({ column }) => column), type: columns.map((item) => item.type) }
}

/** client 模式的排序狀態（見 docs/plans/v4-api.md 的 [D2]、[D5]） */
export default function useClientSort(options: UseClientSortOptions) {
	const { isBound, isServerSideMode, serverSort, sortBy, sortType, multiSort, onSortRequest, onSortStored, emits } = options

	const currentBy = ref<SortBy>(copy(sortBy.value))
	// undefined：跟著 sortType prop，只在使用端改了 sortBy、還沒更新完的期間
	const currentType = ref<SortTypes | undefined>(copy(sortType.value))
	const sort = computed(() => normalize({ by: currentBy.value, type: currentType.value ?? sortType.value }, multiSort.value))

	const sentBy = createSentValue<SortBy>(isSame)
	const sentType = createSentValue<SortTypes>(isSame)
	// 只綁 sortBy 時，等使用端存回欄位才套用的方向；擋下時方向才會維持原狀
	let pendingType: SortTypes = 'asc'

	const clientSortOptions = computed((): ClientSortOptions | null => {
		const { by, type } = sort.value
		if (by.length === 0) return null
		return { sortBy: by, sortDesc: Array.isArray(type) ? type.map((item) => item === 'desc') : type === 'desc' }
	})

	// 使用端改變排序的次數（存回剛送出的不算），用來回到第 1 頁
	const sortHostChangeCount = ref(0)
	// 剛送出的排序已經處理過回到第 1 頁；換頁後就不算數，之後存回視為使用端自己改的
	let isFirstPageRequested = false
	const forgetSortRequest = () => {
		isFirstPageRequested = false
	}
	/** 套用使用端給的值。只有實際的排序改變才算，例如沒有排序時只改方向不算 */
	const applyHostSort = (isStored: boolean, apply: () => void) => {
		const previous = clientSortOptions.value
		apply()
		if (isSame(clientSortOptions.value, previous)) return
		if (isStored && isFirstPageRequested) onSortStored()
		else sortHostChangeCount.value += 1
	}

	// 綁定時跟著 prop。用 sync：同一次更新的其他 watch 執行前就要是新值
	const typeBeforeReset = ref<SortTypes>()
	watch(
		() => toKey(sortBy.value),
		() => {
			if (isServerSideMode.value || !isBound('sortBy')) return
			const isStored = sentBy.take(sortBy.value)
			applyHostSort(isStored, () => {
				if (!isBound('sortType')) {
					if (isStored) {
						currentType.value = pendingType
					} else {
						// 要最先設定：watch 依觸發順序執行，方向的事件才會排在頁碼之前
						typeBeforeReset.value ??= sort.value.type
						// 使用端改了欄位：回到 sortType prop 的方向，不沿用使用者之前點的，結果才固定
						currentType.value = undefined
					}
				}
				currentBy.value = copy(sortBy.value)
			})
		},
		{ flush: 'sync' },
	)
	watch(
		() => toKey(sortType.value),
		() => {
			if (isServerSideMode.value || !isBound('sortType')) return
			applyHostSort(sentType.take(sortType.value), () => {
				currentType.value = copy(sortType.value)
			})
		},
		{ flush: 'sync' },
	)
	// 所有 prop 都更新後才固定方向：同一次更新可能也改了 sortType
	watch(typeBeforeReset, (previousType) => {
		if (previousType === undefined) return
		typeBeforeReset.value = undefined
		currentType.value ??= copy(sortType.value)
		if (!isSame(sort.value.type, previousType)) emits('update:sortType', copy(sort.value.type))
	})

	// 執行中切換成 client 模式：改用綁定的排序，沒有綁定的沿用切換前畫面上的
	watch(
		[isServerSideMode, serverSort] as const,
		([isServer], [wasServer, displayed]) => {
			if (isServer || !wasServer) return
			currentBy.value = multiSort.value ? displayed.map(({ column }) => column) : (displayed[0]?.column ?? '')
			currentType.value = multiSort.value ? displayed.map(({ type }) => type) : (displayed[0]?.type ?? copy(sortType.value))
			const isByReplaced =
				isBound('sortBy') && !isSame(currentBy.value, normalize({ by: sortBy.value, type: sortType.value }, multiSort.value).by)
			if (isBound('sortType') || isByReplaced) currentType.value = copy(sortType.value)
			if (isByReplaced) currentBy.value = copy(sortBy.value)
			sentBy.clear()
			sentType.clear()
		},
		{ flush: 'sync' },
	)

	const getNextSort = (column: string, type: SortType | null): Sort => {
		const current = sort.value
		// 清除單欄排序時方向不變
		if (!Array.isArray(current.by) || !Array.isArray(current.type)) return { by: type ? column : '', type: type ?? current.type }

		const others = current.by.map((by, index) => ({ by, type: current.type[index] as SortType }))
		const index = current.by.indexOf(column)
		if (type === null) others.splice(index, 1)
		else if (index === -1) others.push({ by: column, type })
		else others[index] = { by: column, type }
		return { by: others.map((item) => item.by), type: others.map((item) => item.type) }
	}

	/** 使用者點表頭；type 是 null 表示清除這一欄。綁定的只送出事件，等使用端更新 */
	const updateClientSort = (column: string, type: SortType | null) => {
		const previous = sort.value
		const next = getNextSort(column, type)
		const isByBound = isBound('sortBy')
		const isWaitingForBy = isByBound && !isSame(next.by, sort.value.by)
		const isByChanged = sentBy.isChange(next.by, sort.value.by)
		const isTypeChanged = sentType.isChange(next.type, sort.value.type)

		if (isBound('sortType')) {
			if (isTypeChanged) sentType.record(next.type)
		} else if (isWaitingForBy) {
			pendingType = next.type
		} else {
			currentType.value = next.type
		}
		if (!isByBound) currentBy.value = next.by
		else if (isByChanged) sentBy.record(next.by)

		const deferred = isSame(sort.value, previous)

		if (isByChanged) emits('update:sortBy', copy(next.by))
		if (isTypeChanged) emits('update:sortType', copy(next.type))
		isFirstPageRequested = true
		onSortRequest({ deferred })
	}

	return { clientSortOptions, updateClientSort, sortHostChangeCount, forgetSortRequest }
}
