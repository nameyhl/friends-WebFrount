import request from '@/api/index.js'
const CLASS_NAME = '/activity'

class ActivityApi {
  // 创建活动
  createActivity(data) {
    return request({
      url: `${CLASS_NAME}/create`,
      method: 'POST',
      data,
    })
  }

  // 获取活动列表
  getActivityList() {
    return request({
      url: `${CLASS_NAME}/getList`,
      method: 'GET',
    })
  }

  // 获取所有未读活动
  getUnreadActivityList() {
    return request({
      url: `${CLASS_NAME}/unRead`,
      method: 'GET',
    })
  }

  // 标记活动为已读
  markRead(activityId) {
    return request({
      url: `${CLASS_NAME}/markRead/${activityId}`,
      method: 'POST',
    })
  }

  // 到达活动
  arrive(activityId) {
    return request({
      url: `${CLASS_NAME}/arrive/${activityId}`,
      method: 'POST',
    })
  }
}

export default new ActivityApi()
