// Always restore into a new directory. Never replace an active database.
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,mkdirSync,copyFileSync,constants} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
process.umask(0o077)
const src=process.argv[2]
if(!src||!src.endsWith('.sqlite'))throw Error('Drag a trusted UNBLAK snapshot onto Restore-Review.cmd')
const root=fileURLToPath(new URL('./',import.meta.url)),dir=join(root,'Recovered')
mkdirSync(dir,{recursive:true})
const where=join(mkdtempSync(join(dir,'review-')),'recovered.sqlite')
copyFileSync(resolve(src),where,constants.COPYFILE_EXCL)
const db=new DatabaseSync(where)
try{
 db.exec('PRAGMA trusted_schema=OFF')
 if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Snapshot failed its integrity check.')
 for(const t of ['product_catalogue','customer_orders','office_site','office_key','office_assets'])if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t))throw Error('Use a Business Manager snapshot.')
 db.exec('DELETE FROM local_admin_sessions; DELETE FROM customer_sessions; DELETE FROM local_admin_login_limit; DELETE FROM office_key;')
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='museum_invite' AND type='table'").get())db.exec("DELETE FROM museum_invite")
 console.log('Verified independent recovery copy',where)
}finally{db.close()}
if(process.argv.includes('--check-only'))process.exit(0)
const probe=createServer()
await new Promise((ok,no)=>probe.on('error',no).listen(3031,'127.0.0.1',ok))
await new Promise(ok=>probe.close(ok))
console.log('Recovery review only. Original records are unchanged. Open http://127.0.0.1:3031/admin in a private browser window.')
const child=spawn(process.execPath,['launch.mjs'],{cwd:join(root,'Run'),stdio:'inherit',env:{...process.env,PORT:'3031',UNBLAK_INVITE:'1',UNBLAK_DROP:'1',LOCAL_ADMIN_PASSWORD:'',UNBLAK_PRIVATE_DEMO:'',UNBLAK_DB_PATH:where}})
process.on('SIGTERM',()=>child.kill())
child.on('exit',n=>process.exit(n??1))
