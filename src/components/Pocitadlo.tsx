import { Minus, Plus } from 'lucide-react'
import { useId, type ReactNode } from 'react'

interface Props {
  popis: ReactNode
  napoveda?: ReactNode
  hodnota: number
  onChange: (n: number) => void
  max?: number
}

/** Číselný vstup s tlačítky −/+ (pohodlné na mobilu). */
export function Pocitadlo({ popis, napoveda, hodnota, onChange, max = 20 }: Props) {
  const id = useId()
  const nastav = (n: number) => onChange(Math.min(max, Math.max(0, Number.isFinite(n) ? Math.trunc(n) : 0)))
  const tlacitko =
    'grid size-10 place-items-center rounded-lg bg-neutral-100 text-neutral-700 hover:bg-neutral-200 disabled:opacity-40'

  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="text-sm">
        <span className="font-semibold text-neutral-900">{popis}</span>
        {napoveda && <span className="block text-xs text-neutral-500">{napoveda}</span>}
      </label>
      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" className={tlacitko} onClick={() => nastav(hodnota - 1)} disabled={hodnota <= 0} aria-label="Ubrat">
          <Minus className="size-4" />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={max}
          value={hodnota}
          onChange={(e) => nastav(e.target.valueAsNumber)}
          onFocus={(e) => e.target.select()}
          className="h-10 w-14 rounded-lg border border-neutral-300 text-center text-lg font-bold text-neutral-900 focus:border-obec-red focus:ring-2 focus:ring-obec-red/20 focus:outline-none"
        />
        <button type="button" className={tlacitko} onClick={() => nastav(hodnota + 1)} disabled={hodnota >= max} aria-label="Přidat">
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  )
}
