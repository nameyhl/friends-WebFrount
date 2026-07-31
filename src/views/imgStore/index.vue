<script setup>
import { ref } from 'vue'
import fileApi from '@/api/file'
import stores from '@/stores'
const circleStore = stores.useCircleStore()
import ImgItem from './components/imgItem.vue'

const fileListByMap = ref([])
const isLoading = ref(true)

const getFileList = async () => {
  isLoading.value = true
  try {
    const res = await fileApi.getFileList(circleStore.checkedCircle.circleId)
    fileListByMap.value = res.data || []
  } catch (err) {
    console.error('获取相册失败:', err)
  } finally {
    isLoading.value = false
  }
}
getFileList()
</script>
<template>
  <div class="imgStoreBody fs-content" v-loading="isLoading">
    <el-empty v-if="!isLoading && fileListByMap.length === 0" description="暂无地图相册" />
    <ImgItem
      v-else-if="fileListByMap.length > 0"
      v-for="item in fileListByMap"
      :key="item.id"
      :imgItem="item"
      :getFileList="getFileList"
    />
  </div>
</template>
<style scoped lang="scss">
.imgStoreBody {
  box-sizing: border-box;
  border-radius: 5px;
  background-color: #fff;
  padding: 20px;
  width: 100%;
  height: 100%;
  overflow: auto;
}

.upload-demo {
  width: 100%;
}

.upload-btn-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
