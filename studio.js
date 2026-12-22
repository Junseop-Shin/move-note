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

function studioMaterial(role,{color=0xffffff,vertexColors=false,opacity=1,overlay=''}={}){
  const T=THREE
  const mat=new T.MeshBasicMaterial({color,vertexColors,transparent:opacity<1,opacity})
  if(role==='bone'||role==='fabric'||(role==='muscle'&&opacity===1))mat.side=T.DoubleSide
  mat.defines={['STUDIO_'+role.toUpperCase()]:1}
  if(overlay)mat.defines['STUDIO_'+overlay.toUpperCase()]=1
  mat.onBeforeCompile=shader=>{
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
#ifdef STUDIO_RIG
  attribute float heat;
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
  studioNormal=normalMatrix*objectNormal;
  localPoint=position*1000.;
  pigment=vec3(1.);
  #ifdef USE_COLOR
    pigment=color;
  #elif defined(STUDIO_RIG)
    pigment.r=heat;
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
    vec3 fabric=mix(vec3(.17,.32,.41),vec3(.11,.22,.30),smoothstep(900.,903.,y));
    fabric*=1.-.18*(1.-smoothstep(606.,610.,y));
    base=mix(vec3(.79,.745,.704),fabric,shorts);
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
  gl_FragColor=vec4(rgb,alpha);
}`
