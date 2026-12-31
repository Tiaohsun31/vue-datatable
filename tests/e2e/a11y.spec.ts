import { AxeBuilder } from '@axe-core/playwright'

import { expect, openBare, test, type Page } from './fixtures'

/** 只檢查指定的情境：其他區塊有刻意留白、由使用端負責的內容 */
const findViolations = async (page: Page, testIds: string[]) => {
	const builder = new AxeBuilder({ page })
	for (const id of testIds) builder.include(`[data-testid="${id}"]`)
	// 同一頁有多個表格時分頁區同名，由使用端以 localeOverrides.paginationLabel 區分
	const { violations, passes } = await builder.disableRules(['landmark-unique']).analyze()
	expect(passes.length, '應該檢查到內容').toBeGreaterThan(0)
	return violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target.join(' ')}`))
}

const scenarios = [
	'basic',
	'expansion',
	'themed',
	'light',
	'mode-dark',
	'slots',
	'single-select',
	'scroll',
	'columns',
	'columns-headless',
	'footer-both',
	'fixed-only',
	'loading',
	'loading-auto',
]

for (const width of [1280, 390]) {
	test(`${width}px 寬度沒有 axe 能找出的無障礙問題`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 })
		await openBare(page)
		const basic = page.getByTestId('basic')
		await basic.locator('.vdt-tbody .vdt-checkbox').first().click()
		await basic.locator('.vdt-expand-btn').first().click()
		await expect(basic.locator('.user-detail')).toBeVisible()
		// 展開動畫進行中，文字的對比會算錯
		await page.evaluate(() =>
			Promise.all(
				document
					.getAnimations()
					.filter((a) => a.effect?.getTiming().iterations !== Infinity)
					.map((a) => a.finished),
			),
		)
		expect(await findViolations(page, scenarios)).toEqual([])
	})
}

test('作業系統是深色模式時沒有對比不足的文字', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' })
	await openBare(page)
	expect(await findViolations(page, ['auto', 'mode-auto'])).toEqual([])
})
