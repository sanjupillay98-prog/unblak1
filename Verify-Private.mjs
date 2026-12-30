import {createHash} from 'node:crypto'
import {readFileSync,realpathSync,existsSync,statSync} from 'node:fs'
import {resolve,dirname,relative,isAbsolute,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const root=dirname(fileURLToPath(import.meta.url))
process.chdir(root)
assert(Number(process.versions.node.split('.')[0])>=24,'Node 24 or newer required')
function within(parent,file){
 const path=relative(parent,file)
 return !isAbsolute(path)&&path!=='..'&&!path.startsWith('..'+sep)
}
const publicDir=realpathSync('Run/public')
const manifest=readFileSync('SHA256SUMS.txt','utf8').trimEnd().split(/\r?\n/)
for(const line of manifest){
 const path=line.slice(66),file=realpathSync(path)
 assert(within(root,file),'File outside package')
 assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),line.slice(0,64),path+' has changed')
}
const target=resolve('Run',process.env.UNBLAK_DB_PATH||'data/atelier-demo.sqlite')
let parent=target
while(!existsSync(parent))parent=dirname(parent)
assert(!within(publicDir,realpathSync(parent)),'Database path must be outside public files')
if(existsSync(target))assert(statSync(target).isFile(),'Database path must refer to a file')
console.log('PASS package file checks and database location')
for(const script of ['Check-First.mjs']){
 const test=spawnSync(process.execPath,[script],{stdio:'inherit',timeout:180000})
 if(test.status!==0)throw Error(script+' failed. Stop the private rehearsal.')
}
console.log('Private rehearsal passed with temporary records. Public deployment remains disabled.')
