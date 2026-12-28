import { createContext, useContext, type ReactNode } from 'react'
import { site as defaults } from '../config/site'
import { getSettings } from '../data/api'
import { useApi } from './useApi'

export type Site = typeof defaults

const Context = createContext<Site>(defaults)

/** The shop's details from the database. Until they arrive, or if they cannot, the ones in config/site.ts are used. */
export function SiteProvider({ children }: { children: ReactNode }) {
  const { data } = useApi(getSettings)
  return <Context.Provider value={data ? { ...defaults, ...data } : defaults}>{children}</Context.Provider>
}

export const useSite = () => useContext(Context)
