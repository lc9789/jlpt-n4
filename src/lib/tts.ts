/** Dictionary-grade remote audio first, then browser neural voices. */

type Lang = 'ja' | 'zh'

function audioUrlCandidates(text: string, lang: Lang): string[] {
  const q = encodeURIComponent(text)
  if (lang === 'ja') {
    return [
      `https://dict.youdao.com/dictvoice?audio=${q}&le=jap`,
      `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=ja&q=${q}`,
    ]
  }
  // Prefer short Chinese clip for snappy back-to-back playback
  return [
    `https://dict.youdao.com/dictvoice?audio=${q}&le=zh`,
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=zh-CN&q=${q}`,
  ]
}

function pickVoice(langPrefix: string, preferNames: string[]): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices()
  const matched = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix))
  for (const name of preferNames) {
    const hit = matched.find((v) => v.name.toLowerCase().includes(name.toLowerCase()))
    if (hit) return hit
  }
  return (
    matched.find((v) => /neural|premium|enhanced|natural|online/i.test(v.name)) ||
    matched[0] ||
    null
  )
}

let currentAudio: HTMLAudioElement | null = null
const preloadCache = new Map<string, HTMLAudioElement>()

export function stopTtsAudio() {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.onended = null
    currentAudio.onerror = null
    currentAudio.src = ''
    currentAudio = null
  }
  window.speechSynthesis.cancel()
}

function cacheKey(text: string, lang: Lang) {
  return `${lang}:${text}`
}

/** Warm remote audio in background so JA→ZH has almost no gap. */
export function preloadSpeech(text: string, lang: Lang) {
  const cleaned = text.trim().slice(0, 80)
  if (!cleaned) return
  const key = cacheKey(cleaned, lang)
  if (preloadCache.has(key)) return

  const url = audioUrlCandidates(cleaned, lang)[0]
  const audio = new Audio()
  audio.preload = 'auto'
  audio.src = url
  preloadCache.set(key, audio)
  // Keep cache bounded
  if (preloadCache.size > 40) {
    const first = preloadCache.keys().next().value
    if (first) preloadCache.delete(first)
  }
}

function playCachedOrUrl(text: string, lang: Lang): Promise<boolean> {
  const cleaned = text.trim().slice(0, 80)
  if (!cleaned) return Promise.resolve(false)

  const key = cacheKey(cleaned, lang)
  const cached = preloadCache.get(key)
  if (cached) {
    preloadCache.delete(key)
    return playElement(cached)
  }

  return (async () => {
    for (const url of audioUrlCandidates(cleaned, lang)) {
      const audio = new Audio()
      audio.preload = 'auto'
      audio.src = url
      const ok = await playElement(audio)
      if (ok) return true
    }
    return false
  })()
}

function playElement(audio: HTMLAudioElement): Promise<boolean> {
  return new Promise((resolve) => {
    stopTtsAudio()
    currentAudio = audio
    let settled = false

    const finish = (ok: boolean) => {
      if (settled) return
      settled = true
      if (currentAudio === audio) currentAudio = null
      resolve(ok)
    }

    audio.onended = () => finish(true)
    audio.onerror = () => finish(false)

    // If already loaded enough, play immediately
    const start = () => {
      void audio.play().then(() => {
        window.setTimeout(() => {
          if (!settled && (!Number.isFinite(audio.duration) || audio.duration === 0)) {
            audio.pause()
            finish(false)
          }
        }, 2500)
      }).catch(() => finish(false))
    }

    if (audio.readyState >= 2) start()
    else {
      const onReady = () => {
        audio.removeEventListener('canplay', onReady)
        start()
      }
      audio.addEventListener('canplay', onReady)
      // Fallback if canplay never fires
      window.setTimeout(() => {
        if (!settled) start()
      }, 800)
    }
  })
}

function speakBrowser(text: string, lang: 'ja-JP' | 'zh-CN'): Promise<void> {
  return new Promise((resolve) => {
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = lang
    if (lang === 'ja-JP') {
      utter.rate = 0.92
      const voice = pickVoice('ja', [
        'Kyoko',
        'O-ren',
        'Google 日本語',
        'Google日本語',
        'Haruka',
        'Ichiro',
      ])
      if (voice) utter.voice = voice
    } else {
      utter.rate = 1.05
      const voice = pickVoice('zh', [
        'Tingting',
        'Ting-Ting',
        'Mei-Jia',
        'Xiaoxiao',
        'Google 普通话',
        'Google普通话',
      ])
      if (voice) utter.voice = voice
    }
    utter.onend = () => resolve()
    utter.onerror = () => resolve()
    window.speechSynthesis.speak(utter)
  })
}

export async function speakJapanese(text: string): Promise<void> {
  const ok = await playCachedOrUrl(text, 'ja')
  if (!ok) await speakBrowser(text, 'ja-JP')
}

export async function speakChinese(text: string): Promise<void> {
  // Keep meaning short for faster, smoother playback
  const cleaned = text
    .replace(/[…·・]/g, '，')
    .split(/[，,、；;]/)[0]
    ?.trim()
  if (!cleaned) return
  const ok = await playCachedOrUrl(cleaned, 'zh')
  if (!ok) await speakBrowser(cleaned, 'zh-CN')
}

export function warmVoices() {
  window.speechSynthesis.getVoices()
}
