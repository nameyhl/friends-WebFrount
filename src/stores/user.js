import { defineStore } from 'pinia'
import { ref } from 'vue'
import router from '@/router'
import { ElMessage } from 'element-plus'

const useUserStore = defineStore(
  'user',
  () => {
    const user = ref(null)

    const isSuperAdmin = ref(false)

    function setIsSuperAdmin(value) {
      if (value === 1) {
        isSuperAdmin.value = true
      } else {
        isSuperAdmin.value = false
      }
    }

    function login(data) {
      user.value = data
      setIsSuperAdmin(data.isSuperAdmin)
    }

    function logout() {
      router.push('/login')
      ElMessage.success('退出成功')
      user.value = null
      isSuperAdmin.value = false
    }

    return { user, isSuperAdmin, setIsSuperAdmin, login, logout }
  },
  {
    persist: true,
  },
)

export default useUserStore
