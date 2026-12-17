import { expect, openBare, test } from './fixtures'

test('第 2 頁的列可以展開再收合，內容跟著顯示與隱藏', async ({ page }) => {
	await openBare(page)
	const basic = page.getByTestId('basic')
	await basic.locator('.vdt-pagination-item--button').getByText('2', { exact: true }).click()

	const toggle = basic.locator('.vdt-expand-btn').nth(1)
	const content = basic.locator('.vdt-expand-row__grid').nth(1)
	const height = () => content.evaluate((el) => el.getBoundingClientRect().height)
	await expect(content).toContainText('user-7 的詳細資料')
	expect(await height()).toBe(0)

	await toggle.click()
	await expect(toggle).toHaveAttribute('aria-expanded', 'true')
	await expect.poll(height).toBeGreaterThan(10)

	await toggle.click()
	await expect(toggle).toHaveAttribute('aria-expanded', 'false')
	await expect.poll(height).toBe(0)
})
