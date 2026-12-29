<!-- 使用端型別測試：不執行，只由 pnpm type-check 檢查。
     每個 expect-error 的下一行必須報錯；型別推導失效（變成 any）時，expect-error 本身會報錯 -->
<template>
	<DataTable
		ref="table"
		:headers="headers"
		:items="users"
		item-key="id"
		:disabled-rows="(user) => user.id === 1"
		:body-row-class-name="(user) => user.name"
		v-model:items-selected="selected"
		@select-row="(user) => user.name"
		@click-row="(row) => [row.name, row.isSelected, row.indexInCurrentPage]"
		@update:server-options="(options) => options?.page">
		<template #item-name="user">{{ user.name.toUpperCase() }}</template>
		<template #expand="user">{{ user.id.toFixed() }}</template>
		<template #body="{ items }">{{ items[0]?.name }}</template>
		<template #footer-content="{ selectedItems }">{{ selectedItems[0]?.name }}</template>
	</DataTable>

	<!-- 分頁與排序的 v-model：單欄與多欄的 ref 都能直接綁定 -->
	<DataTable
		:headers="headers"
		:items="users"
		v-model:current-page="page"
		v-model:rows-per-page="size"
		v-model:sort-by="field"
		v-model:sort-type="direction"
		@update:current-page="(value) => value.toFixed()"
		@update:rows-per-page="(value) => value.toFixed()" />
	<DataTable :headers="headers" :items="users" multi-sort v-model:sort-by="fields" v-model:sort-type="directions" />
	<DataTable :headers="headers" :items="users" v-model:rows-per-page="optionalSize" />
	<!-- 自行處理事件時型別與 prop 相同，不會是 null 或 undefined；單欄要先排除陣列 -->
	<DataTable
		:headers="headers"
		:items="users"
		:sort-by="field"
		:sort-type="direction"
		@update:sort-by="(value) => typeof value === 'string' && (field = value)"
		@update:sort-type="(value) => typeof value === 'string' && (direction = value)" />
	<DataTable :headers="headers" :items="users" mode="auto" locale="ko-KR" />
	<!-- reference.md 的欄位對齊範例 -->
	<DataTable v-bind="align" :headers="headers" :items="users" @select-row="(user) => user.name" />
	<!-- @vue-expect-error 沒有這個模式 -->
	<DataTable :headers="headers" :items="users" mode="system" />
	<!-- @vue-expect-error 頁碼必須是數字 -->
	<DataTable :headers="headers" :items="users" v-model:current-page="field" />
	<!-- @vue-expect-error 可能是陣列 -->
	<DataTable :headers="headers" :items="users" @update:sort-by="(value) => (field = value)" />

	<!-- @vue-expect-error 事件 payload 沒有這個欄位 -->
	<DataTable :headers="headers" :items="users" @select-row="(user) => user.missing" />
	<!-- @vue-expect-error 函式 prop 的列型別由 items 推導 -->
	<DataTable :headers="headers" :items="users" :disabled-rows="(user) => user.missing" />
	<!-- @vue-expect-error 必填 -->
	<DataTable :items="users" />
	<DataTable :headers="headers" :items="users">
		<template #item-name="user">
			<!-- @vue-expect-error slot props 沒有這個欄位 -->
			{{ user.missing }}
		</template>
		<template #header="{ sortType }">{{ sortLabels[sortType] }}</template>
		<template #header-name="{ header, sortType }">
			{{ header.fixed }}{{ sortLabels[sortType] }}
			<!-- @vue-expect-error 沒有這個方向 -->
			{{ sortType === 'ascending' }}
		</template>
		<template #body="{ items }">
			<!-- @vue-expect-error slot props 沒有這個欄位 -->
			{{ items[0]?.missing }}
		</template>
	</DataTable>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import DataTable, { type Header, type SortType } from '../../src/index'

interface User {
	id: number
	name: string
}

const headers: Header[] = [{ text: 'Name', value: 'name' }]
const users = ref<User[]>([])
const selected = ref<User[]>([])
const alignColumns = (columns: Record<string, 'center' | 'right'>) => {
	const className = (column: string) => (columns[column] ? `cell-${columns[column]}` : '')
	return { headerItemClassName: (header: Header) => className(header.value), bodyItemClassName: (column: string) => className(column) }
}
const align = alignColumns({ name: 'right' })
const sortLabels = { asc: '升冪', desc: '降冪', none: '' }
const page = ref(1)
const size = ref(25)
const optionalSize = ref<number>()
const field = ref('')
const direction = ref<SortType>('asc')
const fields = ref<string[]>([])
const directions = ref<SortType[]>([])
const table = ref<InstanceType<typeof DataTable>>()
</script>
