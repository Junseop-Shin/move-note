'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gunzipSync}=require('node:zlib')
const assets=path.join(__dirname,'../assets')
const {groups}=require('../knowledge/supplement.json')
const metadata=fs.readFileSync(path.join(assets,'surface-data.js'),'utf8')
const {detail}=JSON.parse(metadata.split('const surfacePacks = ')[1])
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const subtract=(a,b)=>a.map((v,j)=>v-b[j])
function nearest(points,tip){
  let min=Infinity,vertex
  for(const point of points){
    const delta=subtract(point,tip),dist=dot(delta,delta)
    if(dist<min){min=dist;vertex=point}
  }
  return vertex
}
module.exports=function buildAxes(routes,landmarks){
  const files=[...detail,'detail-supplement-1.js']
  const packs={}
  const needed=new Set(Object.values(landmarks).flat()),vertices=new Map(),paired=new Set()
  for(const file of files){
    const raw=fs.readFileSync(path.join(assets,file),'utf8')
    const {catalog,data}=JSON.parse(raw.split('payload = ')[1])
    for(const group of new Set(catalog.map(item=>item.group)))(packs[group]??=[]).push(file)
    const bin=gunzipSync(Buffer.from(data,'base64'))
    let offset=0
    for(const {n,k,group,id,side,min} of catalog){
      const start=offset
      offset+=9*n+(n>65535?4:2)*k
      if(group!=='bone')paired.add(group+side)
      if(!needed.has(id)&&!routes[group]?.labels)continue
      assert(!min,id)
      const key=needed.has(id)?id:group+side
      if(!vertices.has(key))vertices.set(key,[])
      const list=vertices.get(key)
      const values=new Int16Array(3)
      for(let i=0;i<n;i++){
        for(let j=0;j<3;j++)values[j]+=bin.readInt16LE(start+6*i+2*j)
        list.push(Array.from(values,v=>v/18000))
      }
    }
    assert.equal(offset,bin.length,file)
  }
  for(const key of Object.keys(groups))assert(paired.has(key+'1')&&paired.has(key+'-1'),key)
  let count=0
  for(const [key,r] of Object.entries(routes)){
    if(!r.labels)continue
    r.axes={}
    for(const side of [-1,1]){
      const points=vertices.get(key+side)
      assert(points?.length,key)
      const hint=[side*r.direction[0],...r.direction.slice(1)]
      const tips=[points[0],points[0]]
      for(const p of points){
        if(dot(p,hint)<dot(tips[0],hint))tips[0]=p
        if(dot(p,hint)>dot(tips[1],hint))tips[1]=p
      }
      const [a,b]=r.bones.map((bone,i)=>nearest(vertices.get(landmarks[bone][+(side>0)]),tips[i]))
      const axis=subtract(b,a),length=Math.hypot(...axis)
      assert(length>.04&&dot(axis,hint)>0&&a[0]*side>0&&b[0]*side>0,key)
      const unit=axis.map(v=>v/length)
      const t=points.map(p=>dot(p,unit))
      const lo=t.reduce((a,b)=>Math.min(a,b)),hi=t.reduce((a,b)=>Math.max(a,b))
      const normalized=t.map(v=>(v-lo)/(hi-lo))
      assert.equal(new Set(normalized.map(x=>x<.28?0:x<.72?1:2)).size,3,key)
      r.axes[side]=[...unit,lo,hi].map(v=>Number(v.toFixed(6)))
      count++
    }
  }
  console.log('Validated bilateral section axes:',count)
  return packs
}
