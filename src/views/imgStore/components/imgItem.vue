<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'
import UploadImgForm from '@/components/fsImg/uploadImgForm.vue'
import ImgPreview from '@/components/fsImg/imgPreview.vue'
import fileApi from '@/api/file'

const props = defineProps({
  imgItem: {
    type: Object,
    default: () => ({}),
  },
  getFileList: {
    type: Function,
    default: () => {},
  },
  focusPhotoId: {
    type: [String, Number],
    default: '',
  },
})

const photos = computed(() => props.imgItem.file || [])

const showPreview = ref(false)
const previewPath = ref('')

const handlePreview = (item) => {
  previewPath.value = item.path
  showPreview.value = true
}

const closePreview = () => {
  showPreview.value = false
}

const deletingId = ref('')

// 删除照片：二次确认后调用接口，成功后刷新相册
const handleDelete = async (item) => {
  try {
    await ElMessageBox.confirm('删除后不可恢复，确定要删除这张照片吗？', '删除照片', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }

  deletingId.value = item.id
  try {
    await fileApi.deleteFile(item.id)
    ElMessage.success('已删除')
    await props.getFileList?.()
  } catch (error) {
    ElMessage.error(error?.message || '删除失败')
  } finally {
    deletingId.value = ''
  }
}

// 深链定位：照片数据就绪后自动打开目标照片
watch(
  () => [props.focusPhotoId, photos.value],
  () => {
    if (!props.focusPhotoId) return
    const target = photos.value.find((item) => String(item.id) === String(props.focusPhotoId))
    if (target) handlePreview(target)
  },
  { immediate: true },
)
</script>

<template>
  <div class="photoGrid">
    <div v-for="item in photos" :key="item.id" class="photoTile" @click="handlePreview(item)">
      <img :src="item.path" alt />
      <span v-if="item.description" class="photoCaption">{{ item.description }}</span>
      <button
        class="delBtn"
        type="button"
        title="删除照片"
        :disabled="deletingId === item.id"
        @click.stop="handleDelete(item)"
      >
        <el-icon><Delete /></el-icon>
      </button>
    </div>
    <div class="uploadTile">
      <UploadImgForm :circleMapId="imgItem.id" :getFileList="getFileList" />
    </div>
  </div>
  <ImgPreview v-if="showPreview" :imgPath="previewPath" @close="closePreview" />
</template>

<style scoped lang="scss">
.photoGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
  align-content: start;
  padding-bottom: 8px;

  > * {
    min-width: 0;
  }
}

.photoTile {
  position: relative;
  aspect-ratio: 4/3;
  overflow: hidden;
  background-color: var(--paper);
  border: 1px solid var(--line);
  border-radius: 14px;
  cursor: pointer;
  transition: 0.2s;

  &:hover {
    transform: translateY(-4px) rotate(-0.6deg);
    box-shadow: var(--shadow);
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
}

.photoCaption {
  position: absolute;
  left: 10px;
  bottom: 8px;
  max-width: calc(100% - 20px);
  font-family: var(--display);
  font-size: 11px;
  color: rgba(255, 255, 255, 0.95);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.delBtn {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  font-size: 14px;
  color: #fff;
  background-color: rgba(0, 0, 0, 0.45);
  border: none;
  border-radius: 50%;
  cursor: pointer;
  opacity: 0;
  transition: 0.18s;

  &:hover {
    background-color: #c0392b;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
}

.photoTile:hover .delBtn {
  opacity: 1;
}

.uploadTile {
  aspect-ratio: 4/3;

  :deep(.addImgBtn) {
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    font-size: 26px;
    border-radius: 14px;
  }
}

@include mobile {
  .photoGrid {
    /* 固定两列，避免上传按钮的固定尺寸把网格撑出可视宽度 */
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .uploadTile {
    min-width: 0;
  }

  .photoTile {
    border-radius: 10px;

    &:hover {
      transform: none;
      box-shadow: none;
    }
  }

  .photoCaption {
    left: 6px;
    bottom: 5px;
    max-width: calc(100% - 12px);
    font-size: 10px;
  }

  /* 移动端没有 hover，删除按钮常显 */
  .delBtn {
    width: 26px;
    height: 26px;
    opacity: 1;
  }
}
</style>
