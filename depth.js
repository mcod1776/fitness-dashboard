/* Nabd. Small, on-demand 3-D views. All measurements stay in the original readers. */
(()=>{
'use strict'
const PI=Math.PI, TAU=2*PI, sin=Math.sin, cos=Math.cos
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b))
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const el=(tag,cls)=>{let o=document.createElement(tag);o.className=cls;return o}
const mark=(node)=>{node.setAttribute('aria-hidden','true');return node}
function canvas(parent,cls,w,h,scale=2){
  const cv=mark(el('canvas',cls))
  cv.width=w*scale;cv.height=h*scale
  const c=cv.getContext('2d')
  c.scale(scale,scale)
  parent.append(cv)
  return c
}
function grad(c,x,y,u,v,...colors){
  const a=c.createLinearGradient(x,y,u,v)
  colors.forEach((color,i)=>a.addColorStop(i/(colors.length-1),color))
  return a
}
function disk(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function glow(c,x,y,r,tint,opacity=1){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00')
  c.save();c.globalAlpha=opacity;disk(c,x,y,r,g);c.restore()
}
function path(c,pts,ink,weight=1,fill){
  if(!pts.length)return
  c.beginPath();c.moveTo(...pts[0])
  for(let i=1;i<pts.length;i++)c.lineTo(...pts[i])
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(ink){c.strokeStyle=ink;c.lineWidth=weight;c.stroke()}
}
function tween(ms,fn,delay=0) {
  let id, start
  if(motion.matches){fn(1);return ()=>{}}
  const run=t=>{
    if(start==null)start=t+delay
    const u=motion.matches?1:clamp((t-start)/ms)
    fn(1-(1-u)**3)
    if(u<1)id=requestAnimationFrame(run)
  }
  id=requestAnimationFrame(run)
  return ()=>cancelAnimationFrame(id)
}
function drag(target,callback,end){
  let active=null,x0
  target.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return
    x0=e.clientX;active=e.pointerId
    target.setPointerCapture?.(active)
    callback(0,true)
  })
  target.addEventListener('pointermove',e=>{
    if(active===e.pointerId)callback(e.clientX-x0,false)
  })
  for(const k of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(k,e=>{
    if(active===e.pointerId){active=null;end?.()}
  })
}
// Gauge case, recessed scale, luminous bevels and the measured arc are independent layers.
function gauge(button,value,color,index){
  const dial=button.querySelector('.dial'),c=canvas(dial,'face11',180,180)
  const arc=(r,width,stroke,percent=1,a=-PI/2)=>{
    if(!percent)return
    c.beginPath();c.arc(0,0,r,a,a+percent*TAU);c.strokeStyle=stroke;c.lineWidth=width;c.stroke()
  }
  c.translate(90,87)
  const vertical=(...colors)=>grad(c,-15,-83,20,82,...colors)
  const casing=grad(c,-72,-65,60,72,'#304654','#a3bcc1','#1d333e','#324854','#091a24','#69848a','#152e38')
  const inside=vertical('#14242f','#0a1620','#12242d')
  const shell=vertical('#35505d','#132833','#07141c')
  const cover=vertical('#07141b','#132630','#243e46')
  const band=vertical('#f4fffc',color,color,color+'c8',color)
  const center=grad(c,-28,-36,30,36,'#263f4a','#0e1b25','#0b1721')
  function render(f){
    const v=clamp(value/100)*f
    c.clearRect(-90,-87,180,180)
    c.save()
    c.translate(0,6)
    disk(c,0,0,83,'#03090e')
    arc(82,1.4,'#66879366')
    c.restore()
    disk(c,0,3,83,cover);disk(c,0,0,83,casing)
    disk(c,0,0,81,inside);arc(79.6,1,'#020f19')
    for(let k=0;k<60;k++){
      const a=k*TAU/60-PI/2, dx=cos(a), dy=sin(a),major=k%5===0
      const r=major?71:73.6
      path(c,[[dx*r,dy*r],[dx*77,dy*77]], k/60<v ? color+(major?'ff':'96'):major?'#658898':'#42596a',major?2.1:1)
    }
    c.lineCap='round'
    arc(60,18,'#09161d');arc(60,14,shell);arc(59,10,vertical('#0f1b28','#20343e'))
    disk(c,0,0,49,center);arc(49,1.2,'#58788366')
    glow(c,0,-33,46,color,.09)
    if(v){
      c.save();c.shadowColor=color+'9a';c.shadowBlur=17;arc(60,9,color+'ac',v);c.restore()
      c.save();c.translate(0,3);arc(60,13,'#031218',v);arc(60,12,color+'78',v);c.restore()
      arc(60,12,band,v);arc(63.6,1.4,'#ffffff78',v);arc(57,1.1,'#0b232430',v)
      const t=TAU*v-PI/2,x=60*cos(t),y=60*sin(t)
      glow(c,x,y,15,color,.7);disk(c,x,y,5.8,color);disk(c,x,y,3.2,'#fff')
    }
    c.lineCap='butt'
  }
  render(motion.matches?1:0)
  dial.classList.add('made11')
  if(!motion.matches)tween(930,t=>{if(dial.isConnected)render(t)},70*index)
}
// The chart retains the source coordinates. Scrubbing selects recorded points only.
function trend(host,pts,dates,vals,unit,label){
  const svg=host.querySelector('svg'),header=host.querySelector('header span')
  const area=svg.querySelectorAll('path')[1]
  const ns='http://www.w3.org/2000/svg'
  const shape=(tag,attrs,parent=svg)=>{
    const node=document.createElementNS(ns,tag)
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
    parent.append(node)
    return node
  }
  const lines=shape('g',{'stroke-width':.8,stroke:'currentColor','stroke-opacity':.22})
  for(const [[x,y],[u,v]] of pts.slice(1).map((p,i)=>[pts[i],p])){
    for(let xx=x;xx<u-1;xx+=3.5){
      const yy=y+(v-y)*(xx-x)/(u-x)
      shape('path',{d:'M'+xx+' '+(yy+2)+'V91'},lines)
    }
  }
  svg.insertBefore(lines,area)
  svg.querySelector('circle:last-of-type')?.setAttribute('r','2.4')
  const cursor=shape('g',{})
  shape('path',{stroke:'currentColor','stroke-dasharray':'2 2',opacity:.7,d:'M0 -100V100'},cursor)

  shape('circle',{r:10,fill:'currentColor',opacity:.18},cursor)
  shape('circle',{r:5.1,fill:'#fff',stroke:'currentColor','stroke-width':2},cursor)
  let current=-1
  const track=el('div','history11')
  svg.before(track);track.append(svg)
  track.tabIndex=0;track.dir='ltr';track.setAttribute('role','slider')
  for(const [k,v] of Object.entries({label:'قراءة '+label,valuemin:1,valuemax:dates.length}))track.setAttribute('aria-'+k,v)
  const select=i=>{
    i=clamp(i,0,pts.length-1)
    if(i===current)return
    current=i
    const [x,y]=pts[i]
    cursor.setAttribute('transform','translate('+x+' '+y+')')
    cursor.firstChild.setAttribute('d','M0 '+(3-y)+'V'+(91-y))
    const display=vals[i]+unit,dt=dates[i].slice(8)+'/'+dates[i].slice(5,7)
    header.innerHTML='<bdi dir="ltr">'+display+'</bdi><span> · </span><bdi dir="ltr">'+dt+'</bdi>'
    track.setAttribute('aria-valuenow',i+1);track.setAttribute('aria-valuetext',dates[i]+'، '+display)
  }
  const move=e=>{
    const b=svg.getBoundingClientRect()
    select(Math.round(((e.clientX-b.left)/b.width*400-6)*(pts.length-1)/388))
  }
  track.onpointerdown=e=>{if(e.isPrimary){track.setPointerCapture?.(e.pointerId);move(e)}}
  track.onpointermove=e=>{if(track.hasPointerCapture?.(e.pointerId)||e.pointerType==='mouse')move(e)}
  track.onkeydown=e=>{
    const i={Home:0,End:pts.length-1,ArrowLeft:current-1,ArrowRight:current+1}[e.key]
    if(i!=null){e.preventDefault();select(i)}
  }
  select(pts.length-1)
}

// Parametric stadium. Keep the lap marker on the same measured line as the reference lap.
function stadium(art,ratio){
  const stage=el('div','venue11'), c=canvas(stage,'arena11',560,310), f=canvas(stage,'pacer11',560,310)
  const readout=art.querySelector('div'),original=readout.innerHTML
  art.append(stage)
  const toggle=el('button','view11')
  toggle.type='button';toggle.textContent='من فوق'
  toggle.setAttribute('aria-label','تبديل زاوية المضمار')
  art.after(toggle)
  let yaw=-.27,tilt=.78,top=false,run=null,seed=0,stop
  const wall=42.195, r0=(400-4*wall)/TAU
  function world(t,r){
    const length=4*wall+TAU*r0
    let k=t*length
    if(k<=2*wall)return [wall-k,r]
    k-=2*wall
    if(k<=PI*r0)return [-wall-r*sin(k/r0),r*cos(k/r0)]
    k-=PI*r0
    if(k<=2*wall)return [-wall+k,-r]
    k=(k-2*wall)/r0
    return [wall+r*sin(k),-r*cos(k)]
  }
  function pos(x,z,y=0){
    const a=x*cos(yaw)-z*sin(yaw), b=x*sin(yaw)+z*cos(yaw)
    const zoom=2.72
    return [280+zoom*a,158+zoom*(b*sin(tilt)-y*cos(tilt))]
  }
  function outline(r,h=0,start=0,end=1,n=150){
    return Array.from({length:n+1},(_,i)=>pos(...world(start+(end-start)*i/n,r),h))
  }
  const at=(t,r,h=0)=>pos(...world(t,r),h)
  function field(){
    c.clearRect(0,0,560,310)
    c.lineJoin='round'
    c.save();c.shadowBlur=38;c.shadowColor='#000a';c.shadowOffsetY=16
    path(c,outline(51,-6),null,0,'#06121f');c.restore()
    for(const [h,r,color] of [[-6,51,'#0a1725'],[-5,51,'#41607c'],[-4,51,'#102133'],[-3,51,'#1d3747'],[-2,51,'#172939'],[-1,51,'#6d96a2'],[0,51,'#132838']])
      path(c,outline(r,h),null,0,color)
    path(c,outline(50),'#668597',.8,'#233d4d')
    path(c,outline(48),'#688293',1,grad(c,0,40,400,310,'#39687c','#215578','#16314c'))
    path(c,outline(35),'#8aa7b5',1,grad(c,150,50,285,270,'#195b51','#113d3c','#0b262d'))
    c.save();c.clip()
    for(let x=-78;x<75;x+=15)path(c,[[x,-36],[x+7.5,-36],[x+7.5,36],[x,36]].map(p=>pos(...p)),null,0,'#abffc60c')
    const line=pts=>path(c,pts.map(p=>pos(...p)),'#8ed0be46',1)
    line([[-50,-30],[50,-30],[50,30],[-50,30],[-50,-30]])
    line([[0,-30],[0,30]])
    line(Array.from({length:51},(_,i)=>[9*sin(TAU*i/50),9*cos(TAU*i/50)]))
    for(const s of [-1,1]){
      line([[s*50,-17],[s*35,-17],[s*35,17],[s*50,17]])
      line([[s*50,-7],[s*44,-7],[s*44,7],[s*50,7]])
    }
    c.restore()
    for(let j=0;j<9;j++)path(c,outline(35+j*1.62),'#bae8ff88',j%8?.8:1.5)
    for(let i=0;i<4;i++)path(c,[at(i/4,35),at(i/4,48)],'#d6faffcc',1.65)
    for(let i=0;i<8;i++)path(c,[at(.006*i,35+i*1.62),at(.006*i,36.62+i*1.62)],'#def9ff',1.6)
    // Tiered rim, with gaps at the run-in and finish.
    for(let i=0;i<88;i++){
      const t=i/88
      if(i%11===0)continue
      for(let j=0;j<3;j++){
        const rad=49+j*1.2
        path(c,[at(t,rad,j*.72),at(t+.009,rad,j*.72)],j===2?'#80bdd2':'#476b80',1.7)
      }
    }
    const poles=[[-51,-39],[51,-39],[-51,39],[51,39]]
    if(tilt<1.48)for(const [x,z] of poles){
      const foot=pos(x,z,1),p=pos(x,z,21)
      path(c,[foot,p],'#132433',4);path(c,[foot,p],'#83afc2',1.5)
      const [u,v]=p
      c.fillStyle='#284357';c.fillRect(u-14,v-6,28,12)
      glow(c,u,v,38,'#92ecff',.34)
      for(let i=-2;i<=2;i++)for(let j of [-2,2])disk(c,u+i*5,v+j,1.9,'#e3ffff')
    }
    const value=clamp(ratio||0)
    c.lineCap='round'
    if(value>0){
      c.save();c.shadowBlur=15;c.shadowColor='#b7ff63'
      path(c,outline(r0,.7,0,value),'#bef863',5.2)
      c.restore()
      path(c,outline(r0,1,0,value),'#e3ffb8',1.2)
      disk(c,...at(value,r0,1),5.8,'#c5ff77');disk(c,...at(value,r0,1),3,'#173633')
    }
    disk(c,...at(0,r0,1),4.4,'#ffffff')
    paint()
  }
  function paint(){
    f.clearRect(0,0,560,310)
    if(run===null)return
    const [x,y]=at(run,43,1)
    f.lineCap='round'
    for(let i=1;i<=18;i++){
      const p=(run-i*.004+1)%1
      path(f,[at(p,43,1),at(p+.004,43,1)],'rgba(92,233,255,'+(1-i/19)+')',4.5)
    }
    glow(f,x,y,23,'#55e8ff',.91)
    disk(f,x,y,8,'#0c2939');disk(f,x,y,6.2,'#61eeff');disk(f,x,y,3.6,'#fff')
  }
  function adjust(){
    stop?.()
    const a=yaw,b=tilt
    toggle.textContent=top?'من زاوية':'من فوق'
    toggle.setAttribute('aria-pressed',String(top))
    stop=tween(480,t=>{yaw=a+((top?0:-.27)-a)*t;tilt=b+((top?PI/2:.78)-b)*t;field()})
  }
  drag(stage,(dx,begin)=>{
    if(begin){stop?.();seed=yaw;return}
    if(top){top=false;toggle.textContent='من فوق';toggle.setAttribute('aria-pressed','false')}
    tilt=.78;yaw=clamp(seed+dx/stage.clientWidth*1.5,-.52,.52)
    field()
  })
  toggle.onclick=()=>{top=!top;adjust()}
  field()
  art.classList.add('arenaReady')
  let lapId
  return {
    lap(fraction,i){run=fraction;paint()
      if(lapId!==i){lapId=i;readout.innerHTML='<strong>'+i+'</strong><span>رقم اللفة</span>'}
    },
    reset(){run=null;lapId=null;readout.innerHTML=original;paint()}
  }
}

// Build the segmented figure from elliptical cross-sections in model coordinates.
// The display is schematic. It never attempts to infer shape from body measurements.
function figure(){
  const vertices=[],faces=[],segments=32
  function loft(part,sections,side=1,shape=null){
    const base=vertices.length
    sections.forEach(([y,x,rx,rz,z=0],j)=>{
      for(let k=0;k<segments;k++){
        const t=k*TAU/segments
        let px=x*side+rx*sin(t),pz=z+rz*cos(t)
        if(shape)pz+=shape(px,y,t)
        vertices.push({x:px,y,z:pz,u:k/segments,v:j,part})
      }
    })
    for(let j=0;j<sections.length;j++)for(let i=0;i<segments;i++){
      const ix=(row,col)=>base+row*segments+(col+segments)%segments
      const v=vertices[ix(j,i)],l=vertices[ix(j,i-1)],r=vertices[ix(j,i+1)]
      const b=vertices[ix(Math.min(sections.length-1,j+1),i)],a=vertices[ix(Math.max(0,j-1),i)]
      const dx=r.x-l.x,dz=r.z-l.z,dy=b.y-a.y
      const nx=-dz*dy,ny=dz*(b.x-a.x)-dx*(b.z-a.z),nz=dx*dy
      const n=Math.hypot(nx,ny,nz)||1
      Object.assign(v,{nx:nx/n,ny:ny/n,nz:nz/n})
      if(j){
        const A=ix(j-1,i),B=ix(j-1,i+1),C=ix(j,i),D=ix(j,i+1)
        faces.push([A,B,C],[C,B,D])
      }
    }
  }
  // Trunk with a subtle sternum, scapula and abdominal contours.
  loft(2,[[32,0,6,6,-2],[41,0,8,8,-2],[45,0,16,9,-2],[49,0,26,12,-1],
    [56,0,29,14],[64,0,28,16,1],[70,0,26,16,1],[75,0,25,15],[84,0,23,14],[92,0,21,13],
    [101,0,20,13],[111,0,21,14],[120,0,23,15,-1],[130,0,24,15,-2],[137,0,20,13,-2],[145,0,10,8],[148,0,.1,.1]],
    1,(x,y,t)=>{const k=Math.abs(x),gauss=n=>Math.exp(-n*n)
      return cos(t)>0?cos(t)*(3*gauss((k-12)/10)*gauss((y-65)/8)-1.25*gauss(k/2)+.85*gauss((k-6)/5)*gauss((y-93)/16)*cos(.59*(y-84))):gauss(k/2)-1.4*gauss((k-12)/8)*gauss((y-61)/13)})
  loft(-1,[[5,0,.3,.5],[6,0,6,7],[9,0,10,11],[14,0,12,14],[21,0,12.5,14.5],
    [25,0,11.8,14.5,1],[31,0,10,12,2],[36,0,7.3,8,5],[39,0,4,5,7],[39.5,0,.2,.2,7]])
  for(const s of [-1,1]){
    const arm=s===-1?0:1,leg=arm+3
    loft(arm,[[47,28,.2,.2],[48,29,5,6],[52,30,8.5,10],[57,31,9.2,11],[63,32,8.6,10],[70,34,7,8],[78,36,7.4,9.6],[84,38,6.6,8.5],[91,40,5.5,6.4,-1],[96,41,6,6.6,-1],[101,43,6.6,7],[110,46,5.7,6,2],[119,49,4,4.5,4],[126,50,3.5,3.6,5],[129,51,3.4,3.4,5]],s)
    loft(arm,[[125,50,3,3,5],[131,52,4.4,5,6],[137,52.8,4.7,5.5,6],[143,53,3.3,4,7],[149,52,2,2,8],[151,51,.4,.3,8]],s)
    loft(arm,[[130,50,.8,1,8],[134,49,1.8,2,9],[140,47,1.1,1.1,11],[141,47,.2,.2,11]],s)
    loft(leg,[[118,13,5,5],[124,13,10,12,-2],[132,13,12,15,-2],[141,13,12.4,15.6,-1],[152,13.5,12,15,1],[163,14,11,13,2],[175,15,9,11,2],[185,15,7.7,9,2],[192,15,7.1,8,3],[198,15,7.4,8,3],[204,15,7,7,1],[212,15.8,8.2,10,-2],[220,16,8.5,10.6,-3.2],[228,16.5,7.5,9.2,-3],[238,17.2,5.8,7,-2],[249,17.5,4.2,5,-1],[255,18,4.5,5.7,-1],[261,18,4,4,0]],s)
    loft(leg,[[251,18,3,4],[257,18,5,7],[262,19,5.6,10,3],[266,20,6,15,7],[269,20,6,15,7],[270,20,5,14,7],[270.5,20,.1,.1,7]],s)
  }
  return {vertices,faces}
}
function body(map){
  const pane=map.closest('.bs-segments'), dl=map.querySelector('dl')
  const stage=el('div','anatomy11')
  map.insertBefore(stage,dl)
  const c=canvas(stage,'model11',320,296)
  const {vertices,faces}=figure(),w=640,h=592,buffer=c.createImageData(w,h),rgba=buffer.data
  const depth=new Float32Array(w*h)
  let tint='#65d8f5',angle=.15,base=0,part=-2,stop,scheduled=0
  const controls=el('div','spin11')
  controls.innerHTML='<span>مجسّم توضيحي · اسحب للتدوير</span><button type="button">من الأمام</button><button type="button">من الخلف</button>'
  map.after(controls)
  const [front,back]=controls.querySelectorAll('button')
  stage.setAttribute('role','slider')
  stage.setAttribute('aria-label','زاوية مجسّم الجسم')
  stage.setAttribute('aria-valuemin','0')
  stage.setAttribute('aria-valuemax','359')
  stage.tabIndex=0
  stage.onkeydown=e=>{
    const dest={Home:0,End:359*PI/180,ArrowRight:angle+PI/8,ArrowLeft:angle-PI/8,ArrowUp:angle+PI/8,ArrowDown:angle-PI/8}[e.key]
    if(dest!=null){e.preventDefault();turn(dest)}
  }
  function render(){
    scheduled=0
    const co=cos(angle),si=sin(angle)
    const red=parseInt(tint.slice(1,3),16),green=parseInt(tint.slice(3,5),16),blue=parseInt(tint.slice(5,7),16)
    depth.fill(-1e4);rgba.fill(0)
    for(const p of vertices){
      const nx=p.nx*co+p.nz*si,ny=p.ny,nz=p.nz*co-p.nx*si
      const light=clamp(-.45*nx-.64*ny+.61*nz)
      const spec=clamp(-.28*nx-.45*ny+.847*nz)**23
      const rim=(1-clamp(nz))**2.2
      const mul=p.part===part?1:part===-2?.88:.36
      p.I=mul*(.14+.63*light+.41*rim+.23*clamp(nx-.35*ny)**4)
      p.white=mul*(.58*spec+.36*rim)
      p.X=320+2*(p.x*co+p.z*si)
      p.Y=2*(p.y+4)
      p.Z=p.z*co-p.x*si
    }
    // Depth-buffered triangles with interpolated lighting. No WebGL context required.
    for(const face of faces){
      const a=vertices[face[0]],b=vertices[face[1]],d=vertices[face[2]]
      const ux=b.X-a.X,uy=b.Y-a.Y,vx=d.X-a.X,vy=d.Y-a.Y
      const den=ux*vy-uy*vx
      if(den<=.0001)continue
      const xa=Math.ceil(Math.min(a.X,b.X,d.X)),xb=Math.floor(Math.max(a.X,b.X,d.X))
      const ya=Math.ceil(Math.min(a.Y,b.Y,d.Y)),yb=Math.floor(Math.max(a.Y,b.Y,d.Y))
      for(let y=ya;y<=yb;y++){
        let u=((xa-a.X)*vy-(y-a.Y)*vx)/den,v=((y-a.Y)*ux-(xa-a.X)*uy)/den
        for(let x=xa;x<=xb;x++,u+=vy/den,v-=uy/den){
          const s=1-u-v
          if(s<-.0001||u<-.0001||v<-.0001)continue
          const z=a.Z*s+b.Z*u+d.Z*v,idx=y*w+x
          if(z<depth[idx])continue
          depth[idx]=z
          const L=a.I*s+b.I*u+d.I*v,ref=(a.white*s+b.white*u+d.white*v)*220
          const wire=Math.min(s,u,v)<.027?11:0
          const white=ref+wire+(a.part===part?38:0)
          rgba[4*idx]=L*red+white+3
          rgba[4*idx+1]=L*green+white+7
          rgba[4*idx+2]=L*blue+white+14
          rgba[4*idx+3]=255
        }
      }
    }
    c.putImageData(buffer,0,0)
    c.save()
    for(const r of [70,86,111]){
      c.beginPath();c.ellipse(160,278,r,10*r/67,0,0,TAU)
      c.strokeStyle=tint+(r===70?'96':'36');c.lineWidth=r===70?1.4:.7;c.stroke()
    }
    c.restore()
    stage.setAttribute('aria-valuenow',String((Math.round(angle*180/PI)%360+360)%360))
    const rear=co<0
    if(map.classList.contains('rear11')!==rear)map.classList.toggle('rear11',rear)
    front.setAttribute('aria-pressed',String(co>.95));back.setAttribute('aria-pressed',String(co<-.95))
    for(const [i,[x,y,z]] of [[-36,79,6],[36,79,6],[0,86,14],[-16,191,7],[16,191,7]].entries()){
      const sx=160+x*co+(rear?-z:z)*si,sy=y+4
      const left=i===2?false:rear?x>0:x<0
      const tx=left?72:248,ty=i<2?70:i===2?139:215
      if(i===2&&part!==i)continue
      c.globalAlpha=part===-2||part===i?1:.4
      path(c,[[sx,sy],[(tx+sx)/2,ty],[tx,ty]],tint+'ad',1.1)
      glow(c,sx,sy,10,tint,.66);disk(c,sx,sy,3,'#fff')
      disk(c,sx,sy,1.8,tint)
      c.globalAlpha=1
    }
  }
  function turn(destination){
    stop?.()
    const start=angle,delta=Math.atan2(sin(destination-start),cos(destination-start))
    stop=tween(550,t=>{angle=start+delta*t;render()})
  }
  front.onclick=()=>turn(0);back.onclick=()=>turn(PI)
  drag(stage,(dx,begin)=>{
    if(begin){stop?.();base=angle;return}
    angle=base+dx*TAU/Math.max(180,stage.clientWidth*.8)
    if(!scheduled)scheduled=requestAnimationFrame(render)
  })
  function pick(i){
    part=part===i?-2:i
    ;[...dl.children].forEach((row,k)=>row.setAttribute('aria-pressed',String(k===part)))
    render()
  }
  function refresh(color){
    tint=color
    ;[...dl.children].forEach((row,i)=>{
      row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-pressed',String(part===i))
      row.setAttribute('aria-label',row.firstElementChild.textContent+'، '+row.lastElementChild.textContent+' كغ')
      row.onclick=()=>pick(i)
      row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(i)}}
    })
    render()
    map.classList.add('formReady')
  }
  return {refresh}
}
// Lab illustrations, separate from results.
function helix(parent){
  const wrap=el('div','genome11'), c=canvas(wrap,'chain11',420,220)
  parent.classList.add('geneIntro11')
  parent.prepend(wrap)
  let phase=0,start
  function draw(phi){
    phase=phi
    c.clearRect(0,0,420,220)
    c.save();c.translate(210,110);c.rotate(-.31)
    const stack=[]
    for(let k=0;k<43;k++){
      const a=phi+k*.275, x=(k-21)*8.55
      function point(j,offset=0){
        const b=a+PI*j+offset*.275
        return [x+offset*8.55,47*cos(b),47*sin(b)]
      }
      if(k%2===0){
        const u=point(0),v=point(1)
        stack.push([0,()=>{path(c,[u.slice(0,2),v.slice(0,2)],grad(c,x,u[1],x,v[1],'#419fad','#a9dacc','#7771b3'),3)}])
      }
      for(let j=0;j<2;j++){
        const [u,v,z]=point(j),color=j?'#aa9bff':'#57eccf'
        if(k<42)stack.push([z-4,()=>path(c,[[u,v],point(j,1).slice(0,2)],color,4)])
        stack.push([z,()=>{
          const r=5.4+z*.034
          const g=c.createRadialGradient(u-r*.3,v-r*.48,0,u,v,r)
          g.addColorStop(0,'#ecffff');g.addColorStop(.44,color);g.addColorStop(1,j?'#493f83':'#166271')
          disk(c,u,v,r,g)
        }])
      }
    }
    c.lineCap='round'
    stack.sort((a,b)=>a[0]-b[0]).forEach(([z,paint])=>{c.globalAlpha=clamp(.76+z/165);paint()})
    c.restore()
  }
  draw(.5)
  const stop=tween(1900,t=>draw(.5+t*TAU))
  drag(wrap,(dx,b)=>{if(b){stop();start=phase}else draw(start+dx*.034)})
}
function blood(parent){
  const c=canvas(parent,'blood11',380,296)
  function cell(x,y,r,rotation,squish){
    c.save();c.translate(x,y);c.rotate(rotation)
    c.shadowColor='#020a17aa';c.shadowBlur=18;c.shadowOffsetY=16
    c.scale(1,squish)
    disk(c,0,r*.24,r,'#801d3e')
    c.shadowBlur=0;c.shadowColor='transparent'
    disk(c,0,r*.12,r,grad(c,0,-r,0,r,'#ffafab','#fb4d71','#ae2444'))
    const color=c.createRadialGradient(0,-r*.1,r*.06,0,0,r)
    ;['#811a37','#bb244b','#ec4261','#ff7786','#ec395b'].forEach((v,i)=>color.addColorStop(i/4,v))
    disk(c,0,0,r,color)
    c.beginPath();c.arc(0,0,r*.8,-2.8,-1);c.lineWidth=r*.07;c.strokeStyle='#ffd7d4aa';c.stroke()
    c.restore()
  }
  cell(316,51,32,-.65,.61);cell(49,226,46,.37,.7);cell(334,232,19,.62,.48)
}
function comparison(parent,pairs){
  for(const [i,node] of [...parent.children].entries()){
    const values=pairs[i]
    if(!values)continue
    const shell=el('div','compare11'),c=canvas(shell,'duo11',104,84)
    node.append(shell)
    const max=Math.max(0,...values.filter(Number.isFinite))
    if(!max){shell.remove();continue}
    for(const [j,v] of values.entries()){
      if(!Number.isFinite(v)||v<=0)continue
      const front=j?'#62efd0':'#a2b4cf',lo=j?'#126760':'#3e536f',hi=j?'#c2fff6':'#dce9ff'
      const x=j?13:55,y=74,h=57*v/max, w=25
      path(c,[[x,y],[x+w,y],[x+w+11,y-6],[x+11,y-6]],null,0,'#060f1e')
      path(c,[[x+w,y],[x+w+11,y-6],[x+w+11,y-6-h],[x+w,y-h]],null,0,grad(c,x,y,x,y-h,lo,front))
      path(c,[[x,y],[x+w,y],[x+w,y-h],[x,y-h]],null,0,grad(c,x,y-h,x+8,y,front,lo))
      path(c,[[x,y-h],[x+w,y-h],[x+w+11,y-h-6],[x+11,y-h-6]],null,0,hi)
      path(c,[[x+w,y],[x+w,y-h]],hi+'99',1.3)
    }
  }
}
// A single focus light follows the pointing device, with full-size, flat text for touch.
const cards='#metrics .picks button,#m8cards .m8card,#trends7>div,.goTile,.ng-card:not(.ng-top,.ng-calc),.wl-row,.labItem'
let active,frame,x,y
function clear(){
  if(!active)return
  active.classList.remove('touch11')
  active.style.removeProperty('--rx11');active.style.removeProperty('--ry11')
  active=null
}
document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||motion.matches)return
  const obj=e.target.closest?.(cards)
  if(obj!==active)clear()
  if(!obj)return
  active=obj;x=e.clientX;y=e.clientY
  if(frame)return
  frame=requestAnimationFrame(()=>{
    frame=0
    if(!active)return
    const r=active.getBoundingClientRect()
    const dx=clamp((x-r.left)/r.width),dy=clamp((y-r.top)/r.height)
    active.classList.add('touch11')
    active.style.setProperty('--rx11',((.5-dy)*5)+'deg')
    active.style.setProperty('--ry11',((dx-.5)*5)+'deg')
    active.style.setProperty('--spot11',(dx*100)+'% '+(dy*100)+'%')
  })
},{passive:true})
window.addEventListener('blur',clear)
window.addEventListener('scroll',clear,{passive:true})
document.addEventListener('pointerleave',clear)
window.NabdDepth={gauge,trend,stadium,body,helix,blood,comparison}
})()
