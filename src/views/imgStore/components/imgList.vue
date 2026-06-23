<script setup>
import { defineProps, computed } from 'vue'
import UploadImgForm from './uploadImgForm.vue'
const props = defineProps({
  imgItem: {
    type: Object,
    default: () => {},
  },
})

console.log(props)
const imgList = computed(() => props.imgItem.file)
const { id: circleMapId } = props.imgItem
console.log(circleMapId)
</script>
<template>
  <div class="imgList">
    <img v-for="item in imgList" :key="item.id" :src="item.url" alt />
  </div>
  <UploadImgForm :circleMapId="circleMapId" />
</template>
<style scoped lang="scss"></style>
