import { edges, expect, openBare, test, type Locator } from './fixtures'

const shadow = (locator: Locator, pseudo?: string) => locator.evaluate((el, name) => getComputedStyle(el, name).boxShadow, pseudo)
/** 直接設定位置，略過 scroll-behavior: smooth 的動畫 */
const scrollTo = (container: Locator, left: number, top = 0) =>
	container.evaluate((el, position) => el.scrollTo({ ...position, behavior: 'instant' }), { left, top })

const cellWidths = (row: Locator) => row.locator('th, td').evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().width)))

test.describe('欄寬', () => {
	test.beforeEach(({ page }) => openBare(page))

	// WebKit 忽略 <col> 的 min-width，欄位曾被壓縮到容器內而不是橫向捲動
	test('總寬超過容器時，欄位維持 Header.width 並橫向捲動', async ({ page }) => {
		// 第一欄是 checkbox：宣告 36，內容加內距實際為 52
		await expect.poll(() => cellWidths(page.getByTestId('scroll').locator('.vdt-thead-tr'))).toEqual([52, 120, 260, 260, 80])
	})

	test('隱藏表頭時也一樣', async ({ page }) => {
		await expect.poll(() => cellWidths(page.getByTestId('scroll-headless').locator('.vdt-tbody-tr').first())).toEqual([120, 260, 260, 80])
	})

	test('表頭與表身都由使用端取代時也一樣', async ({ page }) => {
		const section = page.getByTestId('scroll-custom-body')
		await expect.poll(() => cellWidths(section.locator('tr').first())).toEqual([120, 260, 260, 80])

		// 不能傳給巢狀表格；使用端可以用自己的 min-width 覆寫
		const nested = await section.locator('.vdt-table').evaluate((table) => {
			const inner = document.createElement('table')
			inner.className = 'vdt-table'
			table.querySelector('td')!.append(inner)
			const minWidth = getComputedStyle(inner).minWidth
			inner.remove()
			return minWidth
		})
		expect(nested).not.toBe('720px')
		await page.addStyleTag({ content: '.vdt-table { min-width: 1440px }' })
		await expect(section.locator('.vdt-table')).toHaveCSS('min-width', '1440px')
	})

	test('欄寬不會傳給儲存格內的巢狀表格', async ({ page }) => {
		const nested = await page
			.getByTestId('scroll')
			.locator('.vdt-thead-th')
			.nth(1)
			.evaluate((th) => {
				const cell = document.createElement('td')
				cell.className = 'vdt-tbody-td'
				th.append(cell)
				return { outer: getComputedStyle(th).minWidth, inner: getComputedStyle(cell).minWidth }
			})
		expect(nested.outer).toBe('120px')
		expect(nested.inner).not.toBe('120px')
	})

	test('使用端可以用 CSS 加寬欄位', async ({ page }) => {
		await page.addStyleTag({ content: '.vdt-thead-th { min-width: 300px }' })
		await expect.poll(() => cellWidths(page.getByTestId('scroll').locator('.vdt-thead-tr'))).toEqual([300, 300, 300, 300, 300])
	})
})

test.describe('固定欄與捲動', () => {
	test.beforeEach(({ page }) => openBare(page))

	test('左右固定欄與 sticky header 在捲動後留在原位，且不透出底下內容', async ({ page }) => {
		const section = page.getByTestId('scroll')
		const container = section.locator('.vdt-table-container')
		const row = section.locator('.vdt-tbody-tr').first()
		const name = row.getByText('user-1', { exact: true })
		const id = row.getByText('1', { exact: true })
		const header = section.locator('.vdt-thead')

		const before = { name: await edges(name), id: await edges(id), header: await edges(header) }
		await scrollTo(container, 150)
		await expect.poll(() => container.evaluate((el) => el.scrollLeft)).toBe(150)
		expect((await edges(name)).left).toBeCloseTo(before.name.left, 0)
		expect((await edges(id)).left).toBeCloseTo(before.id.left, 0)
		await expect(name).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

		await scrollTo(container, 150, 100)
		await expect.poll(() => container.evaluate((el) => el.scrollTop)).toBe(100)
		expect((await edges(header)).top).toBeCloseTo(before.header.top, 0)
	})

	test('陰影只出現在還有內容的那一側，離開最左側時頁尾也有陰影', async ({ page }) => {
		const section = page.getByTestId('scroll')
		const container = section.locator('.vdt-table-container')
		const state = async () => ({
			left: (await shadow(section.locator('.vdt-tbody .fixed-left-shadow').first(), '::after')) !== 'none',
			right: (await shadow(section.locator('.vdt-tbody .fixed-right-shadow').first(), '::after')) !== 'none',
			footer: (await shadow(section.locator('.vdt-footer'))) !== 'none',
		})

		await expect.poll(state).toEqual({ left: false, right: true, footer: false })
		await scrollTo(container, 100)
		await expect.poll(state).toEqual({ left: true, right: true, footer: true })
		await scrollTo(container, 10_000)
		await expect.poll(state).toEqual({ left: true, right: false, footer: true })
	})

	test('捲動區域可以聚焦，並以方向鍵捲動', async ({ page, browserName }) => {
		const region = page.getByRole('region', { name: '使用者清單' })
		// Chromium 會自動讓可捲動的區域聚焦，其他瀏覽器要靠 tabindex
		await expect(region).toHaveAttribute('tabindex', '0')
		await region.focus()
		// Playwright 的 WebKit 對任何元素都不處理左右方向鍵（macOS 的 WebKit 正常），改用下方向鍵
		const key = browserName === 'webkit' ? 'ArrowDown' : 'ArrowRight'
		await expect(async () => {
			await page.keyboard.press(key)
			expect(await region.evaluate((el) => el.scrollLeft + el.scrollTop)).toBeGreaterThan(0)
		}).toPass({ timeout: 5000 })
	})
})

test.describe('固定欄的陰影', () => {
	test.beforeEach(({ page }) => openBare(page))

	test('只剩固定欄而且放得下時，不多出捲動範圍與 Tab 停留點', async ({ page }) => {
		const container = page.getByTestId('fixed-only').locator('.vdt-table-container')
		expect(await container.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
		await expect(container).not.toHaveAttribute('tabindex')
	})

	test('展開內容裡的表格只看自己有沒有捲動', async ({ page }) => {
		const section = page.getByTestId('fixed-nested')
		const outer = section.locator('.vdt-table-container').first()
		const inner = section.locator('.inner .vdt-table-container')
		await scrollTo(outer, 100)
		const shadows = async (root: Locator) => [
			(await shadow(root.locator('.fixed-left-shadow').first(), '::after')) !== 'none',
			(await shadow(root.locator('.fixed-right-shadow').first(), '::after')) !== 'none',
		]
		await expect.poll(() => shadows(section.locator('.outer'))).toEqual([true, true])
		expect(await shadows(section.locator('.inner'))).toEqual([false, false])

		// 反過來：內層捲動時有自己的陰影
		await section.locator('.inner').evaluate((el) => (el.parentElement!.style.width = '250px'))
		await scrollTo(inner, 40)
		await expect.poll(() => shadows(section.locator('.inner'))).toEqual([true, true])
	})
})
