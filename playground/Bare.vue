<template>
	<section data-testid="basic">
		<DataTable :headers="headers" :items="items" item-key="id" :rows-per-page="5" :rows-items="[5, 10]" v-model:items-selected="selected.basic">
			<template #item-city="{ city }"><div class="user-box">{{ city }}</div></template>
			<template #expand="{ name }"><p class="user-detail">{{ name }} 的詳細資料 <button type="button">編輯 {{ name }}</button></p></template>
		</DataTable>
	</section>

	<!-- 展開內容裡還有可展開的表格 -->
	<section data-testid="nested">
		<DataTable :headers="headers" :items="items.slice(0, 1)" item-key="id" hide-footer>
			<template #expand>
				<DataTable :headers="headers" :items="items.slice(1, 2)" item-key="id" hide-footer>
					<template #expand><button class="nested-action" type="button">操作</button></template>
				</DataTable>
			</template>
		</DataTable>
	</section>

	<section data-testid="themed">
		<DataTable :headers="headers" :items="items" item-key="id" :rows-per-page="5" theme="rgb(200, 30, 30)" v-model:items-selected="selected.themed" />
	</section>

	<section data-testid="light">
		<DataTable :headers="headers" :items="items" item-key="id" :rows-per-page="5" mode="light" />
	</section>

	<!-- 自訂 checkbox + 點列選取：一次點擊只能切換一次 -->
	<section v-for="kind in checkboxKinds" :key="kind" :data-testid="`checkbox-${kind}`">
		<output>{{ updates[kind].join(' ') }}</output>
		<DataTable
			:headers="headers" :items="items.slice(0, 2)" item-key="id" click-row-to-select hide-footer :items-selected="selected[kind]"
			@update:items-selected="(rows) => update(kind, rows)">
			<template v-if="kind !== 'builtin'" #selection-checkbox="{ isSelected, toggleSelectItem }">
				<input v-if="kind === 'native'" class="user-checkbox" type="checkbox" :checked="isSelected" @change="toggleSelectItem" />
				<label v-else-if="kind === 'label'">
					<span class="user-checkbox">選</span><input type="checkbox" :checked="isSelected" @change="toggleSelectItem" />
				</label>
				<button v-else-if="kind === 'button'" class="user-checkbox" type="button" @click="toggleSelectItem">選</button>
				<input v-else class="user-checkbox" type="checkbox" :checked="isSelected" />
			</template>
		</DataTable>
	</section>

	<!-- 固定欄 + sticky header：兩個方向都會捲動 -->
	<section data-testid="scroll" style="display: flex; flex-direction: column; width: 500px; height: 320px">
		<DataTable
			class="scroll-table" :headers="wideHeaders" :items="items" item-key="id" :rows-per-page="25" fixed-header fixed-checkbox
			v-model:items-selected="selected.scroll" scroll-region-label="使用者清單" />
	</section>

	<!-- 沒有表頭時，欄寬要由資料列的儲存格撐開 -->
	<section data-testid="scroll-headless" style="width: 500px">
		<DataTable :headers="wideHeaders" :items="items.slice(0, 2)" item-key="id" hide-header hide-footer />
	</section>

	<!-- 表頭與表身都由使用端取代：沒有內建儲存格可以撐開欄寬 -->
	<section data-testid="scroll-custom-body" style="width: 500px">
		<DataTable :headers="wideHeaders" :items="items.slice(0, 2)" item-key="id" hide-header hide-footer>
			<template #body="{ items: rows }">
				<tbody>
					<tr v-for="row in rows" :key="row.id"><td>{{ row.name }}</td><td>{{ row.email }}</td><td>{{ row.city }}</td><td>{{ row.id }}</td></tr>
				</tbody>
			</template>
		</DataTable>
	</section>

	<section data-testid="custom-footer">
		<DataTable :headers="headers" :items="items.slice(0, 2)" item-key="id">
			<template #footer-desktop><p class="user-footer">自訂頁尾</p></template>
		</DataTable>
		<DataTable :headers="headers" :items="items.slice(0, 2)" item-key="id">
			<template #footer-content><p class="user-footer-content">取代整個頁尾</p></template>
		</DataTable>
	</section>
</template>

<script setup lang="ts">
import { reactive } from 'vue'

import DataTable, { type Header, type Item } from '../src/index'

const headers: Header[] = [
	{ text: 'Name', value: 'name', sortable: true },
	{ text: 'City', value: 'city' },
]
const wideHeaders: Header[] = [
	{ text: 'Name', value: 'name', fixed: true, width: 120 },
	{ text: 'Email', value: 'email', width: 260 },
	{ text: 'City', value: 'city', width: 260 },
	{ text: 'Id', value: 'id', fixed: true, fixedPosition: 'right', width: 80 },
]
const items: Item[] = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `user-${i + 1}`, city: `city-${i + 1}`, email: `user-${i + 1}@example.com` }))

const checkboxKinds = ['builtin', 'native', 'label', 'button', 'display'] as const
type Kind = (typeof checkboxKinds)[number]

const selected = reactive<Record<string, Item[]>>({ basic: [], themed: [], scroll: [], builtin: [], native: [], label: [], button: [], display: [] })
// 每次 update:itemsSelected 記下選取的 id，重複切換會多出一筆
const updates = reactive<Record<Kind, string[]>>({ builtin: [], native: [], label: [], button: [], display: [] })
const update = (kind: Kind, rows: Item[]) => {
	selected[kind] = rows
	updates[kind].push(`[${rows.map((row) => row.id).join()}]`)
}
</script>

<style>
/* 使用端自己的樣式：content-box 是瀏覽器預設，套件不應改動它 */
.user-box {
	width: 100px;
	padding: 4px;
	border: 1px solid;
}

.scroll-table {
	flex: 1;
	min-height: 0;
}
</style>
