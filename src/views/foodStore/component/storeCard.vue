<script setup>
import stores from '@/stores/index.js'
const storeStore = stores.useStoreStore()
defineProps({
  storeList: {
    type: Array,
    default: () => [],
  },
  emptyText: {
    type: String,
    default: '这个地图还没有收藏店铺',
  },
})

const handleClick = (store) => {
  storeStore.setCheckStore(store)
  storeStore.setStoreType('storeDetail')
}

// 安全取第一张图
const coverUrl = (item) => {
  try {
    const photos = JSON.parse(item.photos || '[]')
    return photos[0]?.url || ''
  } catch (err) {
    return ''
  }
}

const tagList = (item) => {
  const raw = item.tags
  if (Array.isArray(raw)) return raw.filter(Boolean).slice(0, 5)
  return String(raw || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 5)
}
</script>
<template>
  <div class="storeGrid">
    <div v-for="(item, index) in storeList" :key="item.id || index" class="storeCard">
      <div class="storeCover" :class="{ empty: !coverUrl(item) }">
        <img v-if="coverUrl(item)" :src="coverUrl(item)" alt="" />
        <span v-else class="coverMark">{{ (item.name || '店').slice(0, 1) }}</span>
      </div>
      <div class="storeBody">
        <div class="titleRow">
          <b>{{ item.name }}</b>
          <el-rate v-if="item.rating" :model-value="Number(item.rating)" disabled size="small" />
        </div>
        <div class="flavors">
          <span v-for="tag in tagList(item)" :key="tag" class="tag">{{ tag }}</span>
        </div>
        <div class="address">{{ item.address || '暂无地址' }}</div>
        <div class="actions">
          <el-button size="small" @click="handleClick(item)">查看详情</el-button>
        </div>
      </div>
    </div>
    <el-empty v-if="storeList.length === 0" class="emptyBlock" :description="emptyText" />
  </div>
</template>
<style scoped lang="scss">
.storeGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
  align-content: start;
}

.storeCard {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  transition: 0.2s;

  &:hover {
    transform: translateY(-3px);
  }
}

.storeCover {
  position: relative;
  height: 140px;
  overflow: hidden;
  background: linear-gradient(135deg, #f2c879, #e89a5b);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  &.empty {
    display: grid;
    place-items: center;
  }
}

.coverMark {
  font-family: var(--display);
  font-size: 40px;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.9);
}

.storeBody {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 18px;
}

.titleRow {
  display: flex;
  align-items: center;
  gap: 8px;

  b {
    font-size: 15px;
    color: var(--ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.flavors {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 6px;
  height: 50px;
  overflow: hidden;
}

.tag {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  background-color: var(--accent-soft);
  color: var(--accent-deep);
}

.address {
  font-size: 12px;
  color: var(--ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.actions {
  display: flex;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
}

.emptyBlock {
  grid-column: 1 / -1;
}
</style>
