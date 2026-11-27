import { describe, expect, it } from 'vitest'
import rawConfig from '../../data/poplatky.json'
import { config, configSchema } from './config'
import {
  bezpecnyText,
  platbaOdpad,
  platbaPes,
  sestavSpayd,
  ucetNaIban,
  variabilniSymbol,
  type Vstup,
} from './platba'

const rataje = config.castiObce[0]
const mirosovice = config.castiObce[1]
const malovidy = config.castiObce[2]

const zaklad: Vstup = {
  castIndex: 0,
  typObjektu: 'trvaly',
  druhCisla: 'cp',
  cislo: '181',
  pocetZakladni: 0,
  pocetSnizena: 0,
  pocetPsu: 0,
}

describe('data/poplatky.json', () => {
  it('odpovídá schématu (jinak se web nesestaví)', () => {
    const r = configSchema.safeParse(rawConfig)
    if (!r.success) throw new Error('Chyba v data/poplatky.json:\n' + JSON.stringify(r.error.issues, null, 2))
  })

  it('odhalí chybu v konfiguraci', () => {
    const spatne = { ...rawConfig, platba: { ...rawConfig.platba, kodBanky: '30' } }
    expect(configSchema.safeParse(spatne).success).toBe(false)
  })
})

describe('IBAN', () => {
  it('převede účet obce', () => {
    expect(ucetNaIban('163991558', '0300')).toBe('CZ7703000000000163991558')
  })
  it('zvládne předčíslí (známý příklad ČNB)', () => {
    expect(ucetNaIban('19-2000145399', '0800')).toBe('CZ6508000000192000145399')
  })
})

describe('variabilní symbol – příklady z pravidel obce', () => {
  it('Rataje č. 181', () => expect(variabilniSymbol(rataje, '181', '1340')).toBe('1001811340'))
  it('Mirošovice č. 34', () => expect(variabilniSymbol(mirosovice, '34', '1340')).toBe('200341340'))
  it('Malovidy č. 31', () => expect(variabilniSymbol(malovidy, '31', '1340')).toBe('300311340'))
  it('pes Rataje č. 181', () => expect(variabilniSymbol(rataje, '181', '1341')).toBe('1001811341'))
  it('odstraní úvodní nuly', () => expect(variabilniSymbol(rataje, '007', '1340')).toBe('10071340'))
  it('odmítne příliš dlouhý VS', () => expect(() => variabilniSymbol(rataje, '1234', '1340')).toThrow())
})

describe('odpad', () => {
  it('2 dospělí + 1 se slevou = 3000 Kč', () => {
    const p = platbaOdpad(config, { ...zaklad, pocetZakladni: 2, pocetSnizena: 1 })!
    expect(p.castka).toBe(2 * 1100 + 800)
    expect(p.vs).toBe('1001811340')
    expect(p.zprava).toBe('Odpad 2026 – Rataje č.p. 181')
  })
  it('rekreační objekt = 1100 Kč bez ohledu na počty osob', () => {
    const p = platbaOdpad(config, { ...zaklad, typObjektu: 'rekreacni', druhCisla: 'ce', cislo: '31', castIndex: 2, pocetZakladni: 5 })!
    expect(p.castka).toBe(1100)
    expect(p.vs).toBe('300311340')
    expect(p.zprava).toBe('Odpad 2026 – Malovidy č.e. 31')
  })
  it('bez osob není co platit', () => {
    expect(platbaOdpad(config, zaklad)).toBeNull()
  })
})

describe('pes', () => {
  it.each([
    [0, null],
    [1, 100],
    [2, 250],
    [3, 400],
  ])('%i psi → %s Kč', (pocet, castka) => {
    const p = platbaPes(config, { ...zaklad, pocetPsu: pocet })
    expect(p?.castka ?? null).toBe(castka)
    if (p) expect(p.vs).toBe('1001811341')
  })
})

describe('SPAYD', () => {
  it('sestaví řetězec bez data splatnosti (= ihned)', () => {
    const p = platbaOdpad(config, { ...zaklad, pocetZakladni: 1 })!
    expect(p.spayd).toBe(
      'SPD*1.0*ACC:CZ7703000000000163991558*AM:1100.00*CC:CZK*X-VS:1001811340*RN:Mestys Rataje nad Sazavou*MSG:Odpad 2026 - Rataje c.p. 181',
    )
    expect(p.spayd).not.toContain('DT:')
  })
  it('ořízne zprávu na 60 znaků a vyhodí hvězdičky', () => {
    const s = sestavSpayd({ iban: 'CZ00', castka: 1, vs: '1', zprava: bezpecnyText('a*'.repeat(50), true) })
    expect(s.split('MSG:')[1]).toHaveLength(50)
    expect(s.split('MSG:')[1]).not.toContain('*')
  })
})
