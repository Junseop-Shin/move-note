'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')

const [site, home, atlas, motions, principles] = process.argv.slice(2)
const worker = fs.readFileSync(path.join(__dirname, 'site-worker.js'), 'utf8')
process.chdir(site)
const routes = {'index.html':home, 'anatomy.html':atlas, 'motions.html':motions, 'principles.html':principles}
const files = fs.readdirSync('.').filter(file=>file!=='assets')
  .concat(fs.readdirSync('assets').map(file=>'assets/'+file)).sort()
const version = createHash('sha256').update(worker)
for(const file of files){
  const bytes=fs.readFileSync(file)
  if(bytes.length>25*1024*1024)throw Error('Asset exceeds Pages limit: '+file)
  version.update(file).update(bytes)
}
const urls=files.map(file=>routes[file]||file)
const hash=version.update(JSON.stringify(urls)).digest('hex').slice(0,16)
fs.writeFileSync('offline.js', 'const files='+JSON.stringify(urls)+'\nconst version="'+hash+'"\n'+worker)
