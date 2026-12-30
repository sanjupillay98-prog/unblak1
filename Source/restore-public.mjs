import {cpSync,existsSync} from 'node:fs'
if(existsSync('public'))throw Error('Public assets already exist. No changes made.')
cpSync('../Run/public','public',{recursive:true})
