import request from '@/api/index.js'

class AiApi {
  // 调用ai接口
  callAi(data) {
    return request({
      url: '/aiChat/auto',
      method: 'post',
      data,
    })
  }

  // 取消待确认操作
  cancelAction(actionId) {
    return request({
      url: `/aiChat/action/${actionId}/cancel`,
      method: 'put',
    })
  }

  // 流式响应 - 修复版本
  callAiStream(data, onChunk, onDone, onError, onAction) {
    let processedLength = 0 // 记录已处理的偏移量
    let buffer = '' // 保存不完整的行
    let receivedChunk = false
    let finished = false

    const finalize = () => {
      if (finished) return
      finished = true
      onDone?.()
    }

    return request({
      url: '/aiChat/stream',
      method: 'post',
      data,
      timeout: 600000,
      responseType: 'text',
      onDownloadProgress: (progressEvent) => {
        try {
          // 获取累积的响应文本
          let responseText = ''
          if (progressEvent.event?.target) {
            responseText = progressEvent.event.target.responseText || ''
          } else if (progressEvent.currentTarget) {
            responseText = progressEvent.currentTarget.responseText || ''
          } else if (progressEvent.target) {
            responseText = progressEvent.target.responseText || ''
          }

          if (!responseText) return

          // 只处理增量部分
          const newData = responseText.slice(processedLength)
          processedLength = responseText.length

          if (!newData) return

          // 合并到 buffer，处理完整的行
          buffer += newData
          const lines = buffer.split('\n')
          buffer = lines.pop() || '' // 保留最后不完整的行

          for (const line of lines) {
            const trimmedLine = line.trim()
            if (!trimmedLine) continue

            if (trimmedLine.startsWith('data: ')) {
              const dataStr = trimmedLine.slice(6).trim()

              if (dataStr === '[DONE]') {
                finalize()
                return
              }

              try {
                const parsed = JSON.parse(dataStr)
                // 待确认操作帧
                if (parsed.type === 'action' && parsed.actionId) {
                  onAction?.(parsed)
                  continue
                }
                // 错误帧
                if (parsed.type === 'error') {
                  onError?.(parsed.content || parsed.error)
                  continue
                }
                // 结束帧：内容已通过 chunk 增量下发，避免重复拼接
                if (parsed.done) {
                  if (!receivedChunk && parsed.content) onChunk?.(parsed.content)
                  continue
                }
                if (parsed.chunk) {
                  receivedChunk = true
                  onChunk?.(parsed.chunk)
                }
                if (parsed.error) {
                  onError?.(parsed.error)
                }
              } catch (e) {
                console.warn('解析数据失败:', dataStr, e)
              }
            }
          }
        } catch (error) {
          console.error('处理流式数据时出错:', error)
          onError?.(error.message)
        }
      },
    })
      .catch((error) => {
        onError?.(error?.message || '助手暂时不可用，请稍后重试')
      })
      .finally(() => {
        if (!finished) finalize()
      })
  }
  // 使用 Fetch API 实现流式响应（更稳定）
  async callAiStreamWithFetch(data, onChunk, onDone, onError) {
    try {
      const response = await fetch('/api/aiChat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // 如果需要认证，添加 token
          // 'Authorization': `Bearer ${yourToken}`
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()

        if (done) {
          onDone?.()
          break
        }

        const chunk = decoder.decode(value, { stream: true })
        buffer += chunk

        // 处理完整的数据行
        const lines = buffer.split('\n')
        buffer = lines.pop() || '' // 保留最后不完整的行

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim()
            console.log(dataStr)

            if (dataStr === '[DONE]') {
              onDone?.()
              return
            }

            try {
              const parsed = JSON.parse(dataStr)
              if (parsed.chunk) {
                onChunk?.(parsed.chunk)
              }
              if (parsed.error) {
                onError?.(parsed.error)
              }
            } catch (e) {
              console.warn('解析失败:', dataStr)
            }
          }
        }
      }
    } catch (error) {
      console.error('流式请求失败:', error)
      onError?.(error.message)
    }
  }
}

export default new AiApi()
