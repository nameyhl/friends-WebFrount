import request from '@/api/index.js'
const CLASS_NAME = '/activity'

class ActivityApi {
  // 创建活动
  createActivity(data, config = {}) {
    return request({
      url: `${CLASS_NAME}/create`,
      method: 'POST',
      data,
      ...config,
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

  // 报名参加活动
  join(activityId) {
    return request({
      url: `${CLASS_NAME}/${activityId}/join`,
      method: 'POST',
    })
  }

  // 取消活动（发起人/管理员），同时发圈子公告
  cancelActivity(activityId, data = {}) {
    return request({
      url: `${CLASS_NAME}/${activityId}/cancel`,
      method: 'POST',
      data,
    })
  }

  // 删除活动（发起人/管理员）
  removeActivity(activityId) {
    return request({
      url: `${CLASS_NAME}/${activityId}`,
      method: 'DELETE',
    })
  }

  // 活动详情（A19）
  getActivityDetail(activityId) {
    return request({
      url: `${CLASS_NAME}/${activityId}`,
      method: 'GET',
    })
  }

  // 活动相册列表（A20）
  getActivityPhotos(activityId, params) {
    return request({
      url: `${CLASS_NAME}/${activityId}/photos`,
      method: 'GET',
      params,
    })
  }

  // 上传活动照片（A21）：data 为 FormData，config 可传 onUploadProgress
  uploadActivityPhoto(activityId, data, config = {}) {
    return request({
      url: `${CLASS_NAME}/${activityId}/photos`,
      method: 'POST',
      data,
      timeout: 60000,
      ...config,
    })
  }

  // 删除活动照片（A22，photoId 为活动照片关联 ID）
  deleteActivityPhoto(photoId) {
    return request({
      url: `${CLASS_NAME}/photo/${photoId}`,
      method: 'DELETE',
    })
  }
}

export default new ActivityApi()
