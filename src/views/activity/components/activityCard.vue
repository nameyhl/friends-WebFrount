<script setup>
import dayjs from 'dayjs'
const props = defineProps({
  activity: {
    type: Object,
    default: () => {},
  },
})

const emit = defineEmits(['toDetail'])
const toDetail = (activity) => {
  emit('toDetail', activity)
}
</script>
<template>
  <div class="activityCard">
    <div class="activityCardHeader">
      <div class="activityCardHeaderTitle">
        活动名字:
        {{ props.activity.name }}
      </div>
      <div class="activityCardHeaderTime">
        活动时间:
        {{ dayjs(props.activity.startTime).format('YYYY-MM-DD HH:mm') }} -
        {{ dayjs(props.activity.endTime).format('YYYY-MM-DD HH:mm') }}
      </div>
    </div>
    <div class="activityCardImg">
      <img :src="props.activity.cover" alt="" />
    </div>
    <div class="activityCardDetail">
      活动详情:
      {{ props.activity.detail }}
    </div>
    <div class="activityCardLocation">
      活动地点:
      {{ props.activity.location }}
    </div>
    <div class="activityCardFooter">
      <el-button type="primary" @click="toDetail(props.activity)">获取更多信息</el-button>
    </div>
  </div>
</template>
<style scoped>
.activityCard {
  box-sizing: border-box;
  padding: 10px;
  border: 1px solid #ccc;
}
.activityCardImg {
  height: 100px;
}
img {
  width: 100%;
  height: 100%;
}
/* 活动详情 */
.activityCardDetail {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 20px;
  height: 60px;
}
.activityCardLocation {
  margin-top: 10px;
  line-height: 20px;
  height: 20px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
  overflow: hidden;
  text-overflow: ellipsis;
}
.activityCardFooter {
  text-align: right;
  margin-top: 10px;
}
</style>
