import request from '@/api'

class UserApi {
  getUser() {
    return request({
      url: '/user',
      method: 'get',
    })
  }
  register(data) {
    return request({
      url: '/user/register',
      method: 'post',
      data,
    })
  }
  login(data) {
    return request({
      url: '/user/login',
      method: 'post',
      data,
    })
  }
}

export default new UserApi()
