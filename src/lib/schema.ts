/**
 * Schéma souboru data/poplatky.json. Při chybě v datech selžou testy a web se nesestaví,
 * takže na webu zůstane poslední funkční verze.
 */
import { z } from 'zod'

const cifry = (popis: string) => z.string().regex(/^\d+$/, `${popis} musí obsahovat jen číslice`)
const castka = z.number().int('Částka musí být celé číslo').nonnegative('Částka nesmí být záporná')

export const configSchema = z
  .object({
    $schema: z.string().optional(),
    rok: z.number().int().min(2020).max(2100),
    obec: z.object({
      nazev: z.string().min(1),
      web: z.url(),
    }),
    platba: z.object({
      cisloUctu: z
        .string()
        .regex(/^(\d{1,6}-)?\d{2,10}$/, 'Číslo účtu ve tvaru 123456789 nebo 19-123456789 (bez kódu banky)'),
      kodBanky: z.string().regex(/^\d{4}$/, 'Kód banky má 4 číslice'),
      prijemce: z.string().max(35).optional(),
      zpravaBezDiakritiky: z.boolean().default(true),
    }),
    splatnost: z.iso.date('Splatnost ve tvaru RRRR-MM-DD'),
    castiObce: z
      .array(
        z.object({
          nazev: z.string().min(1),
          zkratka: z.string().min(1),
          prefixVS: cifry('Prefix VS'),
        }),
      )
      .min(1),
    odpad: z.object({
      sazbaZakladni: castka,
      sazbaSnizena: castka,
      sazbaRekreacniObjekt: castka,
      popisSlevy: z.string(),
      koncovkaVS: cifry('Koncovka VS'),
      zprava: z.string(),
    }),
    pes: z.object({
      sazbaPrvni: castka,
      sazbaDalsi: castka,
      koncovkaVS: cifry('Koncovka VS'),
      zprava: z.string(),
    }),
    informace: z.array(z.object({ nadpis: z.string(), odstavce: z.array(z.string()) })).default([]),
  })
  .superRefine((c, ctx) => {
    c.castiObce.forEach((cast, i) => {
      for (const [nazev, koncovka] of [
        ['odpad', c.odpad.koncovkaVS],
        ['pes', c.pes.koncovkaVS],
      ] as const) {
        if (cast.prefixVS.length + koncovka.length >= 10) {
          ctx.addIssue({
            code: 'custom',
            path: ['castiObce', i, 'prefixVS'],
            message: `Prefix + koncovka VS (${nazev}) jsou moc dlouhé, na číslo domu nezbývá místo (VS má max. 10 číslic)`,
          })
        }
      }
    })
    const prefixy = c.castiObce.map((x) => x.prefixVS)
    if (new Set(prefixy).size !== prefixy.length) {
      ctx.addIssue({ code: 'custom', path: ['castiObce'], message: 'Prefixy VS částí obce se nesmí opakovat' })
    }
  })

export type Config = z.infer<typeof configSchema>
export type CastObce = Config['castiObce'][number]

