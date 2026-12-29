// src/composables/useFixedColumn.ts
/**
    管理固定列的狀態
    計算固定列的位置
    處理固定列的寬度

 */
import { type Ref, computed } from 'vue'

import type { HeaderForRender } from '../types/internal'
import { getFixedSide } from '../utils/fixedSide'

type FixedColumnsInfo = {
	value: string
	fixed: boolean
	position: 'left' | 'right'
	distance: number
	width: number
}

export interface UseFixedColumnOptions {
	headersForRender: Ref<HeaderForRender[]>
	/** 各欄的實際寬度，順序同 headersForRender；尚未量測或未溢出時為空陣列 */
	columnWidths: Ref<number[]>
}

export default function useFixedColumn(options: UseFixedColumnOptions) {
	const { headersForRender, columnWidths } = options
	// 篩選出設置了 fixed 的列
	const fixedHeaders = computed((): HeaderForRender[] => headersForRender.value.filter((header) => header.fixed))

	// 分別篩選左側和右側固定列
	const leftFixedHeaders = computed((): HeaderForRender[] => fixedHeaders.value.filter((header) => getFixedSide(header) === 'left'))

	const rightFixedHeaders = computed((): HeaderForRender[] => fixedHeaders.value.filter((header) => getFixedSide(header) === 'right'))

	// 返回最後一個左側固定列和第一個右側固定列的值，用於添加陰影效果
	const lastLeftFixedColumn = computed((): string => {
		if (!leftFixedHeaders.value.length) return ''
		return leftFixedHeaders.value[leftFixedHeaders.value.length - 1].value
	})

	const firstRightFixedColumn = computed((): string => {
		if (!rightFixedHeaders.value.length) return ''
		return rightFixedHeaders.value[0].value
	})

	// 固定位置 = 同側、較靠外的固定欄寬度總和。優先用實際寬度：內距或較長的內容會讓欄位比宣告的寬
	const fixedColumnsInfos = computed((): FixedColumnsInfo[] => {
		const isMeasured = columnWidths.value.length === headersForRender.value.length
		const columns = headersForRender.value.map((header, index) => ({
			header,
			width: (isMeasured && columnWidths.value[index]) || (header.width ?? 100),
		}))
		const accumulate = (position: 'left' | 'right', side: typeof columns): FixedColumnsInfo[] => {
			let distance = 0
			return side.map(({ header, width }) => {
				const info: FixedColumnsInfo = { value: header.value, fixed: true, position, width, distance }
				distance += width
				return info
			})
		}
		const left = columns.filter(({ header }) => leftFixedHeaders.value.includes(header))
		const right = columns.filter(({ header }) => rightFixedHeaders.value.includes(header)).reverse()
		return [...accumulate('left', left), ...accumulate('right', right)]
	})

	// 陰影旗標（左右分開計算）由 useHorizontalScroll 依容器捲動狀態提供

	return {
		fixedHeaders,

		leftFixedHeaders,
		rightFixedHeaders,
		lastLeftFixedColumn,
		firstRightFixedColumn,

		fixedColumnsInfos,
	}
}
