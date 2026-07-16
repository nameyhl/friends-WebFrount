import { defineStore } from 'pinia'
import { ref } from 'vue'
import storeApi from '@/api/store.js'

const useStoreStore = defineStore('store', () => {
  const storeList = ref([])
  const setStoreList = (list) => {
    storeList.value = list
  }

  const checkStore = ref(null)
  const lightLoction = ref([])
  const isLightStore = ref(false)

  const setCheckStore = (store, refersh = false) => {
    if (lightLoction.value.includes(store.location)) {
      isLightStore.value = true

      if (refersh) {
        const index = lightStoreList.value.findIndex((item) => item.location == store.location)
        if (index !== -1) {
          lightStoreList.value[index] = { ...lightStoreList.value[index], ...store }
        }
        checkStore.value = { ...checkStore.value, ...store }
      } else {
        console.log(refersh)
        checkStore.value = lightStoreList.value.find((item) => item.location == store.location)
      }
    } else {
      isLightStore.value = false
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

  const refreshStoreList = () => {
    console.log(111)

    storeApi
      .getStoreList({
        circleMapId: currentCircleMap.value.id,
        page: 1,
        size: 10,
      })
      .then((res) => {
        storeList.value = res.data
        setLightStoreList(res.data)
      })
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
    refreshStoreList,
  }
})

export default useStoreStore
