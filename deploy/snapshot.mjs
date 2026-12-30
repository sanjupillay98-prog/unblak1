import {mkdirSync,statSync,realpathSync,readdirSync,unlinkSync,renameSync} from 'node:fs'
import {isAbsolute,join,relative,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
process.umask(0o077)
const root=fileURLToPath(new URL('../',import.meta.url))
const dir=process.env.UNBLAK_BACKUP_DIR,src=process.env.UNBLAK_DB_PATH
const keep=Number(process.env.UNBLAK_KEEP||0)
assert(Number.isInteger(keep)&&(keep===0||keep>=2),'Set keep to zero or at least two')
assert(dir&&src&&isAbsolute(dir)&&isAbsolute(src))
mkdirSync(dir,{recursive:true,mode:0o700})
assert(relative(root,realpathSync(dir)).startsWith('..'+sep)&&!(statSync(dir).mode&0o077),'Use a private backup folder outside the release')
const name='studio-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID()+'.sqlite'
const temp=join(dir,'.'+name+'.partial')
const run=spawnSync(process.execPath,[join(root,'Source/server/backup-db.mjs'),temp],{encoding:'utf8'})
assert.equal(run.status,0,'Backup failed. No rotation performed.')
const copy=new DatabaseSync(temp)
try{
 copy.exec('PRAGMA secure_delete=ON; DELETE FROM local_admin_sessions;')
 assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
 assert(copy.prepare('SELECT count(*) AS n FROM product_catalogue').get().n>0)
}finally{copy.close()}
renameSync(temp,join(dir,name))
console.log('Verified local snapshot',name)
if(keep){
 const old=readdirSync(dir,{withFileTypes:true}).filter(f=>f.isFile()&&/^studio-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z-[a-f0-9-]{36}\.sqlite$/.test(f.name)&&f.name<name&&realpathSync(join(dir,f.name))!==realpathSync(src)).map(f=>f.name).sort().reverse()
 for(const f of old.slice(keep-1))unlinkSync(join(dir,f))
}
