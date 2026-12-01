import { useEffect, useRef, useState } from 'react'

const FEED_URL = import.meta.env.VITE_FEED_URL
const KINDS = ['market', 'wallet', 'bid-received', 'bid-sent', 'saga', 'alert']
const MAX_DELAY_MS = 30_000

export function useLiveFeed(getTicket, { enabled, max = 200 }) {
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState('connecting')
  const lastIdRef = useRef(null)

  useEffect(() => {
    if (!enabled) return undefined
    let source
    let timer
    let closed = false
    let attempt = 0

    const onEvent = (e) => {
      attempt = 0
      lastIdRef.current = e.lastEventId
      const event = JSON.parse(e.data)
      setEvents((prev) => [event, ...prev].slice(0, max))
    }

    const retry = () => {
      setStatus('reconnecting')
      const delay = Math.min(MAX_DELAY_MS, 1000 * 2 ** attempt)
      attempt += 1
      timer = setTimeout(connect, delay)
    }

    async function connect() {
      setStatus('connecting')
      try {
        const ticket = await getTicket()
        if (closed) return
        const params = new URLSearchParams({ ticket })
        if (lastIdRef.current) params.set('lastEventId', lastIdRef.current)
        source = new EventSource(`${FEED_URL}?${params}`)
        source.onopen = () => setStatus('open')
        KINDS.forEach((kind) => source.addEventListener(kind, onEvent))
        source.onerror = () => {
          source.close()
          if (!closed) retry()
        }
      } catch {
        if (!closed) retry()
      }
    }

    connect()
    return () => {
      closed = true
      clearTimeout(timer)
      source?.close()
    }
  }, [enabled, getTicket, max])

  return { events, status }
}
