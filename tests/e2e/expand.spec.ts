import { expect, openBare, test, type Locator } from './fixtures'

test('第 2 頁的列可以展開再收合，內容跟著顯示與隱藏', async ({ page }) => {
	await openBare(page)
	const basic = page.getByTestId('basic')
	await basic.locator('.vdt-pagination-item--button').getByText('2', { exact: true }).click()

	const toggle = basic.locator('.vdt-expand-btn').nth(1)
	const content = basic.locator('.vdt-expand-row__grid').nth(1)
	const height = () => content.evaluate((el) => el.getBoundingClientRect().height)
	await expect(content).toHaveText('')
	expect(await height()).toBe(0)

	await toggle.click()
	await expect(content).toContainText('user-7 的詳細資料')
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
	await expect(action, '第一次展開才建立內容').toHaveCount(0)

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

/**
 * 點擊後，回傳符合條件的元素裡有沒有正在播放的動畫。點擊與查詢在同一個工作內完成，
 * 機器忙碌時動畫也不會在查詢前就結束；只等 Vue 更新畫面（microtask），不等下一幀
 */
const isAnimatingAfterClick = async (button: Locator, section: Locator, selectors: string[]) =>
	section.evaluate(
		async (root, { element, selectors }) => {
			// 上一段還在起點時反向，不會有動畫
			await Promise.all(root.getAnimations({ subtree: true }).map((animation) => animation.finished))
			;(element as HTMLElement).click()
			for (let i = 0; i < 20; i++) await Promise.resolve()
			return selectors.map((selector) => root.querySelector(selector)!.getAnimations({ subtree: true }).length > 0)
		},
		{ element: await button.elementHandle(), selectors },
	)

test('第一次展開、收合與再展開都有動畫，系統設定「減少動態效果」時直接切換', async ({ page }) => {
	await openBare(page)
	const basic = page.getByTestId('basic')
	// 展開內容與展開鈕的圖示各有一段動畫
	const click = () => isAnimatingAfterClick(basic.locator('.vdt-expand-btn').first(), basic, ['.vdt-expand-row', '.vdt-expand-btn .vdt-icon'])
	expect(await click()).toEqual([true, true])
	expect(await click()).toEqual([true, true])
	expect(await click()).toEqual([true, true])

	await page.emulateMedia({ reducedMotion: 'reduce' })
	expect(await click()).toEqual([false, false])
	expect(await click()).toEqual([false, false])
})

test('--vdt-expand-duration 設為 0s 時沒有動畫，收合後立即不可聚焦', async ({ page }) => {
	await openBare(page)
	const basic = page.getByTestId('basic')
	await basic.locator('.vdt-table-wrapper').evaluate((el: HTMLElement) => el.style.setProperty('--vdt-expand-duration', '0s'))
	const click = () => isAnimatingAfterClick(basic.locator('.vdt-expand-btn').first(), basic, ['.vdt-expand-row', '.vdt-expand-btn .vdt-icon'])
	const inner = basic.locator('.vdt-expand-row__inner').first()

	expect(await click()).toEqual([false, false])
	await expect(inner).toHaveCSS('visibility', 'visible')
	expect(await click()).toEqual([false, false])
	await expect(inner).toHaveCSS('visibility', 'hidden')
})

test('換頁後出現的展開列直接顯示，不播動畫', async ({ page }) => {
	await openBare(page)
	const section = page.getByTestId('expansion')
	await expect(section.getByText('user-1 的內容')).toBeVisible()
	const second = section.locator('.vdt-pagination-item--button').getByText('2', { exact: true })
	expect(await isAnimatingAfterClick(second, section, ['.vdt-tbody'])).toEqual([false])
	// 第 2 頁的第一列（user-4）一出現就是完整高度
	await expect(section.getByText('user-4 的內容')).toBeVisible()
	expect(await section.locator('.vdt-expand-row__grid--open').evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(10)
})

test('螢幕報讀器不會讀到收合的展開列，展開後可以', async ({ page }) => {
	await openBare(page)
	const basic = page.getByTestId('basic')
	const rows = basic.getByRole('row')
	// 表頭 1 列、資料 5 列
	await expect(rows).toHaveCount(6)
	await basic.locator('.vdt-expand-btn').first().click()
	await expect(rows).toHaveCount(7)
	await basic.locator('.vdt-expand-btn').first().click()
	await expect(rows).toHaveCount(6)
})
