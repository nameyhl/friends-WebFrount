<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import fileApi from '@/api/file'
import { formatDate } from '@/utils/dayjs'
import ImgItem from './components/imgItem.vue'

const mapList = ref([])
const isLoading = ref(true)
const activeId = ref('')

const activeGroup = computed(
  () => mapList.value.find((item) => item.id === activeId.value) || mapList.value[0] || null,
)

const totalPhotos = computed(() =>
  mapList.value.reduce((sum, item) => sum + (item.file?.length || 0), 0),
)

const route = useRoute()
const focusPhotoId = ref('')

// 搜索结果深链：切到照片所属地点，并把目标照片传给 ImgItem 打开大图
const applyPhotoDeepLink = () => {
  const { circleMapId, photoId } = route.query
  const targetMap = mapList.value.find((item) => String(item.id) === String(circleMapId))
  if (targetMap) {
    activeId.value = targetMap.id
  }
  focusPhotoId.value = photoId ? String(photoId) : ''
}

const getFileList = async () => {
  isLoading.value = true
  try {
    const res = await fileApi.getFileList()
    mapList.value = res.data || []
    if (!mapList.value.some((item) => item.id === activeId.value)) {
      activeId.value = mapList.value[0]?.id || ''
    }
    applyPhotoDeepLink()
  } catch (err) {
    console.error('获取相册失败:', err)
  } finally {
    isLoading.value = false
  }
}
getFileList()

watch(
  () => [route.query.circleMapId, route.query.photoId],
  () => {
    if (mapList.value.length) applyPhotoDeepLink()
  },
)
</script>
<template>
  <div class="imgStoreView" v-loading="isLoading">
    <div class="headRow">
      <div>
        <div class="pageTitle">好友相册</div>
        <div class="pageSub">按地图地点整理的旅程片段，点击照片可查看大图</div>
      </div>
      <div class="spacer"></div>
      <div v-if="totalPhotos" class="countTag">共 {{ totalPhotos }} 张照片</div>
    </div>

    <div v-if="!isLoading && mapList.length === 0" class="emptyBox">
      <el-empty description="暂无地图相册" />
    </div>

    <div v-else class="albumLayout">
      <aside class="cityList">
        <div
          v-for="(item, index) in mapList"
          :key="item.id"
          class="cityItem"
          :class="{ active: activeGroup?.id === item.id }"
          @click="activeId = item.id"
        >
          <span class="cityDot" :class="{ sage: index % 2 === 1 }"></span>
          <div class="cityInfo">
            <b>{{ item.address || '未命名地点' }}</b>
            <div class="cityTime">{{ formatDate(item.createdAt) }} 前往</div>
          </div>
          <span class="cnt">{{ item.file?.length || 0 }}</span>
        </div>
      </aside>

      <section class="photoPanel" v-if="activeGroup">
        <ImgItem
          :key="activeGroup.id"
          :imgItem="activeGroup"
          :getFileList="getFileList"
          :focusPhotoId="focusPhotoId"
        />
      </section>
    </div>
  </div>
</template>
<style scoped lang="scss">
.imgStoreView {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.headRow {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 16px;
  padding-right: 16px;
  flex-shrink: 0;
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

.countTag {
  padding: 5px 14px;
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-deep);
  background-color: var(--accent-soft);
  border-radius: 999px;
}

.albumLayout {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: 22px;
}

.cityList {
  width: 230px;
  flex-shrink: 0;
  overflow-y: auto;
  padding-right: 2px;
}

.cityItem {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
  padding: 13px 14px;
  border-radius: 14px;
  cursor: pointer;
  transition: 0.18s;

  &:hover {
    background-color: #fff;
  }

  &.active {
    color: #fff6ec;
    background-color: var(--ink);
    box-shadow: 0 6px 16px rgba(43, 38, 34, 0.2);

    .cityTime {
      color: rgba(255, 246, 236, 0.7);
    }

    .cnt {
      color: #fff;
      background-color: rgba(255, 255, 255, 0.2);
    }
  }
}

.cityDot {
  width: 10px;
  height: 10px;
  flex-shrink: 0;
  border-radius: 50%;
  background-color: var(--accent);

  &.sage {
    background-color: var(--sage);
  }
}

.cityInfo {
  flex: 1;
  min-width: 0;

  b {
    display: block;
    font-size: 13px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.cityTime {
  margin-top: 2px;
  font-size: 11px;
  color: var(--ink-3);
}

.cnt {
  flex-shrink: 0;
  padding: 1px 9px;
  font-size: 11px;
  font-weight: 600;
  color: var(--accent-deep);
  background-color: var(--accent-soft);
  border-radius: 999px;
}

.photoPanel {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  padding-right: 16px;
}

.emptyBox {
  flex: 1;
  display: grid;
  place-items: center;
  background-color: var(--card);
  border: 1px dashed var(--line);
  border-radius: var(--radius);
}

@include mobile {
  .headRow {
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
    padding-right: 0;
  }

  .pageTitle {
    font-size: 20px;
  }

  .pageSub {
    font-size: 12px;
  }

  .albumLayout {
    flex-direction: column;
    gap: 12px;
  }

  .cityList {
    flex: none;
    width: 100%;
    display: flex;
    gap: 8px;
    padding-bottom: 4px;
    overflow-x: auto;
    overflow-y: hidden;
    @include touch {
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
  }

  .cityItem {
    flex: none;
    min-width: 148px;
    margin-bottom: 0;
    padding: 10px 12px;
  }

  .photoPanel {
    flex: 1;
    min-height: 0;
    padding-right: 0;
  }
}
</style>
