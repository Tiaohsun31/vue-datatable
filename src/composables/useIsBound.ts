import { getCurrentInstance } from 'vue'

/** 可用 v-model 綁定的 prop（見 docs/plans/v4-api.md 的 [D2]、[D25]） */
export type BindableProp = 'currentPage' | 'rowsPerPage' | 'sortBy' | 'sortType' | 'expandedKeys'

export type IsBound = (name: BindableProp) => boolean

/** 使用端可能寫成 camelCase 或 kebab-case */
const getNames = (name: string) => [name, name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)]

/** 使用端有沒有傳這個 prop，值是 undefined 或 null 也算。rawProps 是 vnode 上的原始 props */
export const isPropPassed = (rawProps: object, name: string): boolean => getNames(name).some((key) => key in rawProps)

/**
 * 使用端是否綁定了某個 prop：同時傳了 prop（值可以是 undefined）並接了對應的 update: 事件，與 Vue 的 defineModel 相同。
 * 要讀 vnode 上的原始 props：元件的 props 分不出「沒傳」與「傳了預設值」，也沒有監聽函式。
 * vnode 不是響應式的，用到時才呼叫，不要放進 computed。
 */
export default function useIsBound(): IsBound {
	const instance = getCurrentInstance()!
	return (name) => {
		const rawProps = instance.vnode.props ?? {}
		return isPropPassed(rawProps, name) && getNames(name).some((key) => !!rawProps[`onUpdate:${key}`])
	}
}
