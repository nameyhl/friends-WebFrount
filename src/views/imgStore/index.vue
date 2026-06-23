<script setup>
import { ref } from 'vue'
import fileApi from '@/api/file'
import stores from '@/stores'
const circleStore = stores.useCircleStore()
import ImgItem from './components/imgItem.vue'

const fileListByMap = ref([])
// 获取地图相册
const getFileList = () => {
  fileApi.getFileList(circleStore.checkedCircle.circleId).then((res) => {
    console.log(res)
    fileListByMap.value = res.data || []
  })
}
getFileList()
</script>
<template>
  <div class="imgStoreBody">
    <ImgItem v-for="item in fileListByMap" :key="item.id" :imgItem="item" />
  </div>
</template>
<style scoped lang="scss">
.imgStoreBody {
  box-sizing: border-box;
  border: 1px solid #ccc;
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
