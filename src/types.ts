export type Level = 'N4' | 'N5'

export interface Word {
  id: string
  level: Level
  number: number
  word: string
  reading: string
  meaning: string
  pos: string
  isVerb: boolean
  isAdjective: boolean
  isAdverb: boolean
}

export type LevelFilter = 'all' | Level
