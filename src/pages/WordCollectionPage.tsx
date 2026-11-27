import { useEffect, useMemo, useRef, useState } from 'react'
import { LevelFilter } from '../components/LevelFilter'
import { WordRow } from '../components/WordRow'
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

type Props = {
  title: string
  label: string
  match: (word: Word) => boolean
}

export function WordCollectionPage({ title, label, match }: Props) {
  const { words, loading, error } = useWords()
  const [level, setLevel] = useState<LevelFilterValue>('all')
  const { activeId, activeIndex, playing, paused, play, playOne, pause, resume, stop } =
    useSpeechQueue()
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const items = useMemo(() => {
    return words.filter((w) => {
      if (!match(w)) return false
      if (level !== 'all' && w.level !== level) return false
      return true
    })
  }, [words, level, match])

  useEffect(() => {
    if (!activeId) return
    const el = rowRefs.current.get(activeId)
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [activeId])

  if (loading) return <p className="status">正在加载词表…</p>
  if (error) return <p className="status error">{error}</p>

  const playAll = () => {
    play(items.map(toSpeakItem))
  }

  return (
    <section className="page">
      <header className="page-header sticky-tools">
        <div>
          <h1>{title}</h1>
          <p className="subtitle">
            共 <strong>{items.length}</strong> 个{label}
            {playing ? ` · 正在朗读 ${activeIndex}/${items.length}` : ''}
          </p>
        </div>
        <div className="toolbar">
          <LevelFilter value={level} onChange={setLevel} />
          <div className="play-controls">
            {!playing ? (
              <button type="button" className="btn primary" onClick={playAll}>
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
          </div>
        </div>
      </header>

      <div className="word-list compact">
        {items.map((w, i) => (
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
            />
          </div>
        ))}
      </div>
    </section>
  )
}
