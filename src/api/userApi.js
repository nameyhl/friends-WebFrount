import request from '@/api'
const CLASS_NAME = '/user'

class UserApi {
  // 注册
  register(data) {
    return request({
      url: `${CLASS_NAME}/register`,
      method: 'post',
      data,
    })
  }
  // 登录
  login(data) {
    return request({
      url: `${CLASS_NAME}/login`,
      method: 'post',
      data,
    })
  }
  // 获取所有用户
  getAllUser() {
    return request({
      url: `${CLASS_NAME}/getAllUser`,
      method: 'get',
    })
  }
}

export default new UserApi()
