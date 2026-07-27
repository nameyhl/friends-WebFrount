import { createRouter, createWebHistory } from 'vue-router'

const homeRoutes = [
  {
    path: '/friendsMap',
    name: 'friendsMap',
    pathName: '好友地图',
    component: () => import('@/views/friendsMap/index.vue'),
  },
  {
    path: '/imgStore',
    name: 'imgStore',
    pathName: '好友相册',
    component: () => import('@/views/imgStore/index.vue'),
  },
  {
    path: '/timeRecall',
    name: 'timeRecall',
    pathName: '时间回忆',
    component: () => import('@/views/timeRecall/index.vue'),
  },
  {
    path: '/foodStore',
    name: 'foodStore',
    pathName: '吃什么呢',
    component: () => import('@/views/foodStore/index.vue'),
  },
  {
    path: '/chatHome',
    name: 'chatHome',
    pathName: '聊天室',
    component: () => import('@/views/chatHome/index.vue'),
  },
]

const routes = [
  {
    path: '/',
    redirect: '/home',
  },
  {
    path: '/noCircle',
    name: 'noCircle',
    pathName: '暂无圈子',
    component: () => import('@/views/noCircle/index.vue'),
  },
  {
    path: '/home',
    name: 'home',
    component: () => import('@/views/home/index.vue'),
    // redirect: '/friendsMap',
    children: [
      {
        path: '/circle',
        name: 'circle',
        pathName: '老友圈',
        component: () => import('@/views/circle/index.vue'),
      },
      ...homeRoutes,
    ],
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/index.vue'),
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/register/index.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: routes,
})

export default router

export { homeRoutes }
