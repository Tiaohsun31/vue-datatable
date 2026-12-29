import { expect, openBare, test } from './fixtures'

test.beforeEach(({ page }) => openBare(page))

test('頁碼可以用鍵盤聚焦與切換，焦點留在選到的頁碼且看得見', async ({ page }) => {
	const footer = page.getByTestId('basic').locator('.vdt-footer-desktop')
	const second = footer.getByRole('button', { name: '2', exact: true })
	// 從第 1 頁按 Tab 移到第 2 頁
	await footer.getByRole('button', { name: '1', exact: true }).focus()
	await page.keyboard.press('Tab')
	await expect(second).toBeFocused()
	await expect(second).not.toHaveCSS('outline-style', 'none')

	await page.keyboard.press('Enter')
	await expect(second).toHaveAttribute('aria-current', 'page')
	await expect(second).toBeFocused()
	await expect(second).not.toHaveCSS('outline-style', 'none')
	await expect(page.getByTestId('basic').locator('.vdt-tbody-tr').first()).toContainText('user-6')
})

// Tailwind 3 的 preflight 會把 [type='button'] 的背景設為透明，權重與 .vdt-pagination-item--active 相同
test('頁碼不受使用端的 button 重置與全域樣式影響', async ({ page }) => {
	const items = page.getByTestId('basic').locator('.vdt-footer-desktop .vdt-pagination-item')
	const read = () =>
		items.evaluateAll((els) =>
			els.map((el) => {
				const { width, height } = el.getBoundingClientRect()
				const { backgroundColor, borderRadius, fontWeight } = getComputedStyle(el)
				return { width, height, backgroundColor, borderRadius, fontWeight }
			}),
		)
	const before = await read()
	await page.addStyleTag({
		content: 'button, [type="button"] { padding: 12px 24px; margin: 8px; border-radius: 8px; background: transparent; font-weight: 700 }',
	})
	expect(await read()).toEqual(before)
})
