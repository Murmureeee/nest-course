// 仅针对本课每条消息一行 JSON data、以 LF 或 CRLF 换行的事件流。
export function makeInbox() {
  let rest = ''
  const messages: string[] = []
  return {
    push(text: string) {
      const frames = (rest + text).replaceAll('\r\n', '\n').split('\n\n')
      rest = frames.pop() ?? ''
      for (const frame of frames) {
        const line = frame.split('\n').find((item) => item.startsWith('data:'))
        if (line) messages.push(line.slice(5))
      }
    },
    take() {
      return messages.shift()
    },
  }
}
