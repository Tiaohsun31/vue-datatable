import type { DataTableLocale, LocaleName } from '../types/public'

const en: DataTableLocale = {
	emptyMessage: 'No Available Data',
	rowsPerPageMessage: 'rows per page:',
	rowsOfPageSeparatorMessage: 'of',
	horizontalScrollHint: 'Scroll horizontally, or focus the table and use arrow keys, to see more columns',
	paginationLabel: 'Pagination navigation',
	previousPageLabel: 'Previous page',
	nextPageLabel: 'Next page',
	expandRowLabel: 'Toggle row details',
	selectAllLabel: 'Select all',
	selectRowLabel: 'Select row',
}

/** Built-in locales. `en` and `en-US` are the same object. `ja-JP` and `ko-KR` have not been checked by native speakers. */
export const locales: Record<LocaleName, DataTableLocale> = {
	en,
	'en-US': en,
	'zh-TW': {
		emptyMessage: '無可用資料',
		rowsPerPageMessage: '每頁筆數：',
		rowsOfPageSeparatorMessage: '/',
		horizontalScrollHint: '可左右滑動，或聚焦表格後使用方向鍵查看更多欄位',
		paginationLabel: '分頁導覽',
		previousPageLabel: '上一頁',
		nextPageLabel: '下一頁',
		expandRowLabel: '展開或收合詳細資料',
		selectAllLabel: '全選',
		selectRowLabel: '選取此列',
	},
	'zh-CN': {
		emptyMessage: '无可用数据',
		rowsPerPageMessage: '每页条数：',
		rowsOfPageSeparatorMessage: '/',
		horizontalScrollHint: '可左右滑动，或聚焦表格后使用方向键查看更多列',
		paginationLabel: '分页导航',
		previousPageLabel: '上一页',
		nextPageLabel: '下一页',
		expandRowLabel: '展开或收起详细信息',
		selectAllLabel: '全选',
		selectRowLabel: '选择此行',
	},
	'ja-JP': {
		emptyMessage: 'データがありません',
		rowsPerPageMessage: '表示件数：',
		rowsOfPageSeparatorMessage: '/',
		horizontalScrollHint: '左右にスクロールするか、表にフォーカスして矢印キーを押すと、ほかの列を表示できます',
		paginationLabel: 'ページ移動',
		previousPageLabel: '前のページ',
		nextPageLabel: '次のページ',
		expandRowLabel: '詳細の表示を切り替え',
		selectAllLabel: 'すべて選択',
		selectRowLabel: 'この行を選択',
	},
	'ko-KR': {
		emptyMessage: '데이터가 없습니다',
		rowsPerPageMessage: '페이지당 행 수:',
		rowsOfPageSeparatorMessage: '/',
		horizontalScrollHint: '좌우로 스크롤하거나 표에 포커스를 둔 뒤 화살표 키를 누르면 더 많은 열을 볼 수 있습니다',
		paginationLabel: '페이지 탐색',
		previousPageLabel: '이전 페이지',
		nextPageLabel: '다음 페이지',
		expandRowLabel: '상세 정보 펼치기/접기',
		selectAllLabel: '전체 선택',
		selectRowLabel: '이 행 선택',
	},
}

export const defaultLocale: LocaleName = 'en'
