<script setup>
import FileApi from '@/api/file.js'
import stores from '@/stores/index.js'
const circleStore = stores.useCircleStore()


const getTiemList = async () => {
    console.log(circleStore.checkedCircle.id);
    
    const res = await FileApi.getPictureTime(circleStore.checkedCircle.circleId)

    // console.log(res)
    
}
getTiemList()

let timeList = [
    {
        title: '2023-01-01',
        content: '这是一步',
    },
    {
        title: '2023-01-02',
        content: '这是第二步',
    },
    {
        title: '2023-01-03',
        content: '这是第三步',
    },
]

import { ref } from 'vue'

const active = ref(0)

const clickStep = (index) => {
  active.value = index + 1
}

const imgList = [
    {
        title: '2023-01-01',
        content: '这是一张图片',
    },
    {
        title: '2023-01-02',
        content: '这是第二张图片',
    },
    {
        title: '2023-01-03',
        content: '这是第三张图片',
    },
]

</script>

<template>
  <div class="timeRecallBody fs-content">
    <div class="timeRecallHeader">
        <el-steps :active="active" finish-status="success">
            <el-step v-for="(item, index) in timeList" :key="index" @click="clickStep(index)" :title="item.title" :description="item.content" />
        </el-steps>
    </div>
    <div class="timeRecallContent">
        <div v-for="(item, index) in imgList" :key="index">
            <div class="timeRecallContentTitle">
                {{ item.title }}
            </div>
            <div class="timeRecallContentDesc">
                {{ item.content }}
            </div>
        </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.timeRecallBody{
    padding: 5px;
}

.timeRecallHeader{
    padding: 5px;
    --el-color-success: #8b79a6;
    --el-text-color-primary: #5c4b75;
    --el-text-color-placeholder: #5c4b75;
}
.el-step.is-horizontal{
    cursor: pointer;
}
</style>
