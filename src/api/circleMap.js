import request from '@/api'
const CLASS_NAME = '/circleMap'
class CircleMapApi {
  getCircleMap(id) {
    return request({
      url: `${CLASS_NAME}/all/${id}`,
      method: 'get',
    })
  }
  createCircleMap(data) {
    return request({
      url: `${CLASS_NAME}/create`,
      method: 'post',
      data,
    })
  }
  deleteCircleMap(id) {
    return request({
      url: `${CLASS_NAME}/delete/${id}`,
      method: 'delete',
    })
  }
}
export default new CircleMapApi()
