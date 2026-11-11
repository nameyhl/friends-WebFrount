/**
 * 图片压缩（§8.1）：一次解码、一次 draw 产出原图与缩略图两个尺寸
 * 只缩不放；统一输出 jpeg（白底）；压缩失败返回 null，由调用方降级上传原文件
 */

const DEFAULT_OPT = {
  maxEdge: 1600,
  quality: 0.82,
  thumbEdge: 320,
  thumbQuality: 0.7,
}

/**
 * 按最长边等比缩放（只缩不放）
 * @param {number} w 原始宽
 * @param {number} h 原始高
 * @param {number} edge 最长边
 */
function fit(w, h, edge) {
  const scale = Math.min(1, edge / Math.max(w, h))
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) }
}

/**
 * 用 <img> + objectURL 解码（createImageBitmap 不可用时降级）
 * @param {File} file 原始文件
 */
function decodeByImageEl(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片解码失败'))
    }
    img.src = url
  })
}

/**
 * 把图片源绘制到目标尺寸并导出 jpeg blob（先铺白底，透明图不会变黑）
 * @param {*} source 图片源
 * @param {{w:number,h:number}} size 目标尺寸
 * @param {number} quality jpeg 质量
 */
function drawToBlob(source, { w, h }, quality) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, w, h)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
}

/**
 * 压缩出一张图（toBlob 为空时按 0.6 重试一次）
 * @param {*} source 图片源
 * @param {{w:number,h:number}} size 目标尺寸
 * @param {number} quality 质量
 */
async function encode(source, size, quality) {
  let blob = await drawToBlob(source, size, quality)
  if (!blob) blob = await drawToBlob(source, size, 0.6)
  return blob
}

/**
 * 一次压缩产出两个尺寸
 * @param {File} file 原始文件
 * @param {*} opt 压缩参数
 * @returns {Promise<{main:{blob:Blob,width:number,height:number},thumb:{blob:Blob,width:number,height:number}}|null>}
 *          压缩失败返回 null（调用方降级为原图上传）
 */
export async function compressToTwo(file, opt = {}) {
  const { maxEdge, quality, thumbEdge, thumbQuality } = { ...DEFAULT_OPT, ...opt }

  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    try {
      bitmap = await decodeByImageEl(file)
    } catch {
      return null
    }
  }

  const w0 = bitmap.width
  const h0 = bitmap.height
  if (!w0 || !h0) {
    bitmap.close?.()
    return null
  }

  const mainSize = fit(w0, h0, maxEdge)
  const thumbSize = fit(w0, h0, thumbEdge)

  try {
    const [mainBlob, thumbBlob] = await Promise.all([
      encode(bitmap, mainSize, quality),
      encode(bitmap, thumbSize, thumbQuality),
    ])
    if (!mainBlob || !thumbBlob) return null
    return {
      main: { blob: mainBlob, width: mainSize.w, height: mainSize.h },
      thumb: { blob: thumbBlob, width: thumbSize.w, height: thumbSize.h },
    }
  } catch {
    return null
  } finally {
    bitmap.close?.()
  }
}

/**
 * 仅接受 JPG / PNG（§8.1 要点 5）
 * @param {File} file 原始文件
 */
export function isSupportedImage(file) {
  return ['image/jpeg', 'image/jpg', 'image/png'].includes(file?.type)
}
