# Poplatkomat

Jednostránková aplikace pro **platbu poplatků za odpad a psa QR kódem** – Městys Rataje nad Sázavou (Rataje, Mirošovice, Malovidy).

Občan vybere část obce, typ nemovitosti, číslo domu, počet osob a psů. Aplikace spočítá částky a vygeneruje
**dva QR kódy** (odpad a pes mají jiný variabilní symbol). Nezadávají se žádné osobní údaje, vše běží jen v prohlížeči.

---

## Pro úřad: úprava údajů na další rok

Všechny údaje jsou v jediném souboru **`data/poplatky.json`**. Na GitHubu ho otevřete, klikněte na tužku (✏️ Edit),
upravte a dole klikněte na **Commit changes**. Web se do pár minut sám aktualizuje.

| Co změnit | Kde v souboru |
|---|---|
| Rok (objeví se v nadpisu i ve zprávě pro příjemce) | `"rok": 2026` |
| Datum splatnosti (formát RRRR-MM-DD) | `"splatnost": "2026-09-30"` |
| Sazby za odpad | `odpad` → `sazbaZakladni`, `sazbaSnizena`, `sazbaRekreacniObjekt` |
| Komu patří sleva (text) | `odpad` → `popisSlevy` |
| Sazby za psa | `pes` → `sazbaPrvni`, `sazbaDalsi` |
| Číslo účtu a kód banky | `platba` → `cisloUctu`, `kodBanky` |
| Prefixy VS (100 / 200 / 300) | `castiObce` → `prefixVS` |
| Koncovky VS (1340 / 1341) | `odpad.koncovkaVS`, `pes.koncovkaVS` |
| Text zprávy pro příjemce | `odpad.zprava`, `pes.zprava` – zástupné znaky `{rok}`, `{cast}`, `{cislo}` |
| Informační bloky (sběrný dvůr, poplatek z pobytu…) | `informace` – libovolný počet bloků s `nadpis` a `odstavce` |

**Pravidla:**

- Čísla (sazby, rok) se píšou **bez uvozovek**, texty **v uvozovkách**.
- Za poslední položkou v seznamu nebo bloku **nesmí být čárka**.
- Když v souboru uděláte chybu, kontrola na GitHubu (záložka *Actions*) skončí červeně a **web zůstane ve staré
  funkční verzi**. V logu je česky popsáno, co je špatně.

### Variabilní symbol

`prefix části obce` + `číslo domu (bez úvodních nul)` + `koncovka`

- Rataje č.p. 181, odpad → `100` `181` `1340` = **1001811340**
- Rataje č.p. 181, pes → `100` `181` `1341` = **1001811341**
- Mirošovice č. 34 → **200341340**, Malovidy č. 31 → **300311340**

VS může mít nejvýše 10 číslic, takže číslo domu smí mít max. 3 číslice (aplikace to hlídá).
Číslo popisné a evidenční se stejnou hodnotou dávají **stejný VS**. Tak to stanovují pravidla obce, aplikace to nemění.

### QR kód

Formát QR Platba (SPAYD) České bankovní asociace. Obsahuje IBAN (vypočtený z čísla účtu), částku, VS, příjemce
a zprávu. Zpráva se v QR kódu posílá **bez diakritiky** (`platba.zpravaBezDiakritiky`), protože některé banky
diakritiku komolí. **Datum splatnosti v QR záměrně není**, takže banka nabídne platbu ihned.

---

## Pro vývojáře

**Stack:** React 19 + Vite + TypeScript · Tailwind CSS v4 (`@tailwindcss/vite`) · `lucide-react` · `qrcode` · `zod`
(validace `data/poplatky.json`) · Vitest

```bash
npm install
npm run dev       # vývojový server
npm test          # testy (výpočty, VS, IBAN, SPAYD, validace JSON)
npm run build     # testy + typecheck + build do dist/
npm run schema    # přegeneruje data/poplatky.schema.json ze zod schématu (napovídání ve VS Code)
```

**Struktura:**

```
data/poplatky.json          ← jediné místo s daty (edituje úřad)
data/poplatky.schema.json   ← JSON Schema (generované)
src/lib/schema.ts           ← zod schéma + kontroly (délka VS, unikátní prefixy)
src/lib/config.ts           ← načtení a validace dat
src/lib/platba.ts           ← čisté funkce: IBAN, VS, výpočty, SPAYD
src/lib/platba.test.ts      ← testy
src/components/             ← QrKarta, Pocitadlo
src/App.tsx                 ← stránka
public/erb.png              ← znak městyse
.github/workflows/deploy.yml← GitHub Pages
```

### Nasazení na GitHub Pages se subdoménou

1. Nahrajte repozitář na GitHub (větev `main`).
2. *Settings → Pages → Source:* **GitHub Actions**.
3. *Settings → Pages → Custom domain:* např. `poplatky.obecrataje.cz`. U Forpsi přidejte DNS záznam
   `CNAME poplatky → <uzivatel>.github.io`. Pak zapněte *Enforce HTTPS*.
4. Úřadu dejte práva k zápisu do repozitáře (*Settings → Collaborators*).

Build používá relativní cesty (`base: './'`), takže funguje na subdoméně i na adrese `uzivatel.github.io/poplatkomat/`.
