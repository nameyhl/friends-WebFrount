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
}

export default new ActivityApi()
