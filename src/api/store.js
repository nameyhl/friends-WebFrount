import request from './index.js'
const CLASS_NAME = '/store'

class StoreApi {
  // 添加收藏
  addCollect(data) {
    return request({
      url: `${CLASS_NAME}/create`,
      method: 'post',
      data,
    })
  }

  // 获取店铺列表
  getStoreList(data) {
    let id = data.circleMapId
    delete data.circleMapId
    return request({
      url: `${CLASS_NAME}/getLightStoreByCircleMapId/${id}`,
      method: 'get',
      params: data,
    })
  }

  getRecommendIndex(id) {
    return request({
      url: `${CLASS_NAME}/getRecommendIndex/${id}`,
      method: 'get',
    })
  }

  // 添加店铺打分
  addRating(data) {
    return request({
      url: `${CLASS_NAME}/updateRating`,
      method: 'put',
      data,
    })
  }
}

export default new StoreApi()
