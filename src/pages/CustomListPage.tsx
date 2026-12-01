import { useEffect, useMemo, useRef, useState } from 'react'
import { LevelFilter } from '../components/LevelFilter'
import { WordRow } from '../components/WordRow'
import { useCustomList } from '../hooks/useCustomList'
import { useSpeechQueue } from '../hooks/useSpeechQueue'
import { useWords } from '../hooks/useWords'
import type { LevelFilter as LevelFilterValue, Word } from '../types'

function toSpeakItem(word: Word) {
  return {
    id: word.id,
    ja: word.reading || word.word,
    zh: word.meaning,
  }
}

export function CustomListPage() {
  const { words, loading, error } = useWords()
  const { ids, ready, has, toggle, remove, clear } = useCustomList()
  const [mode, setMode] = useState<'list' | 'pick'>('list')
  const [level, setLevel] = useState<LevelFilterValue>('all')
  const [query, setQuery] = useState('')
  const { activeId, activeIndex, playing, paused, play, playOne, pause, resume, stop } =
    useSpeechQueue()
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const byId = useMemo(() => {
    const map = new Map<string, Word>()
    for (const w of words) map.set(w.id, w)
    return map
  }, [words])

  const selected = useMemo(() => {
    return ids.map((id) => byId.get(id)).filter((w): w is Word => Boolean(w))
  }, [ids, byId])

  const pickCandidates = useMemo(() => {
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

  useEffect(() => {
    if (!activeId) return
    rowRefs.current.get(activeId)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [activeId])

  if (loading || !ready) return <p className="status">正在加载词表…</p>
  if (error) return <p className="status error">{error}</p>

  return (
    <section className="page">
      <header className="page-header sticky-tools">
        <div>
          <h1>自选</h1>
          <p className="subtitle">
            已选 <strong>{selected.length}</strong> 个
            {playing ? ` · 正在朗读 ${activeIndex}/${selected.length}` : ' · 保存在本机'}
          </p>
        </div>
        <div className="toolbar">
          <div className="segmented" role="group" aria-label="模式">
            <button
              type="button"
              className={mode === 'list' ? 'seg active' : 'seg'}
              onClick={() => setMode('list')}
            >
              我的列表
            </button>
            <button
              type="button"
              className={mode === 'pick' ? 'seg active' : 'seg'}
              onClick={() => {
                stop()
                setMode('pick')
              }}
            >
              挑选单词
            </button>
          </div>

          {mode === 'list' ? (
            <div className="play-controls">
              {!playing ? (
                <button
                  type="button"
                  className="btn primary"
                  disabled={!selected.length}
                  onClick={() => play(selected.map(toSpeakItem))}
                >
                  朗读全部
                </button>
              ) : (
                <>
                  {paused ? (
                    <button type="button" className="btn primary" onClick={resume}>
                      继续
                    </button>
                  ) : (
                    <button type="button" className="btn" onClick={pause}>
                      暂停
                    </button>
                  )}
                  <button type="button" className="btn danger" onClick={stop}>
                    停止
                  </button>
                </>
              )}
              {selected.length > 0 ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    if (window.confirm('清空自选列表？')) clear()
                  }}
                >
                  清空
                </button>
              ) : null}
            </div>
          ) : (
            <>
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
            </>
          )}
        </div>
      </header>

      {mode === 'list' ? (
        selected.length === 0 ? (
          <div className="empty-hint">
            <p>还没有自选单词。</p>
            <button type="button" className="btn primary" onClick={() => setMode('pick')}>
              去挑选
            </button>
          </div>
        ) : (
          <div className="word-list compact">
            {selected.map((w, i) => (
              <div
                key={w.id}
                ref={(node) => {
                  if (node) rowRefs.current.set(w.id, node)
                  else rowRefs.current.delete(w.id)
                }}
              >
                <WordRow
                  index={i + 1}
                  word={w}
                  active={activeId === w.id}
                  onSpeak={() => playOne(toSpeakItem(w))}
                  trailing={
                    <button
                      type="button"
                      className="icon-btn danger-btn"
                      aria-label={`移除 ${w.word}`}
                      onClick={() => remove(w.id)}
                    >
                      ×
                    </button>
                  }
                />
              </div>
            ))}
          </div>
        )
      ) : (
        <>
          <p className="count">点选加入 / 取消 · 显示 {pickCandidates.length} 个</p>
          <div className="word-list compact">
            {pickCandidates.map((w, i) => {
              const selectedWord = has(w.id)
              return (
                <div
                  key={w.id}
                  className={`pick-row${selectedWord ? ' is-picked' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => toggle(w.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      toggle(w.id)
                    }
                  }}
                >
                  <span className={`check${selectedWord ? ' on' : ''}`} aria-hidden="true">
                    {selectedWord ? '✓' : ''}
                  </span>
                  <div className="pick-word">
                    <WordRow index={i + 1} word={w} />
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
