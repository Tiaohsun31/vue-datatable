import { test as base, expect, type Locator, type Page } from '@playwright/test'

/** 沒有 Tailwind 與 CSS reset 的情境頁，見 playground/Bare.vue */
const BARE = '/playground/bare.html'

/** 頁面上的未捕捉例外、console.error、Vue 警告與本套件的設定錯誤提示一律視為測試失敗。所有 e2e 都從本檔匯入 test。 */
export const test = base.extend<{ failOnPageErrors: void }>({
	failOnPageErrors: [
		async ({ page }, use) => {
			const problems: string[] = []
			page.on('pageerror', (error) => problems.push(`未捕捉的例外：${error.message}`))
			page.on('console', (message) => {
				if (message.type() === 'error' || /\[Vue warn\]|\[vue-datatable\]/.test(message.text()))
					problems.push(`${message.text()}（${message.location().url}）`)
			})
			await use()
			expect(problems, '頁面出現錯誤或警告').toEqual([])
		},
		{ auto: true },
	],
})

/** 開啟情境頁並等表格出現 */
export const openBare = async (page: Page) => {
	await page.goto(BARE)
	await expect(page.getByTestId('scroll').locator('.vdt-tbody-tr').first()).toBeVisible()
}

/** 元素的左右緣；元素不可見時直接失敗 */
export const edges = async (locator: Locator) => {
	const box = await locator.boundingBox()
	expect(box, '元素應該可見').not.toBeNull()
	return { left: box!.x, right: box!.x + box!.width, top: box!.y, width: box!.width }
}

export { expect }
export type { Locator, Page }
