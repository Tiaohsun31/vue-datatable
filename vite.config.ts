import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

// 給 CDN 的 UMD：內容與 index.umd.cjs 相同。jsDelivr 把 .cjs 當成 application/node，瀏覽器會拒絕執行；
// "type": "module" 之下 require 又只能用 .cjs，所以兩個檔案都要有。
const emitBrowserUmd = (): Plugin => ({
    name: 'emit-browser-umd',
    apply: 'build',
    generateBundle(_, bundle) {
        const umd = bundle['index.umd.cjs']
        if (umd?.type === 'chunk') this.emitFile({ type: 'asset', fileName: 'index.umd.js', source: umd.code })
    },
})

// 型別宣告由 build:types（vue-tsc -p tsconfig.build.json）產生，不在 vite build 內處理。
// https://vite.dev/config/
export default defineConfig({
    plugins: [
        vue(),
        vueDevTools(),
        tailwindcss(),
        emitBrowserUmd(),
    ],
    build: {
        cssCodeSplit: false,
        // 不把 public/（favicon 等）複製進 dist：函式庫發佈不需要這些資產（dev server 仍會服務）。
        copyPublicDir: false,
        lib: {
            entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
            name: 'VueDataTable',
            // 固定 CSS 檔名（與套件名解耦，避免改名時連動）
            cssFileName: 'vue-datatable',
            fileName: (format) => `index.${format === 'es' ? 'js' : 'umd.cjs'}`
        },
        rollupOptions: {
            external: ['vue'],
            output: {
                globals: {
                    vue: 'Vue'
                },
                exports: 'named',
            }
        }
    },
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        },
    },
    server: {
        // 開放區網連線：手機實機確認窄寬度版面用
        host: true,
    }
})
