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
}

export default new CircleApi()
