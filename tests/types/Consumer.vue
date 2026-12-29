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
		<template #body="{ items }">
			<!-- @vue-expect-error slot props 沒有這個欄位 -->
			{{ items[0]?.missing }}
		</template>
	</DataTable>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import DataTable, { type Header } from '../../src/index'

interface User {
	id: number
	name: string
}

const headers: Header[] = [{ text: 'Name', value: 'name' }]
const users = ref<User[]>([])
const selected = ref<User[]>([])
const table = ref<InstanceType<typeof DataTable>>()
</script>
