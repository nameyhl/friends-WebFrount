import request from '@/api'
const CLASS_NAME = '/circleMap'
class CircleMapApi {
  // 获取当前圈子下点亮的地图（圈子ID从请求头 x-circle-id 获取）
  getCircleMap() {
    return request({
      url: `${CLASS_NAME}/all`,
      method: 'get',
    })
  }
  // 创建圈子点亮的地图（圈子ID从请求头 x-circle-id 获取）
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
