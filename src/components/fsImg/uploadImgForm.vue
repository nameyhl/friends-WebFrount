<script setup>
import { Plus, UploadFilled, Delete } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import stores from '@/stores'
import { ref, watch } from 'vue'
import fileApi from '@/api/file'
import { formatDate } from '@/utils/dayjs'
import { getPhotoShotTime } from '@/utils/photoTime'
import { compressImage } from '@/utils/imageCompress'
const userStore = stores.useUserStore()
const uploadOpen = ref(false)

const props = defineProps({
  circleMapId: {
    type: String,
    default: '',
  },
  getFileList: {
    type: Function,
    default: () => {},
  },
})

const { circleMapId, getFileList } = props
const form = ref({
  description: '',
})

const formRef = ref(null)
const fileList = ref([])
const shotTimes = ref({})
const urlCache = new Map()

// 选中文件后自动读取每张图片的拍摄时间（EXIF 优先，其次文件修改时间）
watch(
  fileList,
  (list) => {
    list.forEach((item) => {
      if (!item.raw || shotTimes.value[item.uid]) return
      getPhotoShotTime(item.raw).then((time) => {
        shotTimes.value[item.uid] = time
      })
    })
  },
  { deep: true, immediate: true },
)

const shotTimeText = (file) => {
  const time = shotTimes.value[file.uid]
  return time ? formatDate(time, 'MM-DD HH:mm') : '读取中…'
}

const submitForm = async () => {
  if (fileList.value.length === 0) {
    ElMessage.error('请上传图片')
    return
  }
  let valid = await formRef.value.validate()
  if (!valid) {
    ElMessage.error('请填写完整信息')
    return
  }

  const formdata = new FormData()
  formdata.append('description', form.value.description || '')
  formdata.append('circleMapId', circleMapId)
  formdata.append('uploader', userStore.user.id)

  // 每张图片单独记录拍摄时间，顺序与 file 字段保持一致
  const fileTimes = []
  for (const item of fileList.value) {
    const time = shotTimes.value[item.uid] || (await getPhotoShotTime(item.raw))
    fileTimes.push(formatDate(time))
    // 上传前压缩：图片要存进数据库，原图体积过大既慢也可能超限
    formdata.append('file', await compressImage(item.raw))
  }
  formdata.append('fileTimes', JSON.stringify(fileTimes))

  fileApi
    .uploadImg(formdata)
    .then(() => {
      ElMessage.success('上传成功')
      uploadOpen.value = false
      getFileList()
      resetFiles()
      formRef.value.resetFields()
    })
    .catch(() => {
      ElMessage.error('上传失败')
    })
}

const getObjectURL = (raw) => {
  if (!raw) return ''
  if (urlCache.has(raw)) return urlCache.get(raw)
  const url = URL.createObjectURL(raw)
  urlCache.set(raw, url)
  return url
}

const releasePreview = (raw) => {
  if (raw && urlCache.has(raw)) {
    URL.revokeObjectURL(urlCache.get(raw))
    urlCache.delete(raw)
  }
}

const resetFiles = () => {
  fileList.value.forEach((item) => releasePreview(item.raw))
  fileList.value = []
  shotTimes.value = {}
}

const handleRemoveFile = (file) => {
  const idx = fileList.value.findIndex((f) => f.uid === file.uid)
  if (idx > -1) {
    releasePreview(fileList.value[idx].raw)
    delete shotTimes.value[file.uid]
    fileList.value.splice(idx, 1)
  }
}
</script>
<template>
  <div class="addImgBtn" @click="uploadOpen = true">
    <el-icon>
      <Plus />
    </el-icon>
  </div>
  <el-dialog title="上传图片" v-model="uploadOpen" width="40%">
    <el-form :model="form" ref="formRef" label-width="120px">
      <el-form-item label="图片">
        <el-upload
          v-model:file-list="fileList"
          list-type="picture"
          :auto-upload="false"
          :accept="'.jpg,.jpeg,.png'"
          multiple
          drag
        >
          <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
          <div class="el-upload__text">将图片拖到此处，或<em>点击上传</em></div>
          <template #tip>
            <div class="el-upload__tip">
              支持多选，仅支持 jpg/jpeg/png 格式；拍摄时间自动读取图片信息
            </div>
          </template>
          <template #file="{ file }">
            <div class="custom-img-item">
              <img
                class="custom-img-thumb"
                :src="file.url || getObjectURL(file.raw)"
                :alt="file.name"
              />
              <span class="custom-img-time">{{ shotTimeText(file) }}</span>
              <span class="custom-img-actions">
                <el-icon @click.stop="handleRemoveFile(file)"><Delete /></el-icon>
              </span>
            </div>
          </template>
        </el-upload>
      </el-form-item>
      <el-form-item label="图片描述" prop="description">
        <el-input v-model="form.description" placeholder="请输入图片描述"></el-input>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" @click="submitForm">上传</el-button>
      <el-button @click="uploadOpen = false">取消</el-button>
    </template>
  </el-dialog>
</template>
<style scoped lang="scss">
.addImgBtn {
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 112px;
  width: 112px;
  font-size: 22px;
  color: var(--ink-3);
  background-color: transparent;
  border: 2px dashed var(--line);
  border-radius: 12px;
  transition: 0.2s ease-in-out;

  &:hover {
    color: var(--accent);
    border-color: var(--accent);
    background-color: var(--accent-soft);
  }
}

:deep(.el-upload-list) {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 10px 0;
}

:deep(.el-upload-list__item) {
  width: 100px;
  height: 100px;
  margin: 0;
  border-radius: 4px;
  overflow: hidden;
  transition: all 0.3s ease-in-out;

  &:hover {
    transform: scale(1.1);
    cursor: pointer;
  }
}

.custom-img-item {
  position: relative;
  width: 100%;
  height: 100%;
}

.custom-img-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.custom-img-time {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 10px 4px 3px;
  font-size: 10px;
  line-height: 1.2;
  color: #fff;
  text-align: center;
  background: linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.55));
  pointer-events: none;
}

.custom-img-actions {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  background: rgba(0, 0, 0, 0.4);
  opacity: 0;
  transition: opacity 0.2s;
  color: #fff;
  font-size: 20px;

  .el-icon {
    cursor: pointer;

    &:hover {
      color: #409eff;
    }
  }
}

.custom-img-item:hover .custom-img-actions {
  opacity: 1;
}
</style>
