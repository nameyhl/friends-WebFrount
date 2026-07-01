import request from './index.js'

const CLASS_NAME = '/file'
class FileApi {
  // 上传图片
  uploadImg(data) {
    return request({
      url: `${CLASS_NAME}/upload`,
      method: 'post',
      data,
    })
  }

  // 根据圈子获取图片列表
  getFileList(id) {
    return request({
      url: `${CLASS_NAME}/getFile/${id}`,
      method: 'get',
    })
  }

  // 获取图片时间
  getPictureTime(id) {
    return request({
      url: `${CLASS_NAME}/getPictureTime/${id}`,
      method: 'get',
    })
  }

  // 获取时间范围内的图片
  getPictureList(data) {
    const { id } = data
    delete data.id
    return request({
      url: `${CLASS_NAME}/getPictureList/${id}`,
      method: 'get',
      params: data,
    })
  }

  // 通过点亮的地图来获取图片列表
  getPictureListByMap(circleMapId) {
    return request({
      url: `${CLASS_NAME}/getPictureByCircleMapId/${circleMapId}`,
      method: 'get',
    })
  }
}

export default new FileApi()
