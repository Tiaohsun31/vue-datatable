/**
 * 記錄剛送給使用端、還沒存回的值，用來分辨 prop 改變是「存回」還是「使用端自己改的」。
 * 不設時間限制：以網址保存狀態時，router.push 之後才會存回。
 */
export const createSentValue = <T>(isSame: (a: T, b: T) => boolean = Object.is) => {
	let sent: { value: T } | undefined

	return {
		/** 是否需要送出：與目前的值不同，或與還沒存回的值不同（使用者又改回原值，要讓使用端知道） */
		isChange: (next: T, current: T): boolean => !isSame(next, current) || (sent !== undefined && !isSame(next, sent.value)),
		record: (value: T) => {
			sent = { value }
		},
		clear: () => {
			sent = undefined
		},
		/** prop 改變時呼叫：是否為存回剛送出的值。會清除記錄，每次改變只能呼叫一次 */
		take: (value: T): boolean => {
			const isStored = sent !== undefined && isSame(value, sent.value)
			sent = undefined
			return isStored
		},
	}
}
