import request from '@/api/index.js'
const CLASS_NAME = '/circle'

class CircleApi {
  createCircle(data) {
    return request({
      url: `${CLASS_NAME}/create`,
      method: 'post',
      data,
    })
  }

  getAllCircle(data) {
    return request({
      url: `${CLASS_NAME}/all`,
      method: 'get',
      params: data,
    })
  }
}

export default new CircleApi()
