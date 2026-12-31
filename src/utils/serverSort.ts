import type { SortedColumn } from '../types/internal'
import type { ServerOptions } from '../types/public'

/**
 * serverOptions 裡有效的排序，依優先序排列。表頭、下一次排序與切換模式都用這一份，畫面與送出的內容才會一致。
 * 只給一個、一個是陣列另一個不是、沒有方向的欄位，都視為沒有排序；單欄排序不接受陣列
 */
export const getServerSort = (options: ServerOptions | null, isMultiSort: boolean): SortedColumn[] => {
	const { sortBy, sortType } = options ?? {}
	if (!sortBy || !sortType) return []
	const isList = Array.isArray(sortBy)
	if (isList !== Array.isArray(sortType) || (isList && !isMultiSort)) return []
	const types = [sortType].flat()
	return [sortBy].flat().flatMap((column, index) => {
		const type = types[index]
		return column && type ? [{ column, type }] : []
	})
}
