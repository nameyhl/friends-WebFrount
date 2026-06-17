<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import fileApi from '@/api/file'

// 上传文件列表
const fileList = ref([])
// 上传按钮加载状态
const uploadLoading = ref(false)

// 手动上传方法
const handleUpload = () => {
  const files = fileList.value.filter(file => file.status === 'ready')
  
  if (files.length === 0) {
    ElMessage.warning('请先选择要上传的文件')
    return
  }

  uploadLoading.value = true

  // 逐个上传文件
  const uploadPromises = files.map(file => {
    const formData = new FormData()
       formData.append('file', file.raw)
    
    return fileApi.uploadImg(formData).then(res => {
      file.status = 'success'
      file.response = res
      ElMessage.success(`文件 ${file.name} 上传成功`)
      return res
    }).catch(err => {
      file.status = 'fail'
      ElMessage.error(`文件 ${file.name} 上传失败: ${err.message || '未知错误'}`)
      throw err
    })
  })

  Promise.all(uploadPromises).finally(() => {
    uploadLoading.value = false
  })
}

// 文件状态改变时的处理
const handleChange = (uploadFile, uploadFileList) => {
  fileList.value = uploadFileList
}

// 移除文件
const handleRemove = (uploadFile, file) => {
  console.log('移除文件:', file.name)
} 

// 上传前的钩子
const handleBeforeUpload = (uploadFile) => {
  // 可以在这里添加文件类型、大小等校验
  const isImage = uploadFile.type.startsWith('image/')
  if (!isImage) {
    ElMessage.error('只能上传图片文件')
    return false
  }
  const isLt2M = uploadFile.size / 1024 / 1024 < 2
  if (!isLt2M) {
    ElMessage.error('图片大小不能超过 2MB')
    return false
  }
  return true
}

const uploadOpen = ref(false)
const openUpload = () => {
  uploadOpen.value = true
}
</script>
<template>
  <div class="imgStoreBody">
    <el-upload
      class="upload-demo"
      drag
      action=""
      :auto-upload="false"
      :file-list="fileList"
      :before-upload="handleBeforeUpload"
      @change="handleChange"
      @remove="handleRemove"
    >
      <el-icon class="el-icon--upload"><upload-filled /></el-icon>
      <div class="el-upload__text">
        将文件拖到此处，或<em>点击上传</em>
      </div>
      <template #tip>
        <div class="el-upload__tip">
          只能上传图片文件，且不超过 2MB
        </div>
      </template>
    </el-upload>
    <div class="upload-btn-container">
      <el-button
        type="primary"
        :loading="uploadLoading"
        @click="handleUpload"
      >
        开始上传
      </el-button>
    </div>
    <el-button type="primary" size="small" link @click="openUpload">上传图片</el-button>
    <el-dialog
      title="上传图片"
      v-model="uploadOpen"
      width="30%"
    >
    <el-form :model="uploadForm" :rules="uploadRules" ref="formRef" label-width="120px">
    </el-form>
      <template #footer>
        <el-button type="primary" @click="handleUpload">确定</el-button>
        <el-button @click="uploadOpen = false">取消</el-button>
      </template>
    </el-dialog>
  </div>
</template>
<style scoped lang="scss">
.imgStoreBody {
  box-sizing: border-box;
  border: 1px solid #ccc;
  border-radius: 5px;
  background-color: #fff;
  padding: 20px;
  width: 100%;
  height: 100%;
}

.upload-demo {
  width: 100%;
}

.upload-btn-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
