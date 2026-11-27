import rawConfig from '../../data/poplatky.json'
import { configSchema, type Config } from './schema'

export { configSchema }
export type { Config, CastObce } from './schema'

export const config: Config = configSchema.parse(rawConfig)
