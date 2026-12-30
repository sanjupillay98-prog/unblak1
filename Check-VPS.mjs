import {spawn,spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,readdirSync,chmodSync,copyFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
if(process.platform!=='linux')throw Error('Run this additional VPS test on Linux')
const temp=mkdtempSync(join(tmpdir(),'ub-vps-')),file=join(temp,'preview.sqlite'),dir=join(temp,'backups'),key=join(temp,'owner'),password=randomUUID()
const env={...process.env,PORT:'32938',UNBLAK_DB_PATH:file,UNBLAK_BACKUP_DIR:dir,UNBLAK_KEEP:'2',CREDENTIALS_DIRECTORY:temp}
delete env.UNBLAK_FIRST_START
const base='http://127.0.0.1:'+env.PORT
let proc,output=''
function run(script,ok=true){
 const r=spawnSync(process.execPath,['deploy/'+script+'.mjs'],{env,encoding:'utf8',timeout:15000})
 assert(!r.error)
 assert.equal(r.status===0,ok,r.stderr)
}
async function start(first=false){
 proc=spawn(process.execPath,['deploy/start.mjs'],{env:{...env,...(first?{UNBLAK_FIRST_START:'yes'}:{})}})
 for(const stream of [proc.stdout,proc.stderr])stream.on('data',d=>output+=d)
 const health=spawn(process.execPath,['deploy/health.mjs','--wait'],{env,stdio:'inherit'})
 assert.equal((await once(health,'exit'))[0],0)
 assert.equal(proc.exitCode,null)
}
async function stop(){if(proc&&proc.exitCode===null){const done=once(proc,'exit');proc.kill();await done}}
try{
 writeFileSync(key,password,{mode:0o600})
 run('start',false);assert(!existsSync(file))
 await start(true)
 const r=await fetch(base+'/api/admin/login',{method:'POST',body:new URLSearchParams({password}),headers:{Origin:base},redirect:'manual'})
 assert.equal(r.status,303)
 const cookie=r.headers.get('set-cookie').split(';')[0]
 const hall=await (await fetch(base+'/api/museum/layout',{headers:{cookie}})).json()
 const items=await (await fetch(base+'/api/collector/products')).json()
 assert(hall.slots.length===20&&hall.slots.filter(s=>s.active&&s.productId).every(s=>items.some(i=>i.id===s.productId)))
 const dashboard=()=>fetch(base+'/api/collector/dashboard',{headers:{cookie}})
 assert.equal((await dashboard()).status,200)
 const plan=await fetch(base+'/api/collector/plan',{method:'POST',body:JSON.stringify({id:'tribe',day:'2027-07-01'}),headers:{cookie,Origin:base,'Content-Type':'application/json'}})
 assert.equal(plan.status,200)
 run('snapshot');writeFileSync(join(dir,'manual.sqlite'),'untouched')
 run('snapshot');run('snapshot')
 const backups=readdirSync(dir).filter(n=>n.startsWith('studio-')).sort()
 assert.equal(backups.length,2);assert(existsSync(join(dir,'manual.sqlite')))
 await stop()
 chmodSync(key,0o644);run('start',false);chmodSync(key,0o600)
 await start()
 assert.equal((await dashboard()).status,403)
 await stop()
 env.UNBLAK_DB_PATH=join(temp,'restored.sqlite')
 copyFileSync(join(dir,backups.at(-1)),env.UNBLAK_DB_PATH)
 const db=new DatabaseSync(env.UNBLAK_DB_PATH,{readOnly:true})
 assert.equal(db.prepare('SELECT count(*) n FROM local_admin_sessions').get().n,0)
 assert.equal(db.prepare("SELECT day FROM museum_plans WHERE id='tribe'").get().day,'2027-07-01')
 db.close()
 await start();await stop()
 assert(!output.includes(password))
 console.log('PASS missing database, key permissions, private login, session invalidation, health checks, rotation and independent restore')
}finally{await stop();rmSync(temp,{recursive:true,force:true})}
