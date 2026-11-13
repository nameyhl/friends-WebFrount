<script setup>
import { reactive, ref, computed, onBeforeUnmount, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Delete } from '@element-plus/icons-vue'
import { circleApi } from '@/api/index.js'
import circleMapApi from '@/api/circleMap'
import ActivityMap from './ActivityMap.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'

const { isMobile } = useBreakpoint()

const activityMapRef = ref(null)

// 获取圈子绑定的所以用户（圈子ID从请求头 x-circle-id 获取）
const userList = ref([])
const getUserList = async () => {
  await circleApi.getCircleUserList().then((res) => {
    userList.value = res.data
  })
}

getUserList()

const props = defineProps({
  dialogVisible: {
    type: Boolean,
    default: false,
  },
  currentLocation: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['close', 'submit'])

const dialogVisibleRef = computed({
  get: () => props.dialogVisible,
  set: (val) => {
    if (!val) {
      emit('close')
    }
  },
})

watch(dialogVisibleRef, (visible) => {
  if (visible) {
    nextTick(() => {
      activityMapRef.value?.ensureMapReady?.()
    })
  } else {
    resetForm()
  }
})

const getDefaultActivityTime = () => {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const y = tomorrow.getFullYear()
  const m = String(tomorrow.getMonth() + 1).padStart(2, '0')
  const d = String(tomorrow.getDate()).padStart(2, '0')
  return [`${y}-${m}-${d} 09:00:00`, `${y}-${m}-${d} 18:00:00`]
}

const form = reactive({
  name: '',
  invitees: '',
  activityTime: getDefaultActivityTime(),
  location: '',
  locationLngLat: '',
  type: '',
})

const coverFile = ref(null)
const coverUrl = ref('')

const handleCoverChange = (file) => {
  coverFile.value = file.raw
  coverUrl.value = URL.createObjectURL(file.raw)
}

const handleCoverRemove = () => {
  if (coverUrl.value) {
    URL.revokeObjectURL(coverUrl.value)
  }
  coverFile.value = null
  coverUrl.value = ''
}

const beforeCoverUpload = () => false

const formRef = ref(null)

const locationOptions = ref([])
const locationLoading = ref(false)
let debounceTimer = null

const resetForm = () => {
  form.name = ''
  form.invitees = ''
  form.activityTime = getDefaultActivityTime()
  form.location = ''
  form.locationLngLat = ''
  form.type = ''
  locationOptions.value = []
  handleCoverRemove()
  formRef.value?.resetFields()
  nextTick(() => {
    activityMapRef.value?.resetToCurrent?.()
  })
}

const searchLocation = (query) => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }

  if (!query) {
    locationOptions.value = []
    return
  }

  debounceTimer = setTimeout(async () => {
    if (!props.currentLocation) {
      ElMessage.warning('正在获取定位，请稍后再试')
      return
    }
    locationLoading.value = true
    try {
      const res = await circleMapApi.searchPlaceAround({
        location: props.currentLocation,
        radius: 30000,
        offset: 20,
        page: 1,
        keywords: query,
      })

      locationOptions.value = (res.data?.pois || []).map((item) => ({
        value: item.name,
        label: item.name,
        location: item.location,
      }))
    } catch (error) {
      console.error('搜索地点失败:', error)
      locationOptions.value = []
    } finally {
      locationLoading.value = false
    }
  }, 500)
}

const handleLocationChange = (val) => {
  const selected = locationOptions.value.find((item) => item.value === val)
  form.locationLngLat = selected ? selected.location : ''
}

const handleMapSelect = ({ name, location }) => {
  form.location = name
  form.locationLngLat = location
  formRef.value?.validateField('location')
}

onBeforeUnmount(() => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }
})

const rules = reactive({
  name: [{ required: true, message: '请输入活动名称', trigger: 'blur' }],
  invitees: [{ required: true, message: '请输入邀请人员', trigger: 'blur' }],
  activityTime: [
    {
      required: true,
      validator: (rule, value, callback) => {
        if (!value) {
          callback(new Error('请选择活动开始时间'))
        } else {
          if (new Date(value[0]) < new Date()) {
            callback(new Error('活动开始时间不能早于当前时间'))
          }
          callback()
        }
      },
      trigger: 'change',
    },
  ],
  location: [{ required: true, message: '请输入活动地点', trigger: 'blur' }],
  type: [{ required: true, message: '请选择活动类型', trigger: 'change' }],
})

const handleCloseForm = () => {
  emit('close')
}

const handleSubmitForm = () => {
  formRef.value.validate((valid) => {
    if (valid) {
      const formData = JSON.parse(JSON.stringify(form))
      formData.cover = coverFile.value
      emit('submit', formData)
    } else {
      console.log('校验失败')
    }
  })
}
</script>
<template>
  <el-dialog
    title="发布活动"
    v-model="dialogVisibleRef"
    width="950px"
    :fullscreen="isMobile"
    class="activity-add-dialog"
  >
    <el-form :model="form" ref="formRef" :rules="rules" label-width="80px" class="activity-form">
      <!-- 第一行：活动名称 + 邀请人员 -->
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="活动名称" prop="name">
            <el-input v-model="form.name" placeholder="请输入活动名称"></el-input>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="活动时间" prop="activityTime">
            <el-date-picker
              v-model="form.activityTime"
              type="datetimerange"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择活动时间"
              style="width: 100%"
            ></el-date-picker>
          </el-form-item>
        </el-col>
      </el-row>

      <!-- 第二行起：左侧剩余表单项，右侧地图 -->
      <div class="form-map-row">
        <div class="remaining-form">
          <el-form-item label="邀请人员" prop="invitees">
            <el-select
              v-model="form.invitees"
              multiple
              filterable
              clearable
              placeholder="请选择邀请人员"
              style="width: 100%"
            >
              <el-option
                v-for="item in userList"
                :key="item.id"
                :label="item.nickname || item.username"
                :value="item.userId"
              ></el-option>
            </el-select>
          </el-form-item>
          <el-form-item label="活动地点" prop="location">
            <el-select
              v-model="form.location"
              filterable
              remote
              :remote-method="searchLocation"
              :remote-show-suffix="false"
              :loading="locationLoading"
              placeholder="请输入活动地点搜索"
              clearable
              @change="handleLocationChange"
              style="width: 100%"
            >
              <el-option
                v-for="item in locationOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              ></el-option>
            </el-select>
          </el-form-item>

          <el-form-item label="活动类型" prop="type">
            <el-select v-model="form.type" placeholder="请选择活动类型" style="width: 100%">
              <el-option label="运动" value="运动"></el-option>
              <el-option label="游戏" value="游戏"></el-option>
              <el-option label="其他" value="其他"></el-option>
            </el-select>
          </el-form-item>

          <el-form-item label="详情" prop="detail" class="detail-item">
            <el-input
              v-model="form.detail"
              rows="4"
              placeholder="请输入活动详情"
              type="textarea"
              resize="none"
            ></el-input>
          </el-form-item>

          <el-form-item label="活动封面">
            <div class="cover-upload">
              <el-upload
                :show-file-list="false"
                :auto-upload="false"
                :before-upload="beforeCoverUpload"
                :on-change="handleCoverChange"
                accept=".jpg,.jpeg,.png"
              >
                <div v-if="coverUrl" class="cover-preview">
                  <img :src="coverUrl" alt="封面" />
                  <span class="cover-actions">
                    <el-icon @click.stop="handleCoverRemove"><Delete /></el-icon>
                  </span>
                </div>
                <div v-else class="cover-placeholder">
                  <el-icon><Plus /></el-icon>
                </div>
              </el-upload>
            </div>
          </el-form-item>
        </div>
        <div class="map-area">
          <ActivityMap
            ref="activityMapRef"
            :lng-lat="form.locationLngLat"
            :location-name="form.location"
            :current-lng-lat="props.currentLocation"
            @select="handleMapSelect"
          />
        </div>
      </div>
    </el-form>
    <template #footer>
      <el-button type="primary" @click="handleCloseForm">取消</el-button>
      <el-button type="primary" @click="handleSubmitForm">确定</el-button>
    </template>
  </el-dialog>
</template>
<style scoped lang="scss">
.activity-form :deep(.el-form-item) {
  margin-bottom: 18px;
}
.form-map-row {
  display: flex;
  gap: 16px;
  align-items: stretch;
}
.remaining-form {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.map-area {
  flex: 1;
  min-width: 0;
}
.remaining-form :deep(.detail-item) {
  flex: 1;
  align-items: flex-start;
}
.remaining-form :deep(.detail-item .el-form-item__content) {
  flex: 1;
  align-self: stretch;
  display: flex;
  flex-direction: column;
}
.remaining-form :deep(.detail-item .el-textarea) {
  flex: 1;
}
.remaining-form :deep(.detail-item .el-textarea__inner) {
  height: 100% !important;
  resize: none;
}
.cover-upload {
  width: 120px;
  height: 120px;
}
.cover-placeholder {
  width: 120px;
  height: 120px;
  border: 1px dashed #ccc;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #999;
  cursor: pointer;
  transition: border-color 0.2s;
  &:hover {
    border-color: #409eff;
    color: #409eff;
  }
}
.cover-preview {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .cover-actions {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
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
  &:hover .cover-actions {
    opacity: 1;
  }
}

@include mobile {
  .activity-form {
    :deep(.el-form-item) {
      margin-bottom: 14px;
    }

    :deep(.el-col-12) {
      max-width: 100%;
      flex: 0 0 100%;
    }

    :deep(.el-form-item__label) {
      width: 74px !important;
      font-size: 13px;
    }
  }

  .form-map-row {
    flex-direction: column;
    gap: 12px;
  }

  .remaining-form,
  .map-area {
    flex: none;
    width: 100%;
  }

  .map-area {
    height: 240px;
  }
}
</style>
