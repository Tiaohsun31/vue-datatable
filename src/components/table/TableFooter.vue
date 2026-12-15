<!-- TableFooter.vue - 優化的響應式設計 -->
<template>
    <div class="vdt-footer" :class="[
        { 'shadow-sm': showShadow },
        footerClassName
    ]">
        <!-- Mobile View -->
        <slot name="footer-mobile" v-bind="slotProps">
            <div class="vdt-footer-mobile" :class="mobileFooterClasses">
                <PaginationArrows :is-first-page="isFirstPage" :is-last-page="isLastPage"
                    @click-next-page="() => emit('nextPage')" @click-prev-page="() => emit('prevPage')"
                    class="vdt-pagination-arrows--full">
                    <template #buttonsPagination>
                        <div class="vdt-pagination-page-wrap">
                            <span class="vdt-pagination-page">
                                {{ currentPaginationNumber }} / {{ maxPaginationNumber }}
                            </span>
                        </div>
                    </template>
                </PaginationArrows>
            </div>
        </slot>

        <!-- Desktop View -->
        <slot name="footer-desktop" v-bind="slotProps">
            <div class="vdt-footer-desktop" :class="desktopFooterClasses">
                <!-- Rows Per Page -->
                <div class="vdt-footer-col vdt-footer-col--start">
                    <slot name="rows-per-page" v-bind="slotProps.rowsPerPage" v-bind:raw-props="slotProps">
                        <div v-if="!hideRowsPerPage">
                            <RowsPerPageSelector :model-value="rowsPerPage" :rows-items="rowsItems"
                                :message="rowsPerPageMessage"
                                @update:model-value="emit('update:rowsPerPage', $event)" />
                        </div>
                    </slot>
                </div>
                <!-- Pagination Info -->
                <div class="vdt-footer-col vdt-footer-col--center">
                    <slot name="pagination-info" v-bind="slotProps.paginationInfo" v-bind:raw-props="slotProps">
                        <div v-if="!hidePaginationInfo">
                            <PaginationInfo :current-page-first-index="currentPageFirstIndex"
                                :current-page-last-index="currentPageLastIndex" :total-items-length="totalItemsLength"
                                :rows-of-page-separator-message="rowsOfPageSeparatorMessage" />
                        </div>
                    </slot>
                </div>
                <!-- Pagination -->
                <div class="vdt-footer-col vdt-footer-col--end">
                    <slot name="pagination" v-bind="slotProps.pagination" v-bind:raw-props="slotProps">
                        <PaginationArrows :is-first-page="isFirstPage" :is-last-page="isLastPage"
                            @click-next-page="() => emit('nextPage')" @click-prev-page="() => emit('prevPage')">
                            <template v-if="buttonsPagination" #buttonsPagination>
                                <ButtonsPagination :current-pagination-number="currentPaginationNumber"
                                    :max-pagination-number="maxPaginationNumber"
                                    @update-page="(page) => emit('updatePage', page)" />
                            </template>
                        </PaginationArrows>
                    </slot>
                </div>
            </div>
        </slot>

    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import RowsPerPageSelector from './RowsPerPageSelector.vue'
import PaginationInfo from './PaginationInfo.vue'
import PaginationArrows from '../buttons/PaginationArrows.vue'
import ButtonsPagination from '../buttons/ButtonsPagination.vue'

const props = withDefaults(defineProps<{
    hideRowsPerPage?: boolean
    hidePaginationInfo?: boolean
    buttonsPagination?: boolean
    showShadow?: boolean

    footerClassName?: string
    mobileFooterClasses?: string
    desktopFooterClasses?: string

    rowsPerPage: number
    rowsItems: number[]
    rowsPerPageMessage: string
    rowsOfPageSeparatorMessage: string

    currentPageFirstIndex: number
    currentPageLastIndex: number
    totalItemsLength: number

    currentPaginationNumber: number
    maxPaginationNumber: number
    isFirstPage: boolean
    isLastPage: boolean
}>(), {
    footerClassName: '',
    mobileFooterClasses: '',
    desktopFooterClasses: '',
})

const emit = defineEmits<{
    (e: 'update:rowsPerPage', value: number): void
    (e: 'nextPage'): void
    (e: 'prevPage'): void
    (e: 'updatePage', page: number): void
}>()

const slotProps = computed(() => ({
    // 原始 props (扁平化，方便直接使用)
    ...props,

    // 分頁資訊 (結構化)
    paginationInfo: {
        // 文件與 DataTableSlots 型別一直寫的是短名稱（3.2.0 前執行時沒有提供）
        firstIndex: props.currentPageFirstIndex,
        lastIndex: props.currentPageLastIndex,
        total: props.totalItemsLength,
        separator: props.rowsOfPageSeparatorMessage,
        // 長名稱：既有使用者依執行時行為取用，保留
        currentPageFirstIndex: props.currentPageFirstIndex,
        currentPageLastIndex: props.currentPageLastIndex,
        totalItemsLength: props.totalItemsLength,
        rowsOfPageSeparatorMessage: props.rowsOfPageSeparatorMessage
    },

    // 分頁操作 (結構化)
    pagination: {
        isFirstPage: props.isFirstPage,
        isLastPage: props.isLastPage,
        currentPaginationNumber: props.currentPaginationNumber,
        maxPaginationNumber: props.maxPaginationNumber,
        buttonsPagination: props.buttonsPagination,
        nextPage: () => emit('nextPage'),
        prevPage: () => emit('prevPage'),
        updatePage: (page: number) => emit('updatePage', page)
    },

    // 每頁行數 (結構化)
    rowsPerPage: {
        current: props.rowsPerPage,
        options: props.rowsItems,
        message: props.rowsPerPageMessage,
        update: (value: number) => emit('update:rowsPerPage', value)
    },

    // 便利方法 (扁平化，向後相容)
    updateRowsPerPage: (value: number) => emit('update:rowsPerPage', value),
    nextPage: () => emit('nextPage'),
    prevPage: () => emit('prevPage'),
    updatePage: (page: number) => emit('updatePage', page)
}))
</script>
