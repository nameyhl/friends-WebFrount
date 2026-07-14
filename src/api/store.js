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
    return request({
      url: `${CLASS_NAME}/getLightStoreByCircleMapId/${id}`,
      method: 'get',
    })
  }
}

export default new StoreApi()
