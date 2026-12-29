import { ref, type Ref, computed, type ComputedRef, onMounted, watch } from 'vue'

import type { DataTableEmitFn } from '../types/internal'
import type { ServerOptions } from '../types/public'
import { createSentValue } from '../utils/sentValue'
import type { IsBound } from './useIsBound'

export interface UsePaginationOptions {
	currentPage: Ref<number>
	isBound: IsBound
	isServerSideMode: ComputedRef<boolean>
	loading: Ref<boolean>
	totalItemsLength: Ref<number>
	rowsPerPage: Ref<number>
	serverOptions: Ref<ServerOptions | null>
	updateServerOptionsPage: (page: number) => void
	/** 每次改變（使用端改筆數、搜尋或篩選）就回到第 1 頁，只比較是否為同一個物件 */
	resetKey: Ref<unknown>
	/** client 模式換頁時呼叫：使用者（或實例方法）要求換頁，或使用端改了綁定的頁碼。回到第 1 頁與修正頁碼不算 */
	onPageChange: () => void
	emits: DataTableEmitFn
}

/** 頁碼常來自網址：小於 1、NaN 或不是整數時當成第 1 頁 */
const toValidPage = (page: number): number => (Number.isInteger(page) && page >= 1 ? page : 1)

export default function usePagination(options: UsePaginationOptions) {
	const {
		currentPage,
		isBound,
		isServerSideMode,
		loading,
		totalItemsLength,
		rowsPerPage,
		serverOptions,
		updateServerOptionsPage,
		resetKey,
		onPageChange,
		emits,
	} = options

	// 使用端給的（綁定時）或目前的頁碼，可能無效或超出範圍；畫面一律用修正後的 currentPaginationNumber
	const page = ref(serverOptions.value ? serverOptions.value.page : Number(currentPage.value))
	const sentPage = createSentValue<number>()

	const maxPaginationNumber = computed((): number => Math.ceil(totalItemsLength.value / rowsPerPage.value))
	// 每頁筆數是 Infinity（顯示全部列）時，maxPaginationNumber 是 0，但仍有一頁
	const pageCount = computed((): number => (totalItemsLength.value > 0 ? Math.max(1, maxPaginationNumber.value) : 0))

	const validPage = computed((): number => {
		// server 模式的頁碼由使用端決定
		if (isServerSideMode.value) return page.value
		const requested = toValidPage(page.value)
		// 沒有資料時保留頁碼：使用端重新整理時常先清空 items 再載入
		return pageCount.value > 0 ? Math.min(requested, pageCount.value) : requested
	})

	const isLastPage = computed((): boolean => maxPaginationNumber.value === 0 || validPage.value === maxPaginationNumber.value)
	const isFirstPage = computed((): boolean => validPage.value === 1)

	// 綁定時跟著 prop。用 sync：同一次更新的其他 watch 執行前就要是新值
	watch(
		currentPage,
		(value) => {
			if (isServerSideMode.value || !isBound('currentPage')) return
			sentPage.clear()
			page.value = Number(value)
			onPageChange()
		},
		{ flush: 'sync' },
	)

	/** client 模式換頁；綁定時只送出事件，等使用端更新。回傳是否有改變 */
	const requestPage = (value: number): boolean => {
		// 不檢查上限：使用端可能剛換過 items、還沒更新到這裡，由下面的 correctPage 處理
		const next = toValidPage(Number(value))
		if (!sentPage.isChange(next, page.value)) return false
		if (isBound('currentPage')) sentPage.record(next)
		else page.value = next
		emits('update:currentPage', next)
		return true
	}

	const requestUserPage = (value: number) => {
		if (requestPage(value)) onPageChange()
	}

	// 頁碼無效或超出範圍（資料或搜尋結果變少）時修正並通知。綁定時使用端可以不接受，之後頁數變多就回到它的頁碼
	const correctPage = () => {
		if (isServerSideMode.value || pageCount.value === 0 || page.value === validPage.value) return
		const corrected = validPage.value
		if (!isBound('currentPage')) page.value = corrected
		emits('update:currentPage', corrected)
	}
	// 掛載時就需要修正的，掛載後才通知：SSR 不會送出，hydration 前後的畫面也一致
	onMounted(correctPage)

	/**
	 * 每頁筆數改變、還沒存回時的處理。筆數有綁定而頁碼沒有時只送出事件，等筆數真的改變才套用（applyFirstPage），
	 * 使用端擋下筆數時畫面才會維持原狀
	 */
	const requestFirstPage = ({ deferred }: { deferred: boolean }) => {
		if (!deferred || isBound('currentPage')) requestPage(1)
		else if (page.value !== 1) emits('update:currentPage', 1)
	}
	const applyFirstPage = () => {
		if (!isBound('currentPage')) page.value = 1
	}

	// 放在同一個 watch：搜尋結果變少時，回到第 1 頁與修正頁碼只送出一次事件
	watch([page, pageCount, resetKey, currentPage], ([, , key, pageProp], [, , oldKey, oldPageProp]) => {
		if (isServerSideMode.value) return
		// 同一次更新也給了頁碼時（例如依網址還原），以使用端的為準
		const isPageGiven = pageProp !== oldPageProp && isBound('currentPage')
		if (key !== oldKey && !isPageGiven) requestPage(1)
		else correctPage()
	})

	const nextPage = () => {
		if (totalItemsLength.value === 0) return
		if (isLastPage.value) return
		updatePage(validPage.value + 1)
	}

	const prevPage = () => {
		if (totalItemsLength.value === 0) return
		if (isFirstPage.value) return
		updatePage(validPage.value - 1)
	}

	/** loading 只擋使用者換頁；使用端改 prop、搜尋或改筆數不經過這裡 */
	const updatePage = (value: number) => {
		if (loading.value) return
		if (isServerSideMode.value) updateServerOptionsPage(value)
		else requestUserPage(value)
	}

	/** server 模式：同步畫面上的頁碼，不送出事件 */
	const updateCurrentPaginationNumber = (value: number) => {
		page.value = value
	}

	// 會經實例交給使用端，直接指定也有效。綁定時等同呼叫 updatePage（[D18]）；沒有綁定時不受 loading 限制，與 3.x 相同
	const currentPaginationNumber = computed({
		get: () => validPage.value,
		set: (value) => {
			if (isServerSideMode.value) updateCurrentPaginationNumber(value)
			else if (isBound('currentPage')) updatePage(value)
			else requestUserPage(value)
		},
	})

	return {
		currentPaginationNumber,
		maxPaginationNumber,
		isLastPage,
		isFirstPage,
		nextPage,
		prevPage,
		updatePage,
		updateCurrentPaginationNumber,
		requestFirstPage,
		applyFirstPage,
	}
}
