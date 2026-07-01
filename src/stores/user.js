import { defineStore } from 'pinia'
import { ref } from 'vue'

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
