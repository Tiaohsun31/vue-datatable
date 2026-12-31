import { expect, openBare, test, type Locator, type Page } from './fixtures'

test.beforeEach(({ page }) => openBare(page))

const container = (page: Page) => page.locator('.loading-table > .vdt-table-container')
const setLoading = (page: Page, on = true) => page.getByTestId('loading').getByLabel('loading').setChecked(on)
const scrollTo = (locator: Locator, left: number, top: number) =>
	locator.evaluate((el, position) => el.scrollTo({ ...position, behavior: 'instant' }), { left, top })

/** 可視範圍內各點最上層的是什麼。header 是表頭的左、中、右，body 是表身的左、中、右與左下、右下 */
const topmost = (locator: Locator) =>
	locator.evaluate((el) => {
		// 離邊緣 20px：WebKit 的浮動捲軸寬 8px，會攔下落在上面的點
		const EDGE = 20
		const box = el.getBoundingClientRect()
		const [left, right, bottom] = [box.left + el.clientLeft, box.left + el.clientLeft + el.clientWidth, box.top + el.clientTop + el.clientHeight]
		const at = (x: number, y: number) => {
			const hit = document.elementFromPoint(x, y)
			if (hit?.closest('.vdt-loading-overlay')) return 'overlay'
			return hit?.closest('th') ? 'header' : hit?.closest('td') ? 'body' : 'other'
		}
		const center = (left + right) / 2
		const [headerY, bodyY] = [box.top + 20, box.top + 120]
		return {
			header: [left + EDGE, center, right - EDGE].map((x) => at(x, headerY)),
			body: [
				at(left + EDGE, bodyY),
				at(center, bodyY),
				at(right - EDGE, bodyY),
				at(left + EDGE, bottom - EDGE),
				at(right - EDGE, bottom - EDGE),
			],
		}
	})

/** 載入圖示離可視範圍中央多遠 */
const spinnerOffset = (locator: Locator) =>
	locator.evaluate((el) => {
		const center = (node: Element) => {
			const { left, top, width, height } = node.getBoundingClientRect()
			return [left + width / 2, top + height / 2]
		}
		const [a, b] = [center(el), center(el.querySelector(':scope > .vdt-loading-overlay .vdt-loading')!)]
		return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))
	})

const COVERED = ['overlay', 'overlay', 'overlay', 'overlay', 'overlay']
const HEADER = ['header', 'header', 'header']

test('遮罩蓋住整個可視範圍的表身，包含固定欄；兩個方向捲動後也一樣', async ({ page }) => {
	const box = container(page)
	await box.scrollIntoViewIfNeeded()
	const size = () => box.evaluate((el) => [el.scrollWidth, el.scrollHeight, el.clientWidth, el.clientHeight])
	const before = await size()
	await setLoading(page)

	for (const [left, top] of [
		[0, 0],
		[150, 0],
		[0, 150],
		[10_000, 10_000],
	]) {
		await scrollTo(box, left, top)
		await expect.poll(() => topmost(box)).toEqual({ header: HEADER, body: COVERED })
		// 載入圖示留在可視範圍的中央
		expect(await spinnerOffset(box)).toBeLessThan(10)
	}
	// 遮罩不能改變可捲動的範圍
	expect(await size()).toEqual(before)
})

test('捲動之後才開始載入，遮罩仍蓋住目前看到的範圍', async ({ page }) => {
	const box = container(page)
	await box.scrollIntoViewIfNeeded()
	await scrollTo(box, 150, 150)
	await setLoading(page)
	await expect.poll(() => topmost(box)).toEqual({ header: HEADER, body: COVERED })
})

test('表頭沒有固定時，連同固定欄的表頭一起蓋住', async ({ page }) => {
	const box = container(page)
	await box.scrollIntoViewIfNeeded()
	await page.getByTestId('loading').getByLabel('fixedHeader').uncheck()
	await setLoading(page)
	await expect.poll(() => topmost(box)).toEqual({ header: ['overlay', 'overlay', 'overlay'], body: COVERED })
})

test('載入中資料變少或變多時，遮罩跟著改變範圍', async ({ page }) => {
	const box = container(page)
	const section = page.getByTestId('loading')
	await box.scrollIntoViewIfNeeded()
	await scrollTo(box, 0, 150)
	await setLoading(page)
	await section.getByLabel('沒有資料').check()
	// 沒有留下空白的捲動範圍
	await expect.poll(() => box.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
	await section.getByLabel('沒有資料').uncheck()
	await scrollTo(box, 0, 10_000)
	await expect.poll(() => topmost(box)).toEqual({ header: HEADER, body: COVERED })
})

test('載入中容器變窄時，載入圖示仍在可視範圍的中央，遮罩仍涵蓋整個表格', async ({ page }) => {
	const box = container(page)
	await box.scrollIntoViewIfNeeded()
	await setLoading(page)
	await expect.poll(() => spinnerOffset(box)).toBeLessThan(10)
	await box.evaluate((el) => (el.closest<HTMLElement>('.loading-table')!.parentElement!.style.width = '280px'))
	await expect.poll(() => box.evaluate((el) => el.clientWidth)).toBeLessThan(281)
	await expect.poll(() => spinnerOffset(box)).toBeLessThan(10)
	await scrollTo(box, 10_000, 10_000)
	await expect.poll(() => topmost(box)).toEqual({ header: HEADER, body: COVERED })
})

test('展開內容裡的表格載入時，遮罩不會蓋住外層的固定表頭', async ({ page }) => {
	const box = container(page)
	await box.scrollIntoViewIfNeeded()
	await box.locator('.vdt-expand-btn').first().click()
	const overlay = box.locator('.nested-loading .vdt-loading-overlay').first()
	const top = () => overlay.evaluate((el) => el.getBoundingClientRect().top - el.closest('.loading-table')!.getBoundingClientRect().top)
	await expect.poll(() => overlay.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(150)
	// 內層遮罩捲到外層表頭的位置
	await scrollTo(box, 0, 150)
	await expect.poll(top).toBeLessThan(0)
	expect((await topmost(box)).header).toEqual(HEADER)
})

test('外層載入時，展開內容裡的表格也被蓋住，包含它的固定表頭與目前頁碼', async ({ page }) => {
	const box = container(page)
	await box.scrollIntoViewIfNeeded()
	await box.locator('.vdt-expand-btn').nth(1).click()
	const inner = box.locator('.nested-static')
	await expect(inner.locator('.vdt-pagination-item--active')).toBeVisible()
	await setLoading(page)
	for (const target of [inner.locator('.vdt-thead-th').first(), inner.locator('.vdt-pagination-item--active')]) {
		await target.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
		const hit = () =>
			target.evaluate((el) => {
				const { left, top, width, height } = el.getBoundingClientRect()
				const overlay = el.closest('.loading-table')!.querySelector(':scope > .vdt-table-container > .vdt-loading-overlay')!
				return overlay.contains(document.elementFromPoint(left + width / 2, top + height / 2))
			})
		await expect.poll(hit).toBe(true)
	}
})

// 為了讓表身留在遮罩之下而建立的疊放層，不能蓋掉合併框線
test('載入中不改變表格本身的外觀，例如列與列之間的框線', async ({ page }) => {
	const box = container(page)
	await box.scrollIntoViewIfNeeded()
	await box.locator('.vdt-expand-btn').nth(1).click()
	await expect(box.locator('.nested-static .vdt-pagination-item--active')).toBeVisible()
	await page.addStyleTag({ content: '.loading-table > .vdt-table-container > .vdt-loading-overlay { visibility: hidden }' })
	// 移開滑鼠與焦點，兩張圖才只差在是否載入中
	const capture = async (on: boolean) => {
		await setLoading(page, on)
		await page.mouse.move(0, 0)
		return box.screenshot({ animations: 'disabled' })
	}
	const before = await capture(false)
	const during = await capture(true)
	await expect(box).toHaveClass(/vdt-table-container--loading/)
	expect(during.equals(before)).toBe(true)
})

// 例如彈出時由小變大的對話框：尺寸不能受 transform 影響
test('在縮小的狀態下開始載入，放大後遮罩仍涵蓋整個表格', async ({ page }) => {
	const box = container(page)
	const scale = (value: string) => box.evaluate((el, v) => (el.closest<HTMLElement>('.loading-table')!.style.transform = v), value)
	await scale('scale(0.5)')
	await setLoading(page)
	// 等量測完成才放大，否則量到的已經是放大後的尺寸
	const measured = () =>
		box.locator(':scope > .vdt-loading-overlay').evaluate((el: HTMLElement) => el.style.getPropertyValue('--vdt-loading-width'))
	await expect.poll(measured).not.toBe('')
	await scale('none')
	await box.scrollIntoViewIfNeeded()
	await scrollTo(box, 10_000, 10_000)
	await expect.poll(() => topmost(box)).toEqual({ header: HEADER, body: COVERED })
})

test('沒有限制高度時，遮罩剛好蓋住表格，不多出捲軸', async ({ page }) => {
	const box = page.getByTestId('loading-auto').locator('.vdt-table-container')
	await box.scrollIntoViewIfNeeded()
	expect(await box.evaluate((el) => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight])).toEqual([0, 0])
	expect(await topmost(box)).toEqual({ header: ['overlay', 'overlay', 'overlay'], body: COVERED })
})

// 刻意不攔截：焦點在按鈕上卻沒有反應，對鍵盤與螢幕報讀器的使用者更難懂（見 reference.md 的 loading）
test('載入中仍可用鍵盤操作表身的按鈕，焦點不會消失', async ({ page }) => {
	const section = page.getByTestId('loading')
	const button = section.locator('.user-action').first()
	await button.focus()
	// 不點頁面上的核取方塊，才不會移走焦點
	await section.getByLabel('loading').evaluate((el: HTMLInputElement) => el.click())
	await expect(container(page).locator(':scope > .vdt-loading-overlay')).toBeVisible()
	await expect(button).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(section.locator('output')).toHaveText('1')
})
