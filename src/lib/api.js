import { useCallback, useEffect, useRef, useState } from 'react'

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

export async function api(path, { method = 'GET', body, query } = {}) {
  const url = '/api' + path + (query ? `?${new URLSearchParams(query)}` : '')
  const r = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (r.status === 204) return null
  const data = r.headers.get('content-type')?.includes('json') ? await r.json() : await r.text()
  if (!r.ok) throw new ApiError(r.status, data?.error ?? 'Request failed')
  return data
}

// ---- Live updates (Server-Sent Events). One connection per window. ----
const subs = new Set()
let source = null
function connect() {
  if (source) return
  source = new EventSource('/api/events')
  source.onmessage = (e) => {
    try {
      const { topics } = JSON.parse(e.data)
      subs.forEach((s) => { if (topics.some((t) => s.topics.includes(t))) s.cb(topics) })
    } catch { /* ignore */ }
  }
}

export function useLiveTopics(topics, cb) {
  const ref = useRef(cb)
  useEffect(() => { ref.current = cb })
  const key = topics.join(',')
  useEffect(() => {
    connect()
    const sub = { topics: key.split(','), cb: (t) => ref.current(t) }
    subs.add(sub)
    return () => subs.delete(sub)
  }, [key])
}

// Fetch data and re-fetch automatically whenever one of the topics changes on the server.
export function useLive(path, topics, { enabled = true, query } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const qs = query ? JSON.stringify(query) : ''
  const load = useCallback(async () => {
    if (!enabled || !path) return
    try {
      const data = await api(path, { query: qs ? JSON.parse(qs) : undefined })
      setState({ data, error: null, loading: false })
    } catch (error) {
      setState((s) => ({ ...s, error, loading: false }))
    }
  }, [path, enabled, qs])
  useEffect(() => { load() }, [load])
  useLiveTopics([...topics, 'reset'], load)
  return { ...state, reload: load }
}
