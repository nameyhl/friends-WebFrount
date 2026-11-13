<script setup>
import FileApi from '@/api/file.js'
import { ref, watch, onUnmounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import ImgList from '@/components/fsImg/imgList.vue'
import dayjs from 'dayjs'
const router = useRouter()

const timeList = ref([])
const isLoading = ref(true)

const getTiemList = async () => {
  isLoading.value = true
  try {
    let timeValue = (await FileApi.getPictureTime()).data
    timeList.value = timeValue
    if (timeValue.length > 0) {
      getImgList()
    }
  } catch (err) {
    console.error('获取时间列表失败:', err)
  } finally {
    isLoading.value = false
  }
}
getTiemList()
const active = ref(1)
const clickStep = (index) => {
  if (isAnimation.value) {
    return
  }
  active.value = index + 1
  getImgList()
}
const imgList = ref([])
const getImgList = async () => {
  if (!timeList.value[active.value - 1]) return
  isLoading.value = true
  try {
    let getData = {
      startTime: dayjs(timeList.value[active.value - 1])
        .startOf('day')
        .format('YYYY-MM-DD HH:mm:ss'),
      endTime: dayjs(timeList.value[active.value - 1])
        .endOf('day')
        .format('YYYY-MM-DD HH:mm:ss'),
    }
    isAnimation.value = true
    imgList.value = (await FileApi.getPictureList(getData)).data
  } catch (err) {
    console.error('获取图片列表失败:', err)
  } finally {
    isLoading.value = false
    setTimeout(() => {
      isAnimation.value = false
    }, 1000)
  }
}
// 是否动画中
const isAnimation = ref(false)
const handleKeydown = (e) => {
  if (isAnimation.value) {
    return
  }
  if (e.key === 'ArrowLeft') {
    if (active.value <= 1) {
      return
    }
    active.value--
  }
  if (e.key === 'ArrowRight') {
    if (active.value >= timeList.value.length) {
      return
    }
    active.value++
  }
}

window.addEventListener('keydown', handleKeydown)

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})

// 监听 value1 的变化
watch(active, () => {
  getImgList()
})

const activeDate = computed(() => {
  const value = timeList.value[active.value - 1]
  return value ? dayjs(value).format('YYYY-MM-DD') : ''
})

// A23：活动照片分组标记来源（同一天同一地址仍归为一组，不拆块）
const enrichedList = computed(() =>
  imgList.value.map((item) => {
    const act = (item.file || []).find((file) => file.source === 'activity')
    return {
      ...item,
      source: act ? 'activity' : 'point',
      activityId: act?.activityId || '',
      activityName: act?.activityName || '',
    }
  }),
)

const toActivity = (id) => {
  if (!id) return
  router.push({ path: '/activity', query: { activityId: id } })
}
</script>

<template>
  <div class="timeRecallView flex-column" v-loading="isLoading">
    <div class="headRow">
      <div>
        <div class="pageTitle">时间回忆</div>
        <div class="pageSub">那些一起走过的日子，按时间轴慢慢翻</div>
      </div>
      <div class="spacer"></div>
      <span v-if="timeList.length" class="rangeTag">
        {{ timeList[timeList.length - 1] }} → {{ timeList[0] }}
      </span>
    </div>

    <el-empty v-if="!isLoading && timeList.length === 0" description="暂无记录" />
    <template v-else-if="timeList.length > 0">
      <div class="pillRow">
        <button
          v-for="(item, index) in timeList"
          :key="index"
          class="pill"
          :class="{ on: active === index + 1 }"
          @click="clickStep(index)"
        >
          {{ item }}
        </button>
      </div>

      <div class="timeRecallContent flex-1" :class="{ 'fs-animation': isAnimation }">
        <el-empty v-if="!isLoading && imgList.length === 0" description="这一天还没有照片" />
        <div v-else-if="imgList.length > 0" class="tl">
          <div v-for="(item, index) in enrichedList" :key="index" class="tlItem">
            <div class="tlDate" :class="{ sage: index % 2 === 1 }">
              {{ activeDate }} · {{ item.address }}
            </div>
            <div class="tlCard">
              <b>{{ item.uploaderName }}在{{ item.address }}上传了{{ item.file.length }}张图片</b>
              <p v-if="item.source === 'activity'" class="tlSource">
                来自活动
                <a class="tlSourceLink" @click="toActivity(item.activityId)"
                  >《{{ item.activityName }}》</a
                >
              </p>
              <p class="tlDesc">点击照片可以查看当天完整故事</p>
              <ImgList :imgItem="item" :showAddBtn="false" />
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss">
.timeRecallView {
  height: 100%;
  overflow: hidden;
}

.headRow {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 18px;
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

.rangeTag {
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  background-color: #fbf1dc;
  color: #9a6e17;
}

.pillRow {
  display: flex;
  gap: 8px;
  margin-bottom: 22px;
  overflow-x: auto;
  padding-bottom: 4px;
  flex-shrink: 0;
}

.pill {
  flex-shrink: 0;
  padding: 7px 16px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background-color: #fff;
  cursor: pointer;
  font-family: var(--body);
  font-size: 13px;
  color: var(--ink-2);
  transition: 0.18s;

  &:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  &.on {
    background-color: var(--ink);
    border-color: var(--ink);
    color: #fff6ec;
  }
}

.timeRecallContent {
  overflow-y: auto;
  padding-right: 4px;
}

.tl {
  position: relative;
  max-width: 900px;
  padding-left: 30px;

  &::before {
    content: '';
    position: absolute;
    left: 9px;
    top: 8px;
    bottom: 8px;
    width: 2px;
    background-color: var(--line);
  }
}

.tlItem {
  position: relative;
  margin-bottom: 26px;

  &::before {
    content: '';
    position: absolute;
    left: -27px;
    top: 8px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background-color: var(--accent);
    border: 3px solid var(--accent-soft);
  }
}

.tlDate {
  font-family: var(--display);
  font-size: 15px;
  font-weight: 700;
  color: var(--accent-deep);

  &.sage {
    color: var(--sage);
  }
}

.tlCard {
  margin-top: 10px;
  padding: 18px 20px;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);

  b {
    font-size: 15px;
    color: var(--ink);
  }
}

.tlSource {
  margin-top: 4px;
  font-size: 12px;
  color: var(--ink-3);
}

.tlSourceLink {
  color: var(--accent);
  cursor: pointer;
  border-bottom: 1px dashed currentColor;
}

.tlDesc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--ink-2);
}

.fs-animation {
  animation: timeRecallContent 1s ease-in-out;
}

@keyframes timeRecallContent {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}

@include mobile {
  .headRow {
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
  }

  .pageTitle {
    font-size: 20px;
  }

  .pageSub {
    font-size: 12px;
    width: 100%;
  }

  .pillRow {
    margin-bottom: 16px;
  }

  .pill {
    padding: 7px 14px;
  }

  .tl {
    padding-left: 22px;

    &::before {
      left: 5px;
    }
  }

  .tlItem {
    margin-bottom: 18px;

    &::before {
      left: -21px;
      top: 6px;
      width: 10px;
      height: 10px;
    }
  }

  .tlCard {
    padding: 14px 14px;
  }
}
</style>
