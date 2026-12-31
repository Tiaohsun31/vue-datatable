import { describe, it, expect } from 'vitest'

import { getItemKey, getRowRenderKeys } from '@/utils/itemKey'

describe('getItemKey', () => {
	it('uses the itemKey field when provided', () => {
		expect(getItemKey({ id: 7, name: 'a' }, 'id')).toBe('7')
	})

	it('falls back to item.key', () => {
		expect(getItemKey({ key: 'k1', name: 'a' })).toBe('k1')
	})

	it('content fallback includes every field of the row, in any order', () => {
		expect(getItemKey({ name: 'Alice', age: 20 })).toBe(getItemKey({ age: 20, name: 'Alice' }))
		expect(getItemKey({ name: 'Alice', index: 1 })).not.toBe(getItemKey({ name: 'Alice', index: 2 }))
	})

	it('content fallback reads the current values after an in-place edit', () => {
		const item = { name: 'a' }
		getItemKey(item)
		item.name = 'b'
		expect(getItemKey(item)).toBe(getItemKey({ name: 'b' }))
	})

	it('different content yields different keys', () => {
		expect(getItemKey({ name: 'A' })).not.toBe(getItemKey({ name: 'B' }))
	})

	// 不論欄位之間用什麼符號分隔，內容都可能剛好含有它
	it.each(['|', ':', '|b:', '\0'])('keeps the borders between fields when the text contains %j', (separator) => {
		const merged = getItemKey({ a: `x${separator}b${separator}y` })
		expect(merged).not.toBe(getItemKey({ a: 'x', b: 'y' }))
		expect(getItemKey({ a: `x${separator}`, b: 'y' })).not.toBe(getItemKey({ a: 'x', b: `${separator}y` }))
	})

	it('an explicit key with the text of a content key is still another row', () => {
		const content = getItemKey({ a: 'x' })
		expect(getItemKey({ key: content.replace('\0', '') })).not.toBe(content)
	})

	it('itemKey takes precedence over differing content', () => {
		expect(getItemKey({ id: 1, name: 'A' }, 'id')).toBe(getItemKey({ id: 1, name: 'B' }, 'id'))
	})
})

describe('getRowRenderKeys', () => {
	it('uses the itemKey field when provided', () => {
		expect(getRowRenderKeys([{ id: 7 }, { id: 'a' }], 'id')).toEqual(['7', 'a'])
	})

	it('treats item.key = 0 as a real key', () => {
		expect(getRowRenderKeys([{ name: 'a' }, { key: 0 }])).toEqual([0, '0'])
	})

	it('falls back to the row index when there is no explicit key', () => {
		// 不用內容 key：內容相同的兩列會得到相同的 key
		expect(getRowRenderKeys([{ name: 'a' }, { name: 'a' }])).toEqual([0, 1])
	})

	it('are unique when ids repeat, and the first row keeps its own', () => {
		const keys = getRowRenderKeys([{ id: 1 }, { id: '1' }, { id: 2 }, { id: 1 }], 'id')
		expect(new Set(keys).size).toBe(4)
		expect([keys[0], keys[2]]).toEqual(['1', '2'])
	})
})
