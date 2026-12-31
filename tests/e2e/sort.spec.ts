import { edges, expect, openBare, test } from './fixtures'

test.beforeEach(({ page }) => openBare(page))

test('未排序的圖示一直看得到，滑過或以鍵盤移到表頭時變深，切換時欄寬不變', async ({ page }) => {
	const header = page.getByTestId('basic').locator('.vdt-thead-th', { hasText: 'Name' })
	const icon = header.locator('.vdt-sort-icon')
	const opacity = () => icon.evaluate((element) => Number(getComputedStyle(element).opacity))

	await page.mouse.move(0, 0)
	const faint = await opacity()
	expect(faint).toBeGreaterThan(0)
	expect(faint).toBeLessThan(1)
	const column = await edges(header)
	const unsorted = await edges(icon)

	await header.hover()
	await expect.poll(opacity).toBe(1)
	await page.mouse.move(0, 0)
	await expect.poll(opacity).toBe(faint)

	// 先按一次鍵盤，瀏覽器才會把接下來的聚焦當成鍵盤操作（:focus-visible）
	await page.keyboard.press('Shift')
	await header.focus()
	await expect.poll(opacity).toBe(1)

	for (const direction of ['ascending', 'descending', 'none']) {
		await page.keyboard.press('Enter')
		await expect(header).toHaveAttribute('aria-sort', direction)
		expect((await edges(header)).width).toBeCloseTo(column.width, 1)
		expect((await edges(icon)).width).toBeCloseTo(unsorted.width, 1)
	}
})
