// 處理 CSS 的型別宣告（由 build:types 執行）。使用端 skipLibCheck: false 或沒有 vite/client 時，少了這兩步會報 TS2882。
import { readFileSync, writeFileSync } from 'node:fs'

// tsc 會保留 src/index.ts 的 `import './styles/theme.css'`，但 dist 沒有這個檔案（樣式打包成 vue-datatable.css）
const path = 'dist/index.d.ts'
writeFileSync(path, readFileSync(path, 'utf8').replace(/^import '[^']+\.css';?\r?\n/gm, ''))

// `import '@tiaohsun/vue-datatable/style.css'` 的型別（package.json 的 exports["./style.css"].types）
writeFileSync('dist/vue-datatable.css.d.ts', 'export {}\n')
