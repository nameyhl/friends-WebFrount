import { createRouter, createWebHistory } from 'vue-router'

const homeRoutes = [
  {
    path: '/friendsMap',
    name: 'friendsMap',
    showMenu: true,
    pathName: '好友地图',
    component: () => import('@/views/friendsMap/index.vue'),
  },
  {
    path: '/message',
    name: 'message',
    showMenu: true,
    pathName: '消息中心',
    component: () => import('@/views/message/index.vue'),
  },
  {
    path: '/imgStore',
    name: 'imgStore',
    showMenu: true,
    pathName: '好友相册',
    component: () => import('@/views/imgStore/index.vue'),
  },
  {
    path: '/timeRecall',
    name: 'timeRecall',
    showMenu: true,
    pathName: '时间回忆',
    component: () => import('@/views/timeRecall/index.vue'),
  },
  {
    path: '/foodStore',
    name: 'foodStore',
    showMenu: true,
    pathName: '收藏店铺',
    component: () => import('@/views/foodStore/index.vue'),
  },
  {
    path: '/chatHome',
    name: 'chatHome',
    showMenu: true,
    pathName: '聊天室',
    component: () => import('@/views/chatHome/index.vue'),
  },
  {
    path: '/aiHome',
    name: 'aiHome',
    showMenu: true,
    pathName: '智能助手',
    component: () => import('@/views/aiHome/index.vue'),
  },
  {
    path: '/activity',
    name: 'activity',
    showMenu: true,
    pathName: '发布活动',
    component: () => import('@/views/activity/index.vue'),
  },
  {
    path: '/userInfo',
    name: 'userInfo',
    pathName: '个人信息',
    showMenu: false,
    component: () => import('@/views/userInfo/index.vue'),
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
