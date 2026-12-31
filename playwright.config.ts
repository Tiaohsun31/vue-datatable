import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'

import { defineConfig, devices } from '@playwright/test'

// 專用埠：不與 `pnpm dev`（5173）或姊妹套件 vue-datepicker（3217）共用，避免連到錯的網站
const PORT = 3218
// 沒有安裝 Playwright 的瀏覽器時，可以用 PW_CHANNEL=chrome 改跑本機的 Chrome
const channel = process.env.PW_CHANNEL

// macOS：Firefox 啟動時會在 ~/Library/Application Support 建立自己的資料夾，由 coding agent 等 App 執行時可能被系統拒絕，
// 出現 Could not find profile folder 就結束。改用暫存的家目錄，也不會碰到個人的 Firefox 資料
const firefoxEnv = () => {
	if (process.platform !== 'darwin') return undefined
	const home = join(tmpdir(), 'vue-datatable-e2e-firefox')
	mkdirSync(home, { recursive: true })
	return { ...process.env, CFFIXED_USER_HOME: home }
}

export default defineConfig({
	testDir: './tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 1 : undefined,
	// 報告只產生、不自動開啟，否則測試失敗時指令會停住等待。查看：pnpm exec playwright show-report
	reporter: [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL: `http://localhost:${PORT}`,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	projects: [
		{ name: 'chromium', testIgnore: /mobile\.spec/, use: { ...devices['Desktop Chrome'], channel } },
		{ name: 'firefox', testIgnore: /mobile\.spec/, use: { ...devices['Desktop Firefox'], launchOptions: { env: firefoxEnv() } } },
		{ name: 'webkit', testIgnore: /mobile\.spec/, use: { ...devices['Desktop Safari'] } },
		// 手機尺寸與觸控，只跑專屬的測試
		{ name: 'mobile-chrome', testMatch: /mobile\.spec/, use: { ...devices['Pixel 7'], channel } },
		{ name: 'mobile-safari', testMatch: /mobile\.spec/, use: { ...devices['iPhone 15'] } },
	],
	webServer: {
		command: `pnpm exec vite --port ${PORT} --strictPort`,
		port: PORT,
		// 一律啟動自己的伺服器；埠被佔用時直接報錯，不沿用來路不明的服務
		reuseExistingServer: false,
	},
})
