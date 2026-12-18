'use strict'

// The contact solve uses the primary hand's local axes, before the camera rotates.
function pairedHands(surface, skin, rest, flat, grip) {
  const T = THREE, V = T.Vector3
  const group = new T.Group(), palms = new T.Group()
  group.add(palms)
  const gap = .00075
  const angle = Math.PI/180
  const primaryColor = new T.Color('#d6c8b9'), otherColor = new T.Color('#7eb7ce')
  const patchColor = new T.Color('#ff9b49')
  const basis = new T.Matrix4()
  function make(name) {
    const g = surface.geometry.clone()
    const colors = new T.BufferAttribute(new Float32Array(rest.length),3)
    g.setAttribute('color',colors)
    const mat = skin.clone()
    mat.defines = {...skin.defines}
    mat.vertexColors = true
    mat.color.set(0xffffff)
    g.setAttribute('height',new T.BufferAttribute(Float32Array.from({length:rest.length/3},(_,i)=>rest[i*3+1]),1))
    mat.onBeforeCompile = shader => {
      skin.onBeforeCompile(shader)
      shader.vertexShader='attribute float height;\n'+shader.vertexShader.replace('localPoint=position*1000.;','localPoint=vec3(position.x,height,position.z)*1000.;')
    }
    const mesh = new T.Mesh(g,mat)
    mesh.name = name
    mesh.frustumCulled = false
    palms.add(mesh)
    return mesh
  }
  const first = make('primary'), second = make('support')
  function orient(mesh, along, back, mirror) {
    const across = new V().crossVectors(along,back)
    mesh.quaternion.setFromRotationMatrix(basis.makeBasis(across,along,back))
    mesh.scale.x = mirror ? -1 : 1
  }
  const up = new V(0,1,0), toward = new V(0,0,1), left = new V(-1,0,0)
  const tint = new T.Color()
  function paint(mesh, shape, region, show) {
    const {position:p, color} = mesh.geometry.attributes
    const base = mesh === first ? primaryColor : otherColor
    for (let i=0; i<p.count; i++) {
      const j=i*3
      const strength=show ? region(shape[j],shape[j+1],shape[j+2]) : 0
      tint.copy(base).lerp(patchColor,strength).toArray(color.array,j)
    }
    color.needsUpdate=true
  }
  function update(mesh, shape, bend, forearm) {
    const p=mesh.geometry.attributes.position
    for (let i=0; i<p.count; i++) {
      const j=3*i, x=shape[j], y=shape[j+1], z=shape[j+2]
      const mix=smooth((y+.03)/.062)
      const a=bend*(forearm ? 1-mix : mix)
      const c=Math.cos(a), s=Math.sin(a)
      p.setXYZ(i,x,c*y-s*z,s*y+c*z)
    }
    p.needsUpdate=true
    mesh.geometry.computeVertexNormals()
  }

  // The far fingers curve around the edge of the other hand. Thumb motion is illustrative.
  function cradle(sign) {
    const out=flat.slice()
    for (let i=0; i<flat.length; i+=3) {
      const y=flat[i+1], z=flat[i+2]
      const thumb=smooth((rest[i]-.028)/.019)*(1-smooth((y-.104)/.028))
      const joint = sign<0 ? .126 : .136
      if (sign<0) out[i+2] -= .016*smooth((y-.053)/.058) + .014*(1-smooth(Math.abs(y-.091)/.042))
      else out[i+2] -= .018*smooth((y-.068)/.05)
      if (sign>0) out[i+2] -= (y-.086)*.28*smooth((y-.021)/.058)
      if (thumb) out[i+2]+=(z+smooth((y-.04)/.05)*.029-out[i+2])*thumb
      if (y<=joint) continue
      const radius = sign<0 ? .029 : .056
      const a = (y-joint)/radius
      out[i+1] = joint+(radius+z)*Math.sin(a)
      out[i+2] += (radius+z)*(Math.cos(a)-1)
    }
    return out
  }
  const together=flat.slice(), open=flat.slice()
  for (let i=0; i<rest.length; i+=3) {
    const x=rest[i], y=rest[i+1], z=rest[i+2]
    if (isThumb(x,y,z)) {
      const a=-.55*smooth((y-.05)/.056)*smooth((x-.035)/.012)
      open[i]=.038+(x-.038)*Math.cos(a)-(y-.05)*Math.sin(a)
      open[i+1]=.05+(x-.038)*Math.sin(a)+(y-.05)*Math.cos(a)
      open[i+2]=z-.067*a
      continue
    }
    const w=smooth((y-.081)/.05)
    together[i+2] += .006*smooth((y-.014)/.05) - w*.016
    open[i+2] += .012*smooth((y-.112)/.06) - .004*w
  }
  const target = Float32Array.from(flat,(v,i)=>v*.3+grip[i]*.7)
  const curled = cradle(-1), draped = cradle(1)
  let current = '', clearance
  function pose(motion, t, frame, spread, view) {
    const joined = motion.family==='back_to_back'
    const braced = motion.family==='braced_wrist'
    const side = braced ? 1 : -1
    const a = poseAngle(motion,t)
    const active = braced ? target : joined ? together : open
    const helper = joined ? together : braced ? draped : curled
    const key = motion.family + '/' + spread + '/' + !!motion.centered
    if (current !== key) {
      const band = (d,r) => 1-smooth(Math.abs(d)/r)
      const back = (x,y,z) => band(x,.051)*band(y-.059,.082)*smooth((z+.007)/.015)
      const area = joined ? back : braced
        ? (x,y,z) => band(x+(motion.centered?0:.017),.045)*band(y-.041,.055)*smooth((z+.007)/.015)
        : (x,y,z) => band(x,.053)*band(y-.097,.062)*smooth((.005-z)/.016)
      const opposing = joined ? back : (x,y,z) => band(x,.052)*band(y-.105,.068)*smooth((.005-z)/.016)
      paint(first,flat,area,spread)
      paint(second,flat,opposing,spread)
      if (!joined && !spread) {
        update(first,active,0,false)
        update(second,helper,0,false)
        orient(second,left,new V(0,0,side),true)
        second.position.set(motion.centered ? .111 : .094,braced ? .044 : .111,0)
        clearance=separation(first,second,side)+gap
      }
      current=key
    }
    group.rotation.set(0,0,0)
    group.position.set(0,0,0)
    palms.rotation.set(0,0,0)
    if (spread) {
      update(first,flat,0,false)
      update(second,flat,0,false)
      const facing = joined || braced ? toward : new V(0,0,-1)
      orient(first,up,facing,joined)
      orient(second,up,joined ? toward : new V(0,0,-1),!joined)
      first.position.set(-.091,-.056,0)
      second.position.set(.091,-.056,0)
      group.rotation.y=view
      return
    }
    if (joined) {
      const slope = (-6+12*smooth((frame-3)/10))*angle
      const c=Math.cos(slope), s=Math.sin(slope)
      orient(first,new V(c,s,0),new V(-s,c,0),true)
      orient(second,new V(-c,s,0),new V(s,c,0),false)
      update(first,together,a-slope,false)
      update(second,together,a-slope,false)
      const p=first.geometry.attributes.position
      let edge=0
      for (let i=0; i<p.count; i++) edge=Math.max(edge, c*p.getY(i)-s*p.getZ(i))
      const offset=edge+gap/2+.024*(1-t)
      first.position.set(-offset,.066,0)
      second.position.set(offset,.066,0)
      group.rotation.set(.14,view+.16,0)
    } else {
      orient(first,up,toward,false)
      first.position.set(0,0,0)
      update(first,active,-a,true)
      if (!braced) {
        const p=second.geometry.attributes.position
        for (let i=0; i<p.count; i++) {
          const j=3*i, x=helper[j], y=helper[j+1], z=helper[j+2]
          if (y>=.016) continue
          const w=smooth((.016-y)/.065)
          const flex=w*t*.80, swivel=-w*(1-.32*t)
          const r=y*Math.cos(flex)-z*Math.sin(flex)
          p.setXYZ(i,x*Math.cos(swivel)-r*Math.sin(swivel),x*Math.sin(swivel)+r*Math.cos(swivel),y*Math.sin(flex)+z*Math.cos(flex))
        }
        p.needsUpdate=true
        second.geometry.computeVertexNormals()
      }
      const air=braced ? .125*(1-t) : 0
      second.position.z=side*(clearance+air)
      palms.quaternion.setFromRotationMatrix(basis.makeBasis(new V(0,0,-1),left,up))
      palms.rotateX(a)
      group.rotation.set(braced ? .68 : .12,view+(braced ? motion.centered ? -.14 : -.86 : .14),0)
      group.position.set(braced ? 0 : -.025,braced ? .005 : -.037,0)
    }
  }
  return {group,pose}
}

// At each shared footprint compare the inward-facing extremities of the two scans.
// Use a short lateral tolerance for the different vertex densities on the two hands.
function separation(first,second,side) {
  const bucket=.005
  const grid=new Map()
  const p=first.geometry.attributes.position
  for (let i=0; i<p.count; i++) {
    const x=p.getX(i), y=p.getY(i)
    if (y<-.06) continue
    const id=Math.floor(x/bucket)*1024+Math.floor(y/bucket)
    if (!grid.has(id)) grid.set(id,[])
    grid.get(id).push([x,y,side*p.getZ(i)])
  }
  let max=-Infinity
  const q=second.geometry.attributes.position, v=new THREE.Vector3()
  second.updateMatrix()
  for (let i=0; i<q.count; i++) {
    v.fromBufferAttribute(q,i).applyMatrix4(second.matrix)
    if (Math.abs(v.x)>.11) continue
    const id=Math.floor(v.x/bucket)*1024+Math.floor(v.y/bucket)
    for (let a=-1; a<=1; a++) for (let b=-1; b<=1; b++) {
      const points=grid.get(id+a*1024+b)
      if (!points) continue
      for (const [x,y,z] of points) {
        if ((x-v.x)**2+(y-v.y)**2<bucket**2) max=Math.max(max,z-side*v.z)
      }
    }
  }
  if (!Number.isFinite(max)) throw Error('No common hand surface')
  return max
}
