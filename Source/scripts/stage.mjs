import {cpSync} from 'node:fs'
for(const p of ['public','.next/static','server/init-db.mjs','server/drop-review.mjs','server/invite.html','server/collector.mjs','server/office.mjs','server/access.html','server/office.html','scripts/phase6-catalogue-activation.sql','drizzle','launch.mjs'])cpSync(p,'.next/standalone/'+p,{recursive:true})
