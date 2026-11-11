<script setup>
import stores from '@/stores'
import { DArrowRight } from '@element-plus/icons-vue'

const circleStore = stores.useCircleStore()

defineProps({
  item: {
    type: Object,
    default: () => ({}),
  },
  unread: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits(['joinCircle'])

const joinCircle = (item) => {
  emit('joinCircle', item)
}
</script>
<template>
  <div :class="['circleItem', item.id === circleStore.checkedCircle?.id ? ' active' : '']">
    <div class="header">
      <div class="headerName">
        {{ item.circleName }}
        <span v-if="unread > 0" class="unreadTag">{{ unread > 99 ? '99+' : unread }}</span>
      </div>
      <div class="headerTime">
        {{ item.circleCreatedTime.split('T')[0] }}
      </div>
    </div>
    <div class="footer">{{ item?.circleDescription || '暂无描述' }}</div>
    <div class="intoBtn">
      <el-button type="primary" size="small" link @click="joinCircle(item)"
        >进入圈子 <el-icon><DArrowRight /></el-icon
      ></el-button>
    </div>
  </div>
</template>
<style scoped lang="scss">
.circleItem {
  line-height: 30px;
  padding: 0 10px;
  width: 50%;
  border: 1px solid #ccc;
  margin: 10px 10px 10px 0;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.unreadTag {
  display: inline-block;
  margin-left: 6px;
  padding: 0 7px;
  border-radius: 999px;
  font-size: 10px;
  line-height: 16px;
  color: #fff6ec;
  background-color: #d96c3f;
  vertical-align: middle;
}
.intoBtn {
  float: right;
}
.active {
  border-color: #409eff;
  background-color: #f5f7fa;
}
</style>
