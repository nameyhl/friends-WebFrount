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
  }

  connect() {
    console.log('连接websocket服务器' + this.circleId, this.token)

    return new Promise((resolve, reject) => {
      const url = `ws://localhost:3001/${this.circleId}?token=${this.token}`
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
        }
      }

      this.ws.onerror = (error) => {
        console.error('WebSocket 错误:', error)
        reject(error)
      }

      this.ws.onclose = (event) => {
        console.log('WebSocket 连接关闭:', event.code, event.reason)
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
