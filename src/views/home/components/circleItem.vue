<script setup>
import { defineProps, defineEmits } from 'vue'
import stores from '@/stores'
import { DArrowRight } from '@element-plus/icons-vue'

const circleStore = stores.useCircleStore()

defineProps({
  item: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['joinCircle'])

const joinCircle = (item) => {
  emit('joinCircle', item)
}
</script>
<template>
  <div :class="['circleItem', (item.id === circleStore.checkedCircle?.id ? ' active' : '')]">
    <div class="header">
      <div class="headerName">
        {{ item.circleName }}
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
.intoBtn {
  float: right;
}
.active {
  border-color: #409eff;
  background-color: #f5f7fa;
}
</style>
