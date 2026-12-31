import { expect, openBare, test, type Page } from './fixtures'

const activePage = (page: Page, testId: string) => page.getByTestId(testId).locator('.vdt-pagination-item--active')
const setRoot = (page: Page, css: string) => page.addStyleTag({ content: `:root { ${css} }` })
const surface = (page: Page, testId: string) => page.getByTestId(testId).locator('.vdt-table')

const LIGHT = 'rgb(255, 255, 255)'
const THEMED = 'rgb(200, 30, 30)'

test.describe('主色', () => {
	test.beforeEach(({ page }) => openBare(page))

	test('沒有 theme 的表格跟著 :root 的變數，有 theme 的不受影響', async ({ page }) => {
		await setRoot(page, '--tia-theme-primary: rgb(1, 2, 3)')
		await expect(activePage(page, 'basic')).toHaveCSS('background-color', 'rgb(1, 2, 3)')

		await setRoot(page, '--color-vdt-primary: rgb(4, 5, 6)')
		await expect(activePage(page, 'basic')).toHaveCSS('background-color', 'rgb(4, 5, 6)')
		await expect(activePage(page, 'themed')).toHaveCSS('background-color', THEMED)
	})

	test('hover 的衍生色由各表格自己的主色算出', async ({ page }) => {
		await setRoot(page, '--color-vdt-primary: rgb(0, 128, 0)')

		for (const [testId, primary] of [
			['basic', 'rgb(0, 128, 0)'],
			['themed', THEMED],
		] as const) {
			const checkbox = page.getByTestId(testId).locator('.vdt-tbody .vdt-checkbox').first()
			await checkbox.click()
			await checkbox.hover()
			// 由瀏覽器算出預期值，避免把各瀏覽器的 color-mix() 輸出格式寫死
			const expected = await page.evaluate((color) => {
				const probe = document.body.appendChild(document.createElement('div'))
				probe.style.backgroundColor = `color-mix(in oklch, ${color}, black 12%)`
				const value = getComputedStyle(probe).backgroundColor
				probe.remove()
				return value
			}, primary)
			await expect(checkbox.locator('.vdt-checkbox__box')).toHaveCSS('background-color', expected)
		}
	})
})

test.describe('深淺模式', () => {
	test('沒有指定 mode 時是淺色，系統為深色也一樣；頁面的 .dark 與 data-tia-mode 仍可切換', async ({ page }) => {
		await openBare(page)
		await expect(surface(page, 'basic')).toHaveCSS('background-color', LIGHT)
		await page.emulateMedia({ colorScheme: 'dark' })
		await expect(surface(page, 'auto')).not.toHaveCSS('background-color', LIGHT)
		await expect(surface(page, 'basic')).toHaveCSS('background-color', LIGHT)

		await page.evaluate(() => document.documentElement.classList.add('dark'))
		await expect(surface(page, 'basic')).not.toHaveCSS('background-color', LIGHT)
		await expect(surface(page, 'light')).toHaveCSS('background-color', LIGHT)
		await page.evaluate(() => document.documentElement.classList.remove('dark'))
		await expect(surface(page, 'basic')).toHaveCSS('background-color', LIGHT)

		await page.evaluate(() => (document.documentElement.dataset.tiaMode = 'dark'))
		await expect(surface(page, 'basic')).not.toHaveCSS('background-color', LIGHT)
		await expect(surface(page, 'light')).toHaveCSS('background-color', LIGHT)
	})

	test("mode='auto' 跟隨系統，也跟隨頁面的 .dark 與 data-tia-mode", async ({ page }) => {
		await openBare(page)
		await expect(surface(page, 'auto')).toHaveCSS('background-color', LIGHT)
		await page.evaluate(() => document.documentElement.classList.add('dark'))
		await expect(surface(page, 'auto')).not.toHaveCSS('background-color', LIGHT)
		await page.evaluate(() => document.documentElement.classList.remove('dark'))

		await page.emulateMedia({ colorScheme: 'dark' })
		await expect(surface(page, 'auto')).not.toHaveCSS('background-color', LIGHT)
		await page.evaluate(() => (document.documentElement.dataset.tiaMode = 'light'))
		await expect(surface(page, 'auto')).toHaveCSS('background-color', LIGHT)
	})

	for (const system of ['light', 'dark'] as const) {
		test(`系統為 ${system} 時，展開內容裡的表格沒有指定就跟著外層，有指定用自己的`, async ({ page }) => {
			await page.emulateMedia({ colorScheme: system })
			await openBare(page)
			// 外層 → 內層依序為沒有指定、light、dark、auto。內層的 auto 在外層明確指定深淺時跟著外層（[D9]）
			const expected = {
				unset: ['light', 'light', 'dark', system],
				light: ['light', 'light', 'dark', 'light'],
				dark: ['dark', 'light', 'dark', 'dark'],
				auto: [system, 'light', 'dark', system],
			}
			const actual = await page.evaluate(
				([outers, light]) =>
					Object.fromEntries(
						outers.map((outer) => [
							outer,
							['unset', 'light', 'dark', 'auto'].map((inner) => {
								const table = document.querySelector(`[data-testid="mode-${outer}"] .inner-${inner} .vdt-table`)!
								return getComputedStyle(table).backgroundColor === light ? 'light' : 'dark'
							}),
						]),
					),
				[Object.keys(expected), LIGHT] as const,
			)
			expect(actual).toEqual(expected)
		})
	}

	test('捲軸的顏色跟著每個表格自己的深淺', async ({ page }) => {
		await openBare(page)
		const scrollbar = (selector: string) =>
			page
				.locator(`${selector} > .vdt-table-container`)
				.first()
				.evaluate((el) => {
					const style = getComputedStyle(el)
					return CSS.supports('scrollbar-color', 'auto')
						? style.scrollbarColor
						: getComputedStyle(el, '::-webkit-scrollbar-thumb').backgroundColor
				})
		const root = (testId: string) => `[data-testid="${testId}"] > .vdt-table-wrapper`
		const light = await scrollbar(root('mode-light'))
		const dark = await scrollbar(root('mode-dark'))
		expect(dark).not.toBe(light)

		// 內外層深淺不同時，各自用自己的
		expect(await scrollbar('[data-testid="mode-dark"] .inner-light')).toBe(light)
		expect(await scrollbar('[data-testid="mode-light"] .inner-dark')).toBe(dark)

		expect(await scrollbar(root('mode-auto'))).toBe(light)
		await page.emulateMedia({ colorScheme: 'dark' })
		expect(await scrollbar(root('mode-auto'))).toBe(dark)
		expect(await scrollbar(root('mode-unset'))).toBe(light)

		await page.evaluate(() => (document.documentElement.dataset.tiaMode = 'dark'))
		expect(await scrollbar(root('mode-unset'))).toBe(dark)
		expect(await scrollbar(root('mode-light'))).toBe(light)
		await page.evaluate(() => delete document.documentElement.dataset.tiaMode)
		await page.evaluate(() => document.documentElement.classList.add('dark'))
		expect(await scrollbar(root('mode-unset'))).toBe(dark)
		expect(await scrollbar(root('mode-light'))).toBe(light)
	})

	test('展開內容與自訂頁尾的文字顏色跟著表格，不跟著頁面', async ({ page }) => {
		await openBare(page)
		await page.evaluate(() => document.documentElement.classList.add('dark'))
		const basic = page.getByTestId('basic')
		await basic.locator('.vdt-expand-btn').first().click()
		// 一般列切換深淺時顏色有過渡，等兩者一致
		const color = (selector: string) =>
			basic
				.locator(selector)
				.first()
				.evaluate((el) => getComputedStyle(el).color)
		await expect.poll(async () => (await color('.user-detail')) === (await color('.vdt-tbody-tr'))).toBe(true)
		await expect(page.getByTestId('custom-footer').locator('.user-footer')).toHaveCSS('color', await color('.user-detail'))
		// footer-content 取代整個頁尾，底下是頁面而不是表格的底色，所以跟著頁面
		const pageColor = await page.evaluate(() => getComputedStyle(document.body).color)
		await expect(page.getByTestId('custom-footer').locator('.user-footer-content')).toHaveCSS('color', pageColor)
	})

	// Tailwind 4 的 utility 在 layer 裡，會輸給不在 layer 的樣式
	test('使用端以 layer 內的 class 指定展開列、頁尾的顏色與表格寬度時，以使用端為準', async ({ page }) => {
		await openBare(page)
		await page.addStyleTag({ content: '@layer utilities { .u { color: rgb(200, 0, 0); min-width: 1440px } }' })
		for (const [testId, selector] of [
			['basic', '.vdt-expand-row'],
			['basic', '.vdt-footer'],
			['scroll-custom-body', '.vdt-table'],
		] as const) {
			const element = page.getByTestId(testId).locator(selector).first()
			await element.evaluate((el) => el.classList.add('u'))
			await expect(element).toHaveCSS('color', 'rgb(200, 0, 0)')
			await expect(element).toHaveCSS('min-width', '1440px')
		}
	})

	test('系統為深色時，頁面的 data-tia-mode="light" 讓 auto 的表格維持淺色，內層仍可指定深色', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' })
		await openBare(page)
		await page.evaluate(() => (document.documentElement.dataset.tiaMode = 'light'))
		await expect(surface(page, 'auto')).toHaveCSS('background-color', LIGHT)

		await page.getByTestId('auto').evaluate((el) => (el.dataset.tiaMode = 'dark'))
		await expect(surface(page, 'auto')).not.toHaveCSS('background-color', LIGHT)
	})
})
