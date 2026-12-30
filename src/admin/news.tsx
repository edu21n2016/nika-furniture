// Tells every page of the admin how many new orders wait. Asked once a minute, and only while somebody looks at it.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { getOrderNews, troubleOf } from './api'
import type { OrderNews } from './types'

const Context = createContext<{ news: OrderNews | null; refresh: () => void }>({ news: null, refresh: () => undefined })
export const useNews = () => useContext(Context)

export function NewsProvider({ onOut, children }: { /** The login is over. */ onOut: () => void; children: ReactNode }) {
  const { pathname } = useLocation()
  const [news, setNews] = useState<OrderNews | null>(null)
  // When it does not work, the last number stays; the page itself shows what is wrong. After the login nothing stays on the screen.
  const refresh = useCallback(() => void getOrderNews().then(setNews, (error) => troubleOf(error) === 'out' && onOut()), [onOut])
  useEffect(refresh, [refresh, pathname])
  useEffect(() => {
    const look = () => document.visibilityState === 'visible' && refresh()
    const timer = window.setInterval(look, 60_000)
    document.addEventListener('visibilitychange', look)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [refresh])
  const value = useMemo(() => ({ news, refresh }), [news, refresh])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
