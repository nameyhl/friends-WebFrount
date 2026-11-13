<script setup>
import { Monitor } from '@element-plus/icons-vue'

defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  feature: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:modelValue', 'continue'])
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="建议在电脑端操作"
    width="86%"
    align-center
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="tipBody">
      <el-icon class="tipIcon"><Monitor /></el-icon>
      <p class="tipText">
        「{{ feature }}」的编辑区域较宽，手机上操作会比较局促。建议在电脑端完成，也可以选择继续在当前设备操作。
      </p>
    </div>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">知道了</el-button>
      <el-button type="primary" @click="emit('continue')">仍要继续</el-button>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss">
.tipBody {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 6px 0 2px;
  text-align: center;
}

.tipIcon {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 22px;
  color: var(--accent);
  background-color: var(--accent-soft);
}

.tipText {
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
}
</style>
