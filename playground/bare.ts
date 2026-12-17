// tests/e2e/ 使用的情境頁：不載入 Tailwind 也沒有 CSS reset，對應「只裝套件、只 import style」的使用端。
// 主 playground 的 Tailwind preflight 會掩蓋樣式不自足的問題。
import { createApp } from 'vue'

import Bare from './Bare.vue'

createApp(Bare).mount('#app')
