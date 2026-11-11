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

  // 获取绑定的用户信息（圈子ID从请求头 x-circle-id 获取）
  getCircleUserList() {
    return request({
      url: `${CLASS_NAME}/getCircleUserList`,
      method: 'get',
    })
  }
  
  // 用户解绑
  unBindUser(id) {
    return request({
      url: `${CLASS_NAME}/unbind/${id}`,
      method: 'delete',
    })
  }

  // 变更成员角色（D7-2，仅圈主）
  updateRole(data) {
    return request({
      url: `${CLASS_NAME}/role`,
      method: 'put',
      data,
    })
  }
}
export default new BindApi()
