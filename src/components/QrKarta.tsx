import { Check, Copy, Download } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useState, type ReactNode } from 'react'
import { formatKc, type Platba } from '../lib/platba'

interface Props {
  nadpis: string
  ikona: ReactNode
  platba: Platba | null
  ucet: string
  nazevSouboru: string
  prazdno: ReactNode
}

export function QrKarta({ nadpis, ikona, platba, ucet, nazevSouboru, prazdno }: Props) {
  const [svg, setSvg] = useState('')

  useEffect(() => {
    let zruseno = false
    if (!platba) return
    QRCode.toString(platba.spayd, { type: 'svg', errorCorrectionLevel: 'M', margin: 1 }).then((s) => {
      if (!zruseno) setSvg(s)
    })
    return () => {
      zruseno = true
    }
  }, [platba])

  const stahnout = async () => {
    if (!platba) return
    const url = await QRCode.toDataURL(platba.spayd, { errorCorrectionLevel: 'M', margin: 2, width: 600 })
    const a = document.createElement('a')
    a.href = url
    a.download = nazevSouboru
    a.click()
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 print:break-inside-avoid print:shadow-none">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-neutral-900">
        <span className="text-obec-red">{ikona}</span>
        {nadpis}
      </h2>

      {!platba ? (
        <div className="rounded-xl border-2 border-dashed border-neutral-200 p-6 text-center text-sm text-neutral-500">
          {prazdno}
        </div>
      ) : (
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <figure className="mx-auto shrink-0 text-center sm:mx-0">
            <div
              className="size-48 rounded-lg bg-white p-1 ring-1 ring-neutral-200 [&>svg]:size-full"
              role="img"
              aria-label={`QR platba ${nadpis}, ${formatKc(platba.castka)}`}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
            <figcaption className="mt-1 text-xs font-semibold tracking-wide text-neutral-500">QR Platba</figcaption>
          </figure>

          <div className="min-w-0 flex-1">
            <p className="text-3xl font-extrabold text-neutral-900">{formatKc(platba.castka)}</p>

            <dl className="mt-3 space-y-1.5 text-sm">
              <Radek popis="Účet" hodnota={ucet} />
              <Radek popis="Var. symbol" hodnota={platba.vs} />
              <Radek popis="Zpráva" hodnota={platba.zprava} kopirovat={false} />
            </dl>

            <ul className="mt-3 space-y-0.5 border-t border-neutral-100 pt-2 text-xs text-neutral-500">
              {platba.polozky.map((p) => (
                <li key={p.popis} className="flex justify-between gap-2">
                  <span>
                    {p.popis}: {p.pocet} × {formatKc(p.sazba)}
                  </span>
                  <span className="whitespace-nowrap">{formatKc(p.celkem)}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={stahnout}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 px-3 py-1.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-200 print:hidden"
            >
              <Download className="size-4" /> Stáhnout QR kód
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

function Radek({ popis, hodnota, kopirovat = true }: { popis: string; hodnota: string; kopirovat?: boolean }) {
  const [hotovo, setHotovo] = useState(false)
  const kopiruj = async () => {
    try {
      await navigator.clipboard.writeText(hodnota)
      setHotovo(true)
      setTimeout(() => setHotovo(false), 1500)
    } catch {
      /* schránka nedostupná – nevadí */
    }
  }
  return (
    <div className="flex items-center gap-2">
      <dt className="w-24 shrink-0 text-neutral-500">{popis}</dt>
      <dd className="min-w-0 font-semibold break-words text-neutral-900">{hodnota}</dd>
      {kopirovat && (
        <button
          type="button"
          onClick={kopiruj}
          className="ml-auto rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 print:hidden"
          title={`Kopírovat ${popis.toLowerCase()}`}
          aria-label={`Kopírovat ${popis.toLowerCase()}`}
        >
          {hotovo ? <Check className="size-4 text-obec-green" /> : <Copy className="size-4" />}
        </button>
      )}
    </div>
  )
}
