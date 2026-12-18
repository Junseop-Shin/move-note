'use strict'

const handleY = .074, handleZ = -.034

// A vertical displacement is not a rotation angle. Invert the handle's circular arc
// only on the monotone branch used by these illustrative flexion/extension limits.
function poseAngle(motion, t) {
  const [lo,hi] = motion.range.map(deg=>deg*Math.PI/180)
  if (!motion.weight) return lo+(hi-lo)*t
  const offset = Math.atan2(handleZ,handleY)
  const a = Math.sin(lo+offset), b = Math.sin(hi+offset)
  return Math.asin(a+(b-a)*t)-offset
}

function pairedSkin() {
  const skin = studioMaterial('skin', {color:0xccc3ba})
  const compile = skin.onBeforeCompile
  skin.onBeforeCompile = shader => {
    compile(shader)
    shader.fragmentShader = shader.fragmentShader.replace('gl_FragColor=vec4(rgb,alpha);',
      'gl_FragColor=vec4(rgb,alpha)*smoothstep(-226.,-156.,localPoint.y);')
  }
  return skin
}

async function makeWrist(canvas, packet, shared) {
  const T = THREE, V = T.Vector3
  const parts = await decodeMeshes(packet, 'wrist-1.js')
  const renderer = shared || new T.WebGLRenderer({canvas, antialias:true, alpha:true})
  if (!shared) renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .01, 4)
  camera.position.z = 1
  const tilt = new T.Group(), arm = new T.Group(), weight = new T.Group()
  scene.add(tilt)
  tilt.add(arm)
  arm.add(weight)
  const origin = new V(.252,.808,.116), distal = new V(.139,-.963,.231).normalize()
  const dorsal = new V(1,.14,-.03).cross(distal).normalize(), radial = distal.clone().cross(dorsal)
  const skin = pairedSkin()
  const shell = studioMaterial('shell', {opacity:.94})
  const bone = studioMaterial('bone', {color:0xead4b2})
  const focus = studioMaterial('muscle', {overlay:'focus', color:0xff763a})
  const context = studioMaterial('muscle', {color:0x607f93, opacity:.65})
  const meshes = [], v = new V()
  let surface, rest, grip, flat
  for (const {geometry:g,part} of parts) {
    const p = g.attributes.position
    for (let i=0; i<p.count; i++) {
      v.fromBufferAttribute(p,i).sub(origin)
      p.setXYZ(i,radial.dot(v),distal.dot(v),dorsal.dot(v))
    }
    g.deleteAttribute('normal')
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, bone)
    mesh.name = part.group
    arm.add(mesh)
    meshes.push(mesh)
    if (part.group === 'skin') {
      surface = mesh
      rest = p.array.slice()
      grip = curledHand(rest)
      flat = flatHand(rest)
      mesh.renderOrder = 2
    } else if (part.group !== 'bone') muscleFibers(g)
  }

  function cylinder(x, radius, length, color) {
    const shape = new T.CylinderGeometry(radius, radius, length, 48)
    const mesh = new T.Mesh(shape, studioMaterial('fabric', {color}))
    mesh.position.set(x,handleY,handleZ)
    mesh.rotation.z = Math.PI/2
    weight.add(mesh)
  }
  cylinder(0,.011,.194,0x8aa0a8)
  for (const end of [-1,1]) {
    cylinder(end*.078,.044,.026,0x324657)
    cylinder(end*.091,.040,.004,0x1f9e92)
    cylinder(end*.094,.034,.004,0x334b61)
    cylinder(end*.097,.014,.006,0x8ca1b3)
  }

  const p = surface.geometry.attributes.position
  const pair = pairedHands(surface,skin,rest,flat,grip)
  scene.add(pair.group)
  let previous = ''
  function draw(motion, t, direction, view, frame=0, spread=false, height=canvas.clientHeight, mirror=false) {
    scene.scale.x = mirror ? -1 : 1
    const paired = motion.axis==='pair' && !direction
    pair.group.visible = paired
    tilt.visible = !paired
    const vertical = motion.palm === 'vertical'
    const study = !!direction
    const width = canvas.clientWidth
    if (!width || !height) return
    const key = [width,height,direction,vertical,paired,spread].join('/')
    if (previous !== key) {
      if (!shared) renderer.setSize(width,height,false)
      const aspect = width/height
      const span = study ? Math.max(.26,.56/aspect)
        : paired ? (spread ? Math.max(.30,.39/aspect) : Math.max(.326,.488/aspect))
        : vertical ? Math.max(.415,.33/aspect) : Math.max(.326,.466/aspect)
      camera.left = -span*aspect/2
      camera.right = -camera.left
      camera.top = span/2
      camera.bottom = -camera.top
      camera.updateProjectionMatrix()
      previous = key
    }
    if (paired) {
      scene.rotation.y = 0
      pair.pose(motion,t,frame,spread,view)
      renderer.render(scene,camera)
      return
    }
    const muscles = study ? wristGuide.directions[direction].groups : []
    for (const mesh of meshes) {
      mesh.visible = study || mesh === surface
      if (mesh === surface) mesh.material = study ? shell : skin
      else if (study && mesh.name !== 'bone') mesh.material = muscles.includes(mesh.name) ? focus : context
    }
    const a = study ? 0 : poseAngle(motion,t)
    const lateral = motion.axis === 'deviation', twist = motion.axis === 'twist'
    const closed = study ? 0 : motion.grip === 'changing' ? 1-t : Number(motion.grip==='closed')
    const palmView = wristGuide.muscles[muscles[0]]?.face === 'palm'
    const pointsRight = motion.side==='right'
    scene.rotation.y = study ? 0 : motion.weight ? (pointsRight ? .63 : Math.PI-.63)
      : motion.grip==='changing' ? Math.PI+.15 : lateral ? -.68 : 0
    tilt.rotation.z = vertical && !study ? 0 : -Math.PI/2 - (!study && lateral ? .32 : 0)
    tilt.position.set(study ? .053 : motion.weight ? -.035 : 0, vertical && !study ? .068 : 0, 0)
    arm.scale.x = motion.side === 'right' ? -1 : 1
    arm.rotation.y = view + (study ? (palmView ? Math.PI-.25 : -.25)
      : twist ? (vertical ? -Math.PI/2 : .62)
      : lateral ? -.73 : !motion.weight ? -2.2 : motion.palm === 'up' ? 1.56 : -1.56)
    weight.visible = !!motion.weight && !study
    weight.rotation.x = a
    const relaxed = study || closed === 1 ? rest : flat
    for (let i=0; i<p.count; i++) {
      const j=i*3
      const x=relaxed[j]+closed*(grip[j]-relaxed[j])
      const y=relaxed[j+1]+closed*(grip[j+1]-relaxed[j+1])
      const z=relaxed[j+2]+closed*(grip[j+2]-relaxed[j+2])
      const angle = a * (twist ? smooth((y+.26)/.24) : smooth((y+.022)/.048))
      const c=Math.cos(angle), s=Math.sin(angle)
      if (twist) p.setXYZ(i,c*x+s*z,y,-s*x+c*z)
      else if (lateral) p.setXYZ(i,c*x-s*y,s*x+c*y,z)
      else p.setXYZ(i,x,c*y-s*z,s*y+c*z)
    }
    p.needsUpdate = true
    surface.geometry.computeVertexNormals()
    renderer.render(scene,camera)
    if(shared)return {camera,arm,weight,angle:a}
  }
  return draw
}

function smooth(n) {
  const t = Math.max(0, Math.min(1,n))
  return t*t*(3-2*t)
}

function flatHand(rest) {
  const out = rest.slice()
  for (let i=0; i<rest.length; i+=3) {
    const x=rest[i], y=rest[i+1], z=rest[i+2]
    const t=smooth((y-.075)/.06)
    if (isThumb(x,y,z)) continue
    out[i] -= x*t*.26
    out[i+2] += Math.max(0,y-.078)*.43*smooth((y-.081)/.033)
  }
  return out
}

function isThumb(x,y,z) {
  return y<.118 && x>.035 && (x-.4*z>.049 || x>.045)
}

// Approximate a wrap around the handle. Preserve the metacarpals and blend at the webbing.
function curledHand(rest) {
  const out = rest.slice()
  for (let i=0; i<rest.length; i+=3) {
    const x=rest[i], y=rest[i+1], z=rest[i+2]
    if (y<.032) continue
    if (isThumb(x,y,z)) {
      const w=smooth((x-.035)/.014)*smooth((y-.032)/.047)
      out[i] -= w*.021*smooth((y-.066)/.046)
      out[i+1] -= w*.013
      out[i+2] -= w*.022
      continue
    }
    const knuckle = .074+.014*smooth((x+.044)/.053)
    const distance = y-knuckle
    if (distance<=-.013) continue
    const u = smooth((distance+.013)/.036)
    const radius = Math.min(.037,Math.max(.012,.03 + z + Math.max(0,distance)*.38))
    const angle = Math.min(4.35, .66+distance*41)
    out[i] = x*(1-u*.25)
    out[i+1] += u*(.074+radius*Math.sin(angle)-y)
    out[i+2] += u*(-.034+radius*Math.cos(angle)-z)
  }
  return out
}
