import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
if(!existsSync('.next/standalone/server.js')||!existsSync('public/earth-museum/visit.js'))throw Error('Prepare the public assets, then run npm ci and npm run build. See SOURCE.md.')
process.env.UNBLAK_COLLECTION='1'
process.env.UNBLAK_DROP=process.env.UNBLAK_INVITE='1'
process.env.PORT ||= '3030'
process.env.UNBLAK_DB_PATH ||= resolve('data/atelier-demo.sqlite')
process.env.UNBLAK_PRIVATE_DEMO='1'
await import('./launch.mjs')
