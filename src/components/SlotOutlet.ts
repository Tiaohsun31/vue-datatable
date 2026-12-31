import { renderSlot, type FunctionalComponent, type Slots, type VNode } from 'vue'

export interface SlotCandidate {
	name: string
	data: object
}

/**
 * 依序找第一個有輸出內容的 slot，都沒有時顯示預設內容。
 * 不用 `<slot v-bind="item">`：Vue 會改寫 class、style，並複製或直接修改使用端的物件。
 * renderSlot 就是 `<slot>` 編譯後呼叫的函式，Vue 3 各版本都有匯出
 */
const SlotOutlet: FunctionalComponent<{ slots: Slots; candidates: SlotCandidate[] }> = ({ slots, candidates }, { slots: own }) => {
	const render = (index: number): VNode[] => {
		const candidate = candidates[index]
		return candidate
			? [renderSlot(slots, candidate.name, candidate.data as Record<string, unknown>, () => render(index + 1))]
			: (own.default?.() ?? [])
	}
	return render(0)
}
SlotOutlet.props = ['slots', 'candidates']

export default SlotOutlet
