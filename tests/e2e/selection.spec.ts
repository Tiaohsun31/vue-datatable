import { expect, openBare, test } from './fixtures'

test.beforeEach(({ page }) => openBare(page))

// 真實點擊時 Vue 會在事件處理之間重繪，jsdom 的 click() 測不到
for (const kind of ['builtin', 'native', 'label', 'button', 'display']) {
	test(`一次點擊只切換一次：${kind}`, async ({ page }) => {
		const section = page.getByTestId(`checkbox-${kind}`)
		const checkbox = section.locator(kind === 'builtin' ? '.vdt-tbody .vdt-checkbox' : '.user-checkbox').first()
		const updates = section.locator('output')

		await checkbox.click()
		await expect(updates).toHaveText('[1]')
		await checkbox.click()
		await expect(updates).toHaveText('[1] []')
		// 點列的其他位置仍可選取
		await section.locator('.vdt-tbody-tr').first().getByText('city-1').click()
		await expect(updates).toHaveText('[1] [] [1]')
	})
}

test('以空白鍵切換：內建 checkbox', async ({ page }) => {
	const section = page.getByTestId('checkbox-builtin')
	const row = section.locator('.vdt-tbody-tr').first()
	// 只驗證畫面上的勾選：原生 input 的 checked 在鍵盤操作後不同步（docs/todo.md）
	const checkedBox = row.locator('.vdt-checkbox__box--checked')
	await row.locator('input').focus()

	await page.keyboard.press('Space')
	await expect(section.locator('output')).toHaveText('[1]')
	await expect(checkedBox).toHaveCount(1)
	await page.keyboard.press('Space')
	await expect(section.locator('output')).toHaveText('[1] []')
	await expect(checkedBox).toHaveCount(0)
})

test('以空白鍵切換：自訂的原生 checkbox', async ({ page }) => {
	const section = page.getByTestId('checkbox-native')
	const input = section.locator('.user-checkbox').first()
	await input.focus()

	await page.keyboard.press('Space')
	await expect(section.locator('output')).toHaveText('[1]')
	await expect(input).toBeChecked()
	await page.keyboard.press('Space')
	await expect(section.locator('output')).toHaveText('[1] []')
	await expect(input).not.toBeChecked()
})
