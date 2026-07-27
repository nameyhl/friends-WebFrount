// ============================================================
// IndexedDB 封装类 (支持按时间倒序分页查询)
// ============================================================
class IndexedDBHelper {
  /**
   * @param {string} dbName   数据库名称
   * @param {string} storeName 对象仓库名称
   * @param {string} keyPath  主键路径 (默认 'id')
   */
  constructor(dbName, storeName, keyPath = 'id') {
    this.dbName = dbName
    this.storeName = storeName
    this.keyPath = keyPath
    this.db = null
    this.ready = false
  }

  // 获取当前数据库版本
  getCurrentVersion() {
    return new Promise((resolve) => {
      const request = indexedDB.open(this.dbName)
      request.onsuccess = (event) => {
        const version = event.target.result.version
        event.target.result.close() // 立即关闭连接
        resolve(version)
      }
      request.onerror = () => {
        resolve(0) // 数据库不存在，版本视为 0
      }
      // 如果数据库不存在，也会触发 onerror
      request.onupgradeneeded = () => {
        // 数据库首次创建，版本为 1
        resolve(1)
      }
    })
  }

  // 打开/创建数据库（自动检测并创建表）
  async open() {
    // 1. 获取当前数据库版本
    const currentVersion = await this.getCurrentVersion()

    // 2. 检查表是否存在
    let needUpgrade = false
    if (currentVersion > 0) {
      // 数据库存在，检查表是否存在
      const db = await this.openDatabase(currentVersion)
      if (!db.objectStoreNames.contains(this.storeName)) {
        needUpgrade = true // 表不存在，需要升级
      }
      db.close()
    } else {
      needUpgrade = true // 数据库不存在，需要创建
    }

    // 3. 决定最终版本号
    const targetVersion = needUpgrade ? currentVersion + 1 : currentVersion

    // 4. 打开数据库（如果需要升级，触发 onupgradeneeded）
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, targetVersion || 1)

      request.onupgradeneeded = (event) => {
        const db = event.target.result
        // 创建表（如果不存在）
        if (!db.objectStoreNames.contains(this.storeName)) {
          const store = db.createObjectStore(this.storeName, { keyPath: this.keyPath })
          // 创建时间索引
          store.createIndex('createdAtIndex', 'createdAt', { unique: false })
          store.createIndex('updatedAtIndex', 'updatedAt', { unique: false })
          console.log(`✅ 创建表: ${this.storeName}`)
        } else {
          // 表已存在，只检查索引
          const transaction = event.target.transaction
          const store = transaction.objectStore(this.storeName)
          if (!store.indexNames.contains('createdAtIndex')) {
            store.createIndex('createdAtIndex', 'createdAt', { unique: false })
          }
          if (!store.indexNames.contains('updatedAtIndex')) {
            store.createIndex('updatedAtIndex', 'updatedAt', { unique: false })
          }
          console.log(`✅ 表已存在，确保索引完整: ${this.storeName}`)
        }
      }

      request.onsuccess = (event) => {
        this.db = event.target.result
        this.ready = true
        this.currentVersion = this.db.version
        console.log(`✅ 数据库打开成功，版本: ${this.db.version}`)
        resolve(this)
      }

      request.onerror = (event) => {
        reject(event.target.error)
      }
    })
  }

  // 辅助方法：打开数据库（不升级）
  openDatabase(version) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, version)
      request.onsuccess = (event) => {
        resolve(event.target.result)
      }
      request.onerror = (event) => {
        reject(event.target.error)
      }
    })
  }

  // 确保数据库已打开
  ensureOpen() {
    if (!this.ready || !this.db) {
      throw new Error('数据库未就绪，请先调用 open()')
    }
  }

  // ============================================================
  // 按时间倒序分页查询 (核心方法)
  // ============================================================

  /**
   * 按时间倒序分页查询
   * @param {number} page     页码 (从 1 开始)
   * @param {number} pageSize 每页条数
   * @param {string} timeField 时间字段名 (默认 'createdAt')
   * @returns {Promise<{ data: Array, total: number, page: number, pageSize: number, totalPages: number }>}
   */
  async getPageByTimeDesc(page = 1, pageSize = 10, timeField = 'createdAt') {
    this.ensureOpen()

    page = Math.max(1, parseInt(page) || 1)
    pageSize = Math.max(1, parseInt(pageSize) || 10)

    const skip = (page - 1) * pageSize
    const result = []
    let total = 0
    let skipped = 0

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly')
      const store = transaction.objectStore(this.storeName)

      // 使用时间索引，倒序遍历
      const indexName = `${timeField}Index`
      let index
      try {
        index = store.index(indexName)
      } catch (e) {
        reject(new Error(`索引 "${indexName}" 不存在，请先在 onupgradeneeded 中创建`))
        return
      }

      // 倒序查询：'prev' 表示从大到小（最新的在前）
      const cursorRequest = index.openCursor(null, 'prev')

      // 获取总数
      const countRequest = store.count()
      countRequest.onsuccess = () => {
        total = countRequest.result
      }
      countRequest.onerror = () => {
        reject(countRequest.error)
      }

      // 游标遍历
      cursorRequest.onsuccess = (event) => {
        const cursor = event.target.result
        if (!cursor) {
          // 遍历结束
          resolve({
            data: result,
            total: total,
            page: page,
            pageSize: pageSize,
            totalPages: Math.ceil(total / pageSize) || 1,
          })
          return
        }

        if (skipped < skip) {
          // 跳过前面的数据（较新的数据）
          skipped++
          cursor.continue()
        } else if (result.length < pageSize) {
          // 收集当前页数据
          result.push(cursor.value)
          cursor.continue()
        } else {
          // 已收集够一页数据，提前结束
          resolve({
            data: result,
            total: total,
            page: page,
            pageSize: pageSize,
            totalPages: Math.ceil(total / pageSize) || 1,
          })
        }
      }
      cursorRequest.onerror = (event) => {
        reject(event.target.error)
      }
    })
  }

  /**
   * 按时间范围 + 倒序分页查询
   * @param {Date|string} startTime 开始时间 (包含)
   * @param {Date|string} endTime   结束时间 (包含)
   * @param {number} page     页码
   * @param {number} pageSize 每页条数
   * @param {string} timeField 时间字段名
   * @returns {Promise<{ data: Array, total: number, page: number, pageSize: number, totalPages: number }>}
   */
  async getPageByTimeRange(startTime, endTime, page = 1, pageSize = 10, timeField = 'createdAt') {
    this.ensureOpen()

    page = Math.max(1, parseInt(page) || 1)
    pageSize = Math.max(1, parseInt(pageSize) || 10)

    // 转换时间为时间戳进行比较
    const start = new Date(startTime).getTime()
    const end = new Date(endTime).getTime()

    if (isNaN(start) || isNaN(end)) {
      throw new Error('无效的时间格式')
    }

    const skip = (page - 1) * pageSize
    const result = []
    let filteredTotal = 0
    let skipped = 0

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly')
      const store = transaction.objectStore(this.storeName)

      const indexName = `${timeField}Index`
      let index
      try {
        index = store.index(indexName)
      } catch (e) {
        reject(new Error(`索引 "${indexName}" 不存在`))
        return
      }

      // 使用 IDBKeyRange 进行范围查询，并倒序
      const range = IDBKeyRange.bound(start, end)
      const cursorRequest = index.openCursor(range, 'prev')

      cursorRequest.onsuccess = (event) => {
        const cursor = event.target.result
        if (!cursor) {
          resolve({
            data: result,
            total: filteredTotal,
            page: page,
            pageSize: pageSize,
            totalPages: Math.ceil(filteredTotal / pageSize) || 1,
          })
          return
        }

        filteredTotal++
        if (skipped < skip) {
          skipped++
          cursor.continue()
        } else if (result.length < pageSize) {
          result.push(cursor.value)
          cursor.continue()
        } else {
          resolve({
            data: result,
            total: filteredTotal,
            page: page,
            pageSize: pageSize,
            totalPages: Math.ceil(filteredTotal / pageSize) || 1,
          })
        }
      }
      cursorRequest.onerror = (event) => {
        reject(event.target.error)
      }
    })
  }

  /**
   * 获取最新 N 条数据 (倒序)
   * @param {number} limit 获取条数
   * @param {string} timeField 时间字段名
   * @returns {Promise<Array>}
   */
  async getLatest(limit = 10, timeField = 'createdAt') {
    this.ensureOpen()

    limit = Math.max(1, parseInt(limit) || 10)
    const result = []

    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly')
      const store = transaction.objectStore(this.storeName)

      const indexName = `${timeField}Index`
      let index
      try {
        index = store.index(indexName)
      } catch (e) {
        reject(new Error(`索引 "${indexName}" 不存在`))
        return
      }

      const cursorRequest = index.openCursor(null, 'prev')

      cursorRequest.onsuccess = (event) => {
        const cursor = event.target.result
        if (!cursor || result.length >= limit) {
          resolve(result)
          return
        }
        result.push(cursor.value)
        cursor.continue()
      }
      cursorRequest.onerror = (event) => {
        reject(event.target.error)
      }
    })
  }

  // ============================================================
  // 基础 CRUD 方法 (自动添加时间戳)
  // ============================================================

  /**
   * 添加数据 (自动添加 createdAt 和 updatedAt)
   */
  add(data) {
    const now = Date.now()
    data.createdAt = data.createdAt || now
    data.updatedAt = now
    return this.put(data)
  }

  /**
   * 更新数据 (自动更新 updatedAt)
   */
  update(data) {
    data.updatedAt = Date.now()
    return this.put(data)
  }

  // 添加或更新 (保留原有逻辑)
  put(data) {
    this.ensureOpen()
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite')
      const store = transaction.objectStore(this.storeName)
      const request = store.put(data)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }

  // 批量添加 (自动添加时间戳)
  addMany(dataArray) {
    const now = Date.now()
    dataArray.forEach((item) => {
      item.createdAt = item.createdAt || now
      item.updatedAt = now
    })
    return this.putMany(dataArray)
  }

  putMany(dataArray) {
    this.ensureOpen()
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite')
      const store = transaction.objectStore(this.storeName)
      const promises = dataArray.map((data) => {
        return new Promise((res, rej) => {
          const request = store.put(data)
          request.onsuccess = () => res(request.result)
          request.onerror = () => rej(request.error)
        })
      })
      Promise.all(promises).then(resolve).catch(reject)
    })
  }

  // 获取所有数据
  getAll() {
    this.ensureOpen()
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly')
      const store = transaction.objectStore(this.storeName)
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }

  // 获取单条数据
  get(id) {
    this.ensureOpen()
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly')
      const store = transaction.objectStore(this.storeName)
      const request = store.get(id)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }

  // 删除
  delete(id) {
    this.ensureOpen()
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite')
      const store = transaction.objectStore(this.storeName)
      const request = store.delete(id)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  }

  // 清空
  clear() {
    this.ensureOpen()
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite')
      const store = transaction.objectStore(this.storeName)
      const request = store.clear()
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  }

  // 获取总数
  count() {
    this.ensureOpen()
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly')
      const store = transaction.objectStore(this.storeName)
      const request = store.count()
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }

  // 关闭数据库
  close() {
    if (this.db) {
      this.db.close()
      this.ready = false
      this.db = null
    }
  }
}

export default IndexedDBHelper
