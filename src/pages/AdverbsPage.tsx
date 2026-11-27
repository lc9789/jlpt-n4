import { WordCollectionPage } from './WordCollectionPage'

export function AdverbsPage() {
  return (
    <WordCollectionPage
      title="副词"
      label="副词"
      match={(w) => w.isAdverb}
    />
  )
}
