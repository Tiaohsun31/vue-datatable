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
	test('系統為淺色時是淺色，頁面加上 .dark 後變深，mode="light" 的表格維持淺色', async ({ page }) => {
		await openBare(page)
		await expect(surface(page, 'basic')).toHaveCSS('background-color', LIGHT)

		await page.evaluate(() => document.documentElement.classList.add('dark'))
		await expect(surface(page, 'basic')).not.toHaveCSS('background-color', LIGHT)
		await expect(surface(page, 'light')).toHaveCSS('background-color', LIGHT)
	})

	test('系統為深色時跟著變深，mode="light" 的表格維持淺色', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' })
		await openBare(page)
		await expect(surface(page, 'basic')).not.toHaveCSS('background-color', LIGHT)
		await expect(surface(page, 'light')).toHaveCSS('background-color', LIGHT)
	})

	test("mode='auto' 與未指定相同：跟隨系統，也跟隨頁面的 .dark 與 data-tia-mode", async ({ page }) => {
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

	test('系統為深色時，頁面的 data-tia-mode="light" 讓表格維持淺色，內層仍可指定深色', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' })
		await openBare(page)
		await page.evaluate(() => (document.documentElement.dataset.tiaMode = 'light'))
		await expect(surface(page, 'basic')).toHaveCSS('background-color', LIGHT)

		await page.getByTestId('basic').evaluate((el) => (el.dataset.tiaMode = 'dark'))
		await expect(surface(page, 'basic')).not.toHaveCSS('background-color', LIGHT)
	})
})
