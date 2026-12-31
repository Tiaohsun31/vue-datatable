// 修正 vue-tsc 產生的型別檔，讓使用端都能解析（由 build:types 執行）
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

/** moduleResolution 是 node16、nodenext 時，相對匯入一定要有副檔名，否則型別全部變成 any。bundler 兩種都認得 */
const addExtension = (file, specifier) => {
	const target = join(dirname(file), specifier)
	if (existsSync(`${target}.d.ts`)) return `${specifier}.js`
	if (existsSync(join(target, 'index.d.ts'))) return `${specifier}/index.js`
	return specifier
}

for (const path of readdirSync('dist', { recursive: true })) {
	if (!path.endsWith('.d.ts')) continue
	const file = join('dist', path)
	const source = readFileSync(file, 'utf8')
	const fixed = source
		// tsc 會保留 src/index.ts 的 `import './styles/theme.css'`，但 dist 沒有這個檔案（樣式打包成 vue-datatable.css）。
		// 使用端 skipLibCheck: false 或沒有 vite/client 時會報 TS2882
		.replace(/^import '[^']+\.css';?\r?\n/gm, '')
		.replace(
			/(\bfrom |\bimport\()(['"])(\.[^'"]+)\2/g,
			(_, keyword, quote, specifier) => `${keyword}${quote}${addExtension(file, specifier)}${quote}`,
		)
	if (fixed !== source) writeFileSync(file, fixed)
}

// `import '@tiaohsun/vue-datatable/style.css'` 的型別（package.json 的 exports["./style.css"].types）
writeFileSync('dist/vue-datatable.css.d.ts', 'export {}\n')
