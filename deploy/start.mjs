import {readFileSync,statSync,realpathSync,mkdirSync,existsSync} from 'node:fs'
import {isAbsolute,dirname,join,relative,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
process.umask(0o077)
const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)))
process.chdir(join(root,'Run'))
const fail=message=>{throw Error(message)}
const {CREDENTIALS_DIRECTORY:creds,UNBLAK_DB_PATH:file}=process.env
if(!creds||!isAbsolute(creds)||!file||!isAbsolute(file))fail('An external database and private credential directory are required.')
const key=join(creds,'owner')
if(!statSync(key).isFile()||(statSync(key).mode&0o077))fail('Restrict owner credential permissions.')
const password=readFileSync(key,'utf8').trim()
if(password.length<24||password.length>128||/\s/.test(password))fail('Use a generated owner password of 24 to 128 characters without whitespace.')
const outside=p=>relative(root,realpathSync(p)).startsWith('..'+sep)
if(!outside(key))fail('Store credentials outside the release.')
const dir=dirname(file)
if(!existsSync(dir)||!outside(dir)||(statSync(dir).mode&0o077))fail('Use a private external database directory.')
if(existsSync(file)){
 if(!outside(file)||!statSync(file).isFile()||(statSync(file).mode&0o077))fail('Check database path and permissions.')
 const db=new DatabaseSync(file)
 try{
  if(db.prepare('PRAGMA quick_check').get().quick_check!=='ok')fail('Database check failed.')
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='product_catalogue'").get())fail('Unexpected database.')
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='local_admin_sessions'").get())db.exec('DELETE FROM local_admin_sessions')
 }finally{db.close()}
}else if(process.env.UNBLAK_FIRST_START!=='yes')fail('No database. Initialize explicitly on first install or restore a verified backup.')
process.env.LOCAL_ADMIN_PASSWORD=password
delete process.env.UNBLAK_FIRST_START
process.env.UNBLAK_COLLECTION='1'
process.env.UNBLAK_INVITE='1'
process.env.UNBLAK_DROP='1'
await import('../Run/launch.mjs')
