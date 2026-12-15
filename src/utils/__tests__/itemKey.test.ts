import { describe, it, expect } from 'vitest';
import { getItemKey, getRowRenderKey, omitUiFields } from '../itemKey';

describe('omitUiFields', () => {
    it('removes checkbox/index without mutating the input', () => {
        const item = { id: 1, checkbox: true, index: 3, name: 'x' };
        const clean = omitUiFields(item);
        expect(clean).toEqual({ id: 1, name: 'x' });
        // 原物件不被改動
        expect(item.checkbox).toBe(true);
        expect(item.index).toBe(3);
    });
});

describe('getItemKey', () => {
    it('uses the itemKey field when provided', () => {
        expect(getItemKey({ id: 7, name: 'a' }, 'id')).toBe('7');
    });

    it('falls back to item.key', () => {
        expect(getItemKey({ key: 'k1', name: 'a' })).toBe('k1');
    });

    it('content fallback ignores checkbox/index', () => {
        const a = { name: 'Alice', age: 20 };
        const b = { name: 'Alice', age: 20, checkbox: true, index: 1 };
        expect(getItemKey(a)).toBe(getItemKey(b));
    });

    it('different content yields different keys', () => {
        expect(getItemKey({ name: 'A' })).not.toBe(getItemKey({ name: 'B' }));
    });

    it('itemKey takes precedence over differing content', () => {
        expect(getItemKey({ id: 1, name: 'A' }, 'id')).toBe(getItemKey({ id: 1, name: 'B' }, 'id'));
    });
});

describe('getRowRenderKey', () => {
    it('uses the itemKey field when provided', () => {
        expect(getRowRenderKey({ id: 7 }, 0, 'id')).toBe('7');
    });

    it('treats item.key = 0 as a real key', () => {
        expect(getRowRenderKey({ key: 0 }, 5)).toBe('0');
    });

    it('falls back to the row index when there is no explicit key', () => {
        // 不用內容 key：內容相同的兩列會產生重複的 vnode key
        expect(getRowRenderKey({ name: 'a' }, 3)).toBe(3);
    });
});
