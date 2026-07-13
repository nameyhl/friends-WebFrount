import request from './index.js'
const CLASS_NAME = '/bindUser'
class BindApi {
  // 绑定用户
  bindUser(data) {
    return request({
      url: `${CLASS_NAME}/bind`,
      method: 'post',
      data,
    })
  }

  // 获取绑定用户列表
  getBindUserList(data) {
    return request({
      url: `${CLASS_NAME}/getBindUserList`,
      method: 'get',
      params: data,
    })
  }

  // 获取绑定的用户信息
  getCircleUserList(data) {
    return request({
      url: `${CLASS_NAME}/getCircleUserList`,
      method: 'get',
      params: data,
    })
  }
}
export default new BindApi()
