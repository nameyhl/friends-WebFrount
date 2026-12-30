class ChatClient {
  constructor(circleId, token) {
    this.circleId = circleId
    this.token = token
    this.ws = null
    this.onMessage = null
    this.onConnected = null
    this.onError = null
    this.onUserList = null
    this.onSystem = null
    this.onKicked = null
    this.kicked = false
  }

  // 账号被其他页面顶替（单端登录），只提示一次
  notifyKicked(message) {
    if (this.kicked) return
    this.kicked = true
    if (this.onKicked) {
      this.onKicked(message || { content: '账号已在其他地方登录' })
    }
  }

  /**
   * 构造连接地址
   * 默认与页面同源、走 /ws 前缀（vite / nginx 反代到后端 3001），
   * 这样手机通过局域网 IP 打开页面时也能连上，不会指向手机自己的 localhost。
   * 需要直连后端时可用 VITE_WS_URL 覆盖，例如 ws://192.168.1.5:3001
   */
  buildUrl() {
    const token = encodeURIComponent(this.token || '')
    const override = import.meta.env?.VITE_WS_URL
    if (override) {
      return `${String(override).replace(/\/+$/, '')}/${this.circleId}?token=${token}`
    }
    // 非浏览器环境（测试/SSR）下退化为直连后端，避免取不到 location 报错
    const location = typeof window !== 'undefined' ? window.location : null
    const protocol = location?.protocol || 'http:'
    const host = location?.host || 'localhost:3001'
    const wsProtocol = protocol === 'https:' ? 'wss:' : 'ws:'
    return `${wsProtocol}//${host}/ws/${this.circleId}?token=${token}`
  }

  connect() {
    console.log('连接websocket服务器' + this.circleId)

    return new Promise((resolve, reject) => {
      const url = this.buildUrl()
      this.ws = new WebSocket(url)

      this.ws.onopen = () => {
        console.log('WebSocket 连接成功')
      }

      this.ws.onmessage = (event) => {
        const data = JSON.parse(event.data)

        switch (data.type) {
          case 'connected':
            if (this.onConnected) this.onConnected(data)
            resolve(data)
            break
          case 'message':
            if (this.onMessage) this.onMessage(data)
            break
          case 'system':
            if (this.onSystem) this.onSystem(data)
            break
          case 'userList':
            if (this.onUserList) this.onUserList(data.users)
            break
          case 'error':
            if (this.onError) this.onError(data)
            break
          case 'kicked':
            this.notifyKicked(data)
            break
        }
      }

      this.ws.onerror = (error) => {
        console.error('WebSocket 错误:', error)
        reject(error)
      }

      this.ws.onclose = (event) => {
        console.log('WebSocket 连接关闭:', event.code, event.reason)
        // 4002：服务端因同账号在别处登录而关闭了当前连接
        if (event.code === 4002) {
          this.notifyKicked({ content: event.reason || '账号已在其他地方登录' })
        }
      }
    })
  }

  sendMessage(content) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'message',
          content: content,
        }),
      )
    }
  }

  sendTyping(isTyping) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'typing',
          isTyping: isTyping,
        }),
      )
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }
}

export default ChatClient
