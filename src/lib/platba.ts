/**
 * Čisté funkce pro výpočet poplatků a sestavení QR platby (formát SPAYD / „QR Platba“ ČBA).
 * Nic tady nesahá na DOM ani na React – vše je pokryté testy v platba.test.ts.
 */
import type { CastObce, Config } from './config'

export type TypObjektu = 'trvaly' | 'rekreacni'
export type DruhCisla = 'cp' | 'ce'

export interface Vstup {
  castIndex: number
  typObjektu: TypObjektu
  druhCisla: DruhCisla
  cislo: string
  pocetZakladni: number
  pocetSnizena: number
  pocetPsu: number
}

export interface Polozka {
  popis: string
  pocet: number
  sazba: number
  celkem: number
}

export interface Platba {
  castka: number
  vs: string
  zprava: string
  polozky: Polozka[]
  spayd: string
}

/* ---------- IBAN ---------- */

/** Převede tuzemský účet (předčíslí-číslo/kód banky) na IBAN. */
export function ucetNaIban(cisloUctu: string, kodBanky: string): string {
  const [predcisli, cislo] = cisloUctu.includes('-') ? cisloUctu.split('-') : ['0', cisloUctu]
  const bban = kodBanky.padStart(4, '0') + predcisli.padStart(6, '0') + cislo.padStart(10, '0')
  // CZ = 12 35, kontrolní číslice 00 -> mod 97
  const numeric = BigInt(bban + '123500')
  const kontrola = (98n - (numeric % 97n)).toString().padStart(2, '0')
  return `CZ${kontrola}${bban}`
}

/* ---------- Variabilní symbol ---------- */

export const MAX_DELKA_VS = 10

/** Kolik číslic smí mít číslo domu, aby VS nepřesáhl 10 číslic. */
export function maxDelkaCisla(cast: CastObce, koncovka: string): number {
  return MAX_DELKA_VS - cast.prefixVS.length - koncovka.length
}

export function variabilniSymbol(cast: CastObce, cislo: string, koncovka: string): string {
  const c = String(Number.parseInt(cislo, 10)) // odstraní úvodní nuly
  const vs = `${cast.prefixVS}${c}${koncovka}`
  if (!/^\d+$/.test(vs) || vs.length > MAX_DELKA_VS) {
    throw new Error(`Neplatný variabilní symbol: ${vs}`)
  }
  return vs
}

/* ---------- Výpočty ---------- */

export function polozkyOdpad(cfg: Config, v: Vstup): Polozka[] {
  const o = cfg.odpad
  if (v.typObjektu === 'rekreacni') {
    return [{ popis: 'Rekreační objekt', pocet: 1, sazba: o.sazbaRekreacniObjekt, celkem: o.sazbaRekreacniObjekt }]
  }
  return [
    { popis: 'Trvale žijící osoby', pocet: v.pocetZakladni, sazba: o.sazbaZakladni, celkem: v.pocetZakladni * o.sazbaZakladni },
    {
      popis: `Se slevou (${o.popisSlevy})`,
      pocet: v.pocetSnizena,
      sazba: o.sazbaSnizena,
      celkem: v.pocetSnizena * o.sazbaSnizena,
    },
  ].filter((p) => p.pocet > 0)
}

export function polozkyPes(cfg: Config, pocetPsu: number): Polozka[] {
  if (pocetPsu <= 0) return []
  const p = cfg.pes
  const polozky: Polozka[] = [{ popis: 'První pes', pocet: 1, sazba: p.sazbaPrvni, celkem: p.sazbaPrvni }]
  if (pocetPsu > 1) {
    polozky.push({ popis: 'Druhý a další pes', pocet: pocetPsu - 1, sazba: p.sazbaDalsi, celkem: (pocetPsu - 1) * p.sazbaDalsi })
  }
  return polozky
}

/* ---------- Zpráva pro příjemce ---------- */

export function oznaceniCisla(druh: DruhCisla, cislo: string): string {
  return `${druh === 'cp' ? 'č.p.' : 'č.e.'} ${Number.parseInt(cislo, 10)}`
}

export function vyplnSablonu(sablona: string, hodnoty: Record<string, string | number>): string {
  return sablona.replace(/\{(\w+)\}/g, (m, klic: string) => (klic in hodnoty ? String(hodnoty[klic]) : m))
}

/** Odstraní diakritiku a znaky, které v SPAYD nejsou povolené nebo dělají bankám potíže. */
export function bezpecnyText(text: string, bezDiakritiky: boolean): string {
  let t = text.replace(/[–—]/g, '-').replace(/\*/g, '')
  if (bezDiakritiky) t = t.normalize('NFD').replace(/[̀-ͯ]/g, '')
  return t.trim()
}

/* ---------- SPAYD ---------- */

export interface SpaydData {
  iban: string
  castka: number
  vs: string
  zprava?: string
  prijemce?: string
}

/**
 * Sestaví řetězec QR Platby. Datum splatnosti (DT) se záměrně neuvádí
 * → banka nabídne splatnost ihned (dnešní datum).
 */
export function sestavSpayd(d: SpaydData): string {
  const pole = ['SPD', '1.0', `ACC:${d.iban}`, `AM:${d.castka.toFixed(2)}`, 'CC:CZK', `X-VS:${d.vs}`]
  if (d.prijemce) pole.push(`RN:${d.prijemce.slice(0, 35)}`)
  if (d.zprava) pole.push(`MSG:${d.zprava.slice(0, 60)}`)
  return pole.join('*')
}

/* ---------- Celé platby ---------- */

function platba(cfg: Config, v: Vstup, polozky: Polozka[], koncovka: string, sablona: string): Platba | null {
  const castka = polozky.reduce((s, p) => s + p.celkem, 0)
  if (castka <= 0) return null
  const cast = cfg.castiObce[v.castIndex]
  const vs = variabilniSymbol(cast, v.cislo, koncovka)
  const zobrazenaZprava = vyplnSablonu(sablona, {
    rok: cfg.rok,
    cast: cast.zkratka,
    cislo: oznaceniCisla(v.druhCisla, v.cislo),
  })
  const zprava = bezpecnyText(zobrazenaZprava, cfg.platba.zpravaBezDiakritiky)
  const spayd = sestavSpayd({
    iban: ucetNaIban(cfg.platba.cisloUctu, cfg.platba.kodBanky),
    castka,
    vs,
    zprava,
    prijemce: cfg.platba.prijemce ? bezpecnyText(cfg.platba.prijemce, true) : undefined,
  })
  return { castka, vs, zprava: zobrazenaZprava, polozky, spayd }
}

export function platbaOdpad(cfg: Config, v: Vstup): Platba | null {
  return platba(cfg, v, polozkyOdpad(cfg, v), cfg.odpad.koncovkaVS, cfg.odpad.zprava)
}

export function platbaPes(cfg: Config, v: Vstup): Platba | null {
  return platba(cfg, v, polozkyPes(cfg, v.pocetPsu), cfg.pes.koncovkaVS, cfg.pes.zprava)
}

/* ---------- Formátování ---------- */

export const formatKc = (n: number) =>
  new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: 'CZK', maximumFractionDigits: 0 }).format(n)

export const formatDatum = (iso: string) =>
  new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(iso))

export const formatUcet = (cfg: Config) => `${cfg.platba.cisloUctu}/${cfg.platba.kodBanky}`
