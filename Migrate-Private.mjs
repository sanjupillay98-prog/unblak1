// One-way copy into a NEW installation. Start-Private performs versioned migrations.
import {DatabaseSync,backup} from 'node:sqlite'
import {existsSync,statSync,mkdirSync,mkdtempSync,copyFileSync,constants,realpathSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.umask(0o077)
const root=dirname(fileURLToPath(import.meta.url)),folder=join(root,'Run','data')
const dest=join(folder,'atelier-demo.sqlite')
assert(process.argv.length===3,'Drag a trusted Museum 13 SQLite file onto Migrate-Private.cmd in a fresh upgrade folder.')
const src=resolve(process.argv[2])
assert(/\.sqlite$/i.test(src)&&statSync(src).isFile(),'Choose a Museum 13 database.')
for(const suffix of ['','-wal','-shm','-journal'])assert(!existsSync(dest+suffix),'Destination already in use. Extract the ZIP into a different empty folder.')
mkdirSync(folder,{recursive:true,mode:0o700})
assert(realpathSync(folder)===join(realpathSync(root),'Run','data'),'Use a new, local, non-linked data folder.')
const copy=join(mkdtempSync(join(folder,'migration-')),'original.sqlite')
function check(db){
 db.exec('PRAGMA trusted_schema=OFF')
 assert(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok','Database integrity check failed.')
 for(const name of ['product_catalogue','office_site','office_key','customer_orders','inventory','site_content','unblak_migrations']){
  assert(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name),'A Museum 13 store is required.')
 }
 assert(db.prepare("SELECT 1 FROM unblak_migrations WHERE name='0020_phase6_edition_protection.sql'").get(),'A Museum 13 store is required.')
 assert(db.prepare("SELECT 1 FROM product_catalogue WHERE id='can'").get(),'VOID record missing.')
 return db.prepare('SELECT count(*) AS n FROM customer_orders').get().n
}
const live=new DatabaseSync(src,{readOnly:true})
let before
try{before=check(live);await backup(live,copy)}finally{live.close()}
const copyDb=new DatabaseSync(copy,{readOnly:true})
try{assert.equal(check(copyDb),before)}finally{copyDb.close()}
copyFileSync(copy,dest,constants.COPYFILE_EXCL)
const target=new DatabaseSync(dest)
try{
 target.exec('PRAGMA trusted_schema=OFF; BEGIN IMMEDIATE; DELETE FROM local_admin_sessions; DELETE FROM customer_sessions; DELETE FROM local_admin_login_limit; COMMIT')
 assert.equal(check(target),before)
}finally{target.close()}
console.log('Copied into new installation. Orders preserved:',before)
console.log('Protected rollback copy:',copy)
console.log('Next, run Start-Private.cmd and verify your local store. Your existing owner password still applies if configured.')
