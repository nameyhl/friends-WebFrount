<script setup>
import FileApi from '@/api/file.js'
import { ref, watch, onUnmounted } from 'vue'
import stores from '@/stores/index.js'
import ImgList from '@/components/fsImg/imgList.vue'
import dayjs from 'dayjs'
const circleStore = stores.useCircleStore()

const timeList = ref([])
const isLoading = ref(true)

const getTiemList = async () => {
  isLoading.value = true
  try {
    let timeValue = (await FileApi.getPictureTime(circleStore.checkedCircle.circleId)).data
    timeList.value = timeValue
    if (timeValue.length > 0) {
      getImgList()
    }
  } catch (err) {
    console.error('获取时间列表失败:', err)
  } finally {
    isLoading.value = false
  }
}
getTiemList()
const active = ref(1)
const clickStep = (index) => {
  if (isAnimation.value) {
    return
  }
  active.value = index + 1
  getImgList()
}
const imgList = ref([])
const getImgList = async () => {
  if (!timeList.value[active.value - 1]) return
  isLoading.value = true
  try {
    let getData = {
      id: circleStore.checkedCircle.circleId,
      startTime: dayjs(timeList.value[active.value - 1])
        .startOf('day')
        .format('YYYY-MM-DD HH:mm:ss'),
      endTime: dayjs(timeList.value[active.value - 1])
        .endOf('day')
        .format('YYYY-MM-DD HH:mm:ss'),
    }
    isAnimation.value = true
    imgList.value = (await FileApi.getPictureList(getData)).data
  } catch (err) {
    console.error('获取图片列表失败:', err)
  } finally {
    isLoading.value = false
    setTimeout(() => {
      isAnimation.value = false
    }, 1000)
  }
}
// 是否动画中
const isAnimation = ref(false)
const handleKeydown = (e) => {
  if (isAnimation.value) {
    return
  }
  if (e.key === 'ArrowLeft') {
    if (active.value <= 1) {
      return
    }
    active.value--
  }
  if (e.key === 'ArrowRight') {
    if (active.value >= timeList.value.length) {
      return
    }
    active.value++
  }
}

window.addEventListener('keydown', handleKeydown)

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})

// 监听 value1 的变化
watch(active, () => {
  getImgList()
})
</script>

<template>
  <div class="flex-column fs-content" v-loading="isLoading">
    <el-empty v-if="!isLoading && timeList.length === 0" description="暂无记录" />
    <template v-else-if="timeList.length > 0">
      <div class="timeRecallBody flex-column">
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
        <el-empty v-if="!isLoading && imgList.length === 0" description="暂无图片" />
        <div
          v-else-if="imgList.length > 0"
          class="timeRecallContent flex-1"
          :class="{ 'fs-animation': isAnimation }"
        >
          <div v-for="(item, index) in imgList" :key="index">
            <div class="timeRecallContentTitle">
              {{ item.uploaderName }}在{{ item.address }}上传了{{ item.file.length }}张图片
            </div>
            <ImgList :imgItem="item" :showAddBtn="false" />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss">
.timeRecallBody {
  padding: 5px;
  height: 100%;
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
// timeRecallContent的动画
.fs-animation {
  animation: timeRecallContent 1s ease-in-out;
}

// timeRecllContent的动画
@keyframes timeRecallContent {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}
</style>
