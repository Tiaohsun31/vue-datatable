import { edges, expect, openBare, test, type Locator } from './fixtures'

const shadow = (locator: Locator, pseudo?: string) => locator.evaluate((el, name) => getComputedStyle(el, name).boxShadow, pseudo)
/** 直接設定位置，略過 scroll-behavior: smooth 的動畫 */
const scrollTo = (container: Locator, left: number, top = 0) =>
	container.evaluate((el, position) => el.scrollTo({ ...position, behavior: 'instant' }), { left, top })

test.describe('固定欄與捲動', () => {
	// 預期失敗而不是略過：缺陷修好後這裡會變紅，提醒移除標記
	test.fail(({ browserName }) => browserName === 'webkit', 'WebKit 忽略 <col> 的 min-width，表格不會溢出（docs/todo.md）')
	test.beforeEach(({ page }) => openBare(page))

	test('左右固定欄與 sticky header 在捲動後留在原位，且不透出底下內容', async ({ page }) => {
		const section = page.getByTestId('scroll')
		const container = section.locator('.vdt-table-container')
		const row = section.locator('.vdt-tbody-tr').first()
		const name = row.getByText('user-1', { exact: true })
		const id = row.getByText('1', { exact: true })
		const header = section.locator('.vdt-thead')

		// 從已捲動的位置開始比較：離開最左側時固定欄會先位移 16px（docs/todo.md）
		await scrollTo(container, 50)
		await expect.poll(() => container.evaluate((el) => el.scrollLeft)).toBe(50)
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

	test('捲動區域可以聚焦，並以方向鍵捲動', async ({ page }) => {
		const region = page.getByRole('region', { name: '使用者清單' })
		// Chromium 會自動讓可捲動的區域聚焦，其他瀏覽器要靠 tabindex
		await expect(region).toHaveAttribute('tabindex', '0')
		await region.focus()
		await page.keyboard.press('ArrowRight')
		await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
	})
})
