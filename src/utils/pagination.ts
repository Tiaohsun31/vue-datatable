/** 每頁筆數常來自網址：null、0、負數、小數與 NaN 無效，當成沒傳。Infinity 有效，用來顯示全部列 */
export const isValidRowsPerPage = (value: unknown): boolean => {
	const size = Number(value)
	return size > 0 && (Number.isInteger(size) || size === Infinity)
}

/** 頁碼常來自網址，可能是字串：小於 1、NaN 或不是整數時當成第 1 頁 */
export const toValidPage = (value: number): number => {
	const page = Number(value)
	return Number.isInteger(page) && page >= 1 ? page : 1
}
