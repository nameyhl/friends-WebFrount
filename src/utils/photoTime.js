// 读取图片拍摄时间：优先 EXIF（DateTimeOriginal），其次文件修改时间，最后当前时间
const MAX_HEAD_BYTES = 256 * 1024
const EXIF_HEADER = 0x45786966 // "Exif"
const TAG_EXIF_IFD = 0x8769
const TAG_DATE_TIME_ORIGINAL = 0x9003
const TAG_DATE_TIME = 0x0132

const isJpeg = (file) =>
  /jpe?g/i.test(file?.type || '') || /\.jpe?g$/i.test(file?.name || '')

const readAscii = (view, offset, count) => {
  let text = ''
  for (let i = 0; i < count; i += 1) {
    const code = view.getUint8(offset + i)
    if (code === 0) break
    text += String.fromCharCode(code)
  }
  return text.trim()
}

const parseExifDate = (text) => {
  const matched = text.match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/)
  if (!matched) return null
  const [, year, month, day, hour, minute, second] = matched
  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second),
  )
  return Number.isNaN(date.getTime()) ? null : date
}

const findEntry = (view, dirStart, tag, little) => {
  const total = view.getUint16(dirStart, little)
  for (let i = 0; i < total; i += 1) {
    const entry = dirStart + 2 + i * 12
    if (view.getUint16(entry, little) === tag) {
      return {
        type: view.getUint16(entry + 2, little),
        count: view.getUint32(entry + 4, little),
        valueOffset: entry + 8,
      }
    }
  }
  return null
}

const readStringEntry = (view, entry, tiffStart, little) => {
  if (!entry || entry.type !== 2 || !entry.count) return ''
  const offset =
    entry.count <= 4 ? entry.valueOffset : tiffStart + view.getUint32(entry.valueOffset, little)
  return readAscii(view, offset, entry.count)
}

const readExifFromTiff = (view, tiffStart) => {
  const little = view.getUint16(tiffStart) === 0x4949
  if (view.getUint16(tiffStart + 2, little) !== 0x002a) return null
  const ifd0 = tiffStart + view.getUint32(tiffStart + 4, little)

  const exifPointer = findEntry(view, ifd0, TAG_EXIF_IFD, little)
  if (exifPointer) {
    const exifIfd = tiffStart + view.getUint32(exifPointer.valueOffset, little)
    const original = readStringEntry(
      view,
      findEntry(view, exifIfd, TAG_DATE_TIME_ORIGINAL, little),
      tiffStart,
      little,
    )
    const date = parseExifDate(original)
    if (date) return date
  }

  // 部分设备没有 DateTimeOriginal，退回 DateTime
  const fallback = readStringEntry(
    view,
    findEntry(view, ifd0, TAG_DATE_TIME, little),
    tiffStart,
    little,
  )
  return parseExifDate(fallback)
}

/**
 * 从 JPEG 的 EXIF 中读取拍摄时间
 * @param {File} file 原始文件
 * @returns {Promise<Date|null>} 读取不到返回 null
 */
export const readExifShotTime = async (file) => {
  if (!file || !isJpeg(file)) return null
  try {
    const buffer = await file.slice(0, MAX_HEAD_BYTES).arrayBuffer()
    const view = new DataView(buffer)
    if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return null

    let offset = 2
    while (offset + 4 <= view.byteLength) {
      if (view.getUint8(offset) !== 0xff) {
        offset += 1
        continue
      }
      const marker = view.getUint8(offset + 1)
      // 无长度字段的标记
      if (marker === 0x01 || marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2
        continue
      }
      if (marker === 0xda) return null // 进入压缩数据，元数据已结束
      const size = view.getUint16(offset + 2)
      if (size < 2) return null
      if (
        marker === 0xe1 &&
        offset + 10 <= view.byteLength &&
        view.getUint32(offset + 4) === EXIF_HEADER
      ) {
        const date = readExifFromTiff(view, offset + 10)
        if (date) return date
      }
      offset += 2 + size
    }
  } catch (error) {
    return null
  }
  return null
}

/**
 * 获取图片拍摄时间：EXIF 优先，其次文件修改时间，最后当前时间
 * @param {File} file 原始文件
 * @returns {Promise<Date>}
 */
export const getPhotoShotTime = async (file) => {
  const exifTime = await readExifShotTime(file)
  if (exifTime) return exifTime
  if (file?.lastModified) return new Date(file.lastModified)
  return new Date()
}
