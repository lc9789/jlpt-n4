import { WordCollectionPage } from './WordCollectionPage'

export function AdjectivesPage() {
  return (
    <WordCollectionPage
      title="形容词"
      label="形容词"
      match={(w) => w.isAdjective}
    />
  )
}
