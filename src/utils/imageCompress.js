/**
 * 前端图片压缩
 * 说明：图片最终存进数据库（TiDB 单行有体积上限），上传前统一压缩到合适尺寸，
 * 既保证能存进去，也显著降低移动端流量。
 */

// 读取本地图片为 Image 对象
const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = (error) => {
      URL.revokeObjectURL(url)
      reject(error)
    }
    img.src = url
  })

/**
 * 压缩图片
 * @param {File} file 原始文件
 * @param {Object} options { maxEdge 最长边像素, quality 初始质量, maxBytes 目标体积 }
 * @returns {Promise<File>} 压缩后的 File（失败时返回原文件）
 */
export async function compressImage(
  file,
  { maxEdge = 2000, quality = 0.85, maxBytes = 3 * 1024 * 1024 } = {},
) {
  if (!file || !/^image\//.test(file.type || '')) return file
  // 小图没必要处理
  if (file.size <= 600 * 1024) return file

  let img
  try {
    img = await loadImage(file)
  } catch {
    return file
  }

  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height))
  const width = Math.max(1, Math.round(img.width * scale))
  const height = Math.max(1, Math.round(img.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return file
  // 透明底转白，避免 png 转 jpeg 后出现黑底
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)

  const toBlob = (q) =>
    new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', q))

  let blob = await toBlob(quality)
  let currentQuality = quality
  // 仍超目标体积就继续降质量
  while (blob && blob.size > maxBytes && currentQuality > 0.4) {
    currentQuality -= 0.15
    blob = await toBlob(currentQuality)
  }

  // 压缩后反而更大（原图本就是小尺寸 jpeg）则用原图
  if (!blob || blob.size >= file.size) return file

  const baseName = (file.name || 'image').replace(/\.[^.]+$/, '')
  return new File([blob], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  })
}

export default compressImage
