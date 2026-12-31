<template>
	<div class="vdt-footer" :class="{ 'vdt-footer--shadow': showShadow }">
		<!-- Mobile View -->
		<!-- 外框讓 slot 的內容也依寬度切換；沒有自訂時由裡面的 class 切換，使用端覆寫 .vdt-footer-mobile 的 display 仍然有效 -->
		<div :class="{ 'vdt-footer-slot--mobile': $slots['footer-mobile'] }">
			<slot name="footer-mobile" v-bind="footer">
				<div class="vdt-footer-mobile">
					<PaginationArrows
						:labels="paginationLabels"
						:is-first-page="footer.isFirstPage"
						:is-last-page="footer.isLastPage"
						@click-next-page="footer.nextPage()"
						@click-prev-page="footer.prevPage()"
						class="vdt-pagination-arrows--full">
						<template #buttonsPagination>
							<div class="vdt-pagination-page-wrap">
								<!-- 總頁數是 0（沒有資料，或後端不提供總筆數）時只顯示頁碼 -->
								<span class="vdt-pagination-page">
									{{ footer.currentPaginationNumber
									}}<template v-if="footer.maxPaginationNumber > 0"> / {{ footer.maxPaginationNumber }}</template>
								</span>
							</div>
						</template>
					</PaginationArrows>
				</div>
			</slot>
		</div>

		<!-- Desktop View -->
		<div :class="{ 'vdt-footer-slot--desktop': $slots['footer-desktop'] }">
			<slot name="footer-desktop" v-bind="footer">
				<div class="vdt-footer-desktop">
					<!-- Rows Per Page -->
					<div class="vdt-footer-col vdt-footer-col--start">
						<slot name="rows-per-page" v-bind="footer">
							<div v-if="!footer.hideRowsPerPage">
								<RowsPerPageSelector
									:model-value="footer.rowsPerPage"
									:rows-items="footer.rowsItems"
									:message="footer.rowsPerPageMessage"
									@update:model-value="footer.updateRowsPerPage" />
							</div>
						</slot>
					</div>
					<!-- Pagination Info -->
					<div class="vdt-footer-col vdt-footer-col--center">
						<slot name="pagination-info" v-bind="footer">
							<div v-if="!footer.hidePaginationInfo">
								<PaginationInfo
									:current-page-first-index="footer.currentPageFirstIndex"
									:current-page-last-index="footer.currentPageLastIndex"
									:total-items-length="footer.totalItemsLength"
									:rows-of-page-separator-message="footer.rowsOfPageSeparatorMessage" />
							</div>
						</slot>
					</div>
					<!-- Pagination -->
					<div class="vdt-footer-col vdt-footer-col--end">
						<slot name="pagination" v-bind="footer">
							<PaginationArrows
								:labels="paginationLabels"
								:is-first-page="footer.isFirstPage"
								:is-last-page="footer.isLastPage"
								@click-next-page="footer.nextPage()"
								@click-prev-page="footer.prevPage()">
								<template v-if="footer.buttonsPagination" #buttonsPagination>
									<ButtonsPagination
										:current-pagination-number="footer.currentPaginationNumber"
										:max-pagination-number="footer.maxPaginationNumber"
										@select-page="selectPage" />
								</template>
							</PaginationArrows>
						</slot>
					</div>
				</div>
			</slot>
		</div>
	</div>
</template>

<script setup lang="ts">
import type { PaginationLabels } from '../../types/internal'
import type { FooterSlotProps } from '../../types/slot'
import ButtonsPagination from '../buttons/ButtonsPagination.vue'
import PaginationArrows from '../buttons/PaginationArrows.vue'
import PaginationInfo from './PaginationInfo.vue'
import RowsPerPageSelector from './RowsPerPageSelector.vue'

defineProps<{
	/** 交給每個 slot 的參數，內建內容也讀同一份 */
	footer: FooterSlotProps
	/** 只供內建按鈕使用，不交給 slot（slot props 是公開 API） */
	paginationLabels: PaginationLabels
	/** 使用者點內建的頁碼；slot 使用 footer.updatePage */
	selectPage: (page: number) => void
	showShadow?: boolean
}>()
</script>
