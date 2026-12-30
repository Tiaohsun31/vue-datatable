<template>
    <div class="min-h-screen p-8 space-y-6" :class="dark ? 'bg-neutral-900' : 'bg-neutral-100'">
        <!-- 控制列 -->
        <div class="flex flex-wrap items-center gap-4 p-4 rounded-lg"
            :class="dark ? 'bg-neutral-800 text-white' : 'bg-white text-neutral-800'">
            <h1 class="text-lg font-bold">DataTable Playground</h1>
            <label class="flex items-center gap-2 text-sm">
                主色：
                <input v-model="theme" class="border rounded px-2 py-1 w-32 text-black" />
            </label>
            <button class="px-3 py-1 rounded border text-sm" @click="dark = !dark">
                切換 {{ dark ? '淺色' : '深色' }}
            </button>
            <label class="flex items-center gap-2 text-sm">
                <input type="checkbox" v-model="borderCell" /> borderCell
            </label>
            <label class="flex items-center gap-2 text-sm">
                <input type="checkbox" v-model="multiSort" /> multiSort
            </label>
            <label class="flex items-center gap-2 text-sm">
                locale：
                <select v-model="locale" class="border rounded px-2 py-1 text-black">
                    <option v-for="name in Object.keys(locales)" :key="name">{{ name }}</option>
                </select>
            </label>
            <span class="text-sm">已選 {{ selected.length }} 筆</span>
        </div>

        <!-- 表格 -->
        <DataTable :headers="headers" :items="items" :theme="theme" :mode="dark ? 'dark' : 'light'"
            :rows-per-page="5" :border-cell="borderCell" :multi-sort="multiSort" :locale="locale" item-key="email"
            show-index
            v-model:items-selected="selected" :search-value="search" search-field="name">
            <template #expand="item">
                <div class="p-4 text-sm">
                    展開內容：{{ item.name }}（{{ item.email }}）
                </div>
            </template>
        </DataTable>

        <div class="flex items-center gap-2">
            <input v-model="search" placeholder="搜尋 name…"
                class="border rounded px-2 py-1 text-sm text-black" />
        </div>

        <!-- 分頁與排序的 v-model：表格與外部控制項雙向同步 -->
        <section class="space-y-3 p-4 rounded-lg" :class="dark ? 'bg-neutral-800 text-white' : 'bg-white text-neutral-800'">
            <h2 class="font-bold">分頁與排序的 v-model（4.0.0）</h2>
            <div id="model-controls" class="flex flex-wrap items-center gap-4 text-sm">
                <label>頁碼 <input v-model.number="page" type="number" class="w-16 rounded border bg-white px-1 text-black" /></label>
                <label>每頁筆數 <input v-model.number="size" type="number" class="w-16 rounded border bg-white px-1 text-black" /></label>
                <label>排序欄位
                    <select v-model="sortBy" class="rounded border bg-white px-1 text-black">
                        <option value="">（無）</option>
                        <option v-for="field in ['name', 'gender', 'age', 'city']" :key="field">{{ field }}</option>
                    </select>
                </label>
                <label>方向
                    <select v-model="sortType" class="rounded border bg-white px-1 text-black">
                        <option>asc</option>
                        <option>desc</option>
                    </select>
                </label>
                <label><input v-model="modelLoading" type="checkbox" /> loading</label>
                <label>搜尋 <input v-model="modelSearch" class="w-24 rounded border bg-white px-1 text-black" /></label>
                <span data-testid="model-state">{{ { page, size, sortBy, sortType } }}</span>
            </div>
            <DataTable :headers="headers" :items="items" :theme="theme" :mode="dark ? 'dark' : 'light'" :locale="locale"
                item-key="email" :rows-items="[2, 5]" :loading="modelLoading" :search-value="modelSearch"
                v-model:current-page="page" v-model:rows-per-page="size" v-model:sort-by="sortBy" v-model:sort-type="sortType" />
        </section>

        <!-- 排序與隱藏頁尾：自訂排序、空值與混合型別、多欄排序、server 模式清除排序 -->
        <section class="space-y-3 p-4 rounded-lg" :class="dark ? 'bg-neutral-800 text-white' : 'bg-white text-neutral-800'">
            <h2 class="font-bold">排序與隱藏頁尾（4.0.0）</h2>
            <div class="flex flex-wrap items-center gap-4 text-sm">
                <label><input v-model="hideFooter" type="checkbox" /> hideFooter</label>
                <label><input v-model="mustSort" type="checkbox" /> mustSort</label>
                <label><input v-model="multiSort" type="checkbox" /> multiSort</label>
                <label><input v-model="serverMode" type="checkbox" /> server 模式（只顯示送出的狀態，不會真的排序）</label>
                <span v-if="serverMode" data-testid="server-state">{{ sentOptions }}</span>
            </div>
            <DataTable :key="String(serverMode)" data-testid="sort-demo" :headers="sortHeaders" :items="sortRows" :theme="theme"
                :mode="dark ? 'dark' : 'light'" :locale="locale" item-key="id" show-index :multi-sort="multiSort" :must-sort="mustSort"
                :hide-footer="hideFooter" :server-options="serverMode ? serverOptions : null" :server-items-length="60"
                @update:server-options="updateServerOptions" />
        </section>

        <!-- 展開控制：外部狀態、不可展開的列、內容的保留與移除、固定欄 -->
        <section class="space-y-3 p-4 rounded-lg" :class="dark ? 'bg-neutral-800 text-white' : 'bg-white text-neutral-800'">
            <h2 class="font-bold">展開控制（4.0.0）</h2>
            <div class="flex flex-wrap items-center gap-4 text-sm">
                <label><input v-model="expandBound" type="checkbox" /> v-model:expanded-keys</label>
                <label><input v-model="expandSingle" type="checkbox" /> 一次只展開一列（要綁定）</label>
                <label><input v-model="expandLimited" type="checkbox" /> id 是 3 的倍數不能展開</label>
                <button class="rounded border px-2" @click="expandedKeys = expandRows.map((row) => row.id)">全部展開</button>
                <button class="rounded border px-2" @click="expandedKeys = []">全部收合</button>
                <span data-testid="expand-state">[{{ expandedKeys.join(', ') }}]，建立過 {{ expandCreated }} 份內容</span>
            </div>
            <DataTable :key="String(expandBound)" data-testid="expand-demo" :headers="expandHeaders" :items="expandRows" :theme="theme"
                :mode="dark ? 'dark' : 'light'" :locale="locale" item-key="id" :rows-per-page="4" :rows-items="[4, 8]"
                :row-expandable="(row) => !expandLimited || row.id % 3 !== 0" v-bind="expandBinding">
                <template #expand="row">
                    <div class="flex items-center gap-2 p-4 text-sm" @vue:mounted="expandCreated++">
                        {{ row.name }} 的內容
                        <input class="w-40 rounded border bg-white px-1 text-black" placeholder="輸入文字，看有沒有保留" />
                    </div>
                </template>
            </DataTable>
        </section>

        <!-- 水平溢出 / 可及性示範：固定高度 flex 版面 + 窄容器 + 左 checkbox 固定 + 右操作欄固定 -->
        <section class="space-y-3 p-4 rounded-lg" :class="dark ? 'bg-neutral-800 text-white' : 'bg-white text-neutral-800'">
            <h2 class="font-bold">水平溢出偵測（3.1.0）</h2>
            <div class="flex flex-wrap items-center gap-4 text-sm">
                <label class="flex items-center gap-2">
                    容器寬度 {{ regionWidth }}px
                    <input v-model.number="regionWidth" type="range" min="480" max="1200" step="10" />
                </label>
                <label class="flex items-center gap-2">
                    <input type="checkbox" v-model="showScrollHint" /> showScrollHint
                </label>
                <label class="flex items-center gap-2">
                    <input type="checkbox" v-model="scrollLoading" /> loading
                </label>
                <span data-testid="overflow-state">hasHorizontalOverflow：{{ hasOverflow }}</span>
            </div>

            <div id="scroll-demo" class="flex h-[420px] flex-col gap-2 border border-dashed p-2"
                :style="{ width: `${regionWidth}px` }">
                <div class="shrink-0 text-xs opacity-70">頁首（固定高度 flex 版面，DataTable 傳 class="min-h-0 flex-1"）</div>
                <DataTable ref="scrollDemoTable" class="min-h-0 flex-1" :headers="scrollHeaders" :items="items"
                    :theme="theme" :mode="dark ? 'dark' : 'light'" :locale="locale" item-key="email"
                    :rows-per-page="25" fixed-checkbox fixed-header v-model:items-selected="scrollSelected"
                    :show-scroll-hint="showScrollHint" :loading="scrollLoading" scroll-region-label="使用者清單"
                    @update:has-horizontal-overflow="hasOverflow = $event">
                    <template #item-actions="item">
                        <div class="flex gap-1">
                            <button class="rounded border px-2 py-0.5 text-xs" @click.stop="lastAction = `編輯 ${item.name}`">編輯</button>
                            <input class="w-16 rounded border px-1 text-xs text-black" placeholder="備註" @click.stop />
                        </div>
                    </template>
                </DataTable>
            </div>
            <p class="text-sm">最後操作：{{ lastAction || '—' }}</p>
        </section>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import DataTable, { locales, type Header, type Item, type LocaleName, type ServerOptions, type SortType } from '../src/index'

const theme = ref('indigo')
const locale = ref<LocaleName>('en')
const dark = ref(false)
const borderCell = ref(false)
const multiSort = ref(false)
const search = ref('')
const selected = ref<Item[]>([])

const page = ref(2)
const size = ref(3)
const sortBy = ref('')
const sortType = ref<SortType>('asc')
const modelLoading = ref(false)
const modelSearch = ref('')

const hideFooter = ref(false)
const mustSort = ref(false)
const serverMode = ref(false)
const serverOptions = ref<ServerOptions>({ page: 2, rowsPerPage: 25 })
const sentOptions = ref('')
const updateServerOptions = (options: ServerOptions) => {
    serverOptions.value = options
    // JSON 會略過 undefined，改以文字顯示才看得出來
    sentOptions.value = Object.entries(options).map(([key, value]) => `${key}: ${value}`).join('、')
}

interface SortRow {
    id: number
    name: string
    level: string
    score: number | string | null
}
const collator = new Intl.Collator('zh-Hant-u-co-stroke')
const levels = ['低', '中', '高']
const sortHeaders: Header<SortRow>[] = [
    { text: '姓名（筆畫）', value: 'name', sortable: true, sort: (a, b) => collator.compare(a.name, b.name) },
    { text: '等級（自訂）', value: 'level', sortable: true, sort: (a, b) => levels.indexOf(a.level) - levels.indexOf(b.level) },
    { text: '分數（含空值與文字）', value: 'score', sortable: true },
    { text: '不可排序', value: 'id' },
]
const scores = [3, null, 'N/A', 10, 0, '', 7]
const sortRows: SortRow[] = Array.from({ length: 60 }, (_, i) => ({
    id: i + 1,
    name: `${['陳', '丁', '王', '林', '一'][i % 5]}${i + 1}`,
    level: levels[(i * 2) % 3]!,
    score: scores[i % 7]!,
}))

const expandHeaders: Header[] = [
    { text: 'Name', value: 'name', sortable: true, fixed: 'left', width: 160 },
    { text: 'Note', value: 'note', width: 900 },
    { text: 'Id', value: 'id', sortable: true, fixed: 'right', width: 80 },
]
const expandRows = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `訂單 ${i + 1}`, note: '橫向捲動時，展開內容與固定欄的位置' }))
const expandBound = ref(true)
const expandSingle = ref(false)
const expandLimited = ref(true)
const expandedKeys = ref<(string | number)[]>([1, 6])
const expandCreated = ref(0)
const expandBinding = computed(() =>
    expandBound.value
        ? {
              expandedKeys: expandedKeys.value,
              'onUpdate:expandedKeys': (keys: (string | number)[]) => (expandedKeys.value = expandSingle.value ? keys.slice(-1) : keys),
          }
        : {},
)

const headers: Header[] = [
    { text: 'Name', value: 'name', sortable: true, fixed: true, width: 160 },
    { text: 'Gender', value: 'gender', sortable: true },
    { text: 'Age', value: 'age', sortable: true },
    { text: 'Email', value: 'email' },
    { text: 'City', value: 'city', sortable: true },
]

const firstNames = ['Alice', 'Bob', 'Carol', 'David', 'Eve', 'Frank', 'Grace', 'Heidi', 'Ivan', 'Judy', 'Mallory', 'Niaj']
const cities = ['Taipei', 'Tokyo', 'Seoul', 'Osaka', 'Kaohsiung']
// 水平溢出示範
const regionWidth = ref(720)
const showScrollHint = ref(true)
const scrollLoading = ref(false)
const hasOverflow = ref(false)
const scrollSelected = ref<Item[]>([])
const lastAction = ref('')
const scrollHeaders: Header[] = [
    { text: 'Name', value: 'name', sortable: true, fixed: 'left', width: 140 },
    { text: 'Gender', value: 'gender', sortable: true, width: 120 },
    { text: 'Age', value: 'age', sortable: true, width: 100 },
    { text: 'Email', value: 'email', width: 220 },
    { text: 'City', value: 'city', sortable: true, width: 140 },
    { text: 'Actions', value: 'actions', fixed: 'right', width: 150 },
]

const items: Item[] = firstNames.map((name, i) => ({
    name,
    gender: i % 2 === 0 ? 'male' : 'female',
    age: 20 + ((i * 7) % 40),
    email: `${name.toLowerCase()}@example.com`,
    city: cities[i % cities.length],
}))
</script>
