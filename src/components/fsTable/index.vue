<script setup>
import { computed, ref, toRefs } from 'vue'

const props = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
  columns: {
    type: Array,
    default: () => [],
  },
  pagination: {
    type: Object,
    default: () => null,
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

const { data, columns, pagination, loading } = toRefs(props)

const tableHeight = computed(() => {
  if (pagination.value) {
    return `calc(100% - 50px)`
  }
  return '100%'
})

let page = ref(Number(pagination.value?.page))
let size = ref(Number(pagination.value?.size))

// 过滤掉序号列，其他列正常处理
const otherColumns = computed(() => {
  return columns.value.map((item) => ({
    ...item,
    align: item.align || 'center',
  }))
})
</script>
<template>
  <el-table v-loading="loading" :height="tableHeight" class="fs-table" :data="data">
    <!-- 序号列单独处理，不进入循环 -->
    <el-table-column type="index" label="序号" align="center" width="80" />
    <!-- 其他列循环 -->
    <el-table-column
      v-for="item in otherColumns"
      :key="item.prop"
      :prop="item.prop"
      :label="item.label"
      :align="item.align"
      :width="item.width"
    >
      <template #default="scope">
        <component
          v-if="item.render && typeof item.render(scope.row) !== 'string'"
          :is="item.render(scope.row)"
        />
        <span v-else-if="item.render">
          {{ item.render(scope.row) }}
        </span>
        <span v-else>
          {{ scope.row[item.prop] }}
        </span>
      </template>
    </el-table-column>
    <template #empty>
      <div class="custom-empty">
        <el-empty description="暂无数据" :image-size="120" />
      </div>
    </template>
  </el-table>
  <el-pagination
    v-if="pagination"
    size="small"
    background
    layout="total, sizes, prev, pager, next"
    :page-sizes="[10, 20, 30, 50]"
    v-model:page-size="size"
    v-model:current-page="page"
    :total="pagination.total"
    class="mt-4"
    @size-change="pagination.currentSizeChange"
    @current-change="pagination.currentPageChange"
  />
</template>

<style scoped lang="scss">
.fs-table {
  height: calc(100%);
  overflow: auto;
}
.custom-empty {
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}
.el-pagination {
  margin-top: 10px;
}
:deep(.el-scrollbar__view) {
  height: 100%;
}
</style>
