'use strict'
function createWristCues(canvas){
  const c=canvas.getContext('2d')
  const mint='#66ffe1',amber='#ffbf74',light='#f3fcff',ink='#091f31'
  let width,height,small
  function reset(w,h){
    width=w;height=h;small=w<500
    const ratio=Math.min(2,devicePixelRatio)
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    }
    c.setTransform(ratio,0,0,ratio,0,0)
    c.clearRect(0,0,w,h)
    c.lineCap='round';c.lineJoin='round'
  }
  function project(camera,x,y,w,h){
    return point=>{
      const v=point.clone().project(camera)
      return [x+(1+v.x)*w/2,y+(1-v.y)*h/2]
    }
  }
  function line(a,b,color=mint,dash=false,weight=2){
    c.beginPath()
    c.moveTo(...a);c.lineTo(...b)
    if(dash)c.setLineDash([4,5])
    c.lineWidth=weight+2;c.strokeStyle='#03162485';c.stroke()
    c.lineWidth=weight;c.strokeStyle=color;c.stroke()
    c.setLineDash([])
  }
  function arrow(a,b,color=mint,both=false){
    const len=Math.hypot(a[0]-b[0],a[1]-b[1])
    if(len<4)return
    const head=(from,to)=>{
      const phi=Math.atan2(from[1]-to[1],from[0]-to[0])
      const r=Math.min(len*.32,small?6:9)
      for(const sign of [-1,1])line(to,[to[0]+r*Math.cos(phi+sign*.57),to[1]+r*Math.sin(phi+sign*.57)],color)
    }
    line(a,b,color)
    head(a,b)
    if(both)head(b,a)
  }
  function dot([x,y],color=mint,r=small?5:7){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2)
    c.strokeStyle='#021924a8';c.lineWidth=4;c.stroke()
    c.fillStyle=ink+'b5';c.fill()
    c.strokeStyle=color;c.lineWidth=2;c.stroke()
    c.beginPath();c.arc(x,y,1.7,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  function label(name,x,y,color=light){
    const font=small?11:13
    c.font='650 '+font+'px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
    const w=c.measureText(name).width+18,h=font+11
    x=Math.max(w/2+5,Math.min(width-w/2-5,x))
    y=Math.max(h/2+3,Math.min(height-h/2-3,y))
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,8)
    c.fillStyle='#061d2eed';c.fill()
    c.lineWidth=1;c.strokeStyle=color+'70';c.stroke()
    c.textBaseline='middle';c.textAlign='center';c.fillStyle=color
    c.fillText(name,x,y+.5)
  }
  // Picks the nearest free spot for a label: clear of the stage buttons, the guide lines and the frame.
  function place(point,name,top,bottom,avoid){
    const font=small?11:13
    c.font='650 '+font+'px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
    const w=c.measureText(name).width+18,h=font+11,box=canvas.getBoundingClientRect()
    const blocks=[...document.querySelectorAll('#view-title,.views,.zoom,#compass')].map(node=>node.getBoundingClientRect())
      .filter(r=>r.width).map(r=>[r.left-box.left-12,r.top-box.top-8,r.right-box.left+8,r.bottom-box.top+8])
    const gap=(x,y,[ax,ay],[bx,by])=>{
      const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)))
      return Math.hypot(x-ax-t*dx,y-ay-t*dy)
    }
    let best
    for(const r of [small?52:70,small?76:104,small?104:140])for(let k=0;k<16;k++){
      const x=point[0]+Math.cos(k*Math.PI/8)*r*1.25,y=point[1]+Math.sin(k*Math.PI/8)*r
      if(x-w/2<6||x+w/2>width-6||y-h/2<top||y+h/2>bottom)continue
      if(blocks.some(([l,t,right,b])=>x+w/2>l&&x-w/2<right&&y+h/2>t&&y-h/2<b))continue
      let clear=1e9
      for(const path of avoid)for(let n=1;n<path.length;n++)for(const ox of [-w/2,0,w/2])clear=Math.min(clear,gap(x+ox,y,path[n-1],path[n]))
      const score=Math.min(clear,60)-r*.3
      if(!best||score>best[2])best=[x,y,score]
    }
    return best
  }
  function pointer(point,name,top,bottom,color=mint,avoid){
    const spot=avoid&&place(point,name,top,bottom,avoid)
    const toward=point[0]>width*.59?-1:1
    const x=spot?spot[0]:point[0]+toward*Math.min(94,width*.23)
    const y=spot?spot[1]:point[1]>(top+bottom)*.5?top+16:bottom-16
    line(point,[x,y],color,false,1.5)
    dot(point,color)
    label(name,x,y,color)
  }
  function trail(points){
    if(points.length<2)return
    c.beginPath()
    c.moveTo(...points[0])
    for(const p of points.slice(1))c.lineTo(...p)
    c.lineWidth=5
    c.strokeStyle='#04223888'
    c.stroke()
    c.lineWidth=2
    c.strokeStyle='#f8c37e'
    c.setLineDash([2,5])
    c.stroke()
    c.setLineDash([])
    dot(points[0],light,small?3:4)
    dot(points.at(-1),amber,small?4:5)
  }
  function hinge(origin,start,end,color=mint){
    line(origin,start,light,true,1.5)
    line(origin,end,color,false,2.5)
    arrow(start,end,color)
    dot(origin,light,4)
  }
  return {reset,project,line,arrow,dot,label,pointer,hinge,trail,mint,amber,light}
}
