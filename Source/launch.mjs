import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
process.umask(0o077)
await import('./server/init-db.mjs')
const pass=process.env.LOCAL_ADMIN_PASSWORD||randomBytes(18).toString('hex')
if(pass.length<16) throw Error('Admin password needs at least 16 characters')
const port=process.env.PORT||'3000'
const host='127.0.0.1'
const env={...process.env,UNBLAK_DB_PATH:resolve(process.env.UNBLAK_DB_PATH||'data/unblak.sqlite'),LOCAL_ADMIN_ENABLED:'true',LOCAL_ADMIN_PASSWORD:randomBytes(32).toString("hex"),HOSTNAME:host,PORT:port,NEXT_TELEMETRY_DISABLED:'1'}
console.log('Private preview http://'+host+':'+port+'   Admin /admin')
if(!process.env.LOCAL_ADMIN_PASSWORD){
 const {DatabaseSync}=await import('node:sqlite')
 const local=new DatabaseSync(env.UNBLAK_DB_PATH,{readOnly:true})
 try{
  const personal=local.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='office_key'").get()&&local.prepare('SELECT length(digest)>0 AS configured FROM office_key WHERE id=1').get()?.configured
  if(personal)console.log('Admin: use the personal password you set in Security.')
  else console.log('Startup password (only until you set your own in Security, keep private):',pass)
 }finally{local.close()}
}
import {gateway} from './server/collector.mjs'
import {createServer} from 'node:net'
const probe=createServer()
await new Promise(resolve=>probe.listen(0,host,resolve))
env.PORT=String(probe.address().port)
await new Promise(resolve=>probe.close(resolve))
const front=gateway(port,env.PORT,env.UNBLAK_DB_PATH,pass,env.LOCAL_ADMIN_PASSWORD)
front.on('error',()=>{console.error('Private port unavailable');child.kill()})
const child=spawn(process.execPath,existsSync('server.js')?['server.js']:['.next/standalone/server.js'],{env,stdio:'inherit'})
process.on('SIGTERM',()=>child.kill())
child.on('exit',code=>process.exit(code??1))
