import { useEffect, useState } from 'react'
import type { Word } from '../types'

export function useWords() {
  const [words, setWords] = useState<Word[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await fetch('/data/words.json')
        if (!res.ok) throw new Error(`加载失败 (${res.status})`)
        const data = (await res.json()) as Word[]
        if (!cancelled) {
          setWords(data)
          setError(null)
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : '加载词表失败')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  return { words, loading, error }
}
