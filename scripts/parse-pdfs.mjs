import { createRequire } from 'node:module'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const pdf = require('pdf-parse')

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const dictDir = path.join(root, 'dictionaries')
const outPath = path.join(root, 'public', 'data', 'words.json')

const FILES = [
  { file: 'n5-1.pdf', level: 'N5' },
  { file: 'n5-2.pdf', level: 'N5' },
  { file: 'n4-1.pdf', level: 'N4' },
  { file: 'n4-2.pdf', level: 'N4' },
]

function isVerb(pos) {
  const cleaned = pos
    .replace(/\s/g, '')
    .replace(/形容动词/g, '')
    .replace(/形容動詞/g, '')
    .replace(/感动词/g, '')
    .replace(/感動詞/g, '')
  return /动词|動詞|他动|自动|自他动|他動|自動|自他動/.test(cleaned)
}

function isAdjective(pos) {
  const p = pos.replace(/\s/g, '')
  // い形容词 / な形容词（形容动词）
  if (/な形容词|な形容|形容动词|形容動詞/.test(p)) return true
  if (/形容词|形容詞/.test(p)) return true
  // PDF 截断：单独「形容」
  if (p === '形容') return true
  return false
}

function isAdverb(pos) {
  const p = pos.replace(/\s/g, '')
  return /副词|副詞/.test(p)
}

function splitWordReading(jp) {
  const m = jp.match(/^(.+?)\s*\(([^)]+)\)\s*$/)
  if (m) return { word: m[1].trim(), reading: m[2].trim() }
  return { word: jp.trim(), reading: '' }
}

function splitMeaningPos(line) {
  if (line.includes(' / ')) {
    const idx = line.lastIndexOf(' / ')
    return {
      meaning: line.slice(0, idx).trim(),
      pos: line.slice(idx + 3).trim(),
    }
  }
  if (line.includes('/')) {
    const idx = line.lastIndexOf('/')
    return {
      meaning: line.slice(0, idx).trim(),
      pos: line.slice(idx + 1).trim(),
    }
  }
  return null
}

function parseEntries(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const entries = []

  for (let i = 0; i < lines.length; i++) {
    const numMatch = lines[i].match(/^(\d+)$/)
    if (!numMatch) continue

    const jp = lines[i + 1]
    const meaningLine = lines[i + 2]
    if (!jp || !meaningLine) continue
    if (/^\d+$/.test(jp)) continue

    const meaningPos = splitMeaningPos(meaningLine)
    if (!meaningPos) continue

    const { word, reading } = splitWordReading(jp.replace(/\s+/g, ' ').trim())
    if (!word || !meaningPos.meaning) continue

    entries.push({
      number: Number(numMatch[1]),
      word,
      reading,
      meaning: meaningPos.meaning,
      pos: meaningPos.pos,
    })
    i += 2
  }

  return entries
}

async function extractPdf(filePath) {
  const buffer = await readFile(filePath)
  const data = await pdf(buffer)
  return data.text || ''
}

async function main() {
  const entries = []
  const seen = new Set()

  for (const { file, level } of FILES) {
    const filePath = path.join(dictDir, file)
    const text = await extractPdf(filePath)
    const parsed = parseEntries(text)
    let count = 0

    for (const item of parsed) {
      const id = `${level}-${item.number}`
      if (seen.has(id)) continue
      seen.add(id)

      entries.push({
        id,
        level,
        number: item.number,
        word: item.word,
        reading: item.reading,
        meaning: item.meaning,
        pos: item.pos,
        isVerb: isVerb(item.pos),
        isAdjective: isAdjective(item.pos),
        isAdverb: isAdverb(item.pos),
      })
      count += 1
    }

    console.log(`${file}: ${count} words`)
  }

  entries.sort((a, b) => {
    if (a.level !== b.level) return a.level === 'N5' ? -1 : 1
    return a.number - b.number
  })

  await mkdir(path.dirname(outPath), { recursive: true })
  await writeFile(outPath, JSON.stringify(entries, null, 2), 'utf8')

  const verbs = entries.filter((w) => w.isVerb).length
  const adjectives = entries.filter((w) => w.isAdjective).length
  const adverbs = entries.filter((w) => w.isAdverb).length
  console.log(
    `Wrote ${entries.length} words (${verbs} verbs, ${adjectives} adjectives, ${adverbs} adverbs) -> ${path.relative(root, outPath)}`,
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
