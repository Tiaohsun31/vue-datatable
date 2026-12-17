import { edges, expect, openBare, test } from './fixtures'

test.beforeEach(({ page }) => openBare(page))

test('頁尾不超出表格', async ({ page }) => {
	const basic = page.getByTestId('basic')
	const table = await edges(basic.locator('.vdt-table-container'))
	const footer = await edges(basic.locator('.vdt-footer-desktop'))
	const next = await edges(basic.locator('.vdt-footer-desktop .vdt-pagination-arrow').last())
	expect(footer.right).toBeLessThanOrEqual(table.right)
	expect(next.right).toBeLessThanOrEqual(table.right)
})

test('套件的尺寸以 border-box 計算，slot 內使用端的元素維持瀏覽器預設', async ({ page }) => {
	const basic = page.getByTestId('basic')
	expect((await edges(basic.locator('.vdt-checkbox__box').first())).width).toBeCloseTo(16, 0)
	// 100 + 內距 4 × 2 + 邊框 1 × 2
	expect((await edges(basic.locator('.user-box').first())).width).toBeCloseTo(110, 0)
})
