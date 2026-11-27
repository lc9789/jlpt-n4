import type { LevelFilter as LevelFilterValue } from '../types'

const OPTIONS: { value: LevelFilterValue; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'N5', label: 'N5' },
  { value: 'N4', label: 'N4' },
]

type Props = {
  value: LevelFilterValue
  onChange: (value: LevelFilterValue) => void
}

export function LevelFilter({ value, onChange }: Props) {
  return (
    <div className="segmented" role="group" aria-label="级别筛选">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={value === opt.value ? 'seg active' : 'seg'}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
