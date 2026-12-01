import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'jlpt-custom-word-ids'

function readIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((x): x is string => typeof x === 'string')
  } catch {
    return []
  }
}

function writeIds(ids: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
}

export function useCustomList() {
  const [ids, setIds] = useState<string[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setIds(readIds())
    setReady(true)
  }, [])

  const persist = useCallback((next: string[]) => {
    setIds(next)
    writeIds(next)
  }, [])

  const has = useCallback((id: string) => ids.includes(id), [ids])

  const toggle = useCallback(
    (id: string) => {
      if (ids.includes(id)) persist(ids.filter((x) => x !== id))
      else persist([...ids, id])
    },
    [ids, persist],
  )

  const add = useCallback(
    (id: string) => {
      if (ids.includes(id)) return
      persist([...ids, id])
    },
    [ids, persist],
  )

  const remove = useCallback(
    (id: string) => {
      persist(ids.filter((x) => x !== id))
    },
    [ids, persist],
  )

  const clear = useCallback(() => {
    persist([])
  }, [persist])

  const move = useCallback(
    (id: string, direction: -1 | 1) => {
      const i = ids.indexOf(id)
      if (i < 0) return
      const j = i + direction
      if (j < 0 || j >= ids.length) return
      const next = [...ids]
      ;[next[i], next[j]] = [next[j], next[i]]
      persist(next)
    },
    [ids, persist],
  )

  return { ids, ready, has, toggle, add, remove, clear, move }
}
