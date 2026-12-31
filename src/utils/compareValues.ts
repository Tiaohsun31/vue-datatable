/**
 * 預設排序的比較規則（見 docs/plans/v4-api.md 的 [D27]）。
 * 比較結果要前後一致：a 在 b 前、b 在 c 前時，a 就要在 c 前，否則其他列的順序也會被打亂。
 * 例外是數字與數字字串混用（9、'10'、'9'）：數字和字串以數值比、字串之間照字碼比，[D27] 決定維持原本的結果。
 */

/** null、undefined、空字串、NaN 與無效的日期（Date 或 dayjs 這類物件，valueOf 是 NaN） */
const isEmptyValue = (value: unknown): boolean =>
	value === null || value === undefined || value === '' || Number.isNaN((value as { valueOf?: () => unknown }).valueOf?.())

/** 能不能當成數字比大小，包含日期（valueOf 是時間） */
const isNumberLike = (value: unknown): boolean => ['number', 'bigint', 'boolean'].includes(typeof (value as { valueOf?: () => unknown }).valueOf?.())

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 欄位值可為任意型別
const compareAscending = (a: any, b: any): number => {
	if (a < b) return -1
	if (a > b) return 1
	// 相等：同一時間的兩個 Date 用 === 比較是不同的，9 與 '9' 也以數值比較
	if (a <= b) return 0
	// 無法比較（例如 5 與 'N/A'）：數字在前、文字在後。當成相等的話，5、'N/A'、3 會前後矛盾
	return Number(isNumberLike(b)) - Number(isNumberLike(a))
}

/** 給 Array.prototype.sort 用；空值不論方向都排最後，彼此相等 */
export const compareValues = (a: unknown, b: unknown, isDesc: boolean): number => {
	const isEmptyA = isEmptyValue(a)
	const isEmptyB = isEmptyValue(b)
	if (isEmptyA || isEmptyB) return Number(isEmptyA) - Number(isEmptyB)
	return isDesc ? -compareAscending(a, b) : compareAscending(a, b)
}
