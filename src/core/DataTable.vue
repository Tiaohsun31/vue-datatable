<template>
	<div ref="tableWrapper" class="vdt-table-wrapper" :class="[wrapperClassName]" :style="themeStyle" v-bind="themeAttrs">
		<!-- Horizontal Scroll Hint -->
		<div v-if="isScrollHintVisible" :id="scrollHintId" class="vdt-scroll-hint">
			<slot name="scroll-hint" v-bind="{ hasHorizontalOverflow }">
				{{ messages.horizontalScrollHint }}
			</slot>
		</div>

		<!-- Main Table Container -->
		<div
			ref="tableContainer"
			class="vdt-table-container"
			:class="[
				{
					'vdt-table-container--shadow show-shadow': showLeftShadow,
					'vdt-table-container--shadow-left': showLeftShadow,
					'vdt-table-container--shadow-right': showRightShadow,
					'vdt-table-container--loading': loading,
				},
				containerClassName,
			]"
			v-bind="scrollRegionAttrs">
			<table ref="tableElement" :id="tableNodeId" class="vdt-table" :class="[tableClassName]" :style="tableMinWidthStyle">
				<colgroup>
					<col v-for="(header, index) in headersForRender" :key="index" :style="getColStyle(header)" />
				</colgroup>
				<!-- Custom Headers Slot -->
				<slot v-if="ifHasHeadersSlot" name="customize-headers"></slot>

				<!-- Default Headers -->
				<TableHeader
					v-else
					v-bind="{
						headers: headersForRender,
						hideHeader,
						fixedHeader: settings.fixedHeader.value,
						headerClassName,
						borderCell: settings.borderCell.value,
						lastLeftFixedColumn,
						firstRightFixedColumn,
						headerItemClassName,
						areAllVisibleRowsDisabled,
						multipleSelectStatus,
						selectAllLabel: messages.selectAllLabel,
						multiSort,
					}"
					:is-multi-sorting="isMultiSorting"
					:get-multi-sort-number="getMultiSortNumber"
					:get-column-style="getColumnStyle"
					@header-click="handleHeaderClick"
					@toggle-select-all="toggleSelectAll">
					<template v-for="(_, name) in $slots" #[name]="slotData">
						<slot :name="name as any" v-bind="slotData"></slot>
					</template>
				</TableHeader>

				<!-- Table Body -->
				<!-- items：文件寫的用法；數字鍵：3.2.0 前 v-bind 陣列的既有行為，保留相容 -->
				<slot v-if="ifHasBodySlot" name="body" v-bind="{ ...slotPageItems, items: slotPageItems }"></slot>

				<tbody v-else-if="headerColumns.length" class="vdt-tbody" :class="[bodyClassName]">
					<!-- Body Prepend Slot -->
					<slot
						name="body-prepend"
						v-bind="{
							items: slotPageItems,
							pagination: { isFirstPage, isLastPage, currentPaginationNumber, maxPaginationNumber, nextPage, prevPage, updatePage },
							headers: headersForRender,
						}"></slot>
					<!-- Table Rows -->
					<template v-for="(item, index) in slotPageItems" :key="getRowRenderKey(item, index, itemKey)">
						<TableBodyRow
							:item="item"
							:index="index"
							:columns="headerColumns"
							:alternating="settings.alternating.value"
							:no-hover="settings.noHover.value"
							:border-cell="settings.borderCell.value"
							:border-row="settings.borderRow.value"
							:body-row-className="bodyRowClassName"
							:body-item-class-name="bodyItemClassName"
							:is-expanded="isRowExpanded(item, index)"
							:is-disabled="isItemDisabled(item)"
							:expand-column="expandColumn"
							:expand-label="messages.expandRowLabel"
							:select-label="messages.selectRowLabel"
							:get-column-style="getColumnStyle"
							:get-fixed-column-classes="getFixedColumnClasses"
							@click="handleRowClick($event, item, index)"
							@dblclick="handleRowDoubleClick($event, item, index)"
							@contextmenu="handleRowContextMenu($event, item, index)"
							@toggle-expand="toggleRowExpanded(item, index, $event)"
							@toggle-select="handleCheckboxToggle(item)">
							<template v-for="(_, name) in $slots" #[name]="slotData">
								<slot :name="name as any" v-bind="slotData"></slot>
							</template>
						</TableBodyRow>

						<!-- Expandable Row -->
						<TableExpandRow
							v-if="shouldEnableTransition || isRowExpanded(item, index)"
							:item="item"
							:index="index"
							:columns-count="headersForRender.length"
							:alternating="settings.alternating.value"
							:loading="item.expandLoading"
							:is-expanded="isRowExpanded(item, index)"
							:body-expand-row-className="bodyExpandRowClassName">
							<slot name="expand" v-bind="item" />
						</TableExpandRow>
					</template>
					<!-- Body Append Slot -->
					<slot
						name="body-append"
						v-bind="{
							items: slotPageItems,
							pagination: { isFirstPage, isLastPage, currentPaginationNumber, maxPaginationNumber, nextPage, prevPage, updatePage },
							headers: headersForRender,
						}">
					</slot>
				</tbody>
			</table>

			<!-- Loading Overlay -->
			<div v-if="loading" class="vdt-loading-overlay" :style="overlayStyle">
				<div class="vdt-loading-overlay__viewport">
					<div class="vdt-loading-overlay__inner">
						<slot name="loading">
							<Loading />
						</slot>
					</div>
				</div>
			</div>

			<!-- Empty Message -->
			<div v-if="!pageItems.length && !loading" class="vdt-empty">
				<slot name="empty-message">
					{{ messages.emptyMessage }}
				</slot>
			</div>
		</div>

		<!-- Table Footer -->
		<div v-if="!hideFooter" class="vdt-footer-section">
			<!-- 完全自定義  -->
			<slot v-if="$slots['footer-content']" name="footer-content" v-bind="footerSlotProps" />

			<!-- 預設的 TableFooter，但支援部分自定義 -->
			<TableFooter
				v-else
				v-bind="tableFooterProps"
				@update:rows-per-page="updateRowsPerPage"
				@next-page="nextPage"
				@prev-page="prevPage"
				@update-page="updatePage">
				<!-- 傳遞所有 footer 相關的插槽 -->
				<template v-for="name in footerSlotNames" #[name]="slotData">
					<slot :name="name as any" v-bind="slotData" />
				</template>
			</TableFooter>
		</div>
	</div>
</template>

<script setup lang="ts" generic="T extends Item = Item">
import { useSlots, useId, computed, onBeforeUpdate, toRef, toRefs, ref, watch, provide, type Ref } from 'vue'

import Loading from '../components/loadings/Loading.vue'
import TableBodyRow from '../components/table/TableBodyRow.vue'
import TableExpandRow from '../components/table/TableExpandRow.vue'
import TableFooter from '../components/table/TableFooter.vue'
import TableHeader from '../components/table/TableHeader.vue'
import useClickRow from '../composables/useClickRow'
import useDefaults from '../composables/useDefaults'
import useExpandableRow from '../composables/useExpandableRow'
import useFixedColumn from '../composables/useFixedColumn'
import useHeaders from '../composables/useHeaders'
import useHorizontalScroll from '../composables/useHorizontalScroll'
import useIsBound from '../composables/useIsBound'
import useLoadingOverlay from '../composables/useLoadingOverlay'
import usePageItems from '../composables/usePageItems'
import usePagination from '../composables/usePagination'
import useRows from '../composables/useRows'
import useServerOptions from '../composables/useServerOptions'
import { useTheme } from '../composables/useTheme'
import useTotalItems from '../composables/useTotalItems'
import { dataTableKey } from '../keys'
import type { HeaderForRender, DataTableEmits, DataTableEmitFn } from '../types/internal'
import type { Header, Item, DataTableProps, DataTableLocale, BodyRowDisabledFunction, FilterOption } from '../types/public'
import type { DataTableSlotFunctions } from '../types/slot'
import { isSameFilterOptions, snapshotFilterOptions } from '../utils/filter'
import { getRowRenderKey } from '../utils/itemKey'

const props = withDefaults(defineProps<DataTableProps<T>>(), {
	// 可由全域預設值設定的 prop：內建預設值在 useDefaults，這裡必須是 undefined（布林不寫會變成 false）
	alternating: undefined,
	noHover: undefined,
	borderRow: undefined,
	borderCell: undefined,
	fixedHeader: undefined,
	showScrollHint: undefined,

	buttonsPagination: true,
	checkboxColumnWidth: null,
	currentPage: 1,
	expandColumnWidth: 36,
	filterOptions: null,
	fixedExpand: false,
	fixedCheckbox: false,
	fixedIndex: false,

	hideFooter: false,
	hideRowsPerPage: false,
	hideHeader: false,
	indexColumnWidth: 60,
	itemsSelected: null,
	loading: false,
	searchField: '',
	searchValue: '',
	serverOptions: null,
	serverItemsLength: 0,
	showIndex: false,
	sortBy: '',
	sortType: 'asc',
	multiSort: false,

	wrapperClassName: '',
	containerClassName: '',
	tableClassName: '',
	headerClassName: '',
	headerItemClassName: '',
	bodyClassName: '',
	bodyRowClassName: '',
	bodyExpandRowClassName: '',
	bodyItemClassName: '',
	footerClassName: '',
	mobileFooterClasses: '',
	desktopFooterClasses: '',

	disabledRows: () => false,
	mustSort: true,
	clickEventType: 'single',
	clickRowToExpand: false,
	clickRowToSelect: false,
	tableNodeId: '',
	showIndexSymbol: '#',
	preventContextMenuRow: false,
	expandColumn: '',
	expandTransition: undefined,

	searchType: 'contains',
	items: () => [],
	headers: () => [],
})

const {
	checkboxColumnWidth,
	expandColumnWidth,
	indexColumnWidth,
	showIndexSymbol,

	currentPage,
	filterOptions,
	headers,
	itemsSelected,
	loading,
	items,
	searchField,
	searchValue,
	searchType,
	serverItemsLength,
	showIndex,
	sortBy,
	sortType,
	serverOptions,
	multiSort,
	mustSort,
	clickEventType,
	clickRowToExpand,
	clickRowToSelect,
	fixedExpand,
	fixedCheckbox,
	fixedIndex,
	itemKey,
	expandColumn,
} = toRefs(props)

// 可由 app.use(DataTable, { defaults }) 設定的 prop，一律讀解析後的值，不要直接讀 props
const settings = useDefaults(props)

// currentPage、rowsPerPage、sortBy、sortType 有沒有用 v-model 綁定
const isBound = useIsBound()

// 內部以 Item 運作（同 emits 的轉型理由）；傳 ref 讓父層替換函式時即時生效
const disabledRows = toRef(props, 'disabledRows') as unknown as Ref<BodyRowDisabledFunction | undefined>

//  主題：解析主色為 CSS 變數，並輸出深淺模式屬性
const { themeStyle, themeAttrs } = useTheme(settings.theme, settings.mode)

// slot
const slots = useSlots()
// 模板轉發 slot 時的 `name as any`：名稱是執行時才知道的字串，無法對應到 DataTableSlotFunctions 的鍵
// slots 不是響應式的，computed 直接讀會停在第一次的結果；使用端可能用 v-if 讓 slot 之後才出現
const getSlotNames = () => Object.keys(slots).filter((name) => slots[name])
const slotNames = ref(getSlotNames())
onBeforeUpdate(() => {
	const names = getSlotNames()
	if (names.join() !== slotNames.value.join()) slotNames.value = names
})
const hasSlot = (name: string) => slotNames.value.includes(name)
const ifHasExpandSlot = computed(() => hasSlot('expand'))
const ifHasBodySlot = computed(() => hasSlot('body'))
const ifHasHeadersSlot = computed(() => hasSlot('customize-headers'))
const footerSlotNames = computed(() =>
	slotNames.value.filter(
		(name) => ['rows-per-page', 'pagination-info', 'pagination'].includes(name) || (name.startsWith('footer-') && name !== 'footer-content'),
	),
)

const shouldEnableTransition = computed(() => (typeof props.expandTransition !== 'undefined' ? props.expandTransition : ifHasExpandSlot.value))

// global dataTable $ref
const tableWrapper = ref<HTMLDivElement | null>(null)
const tableContainer = ref<HTMLDivElement | null>(null)
const tableElement = ref<HTMLTableElement | null>(null)
provide(dataTableKey, tableWrapper)

const typedEmits = defineEmits<DataTableEmits<T>>()
defineSlots<DataTableSlotFunctions<T>>()
// 內部 composable 以 Item 運作；T 只決定對外型別，執行時是同一批物件
const emits = typedEmits as unknown as DataTableEmitFn

const isMultipleSelectable = computed((): boolean => itemsSelected.value !== null)
const isServerSideMode = computed((): boolean => serverOptions.value !== null)

// i18n：內建語系 + localeOverrides（見 useDefaults）+ 既有個別 message props（優先序最高，向後相容）
const messages = computed(() => {
	const result = { ...settings.localeMessages.value }
	if (props.rowsPerPageMessage !== undefined) result.rowsPerPageMessage = props.rowsPerPageMessage
	if (props.rowsOfPageSeparatorMessage !== undefined) result.rowsOfPageSeparatorMessage = props.rowsOfPageSeparatorMessage
	if (props.emptyMessage !== undefined) result.emptyMessage = props.emptyMessage
	return result
})

// 傳遞給完全自定義 footer 的所有屬性
const footerSlotProps = computed(() => ({
	// 分頁相關
	currentPaginationNumber: currentPaginationNumber.value,
	maxPaginationNumber: maxPaginationNumber.value,
	isFirstPage: isFirstPage.value,
	isLastPage: isLastPage.value,

	// 資料相關
	currentPageFirstIndex: currentPageFirstIndex.value,
	currentPageLastIndex: currentPageLastIndex.value,
	totalItemsLength: totalItemsLength.value,

	// 每頁行數相關
	rowsPerPage: rowsPerPageRef.value,
	rowsItems: rowsItemsComputed.value,
	rowsPerPageMessage: messages.value.rowsPerPageMessage,
	rowsOfPageSeparatorMessage: messages.value.rowsOfPageSeparatorMessage,

	// 配置相關
	hideRowsPerPage: props.hideRowsPerPage,
	hidePaginationInfo: props.hidePaginationInfo,
	buttonsPagination: props.buttonsPagination,

	// 方法
	nextPage,
	prevPage,
	updatePage,
	updateRowsPerPage,

	// 原始資料（如果需要的話）
	items: slotPageItems.value,
	headers: headersForRender.value,

	// 選擇相關
	selectedItems: selectItemsComputed.value as unknown as T[],
	multipleSelectStatus: multipleSelectStatus.value,

	// 主題
	theme: settings.theme.value,
}))

// 傳遞給 TableFooter 的屬性
const tableFooterProps = computed(() => ({
	hideFooter: false, // 已在外層處理
	hideRowsPerPage: props.hideRowsPerPage,
	hidePaginationInfo: props.hidePaginationInfo,
	buttonsPagination: props.buttonsPagination,
	showShadow: showLeftShadow.value,
	footerClassName: props.footerClassName,
	mobileFooterClasses: props.mobileFooterClasses,
	desktopFooterClasses: props.desktopFooterClasses,

	rowsPerPage: rowsPerPageRef.value,
	rowsItems: rowsItemsComputed.value,
	rowsPerPageMessage: messages.value.rowsPerPageMessage,
	rowsOfPageSeparatorMessage: messages.value.rowsOfPageSeparatorMessage,
	paginationLabels: {
		navigation: messages.value.paginationLabel,
		previous: messages.value.previousPageLabel,
		next: messages.value.nextPageLabel,
	},

	currentPageFirstIndex: currentPageFirstIndex.value,
	currentPageLastIndex: currentPageLastIndex.value,
	totalItemsLength: totalItemsLength.value,

	currentPaginationNumber: currentPaginationNumber.value,
	maxPaginationNumber: maxPaginationNumber.value,
	isFirstPage: isFirstPage.value,
	isLastPage: isLastPage.value,
}))

const { serverOptionsComputed, updateServerOptionsPage, updateServerOptionsSort, updateServerOptionsRowsPerPage } = useServerOptions({
	serverOptions,
	multiSort,
	emits,
})

const { clientSortOptions, headerColumns, headersForRender, updateSortField, isMultiSorting, getMultiSortNumber } = useHeaders({
	showIndexSymbol,
	checkboxColumnWidth,
	expandColumnWidth,
	fixedCheckbox,
	fixedExpand,
	fixedIndex,
	headers,
	ifHasExpandSlot,
	indexColumnWidth,
	isBound,
	isMultipleSelectable,
	isServerSideMode,
	mustSort,
	serverOptionsComputed,
	showIndex,
	sortBy,
	sortType,
	multiSort,
	expandColumn,
	updateServerOptionsSort,
	emits,
})

const { rowsItemsComputed, rowsPerPageRef, updateRowsPerPage, consumeHostSync, hostChangeCount, forgetSentRowsPerPage } = useRows({
	isBound,
	isServerSideMode,
	rowsItems: settings.rowsItems,
	serverOptions,
	rowsPerPage: settings.rowsPerPage,
	onRequest: (options) => requestFirstPage(options),
	onStored: () => applyFirstPage(),
	emits,
})

const { searchFieldKey, totalItems, selectItemsComputed, totalItemsLength, toggleSelectAll, toggleSelectItem } = useTotalItems({
	clientSortOptions,
	filterOptions,
	isServerSideMode,
	items,
	itemsSelected,
	searchField,
	searchValue,
	searchType,
	serverItemsLength,
	multiSort,
	itemKey,
	disabledRows,
	emits,
})

// 使用端在模板寫 :filter-options="[…]" 時，每次重繪都會傳入新陣列；內容相同就沿用舊的快照，不觸發下面的 watch。
// 比對快照而不是原陣列：使用端可能先就地修改舊陣列，再換成新的
const filterOptionsSnapshot = computed<FilterOption[]>((previous) =>
	previous && isSameFilterOptions(previous, filterOptions.value) ? previous : snapshotFilterOptions(filterOptions.value),
)

// client 模式：使用端改每頁筆數、搜尋或篩選時回到第 1 頁。任一項改變就會產生新的陣列；搜尋中切換欄位會換一批結果，也算在內
const resetKey = computed(() => [
	hostChangeCount.value,
	filterOptionsSnapshot.value,
	searchValue.value,
	searchValue.value === '' ? undefined : searchFieldKey.value,
])

const {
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
} = usePagination({
	currentPage,
	isBound,
	isServerSideMode,
	loading,
	totalItemsLength,
	rowsPerPage: rowsPerPageRef,
	serverOptions,
	updateServerOptionsPage,
	resetKey,
	// 換頁後，使用端再改成先前送出的筆數，就是它自己改的，不是存回
	onPageChange: forgetSentRowsPerPage,
	emits,
})

const { currentPageFirstIndex, currentPageLastIndex, multipleSelectStatus, pageItems } = usePageItems({
	currentPaginationNumber,
	isMultipleSelectable,
	isServerSideMode,
	items,
	rowsPerPageRef,
	selectItemsComputed,
	showIndex,
	totalItems,
	totalItemsLength,
	disabledRows,
	itemKey,
})

// 對外（slot）以使用者的列型別 T 呈現；執行時就是同一批 render 複本
const slotPageItems = computed(() => pageItems.value as unknown as T[])

const prevPageEndIndex = computed(() => {
	if (currentPaginationNumber.value === 0) return 0
	return (currentPaginationNumber.value - 1) * rowsPerPageRef.value
})

const { isRowExpanded, toggleRowExpanded, collapseAllRows } = useExpandableRow({
	prevPageEndIndex,
	itemKey,
	emits,
})

// 水平溢出偵測 + 左右固定欄陰影旗標
const { hasHorizontalOverflow, showLeftShadow, showRightShadow, columnWidths } = useHorizontalScroll({
	containerRef: tableContainer,
	tableRef: tableElement,
	watchSources: [pageItems, headersForRender],
	onOverflowChange: (value) => emits('update:hasHorizontalOverflow', value),
})

const { overlayStyle } = useLoadingOverlay({ containerRef: tableContainer, tableRef: tableElement, loading })

const { fixedHeaders, lastLeftFixedColumn, firstRightFixedColumn, fixedColumnsInfos } = useFixedColumn({
	headersForRender,
	columnWidths,
})

// useId（Vue 3.5+）：同一 app 內唯一，且 SSR 與 hydration 產生相同 id
const scrollHintId = `vdt-scroll-hint-${useId()}`
const isScrollHintVisible = computed(() => settings.showScrollHint.value && hasHorizontalOverflow.value)

// 只在真的可捲動時才成為可聚焦的 region，避免多一個沒用的 Tab 停留點
const scrollRegionAttrs = computed(() => ({
	...(props.scrollRegionLabel && hasHorizontalOverflow.value ? { tabindex: 0, role: 'region', 'aria-label': props.scrollRegionLabel } : {}),
	...(isScrollHintVisible.value ? { 'aria-describedby': scrollHintId } : {}),
}))

const getColumnWidth = (header: HeaderForRender): number | null => header.width ?? (fixedHeaders.value.length ? 100 : null)

const getColStyle = (header: HeaderForRender): string | undefined => {
	const width = getColumnWidth(header)
	return width ? `width: ${width}px; min-width: ${width}px;` : undefined
}

const hasBuiltInHeader = computed(() => !props.hideHeader && !ifHasHeadersSlot.value)

// WebKit 忽略 <col> 的 min-width，要由儲存格撐開。有內建表頭時只設在表頭，避免每一格都帶 inline style
const getMinWidthStyle = (column: string, type: 'td' | 'th'): string => {
	if (type === 'td' && hasBuiltInHeader.value) return ''
	const header = headersForRender.value.find(({ value }) => value === column)
	const width = header && getColumnWidth(header)
	return width ? `--vdt-column-min-width: ${width}px;` : ''
}

// 表頭與表身都由使用端取代時，沒有元件自己的儲存格，改由表格撐開（同樣是為了 WebKit）
const tableMinWidthStyle = computed(() => {
	if (hasBuiltInHeader.value || !ifHasBodySlot.value) return undefined
	const width = headersForRender.value.reduce((sum, header) => sum + (Number(getColumnWidth(header)) || 0), 0)
	return width ? `--vdt-table-min-width: ${width}px` : undefined
})

const getFixedStyle = (column: string, type: 'td' | 'th'): string => {
	const columnInfo = fixedColumnsInfos.value.find((info) => info.value === column)
	if (!columnInfo) return ''
	return `position: sticky; ${columnInfo.position}: ${columnInfo.distance}px; z-index: ${type === 'th' ? 3 : 1};`
}

const getColumnStyle = (column: string, type: 'td' | 'th' = 'th'): string | undefined =>
	getMinWidthStyle(column, type) + getFixedStyle(column, type) || undefined

// 處理固定列樣式
const getFixedColumnClasses = computed(() => {
	return (column: string) => {
		if (!fixedHeaders.value.length) return []

		const classes: string[] = []

		// 添加基本類
		const columnInfo = fixedColumnsInfos.value.find((info) => info.value === column)
		if (columnInfo) {
			classes.push('fixed-column')

			// 添加陰影類
			if (column === lastLeftFixedColumn.value) {
				classes.push('fixed-left-shadow')
			} else if (column === firstRightFixedColumn.value) {
				classes.push('fixed-right-shadow')
			}
		}

		return classes
	}
})

const handleHeaderClick = (header: Header) => {
	if (header.sortable && header.sortType) {
		updateSortField(header.value, header.sortType)
	}
}

const isItemDisabled = (item: Item): boolean => {
	return typeof disabledRows.value === 'function' ? disabledRows.value(item) : false
}

const areAllVisibleRowsDisabled = computed(() => {
	return pageItems.value.every((item) => isItemDisabled(item))
})

const { handleRowClick, handleRowDoubleClick, handleRowContextMenu, handleCheckboxToggle } = useClickRow({
	clickEventType,
	isMultipleSelectable,
	showIndex,
	isItemDisabled,
	// 沒有 expand slot 就沒有內容可展開
	clickRowToExpand: computed(() => clickRowToExpand.value && ifHasExpandSlot.value),
	clickRowToSelect,
	toggleRowExpanded,
	toggleSelectItem,
	emits,
})

watch(loading, (newVal, oldVal) => {
	if (serverOptionsComputed.value) {
		// in server-side mode, turn to next page when api request finished.
		if (newVal === false && oldVal === true) {
			updateCurrentPaginationNumber(serverOptionsComputed.value.page)
			collapseAllRows()
		}
	}
})

watch(rowsPerPageRef, (value) => {
	if (!isServerSideMode.value) return
	if (consumeHostSync(value)) {
		// 每頁筆數變了，原本的頁碼不再對應同一批資料：直接用使用端給的頁碼，不等 loading 結束
		updateCurrentPaginationNumber(serverOptions.value!.page)
	} else {
		updateServerOptionsRowsPerPage(value)
	}
})

watch(
	[currentPaginationNumber, clientSortOptions, searchFieldKey, searchValue, filterOptionsSnapshot],
	() => {
		collapseAllRows()
	},
	{ deep: true },
)

watch(
	pageItems,
	(value) => {
		emits('updatePageItems', value)
	},
	{ deep: true },
)

watch(
	totalItems,
	(value) => {
		emits('updateTotalItems', value)
	},
	{ deep: true },
)

defineExpose({
	currentPageFirstIndex,
	currentPageLastIndex,
	clientItemsLength: totalItemsLength,
	maxPaginationNumber,
	currentPaginationNumber,
	isLastPage,
	isFirstPage,
	nextPage,
	prevPage,
	updatePage,
	rowsPerPageOptions: rowsItemsComputed,
	rowsPerPageActiveOption: rowsPerPageRef,
	updateRowsPerPageActiveOption: updateRowsPerPage,
	hasHorizontalOverflow,
})
</script>
