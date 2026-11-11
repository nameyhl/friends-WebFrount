<script setup>
import { Plus, UploadFilled, Delete } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import stores from '@/stores'
import { ref } from 'vue'
import fileApi from '@/api/file'
import { formatDate } from '@/utils/dayjs'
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
  createdAt: '',
})

const formRef = ref(null)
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

  let formdata = new FormData()
  for (const key in form.value) {
    if (key == 'createdAt') {
      if (!form.value[key]) {
        form.value[key] = formatDate(new Date())
      }
      formdata.append(key, formatDate(form.value[key]))
    } else {
      formdata.append(key, form.value[key])
    }
  }
  formdata.append('circleMapId', circleMapId)
  formdata.append('uploader', userStore.user.id)
  fileList.value.forEach((item) => {
    formdata.append('file', item.raw)
  })
  fileApi
    .uploadImg(formdata)
    .then(() => {
      ElMessage.success('上传成功')
      uploadOpen.value = false
      getFileList()
      fileList.value = []
      formRef.value.resetFields()
    })
    .catch(() => {
      ElMessage.error('上传失败')
    })
}

const fileList = ref([])
const urlCache = new Map()

const getObjectURL = (raw) => {
  if (!raw) return ''
  if (urlCache.has(raw)) return urlCache.get(raw)
  const url = URL.createObjectURL(raw)
  urlCache.set(raw, url)
  return url
}

const handleRemoveFile = (file) => {
  const idx = fileList.value.findIndex((f) => f.uid === file.uid)
  if (idx > -1) {
    const raw = fileList.value[idx].raw
    if (raw && urlCache.has(raw)) {
      URL.revokeObjectURL(urlCache.get(raw))
      urlCache.delete(raw)
    }
    fileList.value.splice(idx, 1)
  }
}

const handleRemove = (file, fileList) => {
  console.log(file, fileList)
}
const beforeUpload = (file) => {
  console.log(file)
  return true
}
const handleSuccess = (res, file) => {
  console.log(res, file)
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
          :on-remove="handleRemove"
          :auto-upload="false"
          :before-upload="beforeUpload"
          :accept="'.jpg,.jpeg,.png'"
          :on-success="handleSuccess"
          multiple
          drag
        >
          <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
          <div class="el-upload__text">将图片拖到此处，或<em>点击上传</em></div>
          <template #tip>
            <div class="el-upload__tip">支持多选，仅支持 jpg/jpeg/png 格式</div>
          </template>
          <template #file="{ file }">
            <div class="custom-img-item">
              <img
                class="custom-img-thumb"
                :src="file.url || getObjectURL(file.raw)"
                :alt="file.name"
              />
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
      <el-form-item label="拍摄时间" prop="createdAt">
        <el-date-picker
          v-model="form.createdAt"
          type="datetime"
          placeholder="Select date and time"
        />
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
