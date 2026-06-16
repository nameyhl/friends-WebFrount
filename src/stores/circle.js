import { defineStore } from 'pinia'
import circleApi from '@/api/circle.js'
import { ref } from 'vue'

const useCircleStore = defineStore(
  'circle',
  () => {
    const circleList = ref([])

    const getCircleList = (userId) => {
      circleApi
        .getCircleByUserId(userId)
        .then((res) => {
          circleList.value = res.data
          checkedCircle.value = circleList.value[0]
        })
        .catch((err) => {
          console.error('获取圈子列表失败:', err)
        })
    }

    const checkedCircle = ref(null)

    const setCheckedCircle = (circle) => {
      checkedCircle.value = circle
    }

    return { circleList, getCircleList, checkedCircle, setCheckedCircle }
  },
  {
    persist: true,
  },
)

export default useCircleStore
