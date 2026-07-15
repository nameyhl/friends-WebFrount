import { defineStore } from 'pinia'
import { ref } from 'vue'

const useStoreStore = defineStore('store', () => {
  const storeList = ref([])
  const setStoreList = (list) => {
    storeList.value = list
  }

  const checkStore = ref(null)
  const lightLoction = ref([])
  const isLightStore = ref(false)

  const setCheckStore = (store) => {
    if (lightLoction.value.includes(store.location)) {
      isLightStore.value = true
      checkStore.value = lightStoreList.value.find((item) => item.location == store.location)
    } else {
      isLightStore.value = false
      console.log(store)

      checkStore.value = store
    }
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

  const lightStoreList = ref([])
  const setLightStoreList = (list) => {
    lightLoction.value = list.map((item) => item.location)
    lightStoreList.value = list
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
    lightStoreList,
    setLightStoreList,
    currentCircleMap,
    setCurrentCircleMap,
    isLightStore,
  }
})

export default useStoreStore
