import request from '@/api/index.js'
const CLASS_NAME = '/search'

class SearchApi {
  // 全局搜索（D9-1）
  search(keyword) {
    return request({
      url: CLASS_NAME,
      method: 'GET',
      params: { keyword },
    })
  }
}

export default new SearchApi()
