<script setup>
import { computed, ref, onMounted, h } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElButton } from 'element-plus'
import GoBack from '@/components/goBack/index.vue'
import fsTable from '@/components/fsTable/index.vue'
import stores from '@/stores/index.js'
import userApi from '@/api/userApi.js'
import { formatDate } from '@/utils/dayjs.js'
import bindApi from '@/api/bindApi.js'
import { useBreakpoint } from '@/composables/useBreakpoint'

const { isMobile } = useBreakpoint()

const userStore = stores.useUserStore()
const circleStore = stores.useCircleStore()

const autoStyle = ['酸', '甜', '苦', '辣']

// 是否处在编辑状态
const isEdit = ref(true)
const submitLoading = ref(false)
const unbindLoading = ref(false)

// 重置表单
const resetForm = () => {
  isEdit.value = true
}

// 切换编辑状态
const toEdit = () => {
  isEdit.value = false
}

const formRef = ref(null)

const form = ref({
  username: '',
  password: '',
  nickname: '',
  email: '',
  phone: '',
  selfStyle: [],
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
  email: [{ required: true, message: '请输入邮箱', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
}

const imageUrl = ref('')

const displayName = computed(() => form.value.nickname || form.value.username || '老友')

const currentCircle = computed(() => circleStore.checkedCircle || {})
const circleCount = computed(() => circleStore.circleList?.length || 0)
const circleMembers = computed(
  () => circleStore.circleList?.find((item) => item.circleId === currentCircle.value.circleId)?.userNumber || 0,
)

const handleAvatarSuccess = (res) => {
  if (res.code === 200) {
    refreshUserInfo(res.data)
    ElMessage.success('更换头像成功')
  }
}

const beforeAvatarUpload = (file) => {
  const isJPG = file.type === 'image/jpeg' || file.type === 'image/png'
  const isLt2M = file.size / 1024 / 1024 < 2

  if (!isJPG) {
    ElMessage.error('头像只能上传 JPG 或 PNG 格式!')
  }
  if (!isLt2M) {
    ElMessage.error('头像大小不能超过 2MB!')
  }
  return isJPG && isLt2M
}

const submitForm = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    let data = {
      id: userStore.user.id,
      ...form.value,
      selfStyle: form.value?.selfStyle.join(','),
    }
    // 密码为空时，不更新密码
    if (userStore.user.password == data.password) {
      delete data.password
    }

    const res = await userApi.updateUser(data)
    if (res.code === 200) {
      ElMessage.success('更新成功')
      refreshUserInfo(res.data)
      isEdit.value = true
    }
  } catch (err) {
    ElMessage.error(err.message || '更新失败')
  } finally {
    submitLoading.value = false
  }
}

const refreshUserInfo = (data) => {
  // 修改store信息
  userStore.login({
    ...userStore.user,
    ...data,
  })
  initUserInfo()
}

const initUserInfo = () => {
  const user = userStore.user
  if (user) {
    form.value = {
      username: user.username || '',
      password: user.password || '',
      nickname: user.nickname || '',
      email: user.email || '',
      phone: user.phone || '',
      selfStyle: user.selfStyle?.split(',') || [],
    }
    if (user.avatar) {
      imageUrl.value = user.avatar
    }
  }
}

onMounted(() => {
  initUserInfo()
})

const getOutCircle = async (row) => {
  unbindLoading.value = true
  try {
    const res = await bindApi.unBindUser(row.id)
    if (res.code === 200) {
      ElMessage.success('解绑成功')
      // 重新获取圈子
      await circleStore.getCircleList(userStore.user.id)
    }
  } catch (err) {
    ElMessage.error(err.message || '解绑失败')
  } finally {
    unbindLoading.value = false
  }
}

const columns = ref([
  {
    prop: 'circleName',
    label: '名称',
  },
  {
    prop: 'circleDescription',
    label: '描述',
  },
  {
    prop: 'nickname',
    label: '创建人名称',
  },
  {
    prop: 'createdAt',
    label: '创建时间',
    render: (row) => {
      return formatDate(row.createdAt)
    },
  },
  {
    prop: 'userNumber',
    label: '用户数',
  },
  {
    prop: 'id',
    label: '操作',
    render: (row) => {
      return h(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'center',
          },
        },
        [
          h(
            ElButton,
            {
              type: 'danger',
              size: 'small',
              loading: unbindLoading.value,
              onClick: () => {
                getOutCircle(row)
              },
            },
            '退出',
          ),
        ],
      )
    },
  },
])
</script>
<template>
  <div class="userInfoView">
    <div class="headRow">
      <div>
        <div class="pageTitle">个人信息</div>
        <div class="pageSub">维护你的资料和口味偏好</div>
      </div>
      <div class="spacer"></div>
      <GoBack />
    </div>

    <div class="profileLayout">
      <aside class="profileSide">
        <el-upload
          class="avatarUploader"
          :show-file-list="false"
          :on-success="handleAvatarSuccess"
          :before-upload="beforeAvatarUpload"
          accept="image/jpeg, image/png"
          :disabled="isEdit"
          action="/api/user/uploadAvatar"
          :headers="{ Authorization: 'Bearer ' + userStore.user?.token }"
        >
          <div
            class="bigAva"
            :class="{ hasImg: !!imageUrl }"
            :style="imageUrl ? { backgroundImage: `url(${imageUrl})` } : {}"
          >
            <template v-if="!imageUrl">{{ displayName.slice(0, 1) }}</template>
          </div>
          <div v-if="!isEdit" class="avaHint">更换头像</div>
        </el-upload>
        <b class="profileName">{{ displayName }}</b>
        <div class="profileAccount">@{{ form.username || '未设置' }}</div>

        <div class="sideDivider"></div>

        <div class="sideLabel">我的圈子</div>
        <div class="circleAvatars">
          <span
            v-for="item in (circleStore.circleList || []).slice(0, 3)"
            :key="item.circleId"
            class="miniAva"
          >
            {{ (item.circleName || '圈').slice(0, 1) }}
          </span>
        </div>
        <div class="circleMeta">
          <b>{{ currentCircle.circleName || '未选择圈子' }}</b>
          <span>· {{ circleMembers }} 位成员</span>
        </div>
      </aside>

      <section class="profileForm">
        <div class="formHead">
          <b>基本资料</b>
          <el-button v-if="isEdit" size="small" type="primary" @click="toEdit">编辑资料</el-button>
        </div>
        <el-form
          :model="form"
          :rules="rules"
          ref="formRef"
          label-position="top"
          class="userForm"
        >
          <div class="formGrid">
            <el-form-item label="用户名" prop="username">
              <el-input :disabled="isEdit" v-model="form.username" placeholder="请输入用户名" />
            </el-form-item>
            <el-form-item label="昵称" prop="nickname">
              <el-input :disabled="isEdit" v-model="form.nickname" placeholder="请输入昵称" />
            </el-form-item>
            <el-form-item label="邮箱" prop="email">
              <el-input :disabled="isEdit" v-model="form.email" placeholder="请输入邮箱" />
            </el-form-item>
            <el-form-item label="手机号" prop="phone">
              <el-input :disabled="isEdit" v-model="form.phone" placeholder="请输入手机号" />
            </el-form-item>
          </div>
          <el-form-item label="口味爱好" prop="selfStyle">
            <el-select
              :disabled="isEdit"
              v-model="form.selfStyle"
              multiple
              filterable
              allow-create
              default-first-option
              :reserve-keyword="false"
              placeholder="请选择或输入口味爱好"
            >
              <el-option v-for="item in autoStyle" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              :disabled="isEdit"
              type="password"
              show-password
              v-model="form.password"
              placeholder="请输入密码"
            />
          </el-form-item>

          <div class="footerBtn">
            <template v-if="!isEdit">
              <el-button @click="resetForm">取消</el-button>
              <el-button type="primary" :loading="submitLoading" @click="submitForm">
                保存修改
              </el-button>
            </template>
          </div>
        </el-form>
      </section>
    </div>

    <div class="circleSection">
      <div class="sectionHead">
        <b>我的圈子</b>
        <span class="muted">共 {{ circleCount }} 个</span>
      </div>
      <div class="tableWrap">
        <fsTable v-if="!isMobile" :data="circleStore.circleList" :columns="columns" />
        <div v-else-if="circleStore.circleList?.length" class="circleCards">
          <div v-for="item in circleStore.circleList" :key="item.id" class="circleCard">
            <div class="ccHead">
              <b>{{ item.circleName }}</b>
              <el-button
                type="danger"
                size="small"
                :loading="unbindLoading"
                @click="getOutCircle(item)"
              >
                退出
              </el-button>
            </div>
            <p v-if="item.circleDescription" class="ccDesc">{{ item.circleDescription }}</p>
            <div class="ccMeta">
              <span>创建人 {{ item.nickname || '—' }}</span>
              <span>{{ formatDate(item.createdAt) }}</span>
              <span>{{ item.userNumber || 0 }} 人</span>
            </div>
          </div>
        </div>
        <el-empty v-else description="还没有加入圈子" :image-size="80" />
      </div>
    </div>
  </div>
</template>
<style scoped lang="scss">
.userInfoView {
  height: 100%;
  overflow-y: auto;
  padding-right: 4px;
  max-width: 1080px;
}

.headRow {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 20px;
}

.pageTitle {
  font-family: var(--display);
  font-size: 24px;
  font-weight: 900;
  letter-spacing: 1px;
  color: var(--ink);
}

.pageSub {
  margin-top: 4px;
  font-size: 13px;
  color: var(--ink-3);
}

.spacer {
  flex: 1;
}

.profileLayout {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.profileSide {
  width: 260px;
  flex-shrink: 0;
  padding: 28px 22px;
  text-align: center;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.avatarUploader {
  display: inline-block;
}

.bigAva {
  width: 84px;
  height: 84px;
  margin: 0 auto;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-family: var(--display);
  font-size: 32px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, var(--accent), var(--gold));
  background-size: cover;
  background-position: center;
  transition: 0.2s;

  &.hasImg {
    color: transparent;
  }
}

.avaHint {
  margin-top: 8px;
  font-size: 12px;
  color: var(--accent);
  cursor: pointer;
}

.profileName {
  display: block;
  margin-top: 14px;
  font-family: var(--display);
  font-size: 17px;
  color: var(--ink);
}

.profileAccount {
  margin-top: 4px;
  font-size: 12px;
  color: var(--ink-3);
}

.sideDivider {
  margin: 18px 0 14px;
  border-top: 1px dashed var(--line);
}

.sideLabel {
  font-size: 12px;
  color: var(--ink-3);
}

.circleAvatars {
  display: flex;
  justify-content: center;
  margin: 10px 0;
}

.miniAva {
  width: 30px;
  height: 30px;
  margin-left: -8px;
  border-radius: 50%;
  border: 2px solid #fff;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, var(--sage), #a8c2a8);

  &:first-child {
    margin-left: 0;
  }
}

.circleMeta {
  font-size: 12px;
  color: var(--ink-3);

  b {
    font-size: 13px;
    color: var(--ink);
  }
}

.profileForm {
  flex: 1;
  min-width: 0;
  padding: 24px 28px 20px;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.formHead {
  display: flex;
  align-items: center;
  margin-bottom: 18px;

  b {
    font-family: var(--display);
    font-size: 16px;
    font-weight: 700;
    color: var(--ink);
  }

  .el-button {
    margin-left: auto;
  }
}

.formGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 20px;
}

.footerBtn {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.circleSection {
  margin-top: 20px;
  padding: 20px 22px;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.sectionHead {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 14px;

  b {
    font-family: var(--display);
    font-size: 16px;
    font-weight: 700;
    color: var(--ink);
  }
}

.muted {
  font-size: 12px;
  color: var(--ink-3);
}

.tableWrap {
  height: 280px;
}

.circleCards {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.circleCard {
  padding: 12px 14px;
  background-color: #fff;
  border: 1px solid var(--line);
  border-radius: 12px;
}

.ccHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  b {
    font-size: 14px;
    color: var(--ink);
  }
}

.ccDesc {
  display: -webkit-box;
  margin: 6px 0 0;
  overflow: hidden;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ink-2);
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.ccMeta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: 8px;
  font-size: 11px;
  color: var(--ink-3);
}

@include mobile {
  .headRow {
    align-items: center;
    margin-bottom: 14px;
  }

  .pageTitle {
    font-size: 20px;
  }

  .profileLayout {
    flex-direction: column;
    gap: 12px;
  }

  .profileSide {
    width: 100%;
    padding: 22px 18px;
  }

  .bigAva {
    width: 72px;
    height: 72px;
    font-size: 28px;
  }

  .profileForm {
    width: 100%;
    padding: 18px 16px;
  }

  .formGrid {
    grid-template-columns: 1fr;
  }

  .formHead {
    margin-bottom: 12px;
  }

  .circleSection {
    padding: 16px;
  }

  .tableWrap {
    height: auto;
  }

  .footerBtn {
    gap: 8px;

    .el-button {
      flex: 1;
      margin-left: 0;
    }
  }
}
</style>
