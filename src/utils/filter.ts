import type { FilterOption, NumberFilterOption, StringFilterOption, ArrayFilterOption, CustomFilterOption } from '../types/public'

// 類型守衛
export function isNumberFilterOption(option: FilterOption): option is NumberFilterOption {
	return ['>', '>=', '<', '<=', 'between'].includes(option.comparison as string)
}

export function isArrayFilterOption(option: FilterOption): option is ArrayFilterOption {
	return option.comparison === 'in'
}

export function isCustomFilterOption(option: FilterOption): option is CustomFilterOption {
	return typeof option.comparison === 'function'
}

export function isNumeric(value: unknown): value is number {
	return typeof value === 'number' && !isNaN(value)
}

const isSameCriteria = (a: unknown, b: unknown): boolean =>
	Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((value, index) => Object.is(value, b[index])) : Object.is(a, b)

/** 篩選條件的內容是否相同。自訂比較函式與物件型別的 criteria 以參考比較：無法得知內容是否等價 */
export function isSameFilterOptions(a: FilterOption[] | null, b: FilterOption[] | null): boolean {
	const [left, right] = [a ?? [], b ?? []]
	return (
		left.length === right.length &&
		left.every((option, index) => {
			const other = right[index]
			return option.field === other.field && option.comparison === other.comparison && isSameCriteria(option.criteria, other.criteria)
		})
	)
}

/** 複製篩選條件的內容，供 isSameFilterOptions 之後比對 */
export function snapshotFilterOptions(options: FilterOption[] | null): FilterOption[] {
	return (options ?? []).map((option) => ({
		...option,
		criteria: Array.isArray(option.criteria) ? [...option.criteria] : option.criteria,
	})) as FilterOption[]
}

/** Builds typed entries for the `filterOptions` prop. */
export const createFilter = {
	/** Compare numbers: `createFilter.number('age', '>=', 18)`, or an inclusive range with `'between'` and `[min, max]`. */
	number(field: string, comparison: NumberFilterOption['comparison'], criteria: number | [number, number]): NumberFilterOption {
		return { field, comparison, criteria }
	},

	/** Strict equality: `createFilter.string('status', '=', 'active')`. Find empty fields with `''`. */
	string(field: string, comparison: StringFilterOption['comparison'], criteria: StringFilterOption['criteria']): StringFilterOption {
		return { field, comparison, criteria }
	},

	/** The value is one of `criteria`: `createFilter.array('role', ['admin', 'editor'])`. */
	array(field: string, criteria: (string | number)[]): ArrayFilterOption {
		return { field, comparison: 'in', criteria }
	},

	/** Your own predicate, called with the value of the field and `criteria`. Define the function outside the template. */
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 公開 API：criteria 型別由使用者決定
	custom<T = any>(
		field: string,
		// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 公開 API：欄位值型別由使用者決定
		comparison: (value: any, criteria: T) => boolean,
		criteria: T,
	): CustomFilterOption {
		return { field, comparison, criteria }
	},
}
