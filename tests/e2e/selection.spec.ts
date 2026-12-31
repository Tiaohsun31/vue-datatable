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

// 原生 input 的狀態就是螢幕報讀器唸出的狀態，要與畫面一致
test('以空白鍵切換：內建 checkbox', async ({ page }) => {
	const section = page.getByTestId('checkbox-builtin')
	const input = section.locator('.vdt-tbody input').first()
	const checkedBox = section.locator('.vdt-tbody .vdt-checkbox__box--checked')
	await input.focus()

	await page.keyboard.press('Space')
	await expect(section.locator('output')).toHaveText('[1]')
	await expect(checkedBox).toHaveCount(1)
	await expect(input).toBeChecked()
	await page.keyboard.press('Space')
	await expect(section.locator('output')).toHaveText('[1] []')
	await expect(checkedBox).toHaveCount(0)
	await expect(input).not.toBeChecked()
})

test('以空白鍵切換：表頭全選，包含部分選取的狀態', async ({ page }) => {
	const section = page.getByTestId('checkbox-builtin')
	const all = section.locator('.vdt-thead input')
	const isPartial = () => all.evaluate((el: HTMLInputElement) => el.indeterminate)
	await section.locator('.vdt-tbody .vdt-checkbox').first().click()
	await expect.poll(isPartial).toBe(true)

	await all.focus()
	await page.keyboard.press('Space')
	await expect(section.locator('output')).toHaveText('[1] [1,2]')
	await expect(all).toBeChecked()
	expect(await isPartial()).toBe(false)
	await page.keyboard.press('Space')
	await expect(section.locator('output')).toHaveText('[1] [1,2] []')
	await expect(all).not.toBeChecked()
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

// 名稱由瀏覽器依 aria-labelledby 算出，包含儲存格 slot 內的文字
test('勾選框的名稱說得出是全選還是哪一列', async ({ page }) => {
	const section = page.getByTestId('checkbox-builtin')
	await expect(section.getByRole('checkbox', { name: 'Select all', exact: true })).toHaveCount(1)
	await section.getByRole('checkbox', { name: 'Select row user-2', exact: true }).press('Space')
	await expect(section.locator('output')).toHaveText('[2]')
})

// docs/api/reference.md〈Select a single row〉
test('單選範例：點列與鍵盤都能選，換頁後仍記得', async ({ page }) => {
	const section = page.getByTestId('single-select')
	const [picked, rows] = [section.locator('output'), section.locator('.vdt-tbody-tr')]
	await rows.nth(1).getByText('city-2').click()
	await expect(picked).toHaveText('2')
	await expect(section.getByRole('radio', { name: 'Pick user-2' })).toBeChecked()
	await expect(rows.nth(1)).toHaveCSS('background-color', 'rgb(254, 243, 199)')

	await section.getByRole('radio', { name: 'Pick user-2' }).focus()
	await page.keyboard.press('ArrowDown')
	await expect(picked).toHaveText('3')
	await expect(section.locator('.is-picked')).toHaveCount(1)

	const footer = section.locator('.vdt-footer-desktop')
	await footer.getByRole('button', { name: '2', exact: true }).click()
	await expect(section.locator('.is-picked')).toHaveCount(0)
	await footer.getByRole('button', { name: '1', exact: true }).click()
	await expect(section.getByRole('radio', { name: 'Pick user-3' })).toBeChecked()
})
