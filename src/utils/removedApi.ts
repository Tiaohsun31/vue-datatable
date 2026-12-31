/**
 * v4 移除的 prop、事件與 slot，以及替代做法（設定錯誤提示用，見 docs/plans/v4-api.md 的 [D22]）。
 * 使用端漏改時不會報錯：prop 變成根元素的 HTML 屬性，事件與 slot 沒有作用。
 * 替代做法要與 docs/api/migration-v4.md、CHANGELOG 一致。測試只確認這裡的名稱都寫進了那兩份文件，反過來不會檢查。
 */
const css = (selector: string) => `Set a class on <DataTable> and style "${selector}" in CSS.`
const text = (key: string) => `Use :locale-overrides="{ ${key}: '…' }".`
const columnWidth = (column: string) =>
	`The width follows the content; to widen it, return a class with a min-width for the "${column}" column from headerItemClassName (with hideHeader or customize-headers, from bodyItemClassName).`
const pinned = 'Delete it: the column is pinned automatically when any header is fixed.'

export const removedProps: Record<string, string> = {
	wrapperClassName: 'Set class on <DataTable>.',
	containerClassName: css('.my-table .vdt-table-container'),
	tableClassName: css('.my-table .vdt-table'),
	headerClassName: css('.my-table .vdt-thead'),
	bodyClassName: css('.my-table .vdt-tbody'),
	footerClassName: css('.my-table .vdt-footer'),
	mobileFooterClasses: css('.my-table .vdt-footer-mobile'),
	desktopFooterClasses: css('.my-table .vdt-footer-desktop'),
	emptyMessage: text('emptyMessage'),
	rowsPerPageMessage: text('rowsPerPageMessage'),
	rowsOfPageSeparatorMessage: text('rowsOfPageSeparatorMessage'),
	checkboxColumnWidth: columnWidth('checkbox'),
	expandColumnWidth: columnWidth('expand'),
	fixedIndex: pinned,
	fixedExpand: pinned,
	expandTransition: 'Delete it: the expand content is created on first expand. To turn the animation off, set --vdt-expand-duration: 0s in CSS.',
	preventContextMenuRow: 'Delete it: it never had any effect. Call event.preventDefault() in @contextmenu-row.',
}

export const removedEvents: Record<string, string> = {
	selectAll: 'Use @update:items-selected.',
	updateSort: 'Use v-model:sort-by and v-model:sort-type.',
}

const extraColumn = 'Add a column to headers and fill it with its item-{value} slot.'

export const removedSlots: Record<string, string> = {
	prepend: extraColumn,
	append: extraColumn,
}
