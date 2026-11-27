// Vygeneruje data/poplatky.schema.json ze zod schématu (napovídání a kontrola ve VS Code).
// Spuštění: npm run schema
import { writeFileSync } from 'node:fs'
import { z } from 'zod'
import { configSchema } from '../src/lib/schema.ts'

const json = z.toJSONSchema(configSchema, { io: 'input', unrepresentable: 'any' })
writeFileSync(new URL('../data/poplatky.schema.json', import.meta.url), JSON.stringify(json, null, 2) + '\n')
console.log('data/poplatky.schema.json vygenerováno')
