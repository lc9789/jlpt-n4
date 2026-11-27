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

export function stopTtsAudio() {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.src = ''
    currentAudio = null
  }
  window.speechSynthesis.cancel()
}

function playAudioUrl(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    stopTtsAudio()
    const audio = new Audio()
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
    audio.src = url

    void audio
      .play()
      .then(() => {
        // If metadata never arrives, treat as failure
        window.setTimeout(() => {
          if (!settled && (!Number.isFinite(audio.duration) || audio.duration === 0)) {
            audio.pause()
            finish(false)
          }
        }, 3500)
      })
      .catch(() => finish(false))
  })
}

async function playRemoteAudio(text: string, lang: Lang): Promise<boolean> {
  const cleaned = text.trim().slice(0, 80)
  if (!cleaned) return false
  for (const url of audioUrlCandidates(cleaned, lang)) {
    const ok = await playAudioUrl(url)
    if (ok) return true
  }
  return false
}

function speakBrowser(text: string, lang: 'ja-JP' | 'zh-CN'): Promise<void> {
  return new Promise((resolve) => {
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = lang
    if (lang === 'ja-JP') {
      utter.rate = 0.85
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
      utter.rate = 0.95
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
  const ok = await playRemoteAudio(text, 'ja')
  if (!ok) await speakBrowser(text, 'ja-JP')
}

export async function speakChinese(text: string): Promise<void> {
  const cleaned = text.replace(/[…·・]/g, '，').trim()
  if (!cleaned) return
  const ok = await playRemoteAudio(cleaned, 'zh')
  if (!ok) await speakBrowser(cleaned, 'zh-CN')
}

export function warmVoices() {
  window.speechSynthesis.getVoices()
}
