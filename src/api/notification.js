import request from '@/api'
const CLASS_NAME = '/notification'
class NotificationApi {
  // 当前圈子消息列表（游标分页）
  getList(params) {
    return request({
      url: `${CLASS_NAME}/list`,
      method: 'get',
      params,
    })
  }
  // 当前圈子未读数与类型分布
  getUnreadCount(params) {
    return request({
      url: `${CLASS_NAME}/unread-count`,
      method: 'get',
      params,
    })
  }
  // 跨圈未读汇总（角标）
  getUnreadSummary() {
    return request({
      url: `${CLASS_NAME}/unread-summary`,
      method: 'get',
    })
  }
  // 单条已读
  read(id) {
    return request({
      url: `${CLASS_NAME}/read`,
      method: 'put',
      data: { id },
    })
  }
  // 全部已读（可按类型）
  readAll(type) {
    return request({
      url: `${CLASS_NAME}/read-all`,
      method: 'put',
      data: type ? { type } : {},
    })
  }
}
export default new NotificationApi()
