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

test('收合的內容不能用鍵盤聚焦，展開後可以', async ({ page }) => {
	await openBare(page)
	const basic = page.getByTestId('basic')
	const toggle = basic.locator('.vdt-expand-btn').first()
	// 直接用 DOM 查詢：getByRole 會略過隱藏的元素，看不出是否能聚焦
	const action = basic.locator('.user-detail button').first()
	const canFocus = () =>
		action.evaluate((el: HTMLElement) => {
			el.focus()
			const isFocused = document.activeElement === el
			el.blur()
			return isFocused
		})
	expect(await canFocus()).toBe(false)

	await toggle.click()
	expect(await canFocus(), '動畫一開始就能操作').toBe(true)

	await toggle.click()
	await expect.poll(canFocus).toBe(false)
})

test('外層收合後，巢狀表格裡已展開的內容也不能聚焦', async ({ page }) => {
	await openBare(page)
	const nested = page.getByTestId('nested')
	const toggles = nested.locator('.vdt-expand-btn')
	await toggles.nth(0).click()
	await toggles.nth(1).click()
	const action = nested.locator('.nested-action')
	await expect(action).toBeVisible()

	await toggles.nth(0).click()
	await expect
		.poll(() =>
			action.evaluate((el: HTMLElement) => {
				el.focus()
				return document.activeElement === el
			}),
		)
		.toBe(false)
})

test('展開動畫有過渡，系統設定「減少動態效果」時直接展開', async ({ page }) => {
	await openBare(page)
	const basic = page.getByTestId('basic')
	// 展開內容與展開鈕的圖示各有一段動畫
	const runningAnimations = async () => {
		await basic.locator('.vdt-expand-btn').first().click()
		return basic.evaluate((section) =>
			['.vdt-expand-row', '.vdt-expand-btn .vdt-icon'].map(
				(selector) => section.querySelector(selector)!.getAnimations({ subtree: true }).length > 0,
			),
		)
	}
	expect(await runningAnimations()).toEqual([true, true])

	await page.emulateMedia({ reducedMotion: 'reduce' })
	expect(await runningAnimations()).toEqual([false, false])
})
