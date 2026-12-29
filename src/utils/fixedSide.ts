import type { Header } from '../types/public'

/**
 * 固定在哪一側；沒有固定時為 undefined（見 docs/plans/v4-api.md 的 [D11]）。
 * fixed 指定了方向時忽略 fixedPosition；fixed: true 以 fixedPosition 為準，不是 'right' 就是左側。
 */
export const getFixedSide = ({ fixed, fixedPosition }: Pick<Header, 'fixed' | 'fixedPosition'>): 'left' | 'right' | undefined => {
	if (!fixed) return undefined
	if (fixed === 'left' || fixed === 'right') return fixed
	return fixedPosition === 'right' ? 'right' : 'left'
}
