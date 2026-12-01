import type { ReactNode } from 'react'
import type { Word } from '../types'

type Props = {
  index: number
  word: Word
  active?: boolean
  onSpeak?: () => void
  trailing?: ReactNode
}

export function WordRow({ index, word, active, onSpeak, trailing }: Props) {
  const reading = word.reading || word.word
  const showKanji = word.reading && word.reading !== word.word

  return (
    <article className={`word-row${active ? ' is-active' : ''}`}>
      <span className="word-index">{index}</span>
      <div className="word-main">
        <span className="reading">{reading}</span>
        {showKanji ? <span className="kanji">{word.word}</span> : null}
        <span className="meaning">{word.meaning}</span>
        <span className={`badge level-${word.level.toLowerCase()}`}>{word.level}</span>
        <span className="pos">{word.pos}</span>
      </div>
      {onSpeak ? (
        <button
          type="button"
          className="icon-btn"
          aria-label={`朗读 ${reading}`}
          onClick={onSpeak}
        >
          <SpeakerIcon />
        </button>
      ) : null}
      {trailing}
    </article>
  )
}

function SpeakerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 9v6h3.5L12 19V5L7.5 9H4z" fill="currentColor" />
      <path
        d="M15.5 8.5a4.5 4.5 0 010 7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}
