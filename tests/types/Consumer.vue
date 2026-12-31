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
		<template #item-index="{ index, name }">
			{{ index.toFixed() }}{{ name }}
			<!-- @vue-expect-error 序號是數字 -->
			{{ index.trim() }}
		</template>
		<template #expand="user">
			{{ user.id.toFixed() }}
			<!-- @vue-expect-error 不會多帶序號 -->
			{{ user.index }}
		</template>
		<template #selection-checkbox="{ item, isSelected }">
			{{ item.name }}{{ isSelected }}
			<!-- @vue-expect-error 勾選狀態由 isSelected 取得 -->
			{{ item.checkbox }}
		</template>
		<template #body="{ items }">{{ items[0]?.name }}</template>
		<template #footer-content="{ selectedItems }">{{ selectedItems[0]?.name }}</template>
	</DataTable>

	<!-- 頁尾 slot 的參數都相同，列型別由 items 推導 -->
	<DataTable :headers="headers" :items="users">
		<template #pagination="{ isLastPage, nextPage, items }"
			><button :disabled="isLastPage" @click="nextPage">{{ items[0]?.name }}</button></template
		>
		<template #pagination-info="{ currentPageFirstIndex, totalItemsLength }"
			>{{ currentPageFirstIndex.toFixed() }} / {{ totalItemsLength }}</template
		>
		<template #rows-per-page="{ rowsPerPage, rowsItems, updateRowsPerPage }">
			<button v-for="n in rowsItems" :key="n" @click="updateRowsPerPage(n)">{{ rowsPerPage.toFixed() }}</button>
		</template>
		<template #footer-mobile="{ selectedItems }">{{ selectedItems[0]?.id }}</template>
		<template #footer-desktop="{ rowsPerPage }">
			{{ rowsPerPage.toFixed() }}
			<!-- @vue-expect-error 是數字，不是 3.x 的物件 -->
			{{ rowsPerPage.current }}
		</template>
	</DataTable>
	<DataTable :headers="headers" :items="users">
		<!-- @vue-expect-error 移除的 slot -->
		<template #prepend>x</template>
		<!-- @vue-expect-error 移除的 slot -->
		<template #append>x</template>
		<!-- @vue-expect-error 移除的短名稱 -->
		<template #pagination-info="{ total }">{{ total }}</template>
		<!-- @vue-expect-error 移除的 rawProps -->
		<template #rows-per-page="{ rawProps }">{{ rawProps }}</template>
		<template #body="rows">
			<!-- @vue-expect-error 只有 items，沒有數字鍵 -->
			{{ rows[0] }}
		</template>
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

	<!-- server 模式的 payload 可直接存回，清除排序時是 undefined -->
	<DataTable :headers="headers" :items="users" v-model:server-options="server" />
	<DataTable :headers="headers" :items="users" v-model:server-options="serverWithKeyword" />
	<DataTable :headers="headers" :items="users" :server-options="server" @update:server-options="(options) => (server = options)" />

	<!-- 自訂排序：參數由 items 推導，列型別不受 headers 的標註影響 -->
	<DataTable :headers="[{ text: 'Name', value: 'name', sort: (a, b) => a.id - b.id }]" :items="users">
		<template #item-name="user">{{ user.id.toFixed() }}{{ user.name.trim() }}</template>
	</DataTable>
	<!-- @vue-expect-error 列沒有這個欄位 -->
	<DataTable :headers="[{ text: 'Name', value: 'name', sort: (a, b) => a.missing - b.id }]" :items="users" />
	<!-- @vue-expect-error 要回傳數字 -->
	<DataTable :headers="[{ text: 'Name', value: 'name', sort: (a, b) => a.name }]" :items="users" />
	<DataTable :headers="userHeaders" :items="users" />
	<!-- Header<User>[] 可以傳給參數是 Header[] 的共用函式 -->
	<DataTable :headers="visibleHeaders(userHeaders)" :items="users" />
	<!-- 較寬的列型別（只有 name）不影響列型別 -->
	<DataTable :headers="namedHeaders" :items="users" @select-row="(user) => user.id.toFixed()">
		<template #item-name="user">
			{{ user.id.toFixed() }}
			<!-- @vue-expect-error slot props 沒有這個欄位 -->
			{{ user.missing }}
		</template>
	</DataTable>
	<!-- @vue-expect-error 其他資料的欄位定義 -->
	<DataTable :headers="orderHeaders" :items="users" />

	<!-- 展開控制：key 是數字或文字的 ref 都能綁定；rowExpandable 的列型別由 items 推導 -->
	<DataTable
		:headers="headers"
		:items="users"
		item-key="id"
		v-model:expanded-keys="expandedIds"
		:row-expandable="(user) => user.id > 1 && user.name.length > 0"
		@update:expanded-keys="(keys) => keys.slice(-1)">
		<template #expand-button="{ item, expanded, toggle }">
			<button @click="toggle">{{ item.name }}{{ expanded }}</button>
			<button @click="toggle($event)">x</button>
			<button @click="toggle()">x</button>
			<!-- @vue-expect-error 只接受事件 -->
			<button @click="toggle(item)">x</button>
		</template>
	</DataTable>
	<DataTable :headers="headers" :items="users" item-key="id" v-model:expanded-keys="expandedCodes" />
	<DataTable :headers="headers" :items="users" item-key="id" :expanded-keys="[1, 'a']" :row-expandable="canExpand" />
	<!-- @vue-expect-error 列沒有這個欄位 -->
	<DataTable :headers="headers" :items="users" :row-expandable="(user) => user.missing" />
	<!-- @vue-expect-error 要回傳布林值 -->
	<DataTable :headers="headers" :items="users" :row-expandable="(user) => user.name" />
	<!-- @vue-expect-error key 只能是文字或數字 -->
	<DataTable :headers="headers" :items="users" :expanded-keys="users" />

	<DataTable :headers="headers" :items="users" @update-page-items="(rows) => (visible = rows)" @update-total-items="(rows) => rows[0]?.name" />
	<!-- @vue-expect-error 事件 payload 沒有這個欄位 -->
	<DataTable :headers="headers" :items="users" @update-page-items="(rows) => rows[0]?.index" />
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

import DataTable, { type Header, type ServerOptions, type SortType } from '../../src/index'

interface User {
	id: number
	name: string
}

const headers: Header[] = [{ text: 'Name', value: 'name' }]
const userHeaders: Header<User>[] = [{ text: 'Name', value: 'name', sort: (a, b) => a.name.localeCompare(b.name) || a.id - b.id }]
const namedHeaders: Header<{ name: string }>[] = [{ text: 'Name', value: 'name', sort: (a, b) => a.name.localeCompare(b.name) }]
const orderHeaders: Header<{ total: number }>[] = [{ text: 'Total', value: 'total', sort: (a, b) => a.total - b.total }]
const visibleHeaders = (columns: Header[]) => columns.filter(({ value }) => value !== 'hidden')
const users = ref<User[]>([])
const selected = ref<User[]>([])
const visible = ref<User[]>([])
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
const server = ref<ServerOptions>({ page: 1, rowsPerPage: 25 })
const serverWithKeyword = ref<ServerOptions & { keyword?: string }>({ page: 1, rowsPerPage: 25, keyword: 'a' })
const expandedIds = ref<number[]>([])
const expandedCodes = ref<string[]>([])
const canExpand = (user: User) => user.id > 1
const table = ref<InstanceType<typeof DataTable>>()
</script>
