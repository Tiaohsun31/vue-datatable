<template>
	<section data-testid="basic">
		<DataTable :headers="headers" :items="items" item-key="id" :rows-per-page="5" :rows-items="[5, 10]" v-model:items-selected="selected.basic">
			<template #item-city="{ city }"><div class="user-box">{{ city }}</div></template>
			<template #expand="{ name }"
				><p class="user-detail">{{ name }} 的詳細資料 <button type="button">編輯 {{ name }}</button></p></template
			>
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

	<!-- 從外部控制展開：第 1、2 頁各有一列一開始就展開，user-2 不能展開 -->
	<section data-testid="expansion">
		<output>{{ expandedKeys.join() }}</output>
		<DataTable
			:headers="headers"
			:items="items"
			item-key="id"
			:rows-per-page="3"
			:rows-items="[3]"
			v-model:expanded-keys="expandedKeys"
			:row-expandable="({ id }) => id !== 2">
			<template #expand="{ name }"><p>{{ name }} 的內容</p></template>
		</DataTable>
	</section>

	<section data-testid="themed">
		<DataTable
			:headers="headers"
			:items="items"
			item-key="id"
			:rows-per-page="5"
			theme="rgb(200, 30, 30)"
			v-model:items-selected="selected.themed" />
	</section>

	<section data-testid="light">
		<DataTable :headers="headers" :items="items" item-key="id" :rows-per-page="5" mode="light" />
	</section>

	<section data-testid="auto">
		<DataTable :headers="headers" :items="items" item-key="id" :rows-per-page="5" mode="auto" />
	</section>

	<!-- 展開內容裡的表格沿用外層的 mode；全域沒有設定 -->
	<section v-for="outer in modes" :key="outer" :data-testid="`mode-${outer}`">
		<DataTable
			class="outer"
			:headers="headers"
			:items="items.slice(0, 1)"
			item-key="id"
			:expanded-keys="[1]"
			hide-footer
			:mode="outer === 'unset' ? undefined : outer">
			<template #expand>
				<DataTable
					v-for="inner in modes"
					:key="inner"
					:class="`inner-${inner}`"
					:headers="headers"
					:items="items.slice(0, 1)"
					item-key="id"
					hide-footer
					:mode="inner === 'unset' ? undefined : inner" />
			</template>
		</DataTable>
	</section>

	<!-- 自訂 checkbox + 點列選取：一次點擊只能切換一次 -->
	<section v-for="kind in checkboxKinds" :key="kind" :data-testid="`checkbox-${kind}`">
		<output>{{ updates[kind].join(' ') }}</output>
		<DataTable
			:headers="headers"
			:items="items.slice(0, 2)"
			item-key="id"
			click-row-to-select
			hide-footer
			:items-selected="selected[kind]"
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

	<!-- slot 收到使用端原本的列（列有 class、style、index、checkbox 欄位）；內容依賴外部狀態，沒有輸出時顯示預設內容 -->
	<section data-testid="slots">
		<label>後綴 <input v-model="slotState.suffix" type="text" /></label>
		<label><input v-model="slotState.on" type="checkbox" /> 自訂內容</label>
		<DataTable :headers="slotHeaders" :items="ownFieldRows" item-key="id" show-index hide-footer v-model:items-selected="slotSelected">
			<template #header-name="{ header }"><b v-if="slotState.on">{{ header.text }}{{ slotState.suffix }}</b></template>
			<template #item-index="{ index, name }"><b v-if="slotState.on">{{ index }}/{{ name }}</b></template>
			<template #item-name="row"
				><b v-if="slotState.on">{{ row.name }} {{ row.style }} {{ row.index }} {{ row.checkbox }}{{ slotState.suffix }}</b></template
			>
			<template #expand-button="{ expanded, toggle }"
				><button v-if="slotState.on" type="button" @click.stop="toggle">{{ expanded ? '收合' : '展開' }}</button></template
			>
			<template #expand="row"><p>{{ row.class.join('+') }}{{ slotState.suffix }}</p></template>
		</DataTable>
	</section>

	<!-- 固定欄 + sticky header：兩個方向都會捲動 -->
	<section data-testid="scroll" style="display: flex; flex-direction: column; width: 500px; height: 320px">
		<DataTable
			class="scroll-table"
			:headers="wideHeaders"
			:items="items"
			item-key="id"
			:rows-per-page="25"
			fixed-header
			fixed-checkbox
			v-model:items-selected="selected.scroll"
			scroll-region-label="使用者清單" />
	</section>

	<!-- 勾選欄與展開鈕欄的寬度；wide-column 的樣式由 columns.spec.ts 加入 -->
	<section data-testid="columns" style="width: 500px">
		<DataTable
			:headers="wideHeaders"
			:items="items.slice(0, 2)"
			item-key="id"
			hide-footer
			v-model:items-selected="selected.columns"
			:header-item-class-name="(header) => (['checkbox', 'expand'].includes(header.value) ? 'wide-column' : '')">
			<template #expand>詳細資料</template>
		</DataTable>
	</section>

	<section data-testid="columns-headless" style="width: 500px">
		<DataTable
			:headers="wideHeaders"
			:items="items.slice(0, 2)"
			item-key="id"
			hide-header
			hide-footer
			v-model:items-selected="selected.columns"
			:body-item-class-name="(column) => (['checkbox', 'expand'].includes(column) ? 'wide-column' : '')">
			<template #expand>詳細資料</template>
		</DataTable>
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
					<tr v-for="row in rows" :key="row.id">
						<td>{{ row.name }}</td>
						<td>{{ row.email }}</td>
						<td>{{ row.city }}</td>
						<td>{{ row.id }}</td>
					</tr>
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

	<!-- reference.md 的單選範例：點列與單選鈕共用一個 id -->
	<section data-testid="single-select">
		<output>{{ picked ?? '-' }}</output>
		<DataTable
			:headers="pickHeaders"
			:items="items"
			item-key="id"
			:rows-per-page="3"
			:rows-items="[3]"
			:body-row-class-name="({ id }) => (id === picked ? 'is-picked' : '')"
			@click-row="({ id }) => (picked = id)">
			<template #item-pick="{ id, name }"
				><input v-model="picked" type="radio" name="picked-user" :value="id" :aria-label="`Pick ${name}`"
			/></template>
		</DataTable>
	</section>

	<!-- 只自訂一種、或兩種頁尾版面都自訂：同一時間只能看到一種 -->
	<section v-for="kind in footerKinds" :key="kind" :data-testid="`footer-${kind}`" style="width: 800px">
		<DataTable :headers="headers" :items="items" item-key="id" :rows-per-page="5">
			<template v-if="kind !== 'desktop'" #footer-mobile="{ nextPage }"><button type="button" @click="nextPage">手機頁尾</button></template>
			<template v-if="kind !== 'mobile'" #footer-desktop="{ nextPage }"><button type="button" @click="nextPage">桌機頁尾</button></template>
		</DataTable>
	</section>

	<!-- 只有一欄而且固定：放得下就不能多出捲動範圍 -->
	<section data-testid="fixed-only" style="width: 500px">
		<DataTable
			:headers="[{ text: 'Name', value: 'name', fixed: 'left' }]"
			:items="items.slice(0, 2)"
			item-key="id"
			hide-footer
			scroll-region-label="只有一欄" />
	</section>

	<!-- 展開內容裡的表格放得下，外層要捲動：陰影只看自己的表格 -->
	<section data-testid="fixed-nested" style="width: 500px">
		<DataTable class="outer" :headers="wideHeaders" :items="items.slice(0, 1)" item-key="id" :expanded-keys="[1]" hide-footer>
			<template #expand>
				<div style="width: 450px">
					<DataTable class="inner" :headers="narrowHeaders" :items="items.slice(0, 1)" item-key="id" hide-footer />
				</div>
			</template>
		</DataTable>
	</section>

	<!-- 載入遮罩：左右固定欄、兩個方向都會捲動；展開內容裡的表格一直在載入 -->
	<section data-testid="loading">
		<label><input v-model="loading.on" type="checkbox" /> loading</label>
		<label><input v-model="loading.fixedHeader" type="checkbox" /> fixedHeader</label>
		<label><input v-model="loading.empty" type="checkbox" /> 沒有資料</label>
		<output>{{ loading.log.join(' ') }}</output>
		<div style="display: flex; flex-direction: column; width: 500px; height: 320px">
			<DataTable
				class="scroll-table loading-table"
				:headers="loadingHeaders"
				:items="loading.empty ? [] : items"
				item-key="id"
				:rows-per-page="25"
				:fixed-header="loading.fixedHeader"
				:loading="loading.on">
				<template #item-actions="{ id }"><button class="user-action" type="button" @click="loading.log.push(`${id}`)">操作</button></template>
				<template #expand="{ id }">
					<DataTable
						v-if="id === 2"
						class="nested-static"
						:headers="headers"
						:items="items"
						item-key="id"
						:rows-per-page="3"
						fixed-header />
					<DataTable v-else class="nested-loading" :headers="headers" :items="items.slice(0, 3)" item-key="id" hide-footer loading />
				</template>
			</DataTable>
		</div>
	</section>

	<!-- 沒有限制高度：遮罩不能讓表格多出捲軸 -->
	<section data-testid="loading-auto" style="width: 500px">
		<DataTable :headers="headers" :items="items" item-key="id" :rows-per-page="5" loading />
	</section>
</template>

<script setup lang="ts">
import { reactive, ref, shallowRef } from 'vue'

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
const narrowHeaders: Header[] = [
	{ text: 'Name', value: 'name', fixed: 'left', width: 110 },
	{ text: 'City', value: 'city', width: 110 },
	{ text: 'Id', value: 'id', fixed: 'right', width: 110 },
]
const loadingHeaders: Header[] = [
	{ text: 'Name', value: 'name', fixed: 'left', width: 120, sortable: true },
	{ text: 'Email', value: 'email', width: 260, sortable: true },
	{ text: 'City', value: 'city', width: 260 },
	{ text: 'Actions', value: 'actions', fixed: 'right', width: 90 },
]
const items: Item[] = Array.from({ length: 12 }, (_, i) => ({
	id: i + 1,
	name: `user-${i + 1}`,
	city: `city-${i + 1}`,
	email: `user-${i + 1}@example.com`,
}))

interface OwnFieldRow {
	id: number
	name: string
	class: string[]
	style: string
	index: string
	checkbox: string
}
const slotHeaders: Header[] = [
	{ text: 'Name', value: 'name' },
	{ text: 'Style', value: 'style' },
]
// 凍結：表格改寫任何欄位都會拋錯
const ownFieldRows: OwnFieldRow[] = ['a', 'b'].map((name, i) =>
	Object.freeze({ id: i + 1, name, class: ['x', 'y'], style: 'modern', index: `own-${i + 1}`, checkbox: 'mine' }),
)
const slotState = reactive({ suffix: '', on: true })
const slotSelected = shallowRef<OwnFieldRow[]>([])

const expandedKeys = ref<number[]>([1, 4])

const picked = ref<number>()
const pickHeaders: Header[] = [{ text: 'Pick', value: 'pick', width: 60 }, ...headers]

const loading = reactive({ on: false, fixedHeader: true, empty: false, log: [] as string[] })

const modes = ['unset', 'light', 'dark', 'auto'] as const

const footerKinds = ['mobile', 'desktop', 'both'] as const

const checkboxKinds = ['builtin', 'native', 'label', 'button', 'display'] as const
type Kind = (typeof checkboxKinds)[number]

const selected = reactive<Record<string, Item[]>>({
	basic: [],
	themed: [],
	scroll: [],
	columns: [],
	builtin: [],
	native: [],
	label: [],
	button: [],
	display: [],
})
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

.is-picked {
	background-color: rgb(254, 243, 199);
}

.scroll-table {
	flex: 1;
	min-height: 0;
}
</style>
