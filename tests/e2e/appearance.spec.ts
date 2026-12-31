import { edges, expect, openBare, test, type Page } from './fixtures'

test.beforeEach(({ page }) => openBare(page))

const TRANSPARENT = 'rgba(0, 0, 0, 0)'

/** 兩個元素（或同一個元素的文字與底色）的對比，由瀏覽器換算顏色 */
const contrast = (page: Page, selector: string) =>
	page
		.locator(selector)
		.first()
		.evaluate((element) => {
			const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
			const luminance = (color: string) => {
				context.fillStyle = color
				context.fillRect(0, 0, 1, 1)
				const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((value) => {
					const channel = value / 255
					return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
				}) as [number, number, number]
				return 0.2126 * r + 0.7152 * g + 0.0722 * b
			}
			const { color, backgroundColor } = getComputedStyle(element)
			const [light, dark] = [luminance(color), luminance(backgroundColor)].sort((a, b) => b - a) as [number, number]
			return (light + 0.05) / (dark + 0.05)
		})

for (const mode of ['light', 'dark']) {
	test(`每頁筆數選單裡已選的選項看得清楚：${mode}`, async ({ page }) => {
		const basic = page.getByTestId('basic')
		await basic.locator('.vdt-table-wrapper').evaluate((el, value) => el.setAttribute('data-vdt-mode', value), mode)
		await basic.locator('.vdt-rows-select:visible').click()
		await expect(basic.locator('.vdt-rows-option--selected')).toBeVisible()
		expect(await contrast(page, '[data-testid="basic"] .vdt-rows-option--selected')).toBeGreaterThan(4.5)
	})
}

test.describe('頁尾依表格寬度切換', () => {
	const setWidth = (page: Page, width: number) => page.getByTestId('basic').evaluate((el, value) => (el.style.width = `${value}px`), width)

	test('螢幕夠寬但表格窄時改用簡化頁尾，按鈕不超出表格', async ({ page }) => {
		const basic = page.getByTestId('basic')
		await setWidth(page, 340)
		await expect(basic.locator('.vdt-footer-desktop')).toBeHidden()
		const next = basic.locator('.vdt-footer-mobile .vdt-pagination-arrow').last()
		expect((await edges(next)).right).toBeLessThanOrEqual((await edges(basic.locator('.vdt-table-container'))).right)

		await setWidth(page, 600)
		await expect(basic.locator('.vdt-footer-desktop')).toBeVisible()
		await expect(basic.locator('.vdt-footer-mobile')).toBeHidden()
	})

	test('往上開的每頁筆數選單蓋在表格上面，包含 sticky 表頭', async ({ page }) => {
		const basic = page.getByTestId('basic')
		await basic.locator('.vdt-thead').evaluate((el) => el.classList.add('vdt-thead--sticky'))
		await basic.locator('.vdt-rows-select:visible').click()
		const menu = basic.locator('.vdt-rows-menu')
		await menu.evaluate((el) => {
			el.classList.add('vdt-rows-menu--top')
			el.style.cssText = 'height: 30rem; max-height: none'
		})
		const box = (await menu.boundingBox())!
		const head = (await basic.locator('.vdt-thead').boundingBox())!
		expect(box.y, '選單要高到碰得到表頭').toBeLessThan(head.y + head.height)
		const isOnTop = await menu.evaluate(
			(el, y) => el.contains(document.elementFromPoint(el.getBoundingClientRect().left + 10, y)),
			Math.max(box.y, head.y) + 4,
		)
		expect(isOnTop).toBe(true)
	})
})

test.describe('固定欄', () => {
	test('表頭與儲存格有不透明的底色，捲動時不會透出底下內容', async ({ page }) => {
		const table = page.getByTestId('scroll')
		for (const cell of ['.vdt-thead .vdt-thead-th', '.vdt-tbody-tr:nth-child(1) .fixed-column', '.vdt-tbody-tr:nth-child(2) .fixed-column']) {
			// inherit 的來源可能沒有底色，要看儲存格算出來的結果
			await expect(table.locator(cell).first(), cell).not.toHaveCSS('background-color', TRANSPARENT)
		}
	})

	for (const [name, css] of [
		['一般的 class', '.mark { background-color: rgb(255, 240, 150) }'],
		['Tailwind 4 的 utility（在 layer 裡）', '@layer utilities { .mark { background-color: rgb(255, 240, 150) } }'],
	] as const) {
		test(`可以用 class 改儲存格的底色，與一般欄位相同：${name}`, async ({ page }) => {
			await page.addStyleTag({ content: css })
			const cells = page.getByTestId('scroll').locator('.vdt-tbody-tr').first().locator('.vdt-tbody-td')
			await cells.evaluateAll((all) => all.forEach((el) => el.classList.add('mark')))
			for (const cell of await cells.all()) await expect(cell).toHaveCSS('background-color', 'rgb(255, 240, 150)')
		})
	}

	test('沒有另外指定時跟著列的底色，包含滑過時', async ({ page }) => {
		const row = page.getByTestId('scroll').locator('.vdt-tbody-tr').first()
		await row.hover()
		const background = () => row.evaluate((el) => [el, el.querySelector('.fixed-column')!].map((node) => getComputedStyle(node).backgroundColor))
		await expect.poll(async () => new Set(await background()).size).toBe(1)
	})

	test('已排序的表頭與一般欄位有相同的底色', async ({ page }) => {
		const table = page.getByTestId('loading')
		const headers = table.locator('.loading-table > .vdt-table-container > .vdt-table > .vdt-thead .vdt-thead-th')
		const background = async (text: string) => {
			const header = headers.filter({ hasText: text })
			await header.click()
			await page.mouse.move(0, 0)
			await expect(header).toHaveClass(/vdt-thead-th--sorted/)
			return header.evaluate((el) => getComputedStyle(el).backgroundColor)
		}
		expect(await background('Name')).toBe(await background('Email'))
	})
})

test.describe('不影響表格以外的內容，也不受外層影響', () => {
	test('頁面上同名的 class 不受影響', async ({ page }) => {
		const styles = await page.evaluate(() => {
			const box = document.body.appendChild(document.createElement('div'))
			box.className = 'fixed-column fixed-left-shadow'
			document.head.appendChild(document.createElement('style')).textContent = '.fixed-column { background-color: rgb(1, 2, 3) }'
			return [getComputedStyle(box).backgroundColor, getComputedStyle(box, '::after').content]
		})
		expect(styles).toEqual(['rgb(1, 2, 3)', 'none'])
	})

	test('外層有 group class 時，只有滑過的表頭圖示變深', async ({ page }) => {
		const basic = page.getByTestId('basic')
		await basic.evaluate((el) => el.classList.add('group'))
		const icon = basic.locator('.vdt-sort-icon--inactive').first()
		await basic.locator('.vdt-tbody-td').last().hover()
		// 淡入需要 0.2 秒
		await page.waitForTimeout(300)
		await expect(icon).toHaveCSS('opacity', '0.5')
		await basic.locator('.vdt-thead-th--sortable').first().hover()
		await expect(icon).toHaveCSS('opacity', '1')
	})
})

// v4 才加的屬性：先前使用端在 layer 裡的樣式有效，不能因此失效
test('頁尾與展開鈕新增的屬性不蓋過使用端在 layer 裡的樣式', async ({ page }) => {
	const basic = page.getByTestId('basic')
	const [footer, button] = [basic.locator('.vdt-footer-section'), basic.locator('.vdt-expand-btn').first()]
	await expect(footer).toHaveCSS('container-type', 'inline-size')
	await expect(button).toHaveCSS('position', 'relative')
	await page.addStyleTag({ content: '@layer utilities { .vdt-footer-section { container-type: normal } .vdt-expand-btn { position: static } }' })
	await expect(footer).toHaveCSS('container-type', 'normal')
	await expect(button).toHaveCSS('position', 'static')
})

test('原生輸入框跟著表格的深淺，不跟著頁面', async ({ page }) => {
	const scheme = (selector: string) =>
		page
			.locator(`${selector} .vdt-tbody-td`)
			.first()
			.evaluate((el) => getComputedStyle(el).colorScheme)
	expect(await scheme('[data-testid="light"]')).toBe('light')
	expect(await scheme('[data-testid="mode-dark"]')).toBe('dark')
	expect(await scheme('[data-testid="mode-dark"] .inner-light')).toBe('light')
	expect(await scheme('[data-testid="auto"]')).toBe('light')

	await page.emulateMedia({ colorScheme: 'dark' })
	expect(await scheme('[data-testid="auto"]')).toBe('dark')
	await page.evaluate(() => document.documentElement.classList.add('dark'))
	expect(await scheme('[data-testid="basic"]')).toBe('dark')
	expect(await page.evaluate(() => getComputedStyle(document.body).colorScheme)).toBe('normal')
})

test('展開鈕可點的範圍至少 24px，圖示與列高不變', async ({ page }) => {
	const basic = page.getByTestId('basic')
	const button = basic.locator('.vdt-expand-btn').first()
	const box = (await button.boundingBox())!
	expect([Math.round(box.width), Math.round(box.height)]).toEqual([16, 16])
	const hit = await button.evaluate((el) => {
		const { left, right, top, bottom } = el.getBoundingClientRect()
		const [x, y] = [(left + right) / 2, (top + bottom) / 2]
		return [
			[x - 11, y],
			[x + 11, y],
			[x, y - 11],
			[x, y + 11],
		].map(([a, b]) => el.contains(document.elementFromPoint(a!, b!)))
	})
	expect(hit).toEqual([true, true, true, true])
})

test('系統設定減少動態效果時，捲動沒有動畫', async ({ page }) => {
	const container = page.getByTestId('scroll').locator('.vdt-table-container')
	await expect(container).toHaveCSS('scroll-behavior', 'smooth')
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await expect(container).toHaveCSS('scroll-behavior', 'auto')
})

test('高對比模式看得出已勾選、目前頁碼與焦點', async ({ page, browserName }) => {
	test.skip(browserName !== 'chromium', '只有 Chromium 會依 forced colors 替換顏色')
	await page.emulateMedia({ forcedColors: 'active' })
	const basic = page.getByTestId('basic')
	const native = basic.locator('.vdt-tbody .vdt-checkbox__native')
	await native.first().focus()
	await page.keyboard.press('Space')
	const background = (selector: string, index = 0) =>
		basic
			.locator(selector)
			.nth(index)
			.evaluate((el) => getComputedStyle(el).backgroundColor)
	const box = '.vdt-tbody .vdt-checkbox__box'
	await expect.poll(async () => (await background(box)) !== (await background(box, 1))).toBe(true)
	expect(await background('.vdt-pagination-item--active')).not.toBe(await background('.vdt-pagination-item--button'))
	await expect(basic.locator(box).first()).toHaveCSS('outline-style', 'solid')
	const select = basic.locator('.vdt-rows-select:visible')
	await select.focus()
	await expect(select).toHaveCSS('outline-style', 'solid')
})

test('載入圖示可以用單一 class 覆寫，預設樣式不變', async ({ page }) => {
	const spinner = page.getByTestId('loading-auto').locator('.vdt-loading')
	const ring = spinner.locator('.vdt-loading__ring').first()
	await expect(spinner).toHaveCSS('width', '60px')
	await expect(ring).toHaveCSS('width', '48px')
	expect(await ring.evaluate((el) => el.getAnimations().length)).toBe(1)

	await page.addStyleTag({ content: '.vdt-loading { width: 20px } .vdt-loading__ring { border-top-color: rgb(1, 2, 3) }' })
	await expect(spinner).toHaveCSS('width', '20px')
	await expect(ring).toHaveCSS('border-top-color', 'rgb(1, 2, 3)')
})
