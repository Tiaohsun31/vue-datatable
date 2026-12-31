import { describe, expect, it } from 'vitest'

import { compareValues } from '@/utils/compareValues'

// 見 docs/plans/v4-api.md 的 [D27]
const permutations = <T>(values: T[]): T[][] =>
	values.length < 2
		? [values]
		: values.flatMap((value, i) => permutations([...values.slice(0, i), ...values.slice(i + 1)]).map((rest) => [value, ...rest]))

/** 每一種起始順序的排序結果。比較規則前後矛盾時，只有某些起始順序會排錯 */
const sortEveryOrder = (values: unknown[], isDesc: boolean) =>
	permutations(values).map((order) => [...order].sort((a, b) => compareValues(a, b, isDesc)))

const everyOrder = (expected: unknown[]) => permutations(expected).map(() => expected)

const date = (value: string) => new Date(value)
/** dayjs 這類以 valueOf 比較的日期物件 */
const dateLike = (time: number) => ({ time, valueOf: () => time })

describe('compareValues', () => {
	it.each([
		['numbers', [-2, 0, 3, 7]],
		['text', ['C', 'a', 'b', '中']],
		['numeric text as text', ['1', '10', '9']],
		['a number and numeric text by value', [1, '9', 10]],
		['dates', [date('2020-01-01'), date('2021-01-01')]],
		['booleans', [false, true]],
		['numbers before text', [0, 1, 2, 3, 'N/A']],
		['a date before text', [date('2020-01-01'), 'N/A']],
		['date-like objects before text', [dateLike(1), dateLike(2), 'N/A']],
		['a bigint before text', [1, 2n, 'N/A']],
		['a boolean before text', [true, 'N/A']],
		['a number before a plain object', [5, { a: 1 }]],
	])('orders %s, reversed when descending', (_, ascending) => {
		const descending = [...ascending].reverse()
		expect(sortEveryOrder(ascending, false)).toEqual(everyOrder(ascending))
		expect(sortEveryOrder(ascending, true)).toEqual(everyOrder(descending))
	})

	it.each([[null], [undefined], [''], [NaN], [date('x')], [dateLike(NaN)]])('puts %s last in both directions', (empty) => {
		expect(sortEveryOrder([-2, 0, 3, empty], false)).toEqual(everyOrder([-2, 0, 3, empty]))
		expect(sortEveryOrder([-2, 0, 3, empty], true)).toEqual(everyOrder([3, 0, -2, empty]))
		expect(sortEveryOrder([1, 2, 'N/A', empty], false)).toEqual(everyOrder([1, 2, 'N/A', empty]))
		expect(sortEveryOrder([1, 2, 'N/A', empty], true)).toEqual(everyOrder(['N/A', 2, 1, empty]))
	})

	it('treats empty values as equal to each other, but spaces as text', () => {
		const empties = [null, undefined, '', NaN, date('x')]
		expect(empties.flatMap((a) => empties.map((b) => compareValues(a, b, false))).every((result) => result === 0)).toBe(true)
		expect(sortEveryOrder(['a', ' ', ''], true)).toEqual(everyOrder(['a', ' ', '']))
	})

	it.each([
		['dates of the same time', date('2020-01-01'), date('2020-01-01')],
		['date-like objects of the same time', dateLike(1), dateLike(1)],
		['a number and the same number as text', 9, '9'],
		['arrays with the same content', ['a'], ['a']],
		['plain objects', { a: 1 }, { a: 2 }],
	])('treats %s as equal', (_, a, b) => {
		// -0 也是相等
		expect([compareValues(a, b, false), compareValues(a, b, true)].every((result) => result === 0)).toBe(true)
	})
})
