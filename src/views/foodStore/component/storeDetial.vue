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
// 获取绑定用户列表
const getBindUserList = () => {
  bindApi
    .getCircleUserList({
      circleId: circleStore.checkedCircle.circleId,
    })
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
      console.log(storeStore.circleMapId)
      // 添加到收藏
      const data = {
        ...storeDetail.value,
        ...collectForm.value,
        creatorId: useStore.user.id,
        circleMapId: storeStore.currentCircleMap.id,
        partner: collectForm.value.partner.join(','),
      }
      console.log(data)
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
</script>
<template>
  <div class="store-detail flex-column">
    <div class="detail-header">
      <div class="leftBox">
        <!-- 返回按钮 -->
        <div class="back-btn" @click="goBack">
          <el-icon><ArrowLeft /></el-icon>返回店铺列表
        </div>
      </div>
      <div class="centerBox">
        <span>{{ storeDetail?.name || '未设置' }}</span>
      </div>
      <div class="rightBox">
        <el-button v-if="!isLightStore" type="primary" style="float: right" @click="openDialog"
          >添加收藏</el-button
        >
        <el-button v-else type="primary" style="float: right" @click="openRatingDialog"
          >店铺打分</el-button
        >
      </div>
    </div>
    <div class="detail-content flex-1">
      <div class="detail-table">
        <el-row class="fs-row">
          <el-col class="label" :span="6">
            <span>营业时间：</span>
          </el-col>
          <el-col class="value" :span="6">
            <SmartTooltip :content="storeDetail?.opentime || '未设置'">
              <span>{{ storeDetail?.opentime || '未设置' }}</span>
            </SmartTooltip>
          </el-col>
          <el-col class="label" :span="6">
            <span>评分：</span>
          </el-col>
          <el-col class="value" :span="6">
            <span
              ><el-rate
                v-model="storeDetail.rating"
                disabled
                show-score
                text-color="#ff9900"
                score-template="{value}"
            /></span>
          </el-col>
        </el-row>
        <el-row class="fs-row">
          <el-col class="label" :span="6">
            <span>地址：</span>
          </el-col>
          <el-col class="value" :span="6">
            <SmartTooltip :content="storeDetail?.address || '未设置'">
              <span>{{ storeDetail?.address || '未设置' }}</span>
            </SmartTooltip>
          </el-col>
          <el-col class="label" :span="6">
            <span>推荐指数：</span>
          </el-col>
          <el-col class="value" :span="6">
            <span>{{ storeDetail?.recommendIndex || '暂未推荐' }}</span>
          </el-col>
        </el-row>
        <el-row class="fs-row">
          <el-col class="label" :span="6">
            <span>标签：</span>
          </el-col>
          <el-col class="value" :span="18">
            <div v-if="storeDetail?.tags.length > 0">
              <el-tag
                style="margin-right: 5px"
                v-for="item in storeDetail?.tags.split(',')"
                :key="item"
                type="primary"
                >{{ item }}</el-tag
              >
            </div>
            <div v-else>
              <el-tag style="margin-right: 5px" :key="item" type="primary">暂无标签</el-tag>
            </div>
          </el-col>
        </el-row>
        <el-row v-if="isLightStore" class="fs-row">
          <el-col class="label" :span="6">
            <span>评价：</span>
          </el-col>
          <el-col class="value" :span="18">
            <SmartTooltip :content="storeDetail?.comment || '未设置'">
              <span>{{ storeDetail?.comment || '未设置' }}</span>
            </SmartTooltip>
          </el-col>
        </el-row>
      </div>
      <div class="detail-content-rating">
        <div v-for="item in ratingList" :key="item.id" class="rating-item">
          <div class="username">
            {{ item?.nickname || item.username }}
          </div>
          <div class="rating">
            <el-rate
              v-if="item.rating"
              v-model="item.rating"
              disabled
              show-score
              text-color="#ff9900"
              score-template="{value}"
            />
            <span v-else>未评分</span>
          </div>
        </div>
      </div>
      <div class="detail-content-img">
        <img
          v-for="item in JSON.parse(storeDetail?.photos)"
          width="100%"
          :key="item.url"
          :src="item.url"
          alt=""
        />
      </div>
    </div>
  </div>
  <el-dialog v-model="collectDialog" @close="closeDialog" title="添加收藏">
    <el-form :model="collectForm" :rules="collectRules" ref="collectFormRef" label-width="120px">
      <el-form-item label="推荐指数" prop="recommendIndex">
        <el-rate
          v-model="collectForm.recommendIndex"
          text-color="#ff9900"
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
    <el-rate v-model="ratignCount" text-color="#ff9900" score-template="{value}" />
    <template #footer>
      <el-button @click="closeRadingDialg">取消</el-button>
      <el-button type="primary" @click="submitRating">确定</el-button>
    </template>
  </el-dialog>
</template>
<style scoped lang="scss">
.store-detail {
  padding: 20px;
  height: 100%;
  overflow: hidden;
}
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 40px;
  div {
    flex: 1;
    align-items: center;
  }
}
.detail-content {
  overflow: auto;
}
.back-btn {
  border: 1px solid #ccc;
  padding: 5px 10px;
  cursor: pointer;
  width: 120px;
}
.centerBox {
  text-align: center;
}

.label {
  font-weight: bold;
  text-align: center;
  height: 40px;
  line-height: 40px;
  border-right: 1px solid #ccc;
  border-left: 1px solid #ccc;
}
.value {
  height: 40px;
  padding-left: 10px;
  line-height: 40px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail-table {
  margin: 20px 0;
}
.fs-row {
  border-bottom: 1px solid #ccc;
  border-right: 1px solid #ccc;
  &:first-child {
    border-top: 1px solid #ccc;
  }
  margin: 0;
}

.detail-content-img {
  width: 80%;
  margin: 0 auto;
}
.detail-content-rating {
  width: 80%;
  margin: 20px auto;
}
.rating-item {
  border-bottom: 1px solid #ccc;
  border-left: 1px solid #ccc;
  height: 40px;
  line-height: 40px;
  border-right: 1px solid #ccc;
  display: grid;
  grid-template-columns: 3fr 13fr;
  &:first-child {
    border-top: 1px solid #ccc;
  }
}
.username {
  border-right: 1px solid #ccc;
  text-align: center;
  font-weight: 500;
}
.rating {
  padding-left: 20px;
}
</style>
