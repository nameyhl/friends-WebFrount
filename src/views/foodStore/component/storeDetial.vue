<script setup>
import { computed, ref } from 'vue'
import { ArrowLeft } from '@element-plus/icons-vue'
import stores from '@/stores/index.js'
const storeStore = stores.useStoreStore()
import bindApi from '@/api/bindApi'
import storeApi from '@/api/store.js'
const circleStore = stores.useCircleStore()
const useStore = stores.useUserStore()
import { ElMessage } from 'element-plus'
import SmartTooltip from '@/components/SmartTooltip.vue'

const storeDetail = computed(() => storeStore.checkStore)
const isLightStore = computed(() => storeStore.isLightStore)

const userList = ref([])
// 获取绑定用户列表（圈子ID从请求头 x-circle-id 获取）
const getBindUserList = () => {
  bindApi
    .getCircleUserList()
    .then((res) => {
      userList.value = res.data
    })
}
const goBack = () => {
  storeStore.goBack()
}

const ratingList = ref([])
// 获取用户推荐指数
const getUserRating = async () => {
  storeApi.getRecommendIndex(storeDetail.value.id).then((res) => {
    ratingList.value = res.data
  })
}

if (isLightStore) {
  getUserRating()
}

const collectDialog = ref(false)

const openDialog = () => {
  collectDialog.value = true
  getBindUserList()
}
const collectForm = ref({
  recommendIndex: '',
  partner: '',
})

const collectRules = ref({
  recommendIndex: [{ required: true, message: '请选择推荐指数', trigger: 'blur' }],
  partner: [{ required: true, message: '请选择同行伙伴', trigger: 'blur' }],
})

const closeDialog = () => {
  collectForm.value = {
    recommendIndex: '',
    partner: '',
  }
  collectDialog.value = false
}

const collectFormRef = ref(null)

const submitForm = () => {
  collectFormRef.value.validate(async (valid) => {
    if (valid) {
      // 添加到收藏
      const data = {
        ...storeDetail.value,
        ...collectForm.value,
        creatorId: useStore.user.id,
        circleMapId: storeStore.currentCircleMap.id,
        partner: collectForm.value.partner.join(','),
      }
      storeApi.addCollect(data).then(() => {
        ElMessage.success('添加成功')
        closeDialog()
      })
    }
  })
}

const ratignCount = ref(0)

const ratingDialog = ref(false)

const openRatingDialog = () => {
  ratingDialog.value = true
}

const closeRadingDialg = () => {
  ratingDialog.value = false
  ratignCount.value = 0
}

const submitRating = () => {
  let data = {
    userId: useStore.user.id,
    rating: ratignCount.value,
    storeId: storeDetail.value.id,
  }
  storeApi.addRating(data).then((res) => {
    ElMessage.success('添加成功')
    let list = ratingList.value
    list.forEach((item) => {
      if (item.userId == useStore.user.id) {
        item.rating = ratignCount.value
      }
    })
    ratingList.value = list

    // 更新storeList
    storeStore.refreshStoreList()
    // 更新store
    storeStore.setCheckStore(res.data, true)
    closeRadingDialg()
  })
}

// 店铺照片
const storePhotos = computed(() => {
  try {
    return JSON.parse(storeDetail.value?.photos || '[]')
  } catch (err) {
    return []
  }
})
</script>
<template>
  <div class="store-detail flex-column">
    <div class="detailHeader">
      <button class="backBtn" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>返回店铺列表
      </button>
      <div class="detailTitle">{{ storeDetail?.name || '未设置' }}</div>
      <div class="headerActions">
        <el-button v-if="!isLightStore" type="primary" @click="openDialog">添加收藏</el-button>
        <el-button v-else type="primary" @click="openRatingDialog">店铺打分</el-button>
      </div>
    </div>

    <div class="detailContent flex-1">
      <div class="infoCard">
        <div class="infoGrid">
          <div class="infoItem">
            <span class="label">营业时间</span>
            <SmartTooltip :content="storeDetail?.opentime || '未设置'">
              <span class="value">{{ storeDetail?.opentime || '未设置' }}</span>
            </SmartTooltip>
          </div>
          <div class="infoItem">
            <span class="label">评分</span>
            <el-rate
              v-model="storeDetail.rating"
              disabled
              show-score
              text-color="#e0a83e"
              score-template="{value}"
            />
          </div>
          <div class="infoItem">
            <span class="label">地址</span>
            <SmartTooltip :content="storeDetail?.address || '未设置'">
              <span class="value">{{ storeDetail?.address || '未设置' }}</span>
            </SmartTooltip>
          </div>
          <div class="infoItem">
            <span class="label">推荐指数</span>
            <span class="value">{{ storeDetail?.recommendIndex || '暂未推荐' }}</span>
          </div>
          <div class="infoItem wide">
            <span class="label">标签</span>
            <div v-if="storeDetail?.tags" class="tagRow">
              <span v-for="item in storeDetail.tags.split(',')" :key="item" class="tag">
                {{ item }}
              </span>
            </div>
            <span v-else class="value">暂无标签</span>
          </div>
          <div v-if="isLightStore" class="infoItem wide">
            <span class="label">评价</span>
            <SmartTooltip :content="storeDetail?.comment || '未设置'">
              <span class="value">{{ storeDetail?.comment || '未设置' }}</span>
            </SmartTooltip>
          </div>
        </div>
      </div>

      <div v-if="isLightStore" class="section">
        <div class="sectionTitle">朋友们的评分</div>
        <div v-if="ratingList.length" class="ratingList">
          <div v-for="item in ratingList" :key="item.id" class="ratingItem">
            <div class="username">{{ item?.nickname || item.username }}</div>
            <el-rate
              v-if="item.rating"
              v-model="item.rating"
              disabled
              show-score
              text-color="#e0a83e"
              score-template="{value}"
            />
            <span v-else class="muted">未评分</span>
          </div>
        </div>
        <div v-else class="muted">还没有人评分</div>
      </div>

      <div class="section">
        <div class="sectionTitle">店铺照片</div>
        <div v-if="storePhotos.length" class="photoGrid">
          <img v-for="item in storePhotos" :key="item.url" :src="item.url" alt="" />
        </div>
        <div v-else class="muted">暂无照片</div>
      </div>
    </div>
  </div>

  <el-dialog v-model="collectDialog" @close="closeDialog" title="添加收藏">
    <el-form :model="collectForm" :rules="collectRules" ref="collectFormRef" label-width="120px">
      <el-form-item label="推荐指数" prop="recommendIndex">
        <el-rate
          v-model="collectForm.recommendIndex"
          text-color="#e0a83e"
          score-template="{value}"
        />
      </el-form-item>
      <el-form-item label="同行伙伴" prop="partner">
        <el-select v-model="collectForm.partner" multiple placeholder="请选择">
          <el-option
            v-for="user in userList"
            :key="user.userId"
            :label="user.nickname"
            :value="user.userId"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="评价" prop="comment">
        <el-input type="textarea" v-model="collectForm.comment" placeholder="请输入评价" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="closeDialog">取消</el-button>
      <el-button type="primary" @click="submitForm">确定</el-button>
    </template>
  </el-dialog>
  <el-dialog width="300px" v-model="ratingDialog" @close="closeRadingDialg" title="打分">
    <el-rate v-model="ratignCount" text-color="#e0a83e" score-template="{value}" />
    <template #footer>
      <el-button @click="closeRadingDialg">取消</el-button>
      <el-button type="primary" @click="submitRating">确定</el-button>
    </template>
  </el-dialog>
</template>
<style scoped lang="scss">
.store-detail {
  padding: 0 4px 0 0;
  height: 100%;
  overflow: hidden;
}

.detailHeader {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-bottom: 18px;
  flex-shrink: 0;
}

.backBtn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background-color: #fff;
  color: var(--ink-2);
  font-family: var(--body);
  font-size: 13px;
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
}

.detailTitle {
  font-family: var(--display);
  font-size: 22px;
  font-weight: 900;
  letter-spacing: 1px;
  color: var(--ink);
}

.headerActions {
  margin-left: auto;
}

.detailContent {
  overflow-y: auto;
  padding-right: 4px;
}

.infoCard {
  padding: 20px 22px;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.infoGrid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 2px 32px;
}

.infoItem {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px dashed var(--line);

  &.wide {
    grid-column: 1 / -1;
  }
}

.label {
  flex-shrink: 0;
  width: 68px;
  font-size: 13px;
  color: var(--ink-3);
}

.value {
  font-size: 13px;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tagRow {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  background-color: var(--accent-soft);
  color: var(--accent-deep);
}

.section {
  margin-top: 18px;
  padding: 20px 22px;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.sectionTitle {
  margin-bottom: 14px;
  font-family: var(--display);
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}

.ratingList {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px;
}

.ratingItem {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border: 1px dashed var(--line);
  border-radius: 12px;
}

.username {
  font-size: 13px;
  font-weight: 500;
  color: var(--ink);
}

.muted {
  font-size: 13px;
  color: var(--ink-3);
}

.photoGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;

  img {
    width: 100%;
    height: 180px;
    object-fit: cover;
    border: 1px solid var(--line);
    border-radius: 12px;
    display: block;
  }
}

@include mobile {
  .detailHeader {
    flex-wrap: wrap;
    gap: 8px;
  }

  .infoGrid {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .ratingList {
    grid-template-columns: 1fr;
  }

  .photoGrid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 8px;

    img {
      height: 120px;
      border-radius: 10px;
    }
  }
}
</style>
