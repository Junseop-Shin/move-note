'use strict'
// The production domain keeps scripts and styles in the browser cache for hours.
// A content hash in each URL makes a new deployment load as one consistent set.
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')

const site = process.argv[2]
for(const page of ['index.html','anatomy.html','motions.html','principles.html']){
  const file = path.join(site, page)
  const html = fs.readFileSync(file, 'utf8').replace(/\b(src|href)="([^":?#]+\.(?:js|css))"/g, (tag, attr, url)=>{
    const target = path.join(site, url)
    if(!fs.existsSync(target))throw Error('Missing asset '+url+' in '+page)
    return attr+'="'+url+'?v='+createHash('sha256').update(fs.readFileSync(target)).digest('hex').slice(0,10)+'"'
  })
  fs.writeFileSync(file, html)
}
