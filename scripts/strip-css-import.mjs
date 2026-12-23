// 移除 dist/index.d.ts 裡的 CSS import（由 build:types 執行）。
// tsc 會保留 src/index.ts 的 `import './styles/theme.css'`，但 dist 沒有這個檔案（樣式打包成 vue-datatable.css），
// 使用端 skipLibCheck: false 時會報 TS2882。
import { readFileSync, writeFileSync } from 'node:fs'

const path = 'dist/index.d.ts'
writeFileSync(path, readFileSync(path, 'utf8').replace(/^import '[^']+\.css';?\r?\n/gm, ''))
