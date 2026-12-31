'use strict'

// Project a subtle grain along each muscle's long axis, independent of camera angle.
function muscleFibers(geometry){
  const T=THREE,p=geometry.attributes.position
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  const box=geometry.boundingBox,center=box.getCenter(new T.Vector3())
  const size=box.getSize(new T.Vector3())
  let xx=0,yy=0,zz=0,xy=0,yz=0,zx=0
  const v=new T.Vector3()
  for(let i=0;i<p.count;i++){
    const {x,y,z}=v.fromBufferAttribute(p,i).sub(center)
    xx+=x*x;yy+=y*y;zz+=z*z;xy+=x*y;yz+=y*z;zx+=z*x
  }
  const axis=new T.Vector3()
  axis.setComponent(size.x>size.y&&size.x>size.z?0:size.y>size.z?1:2,1)
  for(let j=0;j<6;j++){
    const {x,y,z}=axis
    axis.set(xx*x+xy*y+zx*z,xy*x+yy*y+yz*z,zx*x+yz*y+zz*z).normalize()
  }
  const u=new T.Vector3(Math.abs(axis.x)<.8?1:0,Math.abs(axis.x)<.8?0:1,0).cross(axis).normalize()
  const w=axis.clone().cross(u)
  const grain=new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).sub(center)
    grain.setXY(i,1000*v.dot(u),1000*v.dot(w))
  }
  geometry.setAttribute('fiber',grain)
}

// The surface scans are open at the eyes. Close them with neutral, untextured forms.
function studioEyes(parent,center,radii){
  const T=THREE
  const shape=new T.SphereGeometry(1,24,16)
  const mat=studioMaterial('skin',{color:0xb1a6a0})
  const pair=new T.Group()
  for(const side of [-1,1]){
    const eye=new T.Mesh(shape,mat)
    eye.position.set(side*center[0],center[1],center[2])
    eye.scale.set(...radii)
    eye.rotation.y=side*.22
    pair.add(eye)
  }
  parent.add(pair)
  return pair
}

function studioMaterial(role,{color=0xffffff,vertexColors=false,opacity=1,overlay='',atlas,wristGrid,boneRange}={}){
  const T=THREE
  const mat=new T.MeshBasicMaterial({color,vertexColors,transparent:opacity<1,opacity})
  if(role==='bone'||role==='fabric'||(role==='muscle'&&opacity===1))mat.side=T.DoubleSide
  mat.defines={['STUDIO_'+role.toUpperCase()]:1}
  if(overlay)mat.defines['STUDIO_'+overlay.toUpperCase()]=1
  if(atlas)mat.defines.STUDIO_ATLAS=1
  if(wristGrid)mat.defines.STUDIO_WRIST_GRID=1
  if(boneRange)mat.defines.STUDIO_BONE_RANGE=1
  mat.onBeforeCompile=shader=>{
    if(atlas)shader.uniforms.atlas=atlas
    if(wristGrid)shader.uniforms.wristGrid=wristGrid
    if(boneRange)Object.assign(shader.uniforms,boneRange)
    shader.vertexShader=studioVertex
    shader.fragmentShader=studioFragment
  }
  return mat
}

const studioVertex=`
#include <common>
#include <skinning_pars_vertex>
varying vec3 studioNormal;
varying vec3 pigment;
varying vec3 localPoint;
#ifdef STUDIO_ATLAS
  attribute vec4 territory;
  uniform vec3 atlas;
  varying vec4 tint;
#endif
#ifdef STUDIO_RIG
  attribute float heat;
  #ifdef STUDIO_FACE
    attribute float eye;
  #endif
  attribute vec4 pivot;
#endif
#ifdef STUDIO_RELIEF
  attribute float relief;
  varying float fold;
#endif
#ifdef STUDIO_MUSCLE
  attribute vec2 fiber;
  varying vec2 grain;
#endif
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #ifdef STUDIO_RIG
    if(pivot.w>0.){
      vec3 center=(skinMatrix*vec4(pivot.xyz,1.)).xyz;
      vec3 offset=transformed-center;
      float loss=length(position-pivot.xyz)-length(offset);
      transformed+=offset/max(length(offset),.002)*clamp(loss,0.,.018)*pivot.w*.82;
    }
  #endif
  #ifdef STUDIO_RELIEF
    fold=relief;
  #endif
  studioNormal=normalMatrix*objectNormal;
  localPoint=position*1000.;
  #ifdef STUDIO_ATLAS
    float litRegion=1.-step(atlas.z,abs(territory.w-atlas.y));
    tint=vec4(territory.xyz,litRegion);
  #endif
  pigment=vec3(1.);
  #ifdef USE_COLOR
    pigment=color;
  #elif defined(STUDIO_RIG)
    pigment.r=heat;
    #ifdef STUDIO_FACE
      pigment.g=eye;
    #endif
  #endif
  #ifdef STUDIO_MUSCLE
    grain=fiber;
  #endif
  gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
  // Give cutaway structures separate depth ranges while keeping their internal depth.
  #if defined(STUDIO_FOCUS)
    gl_Position.z=mix(-gl_Position.w,gl_Position.z,.02);
  #elif defined(STUDIO_RELATED)
    gl_Position.z=mix(-gl_Position.w,gl_Position.z,.10);
  #elif defined(STUDIO_SHELL)
    gl_Position.z=mix(-gl_Position.w,gl_Position.z,.0005);
  #endif
}`

const studioFragment=`
uniform vec3 diffuse;
uniform float opacity;
#ifdef STUDIO_BONE_RANGE
  uniform vec3 lowerBound;
  uniform vec3 upperBound;
#endif
#ifdef STUDIO_RELIEF
  varying float fold;
#endif
#ifdef STUDIO_WRIST_GRID
  uniform vec4 wristGrid;
#endif
#ifdef STUDIO_ATLAS
  uniform vec3 atlas;
  varying vec4 tint;
#endif
varying vec3 studioNormal;
varying vec3 pigment;
varying vec3 localPoint;
#ifdef STUDIO_MUSCLE
  varying vec2 grain;
#endif
float hash21(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),s=fract(p);
  s=s*s*(3.-2.*s);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),s.x),
             mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),s.x),s.y);
}
void main(){
  vec3 n=normalize(studioNormal);
  if(!gl_FrontFacing)n=-n;
  float rim=pow(1.-clamp(n.z,0.,1.),2.6);
  float up=max(0.,dot(n,normalize(vec3(-.37,.93,.57))));
  float sideLight=max(0.,dot(n,normalize(vec3(-.9,.10,.58))));
  float low=max(0.,dot(n,normalize(vec3(.32,-.98,.14))));
  float edge=max(0.,dot(n,normalize(vec3(.5,.69,-.27))));
  float gloss=pow(clamp(dot(n,normalize(vec3(.13,.42,1.))),0.,1.),28.);
  float speckle=noise2((localPoint.xy+localPoint.z*vec2(.43,.71))*.24)-.5;
  vec3 base=sqrt(pigment*diffuse);
  float alpha=opacity;
  float light=.31+.56*up+.14*sideLight+.11*max(n.z,0.);
  float shine=.13;
  #ifdef STUDIO_SHELL
    alpha*=.028+.32*rim;
    base=vec3(.74,.84,.90);
  #elif defined(STUDIO_RIG)
    float y=localPoint.y;
    float shorts=smoothstep(598.,601.,y)*(1.-smoothstep(931.,934.,y))*step(abs(localPoint.x),235.);
    vec3 fabric=mix(vec3(.15,.29,.39),vec3(.095,.19,.26),smoothstep(900.,903.,y));
    fabric*=.97+.075*speckle;
    fabric*=1.-.18*(1.-smoothstep(606.,610.,y));
    fabric+=vec3(.07,.13,.15)*(1.-smoothstep(1.,3.,abs(y-612.)));
    float x=abs(localPoint.x);
    float sleeve=(x+(1340.-y)*.48)*smoothstep(170.,229.,x);
    float collar=length(vec2(x,max(0.,1440.-y)*1.28));
    float shirt=(1.-smoothstep(312.,315.,sleeve))*smoothstep(88.,91.,collar)*(1.-smoothstep(1470.,1473.,y))*step(914.,y);
    vec3 jersey=mix(vec3(.145,.394,.434),vec3(.23,.545,.548),smoothstep(930.,1390.,y));
    jersey*=.98+.055*speckle;
    jersey*=1.-.24*(1.-smoothstep(88.,96.,collar));
    jersey+=vec3(.09,.21,.18)*(1.-smoothstep(1.,4.,abs(sleeve-299.)));
    base=mix(mix(vec3(.79,.745,.704),jersey,shirt),fabric,shorts);
    #ifdef STUDIO_FACE
      if(pigment.g>.5){
        base=pigment.g<1.5?vec3(.76,.79,.79):pigment.g<2.5?vec3(.18,.31,.34):vec3(.08,.12,.13);
      }
    #endif
    base=mix(base,vec3(1.,.225,.14),pigment.r);
    light+=.16*pigment.r;
    shine=.065;
  #elif defined(STUDIO_SKIN)
    #ifdef STUDIO_ARMEND
      alpha*=smoothstep(-264.,-222.,localPoint.y);
    #endif
    base*=1.+.024*speckle;
    float red=smoothstep(.11,.54,base.r-base.g);
    light+=.19*red;
    shine=.065;
  #elif defined(STUDIO_MUSCLE)
    vec2 spread=fwidth(grain);
    float fine=(noise2(grain*1.23)-.5)*(1.-smoothstep(.4,1.8,min(spread.x,spread.y)));
    float broad=noise2(grain*.32)-.5;
    base*=1.+.23*fine+.275*broad+.035*speckle;
    #ifdef STUDIO_FOCUS
      light+=.18;
    #elif defined(STUDIO_RELATED)
      light+=.09;
    #else
      light*=.86;
    #endif
  #else
    base*=1.+.12*speckle;
    shine=.09;
  #endif
  #if defined(STUDIO_SKIN) || defined(STUDIO_RIG)
    float key=dot(n,normalize(vec3(-.57,.65,.6)));
    float wrap=pow(max(0.,key*.5+.5),1.6);
    light=.72*light+.28*(.33+.81*wrap);
    base*=mix(vec3(.86,.92,1.),vec3(1.065,1.02,.99),wrap);
    shine=.045;
  #elif defined(STUDIO_FABRIC)
    base*=1.+.046*speckle;
    shine=.035;
  #endif
  vec3 rgb=base*light+vec3(.055,.124,.17)*low;
  rgb+=vec3(.48,.84,.94)*rim*.36+vec3(.59,.84,.91)*pow(edge,4.)*.51;
  rgb+=vec3(1.,.96,.90)*gloss*shine;
  #ifdef STUDIO_RELIEF
    float cavity=smoothstep(.003,.26,fold);
    float ridge=smoothstep(.014,.145,-fold);
    float fresnel=1.-clamp(n.z,0.,1.);
    float warm=pow(max(0.,dot(n,normalize(vec3(.82,-.18,.52)))),3.);
    rgb*=vec3(1.035,1.,.984)*(1.-.35*cavity+.06*ridge);
    rgb+=vec3(.075,.038,.019)*warm+vec3(.085,.15,.16)*fresnel*fresnel*(1.-cavity);
    rgb+=vec3(.025,.021,.016)*speckle*(1.-fresnel);
  #endif
  #ifdef STUDIO_ATLAS
    float distanceToEdge=max(abs(tint.x),abs(tint.y))-min(abs(tint.x),abs(tint.y));
    float feather=clamp(fwidth(distanceToEdge),.06,.21);
    float seam=1.-smoothstep(.015,.055+feather,distanceToEdge);
    float shade=clamp(.5+.5*(tint.x-tint.y),0.,1.);
    vec3 glaze=mix(vec3(.83,.70,.57),mix(vec3(.22,.73,.73),vec3(.53,.87,.80),shade),tint.z);
    #ifdef STUDIO_FABRIC
      glaze*=.64;
    #endif
    rgb=mix(rgb,glaze*(.21+.88*light),atlas.x*mix(.32,.47,tint.z));
    rgb=mix(rgb,vec3(.83,1.,.98),atlas.x*.89*seam);
    rgb=mix(rgb,vec3(.08,1.,.85)*(.35+.85*light),tint.w*.81);
  #endif
  #ifdef STUDIO_WRIST_GRID
    vec2 wrist=localPoint.xy*.001;
    vec2 aa=max(fwidth(wrist),vec2(.0003));
    float ends=min(wrist.y-wristGrid.x,wristGrid.w-wrist.y);
    float along=min(abs(wrist.y-wristGrid.y),abs(wrist.y-wristGrid.z));
    float across=abs(abs(wrist.x)-.010);
    float boundary=min(min(along,abs(ends))/aa.y,across/aa.x);
    if(wristGrid.w>0.&&ends>=0.){
      float strength=.40*(1.-smoothstep(.08,.3,base.r-base.g));
      rgb=mix(rgb,vec3(.04,.94,.82)*(.31+.82*light),strength);
      rgb=mix(rgb,vec3(.84,1.,.98),.88*(1.-smoothstep(.2,1.10,boundary)));
    }
  #endif
  #ifdef STUDIO_BONE_RANGE
    vec3 p=localPoint*.001;
    float distanceToSite=length(max(max(lowerBound-p,p-upperBound),vec3(0.)));
    rgb=mix(rgb,vec3(.043,.125,.174)+rgb*.06,smoothstep(.035,.145,distanceToSite));
  #endif
  gl_FragColor=vec4(rgb,alpha);
}`
// Refine the scanned hand in its rest pose before setting curl and wrist pivots.
function refineHand(geometry){
  if(geometry.userData.refined)return
  const vertices=geometry.attributes.position,faces=geometry.index.array
  const count=vertices.count,edges=new Map(),adjacent=Array.from({length:count},()=>[])
  const out=new Uint32Array(4*faces.length)
  function edge(a,b,opposite){
    const key=Math.min(a,b)*count+Math.max(a,b)
    const found=edges.get(key)
    if(found){found.other=opposite;return found.index}
    const index=count+edges.size
    edges.set(key,{a,b,index,opposite})
    adjacent[a].push(b)
    adjacent[b].push(a)
    return index
  }
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2]
    const x=edge(a,b,c),y=edge(b,c,a),z=edge(c,a,b)
    out.set([a,x,z,x,b,y,z,y,c,x,y,z],4*i)
  }
  const input=vertices.array,next=new Float32Array((count+edges.size)*3)
  const fixed=new Set()
  for(const {a,b,index,opposite,other} of edges.values()){
    if(other===undefined){fixed.add(a);fixed.add(b)}
    for(let j=0;j<3;j++){
      const pair=input[3*a+j]+input[3*b+j]
      next[3*index+j]=other===undefined?pair*.5:
        pair*.375+(input[3*opposite+j]+input[3*other+j])*.125
    }
  }
  for(let i=0;i<count;i++){
    const near=adjacent[i],n=near.length
    const beta=fixed.has(i)||!n?0:n===3?3/16:3/(8*n)
    for(let j=0;j<3;j++){
      let value=input[3*i+j]*(1-beta*n)
      for(const k of near)value+=input[3*k+j]*beta
      next[3*i+j]=value
    }
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(next,3))
  geometry.setIndex(new THREE.BufferAttribute(out,1))
  geometry.userData.refined=true
}

// Smooth signed curvature over the vertex neighborhood. Keep contact folds dark.
function surfaceRelief(geo,material){
  const vertices=geo.attributes.position.array,normals=geo.attributes.normal
  const n=normals.count,faces=geo.index.array,weight=new Float32Array(n),crease=new Float32Array(n)
  function gather(a,b){
    const dx=vertices[3*b]-vertices[3*a],dy=vertices[3*b+1]-vertices[3*a+1],dz=vertices[3*b+2]-vertices[3*a+2]
    const length=Math.sqrt(dx*dx+dy*dy+dz*dz)
    if(length<1e-6)return
    crease[a]+=(normals.getX(a)*dx+normals.getY(a)*dy+normals.getZ(a)*dz)/length
    weight[a]++
  }
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2]
    gather(a,b);gather(b,c);gather(c,a)
  }
  for(let i=0;i<n;i++)crease[i]=Math.max(-.16,Math.min(.45,crease[i]/(weight[i]||1)))
  const relief=new Float32Array(n)
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2],avg=(crease[a]+crease[b]+crease[c])/3
    for(const v of [a,b,c])relief[v]+=avg/weight[v]
  }
  geo.setAttribute('relief',new THREE.BufferAttribute(relief,1))
  material.defines.STUDIO_RELIEF=1
}
