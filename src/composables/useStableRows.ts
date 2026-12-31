import { computed, type ComputedRef } from 'vue'

import type { Item } from '../types/public'

/**
 * 列（同一個物件）與順序都沒變時，回傳上一次的陣列，讓 watch 不觸發；null 表示不追蹤。
 * 只用來判斷列有沒有換（事件、自動收合），畫面要用原本的陣列：非響應式的列就地修改後換成新陣列時，仍要重繪。
 */
export default function useStableRows({ getRows }: { getRows: () => Item[] | null }): ComputedRef<Item[] | null> {
	return computed<Item[] | null>((previous) => {
		const source = getRows()
		if (!source) return null
		// 複製後才能與下一次比較：使用端可能就地增減原本的陣列
		const rows = [...source]
		const isSame = previous?.length === rows.length && rows.every((row, index) => row === previous[index])
		return isSame ? previous : rows
	})
}
