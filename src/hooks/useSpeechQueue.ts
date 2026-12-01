import { useCallback, useEffect, useRef, useState } from 'react'
import { preloadSpeech, speakChinese, speakJapanese, stopTtsAudio, warmVoices } from '../lib/tts'

export type SpeakItem = {
  id: string
  ja: string
  zh: string
}

function zhClip(text: string) {
  return text.replace(/[…·・]/g, '，').split(/[，,、；;]/)[0]?.trim() || ''
}

export function useSpeechQueue() {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [queueLength, setQueueLength] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const queueRef = useRef<SpeakItem[]>([])
  const indexRef = useRef(0)
  const cancelledRef = useRef(false)
  const pausedRef = useRef(false)
  const runningRef = useRef(false)

  useEffect(() => {
    warmVoices()
    const onVoices = () => warmVoices()
    window.speechSynthesis.addEventListener('voiceschanged', onVoices)
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', onVoices)
      cancelledRef.current = true
      stopTtsAudio()
    }
  }, [])

  const speakNext = useCallback(async () => {
    if (runningRef.current) return
    runningRef.current = true

    try {
      while (!cancelledRef.current) {
        while (pausedRef.current && !cancelledRef.current) {
          await new Promise((r) => setTimeout(r, 80))
        }
        if (cancelledRef.current) return

        const items = queueRef.current
        const i = indexRef.current
        if (i >= items.length) {
          setPlaying(false)
          setPaused(false)
          setActiveId(null)
          setActiveIndex(0)
          return
        }

        const item = items[i]
        const zh = zhClip(item.zh)
        setActiveId(item.id)
        setActiveIndex(i + 1)
        setPlaying(true)

        // Prefetch Chinese (and next word Japanese) while current JA plays
        preloadSpeech(zh, 'zh')
        const next = items[i + 1]
        if (next) {
          preloadSpeech(next.ja, 'ja')
          preloadSpeech(zhClip(next.zh), 'zh')
        }

        await speakJapanese(item.ja)
        if (cancelledRef.current) return

        while (pausedRef.current && !cancelledRef.current) {
          await new Promise((r) => setTimeout(r, 80))
        }
        if (cancelledRef.current) return

        // Tiny beat only — Chinese should already be preloaded
        await new Promise((r) => setTimeout(r, 40))
        if (cancelledRef.current) return

        await speakChinese(zh)
        if (cancelledRef.current) return

        while (pausedRef.current && !cancelledRef.current) {
          await new Promise((r) => setTimeout(r, 80))
        }
        if (cancelledRef.current) return

        indexRef.current += 1
        // Short gap between words
        await new Promise((r) => setTimeout(r, 90))
      }
    } finally {
      runningRef.current = false
    }
  }, [])

  const stop = useCallback(() => {
    cancelledRef.current = true
    pausedRef.current = false
    runningRef.current = false
    stopTtsAudio()
    queueRef.current = []
    indexRef.current = 0
    setQueueLength(0)
    setPlaying(false)
    setPaused(false)
    setActiveId(null)
    setActiveIndex(0)
  }, [])

  const play = useCallback(
    (items: SpeakItem[]) => {
      if (!items.length) return
      cancelledRef.current = true
      stopTtsAudio()
      cancelledRef.current = false
      pausedRef.current = false
      runningRef.current = false
      queueRef.current = items
      indexRef.current = 0
      setQueueLength(items.length)
      setPaused(false)
      setActiveIndex(0)

      // Prefetch first item immediately
      const first = items[0]
      preloadSpeech(first.ja, 'ja')
      preloadSpeech(zhClip(first.zh), 'zh')

      void speakNext()
    },
    [speakNext],
  )

  const playOne = useCallback(
    (item: SpeakItem) => {
      play([item])
    },
    [play],
  )

  const pause = useCallback(() => {
    if (!playing || paused) return
    pausedRef.current = true
    setPaused(true)
    stopTtsAudio()
  }, [playing, paused])

  const resume = useCallback(() => {
    if (!playing || !paused) return
    pausedRef.current = false
    setPaused(false)
    if (!runningRef.current) void speakNext()
  }, [playing, paused, speakNext])

  return {
    activeId,
    activeIndex,
    total: queueLength,
    playing,
    paused,
    play,
    playOne,
    pause,
    resume,
    stop,
  }
}
