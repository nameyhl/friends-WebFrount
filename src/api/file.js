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

  // 根据圈子获取图片列表（圈子ID从请求头 x-circle-id 获取）
  getFileList() {
    return request({
      url: `${CLASS_NAME}/getFile`,
      method: 'get',
    })
  }

  // 获取图片时间（圈子ID从请求头 x-circle-id 获取）
  getPictureTime() {
    return request({
      url: `${CLASS_NAME}/getPictureTime`,
      method: 'get',
    })
  }

  // 获取时间范围内的图片（圈子ID从请求头 x-circle-id 获取）
  getPictureList(data) {
    return request({
      url: `${CLASS_NAME}/getPictureList`,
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
  getScopedPictures(params) {
    return request({
      url: `${CLASS_NAME}/getScopedPictures`,
      method: 'get',
      params,
    })
  }

  // 删除图片（仅上传者本人或超级管理员）
  deleteFile(id) {
    return request({
      url: `${CLASS_NAME}/${id}`,
      method: 'delete',
    })
  }
}

export default new FileApi()
