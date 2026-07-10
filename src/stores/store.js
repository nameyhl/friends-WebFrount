import { defineStore } from 'pinia'
import { ref } from 'vue'

const useStoreStore = defineStore('store', () => {
  const storeList = ref([])
  const setStoreList = (list) => {
    storeList.value = list
  }

  const checkStore = ref(null)

  const setCheckStore = (store) => {
    checkStore.value = store
  }

  const storeType = ref('storeList')
  const previousStoreType = ref('storeList')

  const setStoreType = (type) => {
    if (type !== storeType.value) {
      previousStoreType.value = storeType.value
      setStoreList([])
      storeType.value = type
    }
  }

  const goBack = () => {
    storeType.value = previousStoreType.value
  }

  const currentCircleMap = ref({})
  const setCurrentCircleMap = (map) => {
    currentCircleMap.value = map
  }

  return {
    checkStore,
    setCheckStore,
    storeType,
    setStoreType,
    previousStoreType,
    goBack,
    storeList,
    setStoreList,
    currentCircleMap,
    setCurrentCircleMap,
  }
})

export default useStoreStore
