import { createServer } from 'node:net'

export type Received = { to: string[]; raw: string; text: string }

const decode = (raw: string): string => {
  const body = raw.slice(raw.indexOf('\r\n\r\n') + 4)
  if (/^content-transfer-encoding: base64/im.test(raw))
    return Buffer.from(body, 'base64').toString('utf8')
  const bytes = body
    .replace(/=\r\n/g, '')
    .replace(/=([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
  return Buffer.from(bytes, 'latin1').toString('utf8')
}

/** Faux serveur d'e-mails : garde les messages en mémoire, n'envoie rien. */
export async function startSmtp(port: number) {
  const received: Received[] = []
  const server = createServer((socket) => {
    let buffer = ''
    let inData = false
    let to: string[] = []
    socket.setEncoding('latin1')
    socket.on('error', () => {})
    socket.write('220 test\r\n')
    socket.on('data', (chunk) => {
      buffer += chunk
      for (;;) {
        const end = buffer.indexOf(inData ? '\r\n.\r\n' : '\r\n')
        if (end < 0) return
        const part = buffer.slice(0, end)
        buffer = buffer.slice(end + (inData ? 5 : 2))
        if (inData) {
          received.push({ to, raw: part, text: decode(part) })
          inData = false
          to = []
          socket.write('250 ok\r\n')
          continue
        }
        const recipient = /^RCPT TO:<(.+?)>/i.exec(part)?.[1]
        if (recipient) to.push(recipient)
        inData = /^DATA/i.test(part)
        socket.write(inData ? '354 ok\r\n' : /^QUIT/i.test(part) ? '221 bye\r\n' : '250 ok\r\n')
      }
    })
  })
  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve))
  return { received, close: () => new Promise((resolve) => server.close(resolve)) }
}
