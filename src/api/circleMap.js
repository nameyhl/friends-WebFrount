import request from '@/api'
const CLASS_NAME = '/circleMap'
class CircleMapApi {
  getCircleMap() {
    return request({
      url: `${CLASS_NAME}/all`,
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
}
export default new CircleMapApi()
