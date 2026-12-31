// 使用端開啟 exactOptionalPropertyTypes 時的型別測試，由 tsconfig.exact.json 檢查。
// 沒有開啟時結果相同，所以一般的型別檢查也會涵蓋這個檔案
import type { ServerOptions } from '../../src/types/public'
import type { FooterSlotProps } from '../../src/types/slot'

// 清除排序後 update:serverOptions 實際送出的內容
export const cleared: ServerOptions = { page: 1, rowsPerPage: 25, sortBy: undefined, sortType: undefined }

export const readSort = (options: ServerOptions) => {
	// @ts-expect-error 有這個鍵，值仍可能是 undefined
	return 'sortBy' in options ? options.sortBy.length : 0
}

export const readTheme = (footer: FooterSlotProps) => {
	// @ts-expect-error 沒有設定主色時，鍵在、值是 undefined
	return 'theme' in footer ? footer.theme.length : 0
}
