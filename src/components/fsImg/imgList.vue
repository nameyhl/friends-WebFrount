<script setup>
import { defineProps, computed, ref } from 'vue'
import UploadImgForm from './uploadImgForm.vue'
import ImgPreview from './imgPreview.vue'
const props = defineProps({
  imgItem: {
    type: Object,
    default: () => {},
  },
  showAddBtn: {
    type: Boolean,
    default: true,
  },
})

const imgList = computed(() => props.imgItem.file)
const { id: circleMapId } = props.imgItem
const { showAddBtn } = props

const showPreview = ref(false)
const proviewPath = ref('')

const handlePreview = (item) => {
  showPreview.value = true
  proviewPath.value = item.path
}

const closePreview = () => {
  showPreview.value = false
}
</script>
<template>
  <div class="imgList">
    <img
      v-for="item in imgList"
      :key="item.id"
      class="imgItem"
      @click="handlePreview(item)"
      width="100px"
      height="100px"
      :src="item.path"
      alt
    />
    <UploadImgForm v-if="showAddBtn" :circleMapId="circleMapId" />
  </div>
  <div v-if="showPreview" class="imgPreview">
    <ImgPreview :imgPath="proviewPath" @close="closePreview" />
  </div>
</template>
<style scoped lang="scss">
.imgList {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 10px 0;
}
.imgItem {
  border: 1px solid #ccc;

  &:hover {
    transform: scale(1.1);
    transition: all 0.3s ease-in-out;
    cursor: pointer;
  }
}
.imgPreview {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 999;
}
</style>
