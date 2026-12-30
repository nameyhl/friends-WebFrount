import request from '@/api/index.js'

/**
 * 助手流式接口（M6）
 * 统一解析 SSE：chunk / action / clarify / awaiting_input / error / [DONE]
 * 首次对话与「回答追问后继续」共用同一套解析器，只是 url 与 body 不同。
 */
class AiApi {
  // 调用ai接口（非流式）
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

  /**
   * 通用流式请求
   * @param {*} params { url, data }
   * @param {*} handlers { onChunk, onDone, onError, onAction, onClarify, onAwaiting }
   */
  _stream({ url, data }, handlers = {}) {
    const { onChunk, onDone, onError, onAction, onClarify, onAwaiting } = handlers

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
      url,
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
                // 追问帧：直接在消息内插一张问题卡
                if (parsed.type === 'clarify' && parsed.clarifyId) {
                  onClarify?.(parsed)
                  continue
                }
                // 挂起帧：本轮结束，等用户回答，需要关闭 loading
                if (parsed.type === 'awaiting_input') {
                  onAwaiting?.(parsed)
                  continue
                }
                // 错误帧
                if (parsed.type === 'error') {
                  onError?.(parsed.content || parsed.error, parsed)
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
                  onError?.(parsed.error, parsed)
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

  /**
   * 发起对话
   * @param {*} data { userMessage, history }
   */
  callAiStream(data, onChunk, onDone, onError, onAction, onClarify, onAwaiting) {
    return this._stream(
      { url: '/aiChat/stream', data },
      { onChunk, onDone, onError, onAction, onClarify, onAwaiting },
    )
  }

  /**
   * 回答追问后继续（SSE，与 stream 同构）
   * @param {*} data { sessionId, clarifyId, answers }
   */
  resumeStream(data, onChunk, onDone, onError, onAction, onClarify, onAwaiting) {
    return this._stream(
      { url: '/aiChat/resume', data },
      { onChunk, onDone, onError, onAction, onClarify, onAwaiting },
    )
  }

  /**
   * 跳过本次追问（按空答案继续）
   * @param {string} clarifyId 问题ID
   * @param {string} sessionId 会话ID
   */
  skipClarify(clarifyId, sessionId, onChunk, onDone, onError, onAction, onClarify, onAwaiting) {
    return this._stream(
      { url: `/aiChat/clarify/${clarifyId}/skip`, data: { sessionId } },
      { onChunk, onDone, onError, onAction, onClarify, onAwaiting },
    )
  }
}

export default new AiApi()
