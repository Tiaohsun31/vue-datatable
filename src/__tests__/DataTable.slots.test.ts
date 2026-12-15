import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import { h } from 'vue';
import DataTable from '../core/DataTable.vue';

const headers = [{ text: 'N', value: 'n' }];
const items = Array.from({ length: 12 }, (_, i) => ({ n: i + 1 }));

describe('DataTable footer slots', () => {
    it('pagination-info receives the documented firstIndex / lastIndex / total / separator', () => {
        const w = mount(DataTable, {
            props: { headers, items, rowsPerPage: 5 },
            slots: {
                'pagination-info': (p: Record<string, unknown>) =>
                    h('span', { class: 'info' }, `${p.firstIndex}-${p.lastIndex}|${p.total}|${p.separator}`),
            },
        });
        expect(w.get('.info').text()).toBe('1-5|12|of');
    });

    it('pagination-info keeps the long field names for existing users', () => {
        const w = mount(DataTable, {
            props: { headers, items, rowsPerPage: 5 },
            slots: {
                'pagination-info': (p: Record<string, unknown>) =>
                    h('span', { class: 'info' }, `${p.currentPageFirstIndex}-${p.currentPageLastIndex}|${p.totalItemsLength}`),
            },
        });
        expect(w.get('.info').text()).toBe('1-5|12');
    });

    it('rows-per-page receives current / options / update', async () => {
        const w = mount(DataTable, {
            props: { headers, items, rowsPerPage: 5, rowsItems: [5, 10] },
            slots: {
                'rows-per-page': (p: { current: number; options: number[]; update: (n: number) => void }) =>
                    h('button', { class: 'rpp', onClick: () => p.update(10) }, `${p.current}/${p.options.join(',')}`),
            },
        });
        expect(w.get('.rpp').text()).toBe('5/5,10');
        await w.get('.rpp').trigger('click');
        expect(w.findAll('.vdt-tbody-tr')).toHaveLength(10);
    });
});

describe('DataTable body slot', () => {
    it('body slot receives the current page rows as `items`', () => {
        const w = mount(DataTable, {
            props: { headers, items, rowsPerPage: 5 },
            slots: {
                body: (p: { items: { n: number }[] }) =>
                    h('tbody', h('tr', h('td', { class: 'body-slot' }, p.items.map((i) => i.n).join(',')))),
            },
        });
        expect(w.get('.body-slot').text()).toBe('1,2,3,4,5');
    });

    it('body slot keeps the numeric keys for existing users', () => {
        const w = mount(DataTable, {
            props: { headers, items, rowsPerPage: 5 },
            slots: {
                body: (p: Record<number, { n: number }>) =>
                    h('tbody', h('tr', h('td', { class: 'body-slot' }, String(p[0].n)))),
            },
        });
        expect(w.get('.body-slot').text()).toBe('1');
    });
});

describe('DataTable cell slots', () => {
    it('item-{value} works for dot-path columns via a dynamic slot name', () => {
        const w = mount(DataTable, {
            props: {
                headers: [{ text: 'City', value: 'address.city' }],
                items: [{ id: 1, address: { city: 'Taipei' } }],
            },
            slots: {
                'item-address.city': (row: { address: { city: string } }) =>
                    h('b', { class: 'city' }, row.address.city.toUpperCase()),
            },
        });
        expect(w.get('.city').text()).toBe('TAIPEI');
    });
});
