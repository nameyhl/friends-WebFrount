import request from '@/api/index.js'
const CLASS_NAME = '/circle'

class CircleApi {
  // 创建圈子
  createCircle(data) {
    return request({
      url: `${CLASS_NAME}/create`,
      method: 'post',
      data,
    })
  }

  // 获取所有圈子
  getAllCircle(data) {
    return request({
      url: `${CLASS_NAME}/all`,
      method: 'get',
      params: data,
    })
  }
  // 删除圈子
  deleteCircle(id) {
    return request({
      url: `${CLASS_NAME}/delete/${id}`,
      method: 'delete',
    })
  }

  //通过userId获取圈子
  getCircleByUserId(userId) {
    return request({
      url: `${CLASS_NAME}/getCircle/${userId}`,
      method: 'get',
    })
  }
  // 获取圈子下绑定的所有用户（圈子ID从请求头 x-circle-id 获取）
  getCircleUserList() {
    return request({
      url: `${CLASS_NAME}/getUser`,
      method: 'get',
    })
  }

  // ===== 圈子公告（D7-1）=====
  // 公告列表（圈内成员可读）
  getAnnouncementList(params) {
    return request({
      url: `${CLASS_NAME}/announcement/list`,
      method: 'get',
      params,
    })
  }

  // 发布公告（圈主/管理员）
  createAnnouncement(data) {
    return request({
      url: `${CLASS_NAME}/announcement`,
      method: 'post',
      data,
    })
  }

  // 删除公告（圈主/管理员）
  deleteAnnouncement(id) {
    return request({
      url: `${CLASS_NAME}/announcement/${id}`,
      method: 'delete',
    })
  }

  // 置顶/取消置顶（圈主/管理员）
  pinAnnouncement(id, pinned) {
    return request({
      url: `${CLASS_NAME}/announcement/${id}/pin`,
      method: 'put',
      data: { pinned },
    })
  }
}

export default new CircleApi()
