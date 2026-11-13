import { ref } from 'vue'
import { useBreakpoint } from './useBreakpoint'

/**
 * 移动端功能分级 L3：复杂操作先提示“建议电脑端使用”，用户可选择继续
 */
export function useDesktopOnly() {
  const { isMobile } = useBreakpoint()
  const open = ref(false)
  const feature = ref('')
  let pending = null

  const guard = (featureName, action) => {
    if (!isMobile.value) {
      action && action()
      return
    }
    feature.value = featureName
    pending = action || null
    open.value = true
  }

  const proceed = () => {
    open.value = false
    const action = pending
    pending = null
    action && action()
  }

  return { open, feature, guard, proceed }
}
