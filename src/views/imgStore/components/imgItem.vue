<script setup>
import { defineProps, ref } from 'vue'
import { Plus, Minus } from '@element-plus/icons-vue'
import ImgList from './imgList.vue'
defineProps({
  imgItem: {
    type: Object,
    default: () => ({}),
  },
})
const showImgBody = ref(false)
const hasInteracted = ref(false)

const hiddenOrShow = () => {
  hasInteracted.value = true
  showImgBody.value = !showImgBody.value
}
</script>

<template>
  <div class="imgItem">
    <div class="imgHeader">
      {{ imgItem.address }}
      <el-button
        type="primary"
        size="small"
        class="showBtn"
        link
        @click="hiddenOrShow"
        :icon="showImgBody ? Minus : Plus"
      ></el-button>
    </div>
    <div
      :class="
        hasInteracted && showImgBody
          ? 'showImgBody'
          : hasInteracted && !showImgBody
            ? 'slideBack'
            : ''
      "
    >
      <ImgList v-if="showImgBody" :imgItem="imgItem" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.imgItem {
  width: 100%;
  box-sizing: border-box;
}
.imgHeader {
  box-sizing: border-box;
  line-height: 30px;
  padding: 0 10px;
  width: 100%;
  background-color: #f5f7fa;
  border: 1px solid #ccc;
}
.imgBody {
  width: 100%;
  min-height: 100px;
}
.showImgBody {
  height: 100px;
  animation: slide 0.3s ease-in-out;
}
.slideBack {
  height: 0;
  animation: slideBack 0.3s ease-in-out;
}
.showBtn {
  font-size: 18px;
  line-height: 30px;
  float: right;
}

@keyframes slide {
  0% {
    opacity: 0;
    height: 0;
  }
  100% {
    opacity: 1;
    height: 100px;
  }
}

@keyframes slideBack {
  0% {
    opacity: 1;
    height: 100px;
  }
  100% {
    opacity: 0;
    height: 0;
  }
}
</style>
