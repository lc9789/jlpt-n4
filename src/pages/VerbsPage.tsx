import { WordCollectionPage } from './WordCollectionPage'

export function VerbsPage() {
  return (
    <WordCollectionPage
      title="动词"
      label="动词"
      match={(w) => w.isVerb}
    />
  )
}
