<script setup>
import { Plus } from '@element-plus/icons-vue'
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
  <el-dialog title="上传图片" v-model="uploadOpen" width="30%">
    <el-form :model="form" ref="formRef" label-width="120px">
      <el-form-item label="图片">
        <el-upload
          v-model:file-list="fileList"
          list-type="picture-card"
          :on-remove="handleRemove"
          :auto-upload="false"
          :before-upload="beforeUpload"
          :accept="'.jpg,.jpeg,.png'"
          :on-success="handleSuccess"
        >
          <el-icon><Plus /></el-icon>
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
  border: 1px solid #ccc;
  font-size: 16px;
  height: 100px;
  line-height: 100px;
  width: 100px;
  text-align: center;
}
</style>
