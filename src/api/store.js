import request from './index.js'
const CLASS_NAME = '/store'

class StoreApi {
  // 添加收藏
  addCollect(data, config = {}) {
    return request({
      url: `${CLASS_NAME}/create`,
      method: 'post',
      data,
      ...config,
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

  // ===== 吃什么投票（D4-1 / D4-2）=====
  // 发起投票
  createVote(data, config = {}) {
    return request({
      url: `${CLASS_NAME}/vote/create`,
      method: 'post',
      data,
      ...config,
    })
  }

  // 投票列表
  getVoteList(params) {
    return request({
      url: `${CLASS_NAME}/vote/list`,
      method: 'get',
      params,
    })
  }

  // 投票详情
  getVoteDetail(voteId) {
    return request({
      url: `${CLASS_NAME}/vote/${voteId}`,
      method: 'get',
    })
  }

  // 投票 / 改票
  chooseVote(voteId, optionId) {
    return request({
      url: `${CLASS_NAME}/vote/${voteId}/choose`,
      method: 'post',
      data: { optionId },
    })
  }

  // 结束投票
  closeVote(voteId) {
    return request({
      url: `${CLASS_NAME}/vote/${voteId}/close`,
      method: 'post',
    })
  }
}

export default new StoreApi()
