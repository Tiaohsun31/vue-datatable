import { edges, expect, openBare, test, type Page } from './fixtures'

/** 勾選、展開鈕與第一個固定欄的寬度，以及捲到最右側後的位置（相對於捲動容器） */
const pinnedColumns = async (page: Page) => {
	const table = page.getByTestId('columns')
	const container = table.locator('.vdt-table-container')
	const border = await container.evaluate((el) => {
		el.scrollLeft = el.scrollWidth
		return el.clientLeft
	})
	const origin = (await edges(container)).left + border
	const columns = []
	for (const index of [0, 1, 2]) {
		const head = await edges(table.locator('.vdt-thead-th').nth(index))
		const cell = await edges(table.locator('.vdt-tbody-tr').first().locator('.vdt-tbody-td').nth(index))
		expect(Math.abs(cell.left - head.left), '表身要和表頭對齊').toBeLessThan(1)
		expect(Math.abs(cell.width - head.width), '表身要和表頭同寬').toBeLessThan(1)
		columns.push({ left: Math.round(head.left - origin), width: Math.round(head.width) })
	}
	return columns
}

/** 三欄緊接著排列，沒有重疊或空隙 */
const expectAdjacent = (columns: { left: number; width: number }[]) => {
	expect(columns[0]!.left).toBe(0)
	expect(Math.abs(columns[1]!.left - columns[0]!.width)).toBeLessThanOrEqual(1)
	expect(Math.abs(columns[2]!.left - columns[1]!.left - columns[1]!.width)).toBeLessThanOrEqual(1)
}

test.describe('勾選欄與展開鈕欄的寬度', () => {
	test('由內容決定，不會變成固定欄預設的 100px；固定的位置依實際寬度', async ({ page }) => {
		await openBare(page)
		const columns = await pinnedColumns(page)
		expectAdjacent(columns)
		for (const { width } of columns.slice(0, 2)) {
			expect(width).toBeGreaterThanOrEqual(36)
			expect(width).toBeLessThan(60)
		}
	})

	// [D8]：欄寬 props 移除後的做法
	for (const [name, css] of [
		['一般的 class', '.wide-column { min-width: 120px }'],
		['Tailwind 4 的 utility（在 layer 裡）', '@layer utilities { .wide-column { min-width: 120px } }'],
	] as const) {
		test(`可以用 headerItemClassName 加寬：${name}`, async ({ page }) => {
			await openBare(page)
			await page.addStyleTag({ content: css })
			await expect.poll(async () => (await pinnedColumns(page)).map(({ width }) => width)).toEqual([120, 120, 120])
			await expect.poll(async () => (await pinnedColumns(page)).map(({ left }) => left)).toEqual([0, 120, 240])
		})

		test(`沒有表頭時改用 bodyItemClassName 加寬：${name}`, async ({ page }) => {
			await openBare(page)
			await page.addStyleTag({ content: css })
			const container = page.getByTestId('columns-headless').locator('.vdt-table-container')
			const pinned = () =>
				container.evaluate((el) => {
					el.scrollLeft = el.scrollWidth
					const origin = el.getBoundingClientRect().left + el.clientLeft
					return [...el.querySelectorAll('.vdt-tbody-tr:first-child .vdt-tbody-td')].slice(0, 3).map((cell) => {
						const { left, width } = cell.getBoundingClientRect()
						return [Math.round(left - origin), Math.round(width)]
					})
				})
			await expect.poll(async () => (await pinned()).map(([left]) => left)).toEqual([0, 120, 240])
			expect((await pinned()).slice(0, 2).map(([, width]) => width)).toEqual([120, 120])
		})
	}
})

// [D8]：各 class prop 移除後，用 <DataTable class="…"> 加上 .vdt-* 覆寫
test('從根元素的 class 可以覆寫每個區塊', async ({ page }) => {
	await openBare(page)
	const parts = ['.vdt-table-container', '.vdt-table', '.vdt-thead', '.vdt-tbody', '.vdt-footer', '.vdt-footer-mobile', '.vdt-footer-desktop']
	await page.addStyleTag({ content: parts.map((part) => `.scroll-table ${part}`).join() + ' { background-color: rgb(1, 2, 3) }' })
	for (const part of parts) {
		await expect(page.getByTestId('scroll').locator(part)).toHaveCSS('background-color', 'rgb(1, 2, 3)')
		await expect(page.getByTestId('light').locator(part)).not.toHaveCSS('background-color', 'rgb(1, 2, 3)')
	}
})
