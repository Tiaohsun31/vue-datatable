import { expect, openBare, test, type Page } from './fixtures'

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

test.describe('每頁筆數選單', () => {
	const selector = (page: Page) => {
		const footer = page.getByTestId('basic').locator('.vdt-footer-desktop')
		return {
			button: footer.getByRole('button', { name: /^rows per page: \d+$/ }),
			menu: footer.getByRole('listbox', { name: 'rows per page:' }),
			rows: page.getByTestId('basic').locator('.vdt-tbody-tr'),
		}
	}

	test('只用鍵盤就能改變每頁筆數，焦點回到按鈕', async ({ page }) => {
		const { button, menu, rows } = selector(page)
		await button.focus()
		await page.keyboard.press('Enter')
		await expect(menu).toBeFocused()
		await page.keyboard.press('ArrowDown')
		// 目前移到的選項要看得出來
		const option = menu.getByRole('option', { name: '10' })
		await expect(option).toHaveCSS('outline-style', 'solid')
		await page.keyboard.press('Enter')
		await expect(rows).toHaveCount(10)
		await expect(menu).toHaveCount(0)
		await expect(button).toBeFocused()
	})

	test('空白鍵開啟後不會立刻選取，Esc 關閉且不改變筆數', async ({ page }) => {
		const { button, menu, rows } = selector(page)
		await button.focus()
		await page.keyboard.press('Space')
		await expect(menu).toBeFocused()
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Escape')
		await expect(menu).toHaveCount(0)
		await expect(button).toBeFocused()
		await expect(rows).toHaveCount(5)
		// 以空白鍵選取後焦點回到按鈕，放開按鍵時不能又打開選單
		await page.keyboard.press('Space')
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Space')
		await expect(rows).toHaveCount(10)
		await expect(menu).toHaveCount(0)
	})

	test('Tab 關閉選單並移到下一個控制項，不改變筆數', async ({ page }) => {
		const { button, menu, rows } = selector(page)
		await button.focus()
		await page.keyboard.press('ArrowDown')
		await expect(menu).toBeFocused()
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Tab')
		await expect(menu).toHaveCount(0)
		await expect(button).not.toBeFocused()
		expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true)
		await expect(rows).toHaveCount(5)
	})

	test('Shift+Tab 回到按鈕時也會關閉選單', async ({ page, browserName }) => {
		const { button, menu, rows } = selector(page)
		await button.focus()
		await page.keyboard.press('ArrowDown')
		await expect(menu).toBeFocused()
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Shift+Tab')
		await expect(menu).toHaveCount(0)
		// macOS 的 Safari 預設不讓 Tab 停在原生按鈕上，會移到更前面的元素
		if (browserName !== 'webkit') await expect(button).toBeFocused()
		await expect(rows).toHaveCount(5)
	})

	// Safari 點按鈕時不會聚焦它，選單失去焦點就先關閉，接著的 click 又會打開
	test('滑鼠再點一次按鈕會關閉，點選項會選取', async ({ page }) => {
		const { button, menu, rows } = selector(page)
		await button.click()
		await expect(menu).toBeVisible()
		await button.click()
		await expect(menu).toHaveCount(0)
		await button.click()
		await menu.getByRole('option', { name: '10' }).click()
		await expect(rows).toHaveCount(10)
		await expect(menu).toHaveCount(0)
	})

	// 選單有 2 個選項，高度約 2 × optionHeight + 8
	for (const [name, space, optionHeight, isAbove] of [
		['放不下時往上開', 120, 60, true],
		['放得下時往下開', 90, 30, false],
	] as const) {
		test(`選單不超出視窗：${name}`, async ({ page }) => {
			const { button, menu } = selector(page)
			await page.addStyleTag({ content: `.vdt-rows-option { height: ${optionHeight}px }` })
			// 讓按鈕下方剛好剩 space，下面沒有其他內容可以捲動
			await page.getByTestId('basic').evaluate((el) => {
				for (const other of el.parentElement!.children) if (other !== el) (other as HTMLElement).style.display = 'none'
				el.style.cssText = 'position: fixed; left: 0; right: 0'
			})
			await button.evaluate((el, value) => {
				const section = el.closest<HTMLElement>('[data-testid]')!
				section.style.top = `${window.innerHeight - value - (el.getBoundingClientRect().bottom - section.getBoundingClientRect().top)}px`
			}, space)
			await button.click()
			await expect(menu).toBeVisible()
			await expect(menu).toHaveCSS('opacity', '1')
			const [box, trigger] = [(await menu.boundingBox())!, (await button.boundingBox())!]
			expect(box.y < trigger.y).toBe(isAbove)
			expect(box.y).toBeGreaterThanOrEqual(0)
			expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height)
		})
	}
})

// [D31]：螢幕不足 640px，或表格不足 560px 時使用簡化頁尾
test.describe('自訂頁尾版面', () => {
	for (const [viewport, table, isDesktop] of [
		[1200, 610, true],
		[1200, 560, true],
		[1200, 559, false],
		[640, 600, true],
		[639, 600, false],
		[390, 375, false],
	] as const) {
		test(`視窗 ${viewport}px、表格 ${table}px 只顯示${isDesktop ? '桌機' : '手機'}版`, async ({ page }) => {
			await page.setViewportSize({ width: viewport, height: 900 })
			for (const kind of ['mobile', 'desktop', 'both']) {
				const section = page.getByTestId(`footer-${kind}`)
				await section.evaluate((el, width) => (el.style.width = `${width}px`), table)
				const mobile = kind === 'desktop' ? section.locator('.vdt-footer-mobile') : section.getByText('手機頁尾')
				const desktop = kind === 'mobile' ? section.locator('.vdt-footer-desktop') : section.getByText('桌機頁尾')
				await expect(desktop).toBeVisible({ visible: isDesktop })
				await expect(mobile).toBeVisible({ visible: !isDesktop })
			}
		})
	}

	test('自訂的內容不多出內距，沒顯示的那一種不能聚焦', async ({ page }) => {
		const footer = page.getByTestId('footer-both').locator('.vdt-footer')
		const button = footer.getByText('桌機頁尾')
		const offset = await button.evaluate((el) => {
			const outer = el.closest('.vdt-footer')!
			return el.getBoundingClientRect().left - outer.getBoundingClientRect().left - outer.clientLeft
		})
		// 按鈕自己的外距在 WebKit 是 2px
		expect(offset).toBeLessThanOrEqual(2)
		await footer.getByText('手機頁尾').evaluate((el) => el.focus())
		expect(await page.evaluate(() => document.activeElement?.textContent)).not.toBe('手機頁尾')
	})
})
