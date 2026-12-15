import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import DataTable from '../core/DataTable.vue';

const headers = [
    { text: 'Name', value: 'name', sortable: true },
    { text: 'Id', value: 'id' },
];
// 刻意不帶 `key` 欄位：只靠 itemKey 識別
const items = [
    { id: 1, name: 'Carol' },
    { id: 2, name: 'Alice' },
    { id: 3, name: 'Bob' },
];

// 掛載時記下 name，之後不再跟著 props 更新：元件被錯誤重用時就會顯示舊值
const Stateful = defineComponent({
    props: { name: { type: String, required: true } },
    setup(props) {
        const initial = props.name;
        return () => h('span', { class: 'stateful' }, initial);
    },
});

describe('DataTable row identity', () => {
    it('keeps slot component state attached to the same row after sorting (itemKey)', async () => {
        const w = mount(DataTable, {
            props: { headers, items, itemKey: 'id' },
            slots: {
                'item-name': (item: { name: string }) => h(Stateful, { name: item.name }),
            },
        });
        await w.findAll('.vdt-thead-th')[0].trigger('click'); // name asc

        const rows = w.findAll('.vdt-tbody-tr');
        const rendered = rows.map((r) => r.get('.stateful').text());
        const ids = rows.map((r) => r.findAll('.vdt-tbody-td')[1].text());
        expect(ids).toEqual(['2', '3', '1']);
        expect(rendered).toEqual(['Alice', 'Bob', 'Carol']);
    });
});

describe('DataTable disabledRows reactivity', () => {
    it('select-all uses the latest disabledRows function', async () => {
        const w = mount(DataTable, {
            props: { headers, items, itemKey: 'id', itemsSelected: [], disabledRows: () => false },
        });
        await w.setProps({ disabledRows: (item: { id: number }) => item.id === 1 });

        await w.get('.vdt-thead-th .vdt-checkbox').trigger('click');

        const emitted = w.emitted('update:itemsSelected');
        expect(emitted).toBeTruthy();
        const selectedIds = (emitted!.at(-1)![0] as { id: number }[]).map((i) => i.id).sort();
        expect(selectedIds).toEqual([2, 3]);
    });

    it('header select-all status reflects the latest disabledRows function', async () => {
        const w = mount(DataTable, {
            props: {
                headers, items, itemKey: 'id',
                itemsSelected: [items[1], items[2]],
                disabledRows: () => false,
            },
        });
        const headerInput = () => w.get('.vdt-thead-th input').element as HTMLInputElement;
        expect(headerInput().indeterminate).toBe(true);

        // 第 1 筆改為停用後，可選的兩筆都已選取 → 全選
        await w.setProps({ disabledRows: (item: { id: number }) => item.id === 1 });
        expect(headerInput().checked).toBe(true);
        expect(headerInput().indeterminate).toBe(false);
    });
});

describe('DataTable selection with default props', () => {
    it('selects a row when disabledRows is not passed', async () => {
        const w = mount(DataTable, { props: { headers, items, itemKey: 'id', itemsSelected: [] } });
        await w.get('.vdt-tbody-tr .vdt-checkbox').trigger('click');
        const emitted = w.emitted('update:itemsSelected');
        expect(emitted?.at(-1)?.[0]).toEqual([items[0]]);
    });

    it('function-typed props keep Function as a runtime type (generic props must not lose it)', () => {
        const w = mount(DataTable, { props: { headers, items } });
        const vm = w.vm as unknown as { $props: Record<string, unknown> };
        expect(typeof vm.$props.disabledRows).toBe('function');
    });

    it('bodyRowClassName accepts a function', () => {
        const w = mount(DataTable, {
            props: { headers, items, bodyRowClassName: (item: { id: number }) => `row-${item.id}` },
        });
        expect(w.findAll('.vdt-tbody-tr')[0].classes()).toContain('row-1');
    });
});
