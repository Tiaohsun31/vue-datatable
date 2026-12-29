// src/composables/useLoadingOverlay.ts
/**
    載入遮罩的尺寸。遮罩在捲動容器內，只用 inset: 0 會跟著內容捲走，所以：
    - 遮罩涵蓋整個表格的寬高，捲到哪裡都蓋得住
    - 內層（__viewport）以 sticky 留在可視範圍，尺寸與容器的可視範圍相同，載入圖示才會置中
    沒有量測到尺寸時（SSR、沒有 ResizeObserver），由 CSS 退回容器的大小。
 */
import { type Ref, ref, watch } from 'vue'

export interface UseLoadingOverlayOptions {
	containerRef: Ref<HTMLElement | null>
	tableRef: Ref<HTMLElement | null>
	loading: Ref<boolean>
}

export default function useLoadingOverlay({ containerRef, tableRef, loading }: UseLoadingOverlayOptions) {
	const overlayStyle = ref<Record<string, string>>()

	// immediate 加上 post：掛載時就在載入的話，等元素出現後才量測。只在載入期間觀察尺寸
	watch(
		[loading, containerRef, tableRef],
		([isLoading, container, table], _, onCleanup) => {
			if (!isLoading || !container || !table || typeof ResizeObserver === 'undefined') return
			const observer = new ResizeObserver(() => {
				const { width, height } = table.getBoundingClientRect()
				overlayStyle.value = {
					// 無條件捨去：多出不到 1px 也會讓容器出現捲軸
					'--vdt-loading-width': `${Math.floor(width)}px`,
					'--vdt-loading-height': `${Math.floor(height)}px`,
					'--vdt-loading-viewport-width': `${container.clientWidth}px`,
					'--vdt-loading-viewport-height': `${container.clientHeight}px`,
				}
			})
			observer.observe(container)
			observer.observe(table)
			onCleanup(() => observer.disconnect())
		},
		{ immediate: true, flush: 'post' },
	)

	return { overlayStyle }
}
