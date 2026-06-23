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

    getFileList(id) {
        return request({
            url: `${CLASS_NAME}/getFile/${id}`,
            method: 'get'
        })
    }
}

export default new FileApi()
