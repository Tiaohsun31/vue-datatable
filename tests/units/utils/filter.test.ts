import { describe, it, expect } from 'vitest'

import { isNumberFilterOption, isArrayFilterOption, isCustomFilterOption, isNumeric, isSameFilterOptions, createFilter } from '@/utils/filter'

describe('filter type guards', () => {
	it('isNumeric', () => {
		expect(isNumeric(5)).toBe(true)
		expect(isNumeric(Number.NaN)).toBe(false)
		expect(isNumeric('5')).toBe(false)
	})

	it('isNumberFilterOption', () => {
		expect(isNumberFilterOption({ field: 'a', comparison: '>', criteria: 1 })).toBe(true)
		expect(isNumberFilterOption({ field: 'a', comparison: '=', criteria: 1 })).toBe(false)
	})

	it('isArrayFilterOption', () => {
		expect(isArrayFilterOption({ field: 'a', comparison: 'in', criteria: [1] })).toBe(true)
		expect(isArrayFilterOption({ field: 'a', comparison: '=', criteria: 1 })).toBe(false)
	})

	it('isCustomFilterOption', () => {
		expect(isCustomFilterOption({ field: 'a', comparison: () => true, criteria: 1 })).toBe(true)
		expect(isCustomFilterOption({ field: 'a', comparison: '=', criteria: 1 })).toBe(false)
	})
})

describe('createFilter', () => {
	it('number', () => {
		expect(createFilter.number('age', '>=', 18)).toEqual({ field: 'age', comparison: '>=', criteria: 18 })
	})

	it('string', () => {
		expect(createFilter.string('name', '=', 'x')).toEqual({ field: 'name', comparison: '=', criteria: 'x' })
		expect(createFilter.string('age', '!=', 18)).toEqual({ field: 'age', comparison: '!=', criteria: 18 })
		expect(createFilter.string('active', '=', true)).toEqual({ field: 'active', comparison: '=', criteria: true })
	})

	it('array', () => {
		expect(createFilter.array('city', ['A', 'B'])).toEqual({ field: 'city', comparison: 'in', criteria: ['A', 'B'] })
	})

	it('custom', () => {
		const fn = (v: number) => v > 0
		expect(createFilter.custom('n', fn, 0)).toEqual({ field: 'n', comparison: fn, criteria: 0 })
	})
})

describe('isSameFilterOptions', () => {
	const same = (a: unknown, b: unknown) => a === b

	it('compares by content', () => {
		expect(isSameFilterOptions([createFilter.array('city', ['A', 'B'])], [createFilter.array('city', ['A', 'B'])])).toBe(true)
		expect(isSameFilterOptions([createFilter.number('age', 'between', [1, 5])], [createFilter.number('age', 'between', [1, 6])])).toBe(false)
		expect(isSameFilterOptions([createFilter.number('age', '>', 1)], [createFilter.number('age', '>=', 1)])).toBe(false)
		expect(isSameFilterOptions([createFilter.number('age', '>', 1)], [createFilter.number('size', '>', 1)])).toBe(false)
		expect(isSameFilterOptions([createFilter.number('age', '>', 1)], [])).toBe(false)
	})

	it('treats null and an empty list as no filter', () => {
		expect(isSameFilterOptions(null, [])).toBe(true)
	})

	it('compares custom functions and object criteria by reference', () => {
		const criteria = { min: 1 }
		expect(isSameFilterOptions([createFilter.custom('age', same, criteria)], [createFilter.custom('age', same, criteria)])).toBe(true)
		expect(isSameFilterOptions([createFilter.custom('age', same, 1)], [createFilter.custom('age', (a, b) => a === b, 1)])).toBe(false)
		expect(isSameFilterOptions([createFilter.custom('age', same, { min: 1 })], [createFilter.custom('age', same, { min: 1 })])).toBe(false)
	})
})
