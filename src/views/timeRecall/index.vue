<script setup>
import FileApi from '@/api/file.js'
import { ref } from 'vue'
import stores from '@/stores/index.js'
import ImgList from '@/components/fsImg/imgList.vue'
import dayjs from 'dayjs'
const circleStore = stores.useCircleStore()

const timeList = ref([])

const getTiemList = async () => {
  console.log(circleStore.checkedCircle.id)
  timeList.value = (await FileApi.getPictureTime(circleStore.checkedCircle.circleId)).data
}
getTiemList()
const active = ref(0)
const clickStep = (index) => {
  active.value = index + 1
  getImgList()
}
const imgList = ref([])
const getImgList = async () => {
  let getData = {
    id: circleStore.checkedCircle.circleId,
    startTime: dayjs(timeList.value[active.value - 1])
      .startOf('day')
      .format('YYYY-MM-DD HH:mm:ss'),
    endTime: dayjs(timeList.value[active.value - 1])
      .endOf('day')
      .format('YYYY-MM-DD HH:mm:ss'),
  }

  imgList.value = (await FileApi.getPictureList(getData)).data
  console.log(imgList)
}
</script>

<template>
  <div class="timeRecallBody flex-column fs-content">
    <div class="timeRecallHeader">
      <el-steps :active="active" finish-status="success">
        <el-step
          v-for="(item, index) in timeList"
          :key="index"
          @click="clickStep(index)"
          :title="item"
        />
      </el-steps>
    </div>
    <div class="timeRecallContent flex-1">
      <div v-for="(item, index) in imgList" :key="index">
        <div class="timeRecallContentTitle">
          {{ item.uploaderName }}在{{ item.address }}上传了{{ item.file.length }}张图片
        </div>
        <ImgList :imgItem="item" :showAddBtn="false" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.timeRecallBody {
  padding: 5px;
}

.timeRecallHeader {
  height: 50px;
  padding: 5px;
  --el-color-success: #8b79a6;
  --el-text-color-primary: #5c4b75;
  --el-text-color-placeholder: #5c4b75;
}
.el-step.is-horizontal {
  cursor: pointer;
}

.timeRecallContent {
  overflow: auto;
}
</style>
