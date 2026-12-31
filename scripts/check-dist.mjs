// 打包前檢查 dist 是否完整（由 prepack 執行，缺檔就中止 npm pack / npm publish）。
// 3.2.1 發布到 npm 的套件少了 14 個 .d.ts（含 types/public.d.ts），使用端的型別檢查因此失敗。
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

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

// 使用端無法解析的 import：src 的 @/ 別名、dist 裡不存在的檔案，以及沒有副檔名的相對路徑（moduleResolution 是 nodenext 時）
const isResolvable = (file, specifier) =>
	specifier.startsWith('.')
		? specifier.endsWith('.js') && existsSync(join(dirname(file), specifier.replace(/\.js$/, '.d.ts')))
		: !specifier.startsWith('@/')
const unresolvable = readdirSync('dist', { recursive: true })
	.filter((path) => path.endsWith('.d.ts'))
	.map((path) => join('dist', path))
	.flatMap((file) =>
		[...readFileSync(file, 'utf8').matchAll(/\b(?:from |import |import\()['"]([^'"]+)['"]/g)]
			.filter(([, specifier]) => !isResolvable(file, specifier))
			.map(([, specifier]) => `${file}: ${specifier}`),
	)
if (unresolvable.length) {
	console.error(`型別檔含有使用端無法解析的 import：\n${unresolvable.map((line) => `  ${line}`).join('\n')}`)
	process.exit(1)
}
console.log(`dist 完整：${expected.length} 個檔案`)
