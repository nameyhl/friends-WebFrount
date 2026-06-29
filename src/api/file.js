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
            method: 'get'
        })
    }

    // 获取图片时间
    getPictureTime(id) {
        return request({
            url: `${CLASS_NAME}/getPictureTime/${id}`,
            method: 'get'
        })
    }
}

export default new FileApi()
