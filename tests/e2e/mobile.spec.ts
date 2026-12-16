import { edges, expect, openBare, test } from './fixtures'

test.beforeEach(({ page }) => openBare(page))

test('手機寬度改用簡化頁尾，且不超出表格', async ({ page }) => {
	const basic = page.getByTestId('basic')
	await expect(basic.locator('.vdt-footer-desktop')).toBeHidden()
	const table = await edges(basic.locator('.vdt-table-container'))
	const footer = await edges(basic.locator('.vdt-footer-mobile'))
	expect(footer.right).toBeLessThanOrEqual(table.right)

	await basic.locator('.vdt-footer-mobile .vdt-pagination-arrow').last().tap()
	await expect(basic.locator('.vdt-pagination-page')).toHaveText('2 / 3')
})

test('觸控自訂 checkbox 只切換一次', async ({ page }) => {
	const section = page.getByTestId('checkbox-label')
	await section.locator('.user-checkbox').first().tap()
	await expect(section.locator('output')).toHaveText('[1]')
})
