// Live updates with Server-Sent Events. Events carry only a topic name, never data,
// so listening reveals nothing. Each client re-fetches what its own role may see.
const clients = new Set()

export function sseHandler(req, res) {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' })
  res.flushHeaders()
  res.write('retry: 2000\n\n')
  clients.add(res)
  const ping = setInterval(() => res.write(': ping\n\n'), 25_000)
  req.on('close', () => { clearInterval(ping); clients.delete(res) })
}

export function publish(...topics) {
  const msg = `data: ${JSON.stringify({ topics, ts: Date.now() })}\n\n`
  for (const c of clients) c.write(msg)
}
