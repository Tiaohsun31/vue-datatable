/** 轉成文字。沒有原型的物件（例如 Object.groupBy 的結果）、或 toString 不是函式的值會讓 String() 拋錯，改用 fallback */
export const toText = (value: unknown, fallback = ''): string => {
	try {
		return String(value)
	} catch {
		return fallback
	}
}
