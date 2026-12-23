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

test('按鈕沿用表格的文字顏色與字型，不用瀏覽器預設值', async ({ page }) => {
	await page.addStyleTag({ content: 'body { font-family: monospace }' })
	const basic = page.getByTestId('basic')
	for (const name of ['.vdt-rows-select', '.vdt-pagination-item--button', '.vdt-pagination-arrow', '.vdt-expand-btn']) {
		await expect(basic.locator(`${name}:visible`).first()).toHaveCSS('font-family', 'monospace')
	}
	const color = await basic.locator('.vdt-footer-desktop .vdt-rows-per-page').evaluate((el) => getComputedStyle(el).color)
	await expect(basic.locator('.vdt-footer-desktop .vdt-rows-select')).toHaveCSS('color', color)
})

test('不改變表格以外元素的邊框色', async ({ page }) => {
	const colors = await page.evaluate(() => {
		const box = document.body.appendChild(document.createElement('div'))
		box.style.cssText = 'color: rgb(1, 2, 3); border-width: 1px; border-style: solid'
		const input = document.body.appendChild(document.createElement('input'))
		const read = (el: Element) => getComputedStyle(el).borderTopColor
		const withStyles = { box: read(box), input: read(input) }
		// 停用全部樣式表，取得瀏覽器預設值作為預期結果
		for (const sheet of document.styleSheets) sheet.disabled = true
		return { withStyles, native: { box: read(box), input: read(input) } }
	})
	expect(colors.withStyles).toEqual(colors.native)
	expect(colors.native.box).toBe('rgb(1, 2, 3)')
})
