import { reactive } from 'vue'
import { defineStore } from 'pinia'
import { circleMapApi } from '@/api/index.js'

// 地点互动计数：首屏由 /circleMap/points 一次性 seed，后续由详情抽屉增量维护
const usePointInteractionStore = defineStore('pointInteraction', () => {
  const points = reactive(new Map())

  const ensure = (id) => {
    if (!points.has(id)) {
      points.set(id, {
        photoCount: 0,
        commentCount: 0,
        wantCount: 0,
        reacted: 0,
      })
    }
    return points.get(id)
  }

  const seed = (id, payload = {}) => {
    const state = ensure(id)
    const keys = ['photoCount', 'commentCount', 'wantCount', 'reacted']
    keys.forEach((key) => {
      if (payload[key] !== undefined && payload[key] !== null) {
        state[key] = Number(payload[key]) || 0
      }
    })
    return state
  }

  const get = (id) => ensure(id)

  const toggleWant = (id) => {
    const state = ensure(id)
    return circleMapApi.react(id, 'want').then((res) => {
      state.reacted = Number(res.data?.reacted || 0)
      state.wantCount = Number(res.data?.count || 0)
      return state
    })
  }

  const bumpComment = (id) => {
    const state = ensure(id)
    state.commentCount += 1
  }

  const setCommentCount = (id, count) => {
    ensure(id).commentCount = Math.max(0, Number(count) || 0)
  }

  const reset = () => {
    points.clear()
  }

  return { points, seed, get, toggleWant, bumpComment, setCommentCount, reset }
})

export default usePointInteractionStore
