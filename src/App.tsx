import { CalendarClock, Dog, Home, Info, Printer, Recycle, ShieldCheck, Trash2 } from 'lucide-react'
import { useId, useMemo, useState, type ReactNode } from 'react'
import { Pocitadlo } from './components/Pocitadlo'
import { QrKarta } from './components/QrKarta'
import { config } from './lib/config'
import {
  formatDatum,
  formatKc,
  formatUcet,
  maxDelkaCisla,
  platbaOdpad,
  platbaPes,
  type DruhCisla,
  type TypObjektu,
  type Vstup,
} from './lib/platba'

const vychozi: Vstup = {
  castIndex: 0,
  typObjektu: 'trvaly',
  druhCisla: 'cp',
  cislo: '',
  pocetZakladni: 1,
  pocetSnizena: 0,
  pocetPsu: 0,
}

export default function App() {
  const [v, setV] = useState<Vstup>(vychozi)
  const zmen = <K extends keyof Vstup>(k: K, hodnota: Vstup[K]) => setV((s) => ({ ...s, [k]: hodnota }))
  const cisloId = useId()

  const cast = config.castiObce[v.castIndex]
  const maxCislo = Math.min(maxDelkaCisla(cast, config.odpad.koncovkaVS), maxDelkaCisla(cast, config.pes.koncovkaVS))

  const chybaCisla = useMemo(() => {
    const c = v.cislo.trim()
    if (c === '') return 'Vyplňte číslo domu.'
    if (!/^\d+$/.test(c)) return 'Zadejte jen číslice.'
    if (Number(c) === 0) return 'Číslo domu nemůže být 0.'
    if (String(Number(c)).length > maxCislo) return `Číslo domu může mít nejvýše ${maxCislo} číslice.`
    return null
  }, [v.cislo, maxCislo])

  const odpad = useMemo(() => (chybaCisla ? null : platbaOdpad(config, v)), [v, chybaCisla])
  const pes = useMemo(() => (chybaCisla ? null : platbaPes(config, v)), [v, chybaCisla])
  const ucet = formatUcet(config)
  const souborSuffix = `${cast.zkratka}-${v.cislo}`.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

  const prazdnoBezCisla = 'QR kód se zobrazí po vyplnění čísla domu.'

  return (
    <div className="min-h-screen">
      {/* Hlavička */}
      <header className="bg-obec-red text-white print:bg-white print:text-neutral-900">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-5">
          <img src="./erb.png" alt="Znak městyse" className="size-14 shrink-0 drop-shadow sm:size-16" />
          <div>
            <a href={config.obec.web} className="text-sm font-semibold opacity-90 hover:underline">
              {config.obec.nazev}
            </a>
            <h1 className="text-2xl leading-tight font-extrabold sm:text-3xl">Poplatky {config.rok} – platba QR kódem</h1>
          </div>
        </div>
        <div className="h-1.5 bg-obec-yellow print:hidden" />
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {/* Splatnost */}
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-obec-red/20 bg-white p-4 shadow-sm">
          <CalendarClock className="mt-0.5 size-6 shrink-0 text-obec-red" />
          <div>
            <p className="font-bold text-neutral-900">
              Splatnost poplatků za odpad a psa je <span className="text-obec-red">{formatDatum(config.splatnost)}</span>
            </p>
            <p className="text-sm text-neutral-600">
              Vyplňte formulář, naskenujte QR kód v mobilní aplikaci své banky a platbu odešlete. Za odpad a za psa jsou dvě
              samostatné platby, protože mají jiný variabilní symbol.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          {/* Formulář */}
          <form
            className="space-y-6 self-start rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 print:hidden"
            onSubmit={(e) => e.preventDefault()}
            noValidate
          >
            <Skupina nazev="Část obce">
              <Prepinac
                moznosti={config.castiObce.map((c, i) => ({ hodnota: i, popis: c.nazev }))}
                hodnota={v.castIndex}
                onChange={(i) => zmen('castIndex', i)}
              />
            </Skupina>

            <Skupina nazev="Nemovitost">
              <Prepinac<TypObjektu>
                moznosti={[
                  { hodnota: 'trvaly', popis: 'Trvale obydlený dům' },
                  { hodnota: 'rekreacni', popis: 'Rekreační objekt' },
                ]}
                hodnota={v.typObjektu}
                onChange={(t) => zmen('typObjektu', t)}
              />
              <div className="mt-3 flex gap-2">
                <Prepinac<DruhCisla>
                  maly
                  moznosti={[
                    { hodnota: 'cp', popis: 'č. popisné' },
                    { hodnota: 'ce', popis: 'č. evidenční' },
                  ]}
                  hodnota={v.druhCisla}
                  onChange={(d) => zmen('druhCisla', d)}
                />
                <div className="flex-1">
                  <label htmlFor={cisloId} className="sr-only">
                    Číslo domu
                  </label>
                  <input
                    id={cisloId}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="např. 181"
                    value={v.cislo}
                    onChange={(e) => zmen('cislo', e.target.value.replace(/\D/g, ''))}
                    aria-invalid={!!chybaCisla && v.cislo !== ''}
                    aria-describedby={`${cisloId}-chyba`}
                    className="h-10 w-full rounded-lg border border-neutral-300 px-3 text-lg font-bold text-neutral-900 focus:border-obec-red focus:ring-2 focus:ring-obec-red/20 focus:outline-none aria-invalid:border-obec-red"
                  />
                </div>
              </div>
              {chybaCisla && v.cislo !== '' && (
                <p id={`${cisloId}-chyba`} className="mt-1.5 text-sm font-semibold text-obec-red">
                  {chybaCisla}
                </p>
              )}
            </Skupina>

            <Skupina nazev="Odpad" ikona={<Trash2 className="size-4" />}>
              {v.typObjektu === 'rekreacni' ? (
                <p className="rounded-lg bg-neutral-50 p-3 text-sm">
                  Rekreační objekt platí paušálně <strong>{formatKc(config.odpad.sazbaRekreacniObjekt)}</strong>.
                </p>
              ) : (
                <div className="space-y-3">
                  <Pocitadlo
                    popis="Trvale žijící osoby bez slevy"
                    napoveda={formatKc(config.odpad.sazbaZakladni) + ' / osoba'}
                    hodnota={v.pocetZakladni}
                    onChange={(n) => zmen('pocetZakladni', n)}
                  />
                  <Pocitadlo
                    popis="Trvale žijící osoby se slevou"
                    napoveda={`${config.odpad.popisSlevy} – ${formatKc(config.odpad.sazbaSnizena)} / osoba`}
                    hodnota={v.pocetSnizena}
                    onChange={(n) => zmen('pocetSnizena', n)}
                  />
                </div>
              )}
            </Skupina>

            <Skupina nazev="Pes" ikona={<Dog className="size-4" />}>
              <Pocitadlo
                popis="Počet psů"
                napoveda={`1. pes ${formatKc(config.pes.sazbaPrvni)}, každý další ${formatKc(config.pes.sazbaDalsi)}`}
                hodnota={v.pocetPsu}
                onChange={(n) => zmen('pocetPsu', n)}
              />
            </Skupina>

            <p className="flex items-start gap-2 text-xs text-neutral-500">
              <ShieldCheck className="size-4 shrink-0 text-obec-green" />
              Nezadáváte žádné osobní údaje. Vše se počítá jen ve vašem prohlížeči a nikam se neodesílá.
            </p>
          </form>

          {/* Výsledné platby */}
          <div className="space-y-6 lg:sticky lg:top-4 lg:self-start">
            <QrKarta
              nadpis={`Poplatek za odpad ${config.rok}`}
              ikona={<Recycle className="size-5" />}
              platba={odpad}
              ucet={ucet}
              nazevSouboru={`qr-odpad-${config.rok}-${souborSuffix}.png`}
              prazdno={chybaCisla ? prazdnoBezCisla : 'Zadejte alespoň jednu osobu.'}
            />
            <QrKarta
              nadpis={`Poplatek ze psa ${config.rok}`}
              ikona={<Dog className="size-5" />}
              platba={pes}
              ucet={ucet}
              nazevSouboru={`qr-pes-${config.rok}-${souborSuffix}.png`}
              prazdno={chybaCisla ? prazdnoBezCisla : 'Bez psa se poplatek ze psa neplatí.'}
            />
            {(odpad || pes) && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-obec-red px-4 py-2 font-semibold text-white hover:bg-obec-red-dark print:hidden"
              >
                <Printer className="size-4" /> Vytisknout
              </button>
            )}
          </div>
        </div>

        {/* Další informace */}
        {config.informace.length > 0 && (
          <section className="mt-10 print:hidden">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-neutral-900">
              <Info className="size-5 text-obec-green" /> Další poplatky
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {config.informace.map((blok) => (
                <article key={blok.nadpis} className="rounded-2xl border-l-4 border-obec-green bg-white p-4 shadow-sm">
                  <h3 className="mb-1.5 font-bold text-neutral-900">{blok.nadpis}</h3>
                  {blok.odstavce.map((o, i) => (
                    <p key={i} className="text-sm leading-relaxed">
                      {o}
                    </p>
                  ))}
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="mt-6 border-t border-neutral-200 bg-white py-6 text-center text-sm text-neutral-500 print:hidden">
        <p className="flex items-center justify-center gap-1.5">
          <Home className="size-4" />
          <a href={config.obec.web} className="hover:text-obec-red hover:underline">
            {config.obec.nazev}
          </a>
          · účet {ucet}
        </p>
      </footer>
    </div>
  )
}

function Skupina({ nazev, ikona, children }: { nazev: string; ikona?: ReactNode; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-neutral-500 uppercase">
        {ikona}
        {nazev}
      </legend>
      {children}
    </fieldset>
  )
}

interface PrepinacProps<T> {
  moznosti: { hodnota: T; popis: string }[]
  hodnota: T
  onChange: (h: T) => void
  maly?: boolean
}

/** Skupina přepínacích tlačítek (radio) – na mobilu lépe ovladatelná než select. */
function Prepinac<T extends string | number>({ moznosti, hodnota, onChange, maly }: PrepinacProps<T>) {
  const jmeno = useId()
  return (
    <div className={`flex flex-wrap gap-1.5 ${maly ? 'shrink-0' : ''}`} role="radiogroup">
      {moznosti.map((m) => {
        const vybrano = m.hodnota === hodnota
        return (
          <label
            key={String(m.hodnota)}
            className={`cursor-pointer rounded-lg border px-3 text-sm font-semibold transition has-focus-visible:ring-2 has-focus-visible:ring-obec-red/30 ${
              maly ? 'flex h-10 items-center' : 'py-2'
            } ${
              vybrano
                ? 'border-obec-red bg-obec-red text-white'
                : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-400'
            }`}
          >
            <input
              type="radio"
              name={jmeno}
              className="sr-only"
              checked={vybrano}
              onChange={() => onChange(m.hodnota)}
            />
            {m.popis}
          </label>
        )
      })}
    </div>
  )
}
