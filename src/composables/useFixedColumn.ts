import { type Ref, computed } from 'vue'

import type { RenderColumn } from '../types/internal'
import { getFixedSide } from '../utils/fixedSide'

export interface FixedColumn {
	position: 'left' | 'right'
	/** 與該側邊緣的距離（px） */
	distance: number
	/** 最靠近一般欄位的固定欄，陰影畫在這一欄 */
	isEdge: boolean
}

export interface UseFixedColumnOptions {
	columns: Ref<RenderColumn[]>
	/** 各欄的實際寬度，順序同 columns；尚未量測或未溢出時為空陣列 */
	columnWidths: Ref<number[]>
}

/** 固定欄的位置，以 RenderColumn.key 查詢。陰影是否顯示由 useHorizontalScroll 依捲動狀態決定 */
export default function useFixedColumn({ columns, columnWidths }: UseFixedColumnOptions) {
	// 距離 = 同側、較靠外的固定欄寬度總和。優先用實際寬度：內距或較長的內容會讓欄位比宣告的寬
	const fixedColumns = computed((): Map<string, FixedColumn> => {
		const isMeasured = columnWidths.value.length === columns.value.length
		const measured = columns.value.map(({ key, header }, index) => ({
			key,
			side: getFixedSide(header),
			width: (isMeasured && columnWidths.value[index]) || (header.width ?? 100),
		}))
		const result = new Map<string, FixedColumn>()
		for (const position of ['left', 'right'] as const) {
			const side = measured.filter((column) => column.side === position)
			// 由外往內累加
			if (position === 'right') side.reverse()
			let distance = 0
			side.forEach(({ key, width }, index) => {
				result.set(key, { position, distance, isEdge: index === side.length - 1 })
				distance += width
			})
		}
		return result
	})

	return { fixedColumns }
}
