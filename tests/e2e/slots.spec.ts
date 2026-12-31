import { expect, openBare, test } from './fixtures'

test.beforeEach(({ page }) => openBare(page))

test('slot 收到使用端原本的列，內容跟著外部狀態更新', async ({ page }) => {
	const section = page.getByTestId('slots')
	const row = section.locator('.vdt-tbody-tr').first()
	const cells = row.locator('.vdt-tbody-td')
	await expect(cells).toHaveText(['', '1/a', '展開', 'a modern own-1 mine', 'modern'])

	await section.getByRole('button', { name: '展開' }).first().click()
	await expect(section.getByText('x+y').first()).toBeVisible()

	await section.getByLabel('後綴').fill('!')
	await expect(section.locator('.vdt-thead-th').nth(3)).toHaveText('Name!')
	await expect(cells.nth(3)).toHaveText('a modern own-1 mine!')
	await expect(section.getByText('x+y!').first()).toBeVisible()
})

test('slot 沒有輸出內容時顯示預設內容，並能換回自訂內容', async ({ page }) => {
	const section = page.getByTestId('slots')
	const cells = section.locator('.vdt-tbody-tr').first().locator('.vdt-tbody-td')
	const toggle = section.getByLabel('自訂內容')

	await toggle.uncheck()
	await expect(cells).toHaveText(['', '1', '', 'a', 'modern'])
	await expect(section.locator('.vdt-thead-th').nth(3)).toHaveText('Name')
	// 預設的展開鈕可以操作
	await section.locator('.vdt-expand-btn').first().click()
	await expect(section.locator('.vdt-expand-btn').first()).toHaveAttribute('aria-expanded', 'true')

	await toggle.check()
	await expect(cells).toHaveText(['', '1/a', '收合', 'a modern own-1 mine', 'modern'])
	await expect(section.locator('.vdt-expand-btn')).toHaveCount(0)
})
