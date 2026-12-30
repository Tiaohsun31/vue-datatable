// src/composables/useExpandableRow.ts
import { computed, ref, toRaw, watch, type ComputedRef, type Ref } from 'vue'

import type { DataTableEmitFn } from '../types/internal'
import type { Item } from '../types/public'
import { getExplicitKey } from '../utils/itemKey'
import type { IsBound } from './useIsBound'

type ExpandedKey = string | number

export interface UseExpandableRowOptions {
	expandedKeys: Ref<ExpandedKey[] | undefined>
	/** 傳 ref：父層替換函式時需即時生效 */
	rowExpandable: Ref<((item: Item) => boolean) | undefined>
	hasExpandSlot: ComputedRef<boolean>
	isBound: IsBound
	isServerSideMode: ComputedRef<boolean>
	items: Ref<Item[]>
	loading: Ref<boolean>
	/** 當頁的列；列與順序都沒變時是同一個陣列 */
	pageRows: ComputedRef<Item[] | null>
	prevPageEndIndex: ComputedRef<number>
	itemKey: Ref<string | undefined>
	emits: DataTableEmitFn
}

/** 展開中的列（見 docs/plans/v4-api.md 的 [D13]、[D25]） */
export default function useExpandableRow(options: UseExpandableRowOptions) {
	const { expandedKeys, rowExpandable, hasExpandSlot, isBound, isServerSideMode, items, loading, pageRows, prevPageEndIndex, itemKey, emits } =
		options

	const isControlled = () => isBound('expandedKeys')
	const getKey = (item: Item) => getExplicitKey(item, itemKey.value)

	// 複製：使用端可能就地增減自己的陣列，展開取內容才追蹤得到
	const copyProp = () => [...(expandedKeys.value ?? [])]
	const currentKeys = ref<ExpandedKey[]>(copyProp())
	// 綁定時跟著 prop，沒有綁定時只當初始值
	watch(copyProp, (keys) => {
		if (isControlled()) currentKeys.value = keys
	})
	// 轉成文字比對：從網址還原的 key 是文字
	const expandedKeySet = computed(() => new Set(currentKeys.value.map(String)))
	// 沒有 key 的列記錄位置。與 key 分開：位置 1 不能和 id 是 1 的列混在一起
	const expandedPositions = ref(new Set<number>())
	// client 模式是跨頁位置；server 模式是頁內位置，因為新資料到達時頁碼還沒更新，loading 結束才同步
	const getPosition = (indexInPage: number) => (isServerSideMode.value ? 0 : prevPageEndIndex.value) + indexInPage

	const isRowExpandable = (item: Item): boolean => {
		if (!hasExpandSlot.value || (isControlled() && getKey(item) === undefined)) return false
		return rowExpandable.value ? !!rowExpandable.value(item) : true
	}

	const isRowExpanded = (item: Item, indexInPage: number): boolean => {
		const key = getKey(item)
		const isExpanded = key === undefined ? expandedPositions.value.has(getPosition(indexInPage)) : expandedKeySet.value.has(String(key))
		return isExpanded && isRowExpandable(item)
	}

	/** 使用者展開或收合。expand-button slot 可能不帶參數，或傳入其他值，這時由 window.event 得知目前的事件 */
	const toggleRowExpanded = (item: Item, indexInPage: number, source?: unknown) => {
		if (!isRowExpandable(item)) return
		// 不讓同一次點擊冒泡到展開鈕欄與列，否則會再切換一次，也會觸發 clickRow
		const event = source instanceof Event ? source : window.event
		event?.stopPropagation()

		const key = getKey(item)
		const isExpanded = isRowExpanded(item, indexInPage)
		if (key === undefined) {
			const position = getPosition(indexInPage)
			if (isExpanded) expandedPositions.value.delete(position)
			else expandedPositions.value.add(position)
		} else {
			const others = currentKeys.value.filter((current) => String(current) !== String(key))
			const next = isExpanded ? others : [...currentKeys.value, key as ExpandedKey]
			if (!isControlled()) currentKeys.value = next
			emits('update:expandedKeys', [...next])
		}
		if (!isExpanded) emits('expandRow', prevPageEndIndex.value + indexInPage, item)
	}

	// 顯示過資料之後才自動收合，否則預設展開的列在第一批資料到達時就消失。
	// 畫面更新後才記錄：第一批資料到達的同一次更新可能會修正頁碼
	let hasLoaded = false
	watch(
		() => items.value.length > 0 && !(isServerSideMode.value && loading.value),
		(isLoaded) => {
			if (isLoaded) hasLoaded = true
		},
		{ immediate: true, flush: 'post' },
	)

	// 自動收合的次數，展開列據此移除內容
	const collapseCount = ref(0)
	/** 換頁、排序、搜尋、篩選或重新載入時的自動收合；綁定時由使用端決定 */
	const collapseAllRows = () => {
		if (!hasLoaded || isControlled()) return
		collapseCount.value += 1
		expandedPositions.value.clear()
		if (!currentKeys.value.length) return
		currentKeys.value = []
		emits('update:expandedKeys', [])
	}

	// server 模式重新載入。資料常比 loading 先到，換了列就要收合，否則沒有 key 的列會沿用別列的內容。
	// 已經因此收合過的，loading 結束時不再收合：使用者可能已在新的列上展開
	let hasReplacedRows = false
	watch([loading, pageRows], ([isLoading, rows], [wasLoading, oldRows]) => {
		if (!isServerSideMode.value) return
		if (isLoading && !wasLoading) hasReplacedRows = false
		const isFinished = wasLoading && !isLoading
		const isReplaced = (wasLoading || isLoading) && rows !== oldRows
		if (isReplaced) hasReplacedRows = true
		if (isReplaced || (isFinished && !hasReplacedRows)) collapseAllRows()
	})

	/** 沒有 key 的列以物件分辨：同一個位置換成另一列時，不能沿用收合時保留的內容 */
	const getRowIdentity = (item: Item): Item | undefined => (getKey(item) === undefined ? toRaw(item) : undefined)

	return {
		isRowExpandable,
		isRowExpanded,
		toggleRowExpanded,
		collapseAllRows,
		collapseCount,
		getRowIdentity,
	}
}
