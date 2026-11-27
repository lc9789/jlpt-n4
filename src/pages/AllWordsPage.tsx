import { useMemo, useState } from 'react'
import { LevelFilter } from '../components/LevelFilter'
import { WordRow } from '../components/WordRow'
import { useWords } from '../hooks/useWords'
import type { LevelFilter as LevelFilterValue } from '../types'

export function AllWordsPage() {
  const { words, loading, error } = useWords()
  const [level, setLevel] = useState<LevelFilterValue>('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return words.filter((w) => {
      if (level !== 'all' && w.level !== level) return false
      if (!q) return true
      return (
        w.word.toLowerCase().includes(q) ||
        w.reading.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q) ||
        w.pos.toLowerCase().includes(q)
      )
    })
  }, [words, level, query])

  if (loading) return <p className="status">正在加载词表…</p>
  if (error) return <p className="status error">{error}</p>

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>全部单词</h1>
          <p className="subtitle">
            共 {words.length} 个 · 当前显示 {filtered.length} 个
          </p>
        </div>
        <div className="toolbar">
          <LevelFilter value={level} onChange={setLevel} />
          <label className="search">
            <span className="sr-only">搜索</span>
            <input
              type="search"
              placeholder="搜索假名 / 汉字 / 中文"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
      </header>

      <div className="word-list compact">
        {filtered.map((w, i) => (
          <WordRow key={w.id} index={i + 1} word={w} />
        ))}
      </div>
    </section>
  )
}
