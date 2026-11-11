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
  createCircleMap(data, config = {}) {
    return request({
      url: `${CLASS_NAME}/create`,
      method: 'post',
      data,
      ...config,
    })
  }
  deleteCircleMap(id) {
    return request({
      url: `${CLASS_NAME}/delete/${id}`,
      method: 'delete',
    })
  }
  getAggregate() {
    return request({
      url: `${CLASS_NAME}/aggregate`,
      method: 'get',
    })
  }
  getPoints() {
    return request({
      url: `${CLASS_NAME}/points`,
      method: 'get',
    })
  }
  // 年度足迹报告（F6/D6-1）
  getFootprintReport(params) {
    return request({
      url: `${CLASS_NAME}/report`,
      method: 'get',
      params,
    })
  }
  // 年度足迹报告长图（D6-2，后端 Canvas 渲染，耗时较长单独放宽超时）
  getFootprintPoster(params) {
    return request({
      url: `${CLASS_NAME}/report/poster`,
      method: 'get',
      params,
      timeout: 60000,
    })
  }
  reverseGeocode(location) {
    return request({
      url: `${CLASS_NAME}/geocode`,
      method: 'post',
      data: { location },
    })
  }
  searchPlace(params) {
    return request({
      url: `${CLASS_NAME}/search`,
      method: 'get',
      params,
    })
  }
  searchPlaceAround(params) {
    return request({
      url: `${CLASS_NAME}/around`,
      method: 'get',
      params,
    })
  }
  // 地点评论列表（游标分页）
  getComments(id, params) {
    return request({
      url: `${CLASS_NAME}/${id}/comments`,
      method: 'get',
      params,
    })
  }
  // 新增地点评论
  addComment(id, { content, isAnonymous = 0, anonymousName = '' } = {}) {
    return request({
      url: `${CLASS_NAME}/${id}/comments`,
      method: 'post',
      data: { content, isAnonymous, anonymousName },
    })
  }
  // 删除地点评论
  deleteComment(id) {
    return request({
      url: `${CLASS_NAME}/comment/${id}`,
      method: 'delete',
    })
  }
  // 想去/点赞切换
  react(id, type = 'want') {
    return request({
      url: `${CLASS_NAME}/${id}/react`,
      method: 'post',
      data: { type },
    })
  }
}
export default new CircleMapApi()
