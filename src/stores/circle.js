import { defineStore } from 'pinia'
import circleApi from '@/api/circle.js'
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const useCircleStore = defineStore(
  'circle',
  () => {
    const circleList = ref([])

    const getCircleList = (userId) => {
      return new Promise((resolve, reject) => {
        circleApi
          .getCircleByUserId(userId)
          .then((res) => {
            if (res.data.length === 0) {
              ElMessage.warning('您暂无圈子')
              reject('您暂无圈子')
              return
            }
            circleList.value = res.data
            let checkedCircleId = checkedCircle.value?.id || null
            let circleIds = circleList.value.map((item) => {
              return item.id
            })
            // 当localstorage中没有checkedCircle，或者选中的圈子不在circleList.value中时，默认选中第一个圈子
            if(!checkedCircleId || !circleIds.includes(checkedCircleId)){
              checkedCircle.value = circleList.value[0]
            }
            resolve(res.data)
          })
          .catch((err) => {
            console.error('获取圈子列表失败:', err)
            reject(err)
          })
      })
    }

    const checkedCircle = ref(null)

    const setCheckedCircle = (circle) => {
      checkedCircle.value = circle
    }

    const clear = () => {
      console.log('clear')
      circleList.value = []
      checkedCircle.value = null
    }

    return { circleList, getCircleList, checkedCircle, setCheckedCircle, clear }
  },
  {
    persist: true,
  },
)

export default useCircleStore
