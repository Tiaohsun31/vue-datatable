// 打包前檢查 dist 是否完整（由 prepack 執行，缺檔就中止 npm pack / npm publish）。
// 3.2.1 發布到 npm 的套件少了 14 個 .d.ts（含 types/public.d.ts），使用端的型別檢查因此失敗。
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const sources = readdirSync('src', { recursive: true })
	.map((path) => path.replaceAll('\\', '/'))
	.filter((path) => /\.(ts|vue)$/.test(path) && !path.endsWith('.d.ts'))

const expected = [
	'dist/index.js',
	'dist/index.umd.cjs',
	'dist/index.umd.js',
	'dist/vue-datatable.css',
	'dist/vue-datatable.css.d.ts',
	// build:types 為每個原始檔輸出一個宣告檔：a.ts → a.d.ts、A.vue → A.vue.d.ts
	...sources.map((path) => `dist/${path.replace(/\.ts$/, '')}.d.ts`),
]

const missing = expected.filter((path) => !existsSync(path))
if (missing.length) {
	console.error(`dist 不完整，缺少 ${missing.length} 個檔案，請重新執行 pnpm build：\n${missing.map((path) => `  ${path}`).join('\n')}`)
	process.exit(1)
}

// 使用端無法解析的 import：src 的 @/ 別名、dist 裡不存在的 CSS
const unresolvable = readdirSync('dist', { recursive: true })
	.map((path) => `dist/${path.replaceAll('\\', '/')}`)
	.filter((path) => path.endsWith('.d.ts') && /['"](@\/[^'"]*|[^'"]+\.css)['"]/.test(readFileSync(path, 'utf8')))
if (unresolvable.length) {
	console.error(`型別檔含有使用端無法解析的 import：\n${unresolvable.map((path) => `  ${path}`).join('\n')}`)
	process.exit(1)
}
console.log(`dist 完整：${expected.length} 個檔案`)
