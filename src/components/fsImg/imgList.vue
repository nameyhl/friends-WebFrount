<script setup>
import { computed, ref } from 'vue'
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
      :key="item.fileId || item.id"
      class="imgItem"
      @click="handlePreview(item)"
      width="100px"
      height="100px"
      :src="item.thumbPath || item.path"
      loading="lazy"
      alt
    />
    <UploadImgForm v-if="showAddBtn" :circleMapId="circleMapId" />
  </div>
  <ImgPreview v-if="showPreview" :imgPath="proviewPath" @close="closePreview" />
</template>
<style scoped lang="scss">
.imgList {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 12px 0 4px;
}
.imgItem {
  width: 112px;
  height: 112px;
  object-fit: cover;
  border: 1px solid var(--line);
  border-radius: 12px;
  cursor: pointer;
  transition: 0.2s ease-in-out;

  &:hover {
    transform: translateY(-3px);
    box-shadow: var(--shadow);
  }
}

@include mobile {
  .imgList {
    gap: 8px;
  }

  .imgItem {
    width: calc((100% - 16px) / 3);
    height: auto;
    aspect-ratio: 1;
    border-radius: 10px;

    &:hover {
      transform: none;
      box-shadow: none;
    }
  }
}
</style>
