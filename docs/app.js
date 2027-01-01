'use strict';
const $=id=>document.getElementById(id), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const canvas=$('route'), ctx=canvas.getContext('2d'), viewport=$('viewport');
const colors=['#ed2441','#ffad00','#1764ec'], light=['#ff6678','#ffca57','#73b2ff'];
let base=$('model'), data, render, W,H, cam, yaw, pitch, zoom, dx,dy, panMode=0;
let labels=[], activePhoto=0, time=0, duration, rate=1, playing=false, last=0, pose, pending=false;
const dot=document.createElement('div');
dot.id='marker';dot.hidden=true;viewport.insertBefore(dot,$('route').nextSibling);
function size(){
  W=viewport.clientWidth; H=viewport.clientHeight;
  if(!W||!H)return;
  const dpr=Math.min(2,devicePixelRatio,3200/Math.max(W,H));
  for(const target of [base,canvas]){
    target.width=Math.round(W*dpr);target.height=Math.round(H*dpr);
  }
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  reset();
}
function reset(){
  const tall=H>W*1.03;
  yaw=tall?1.21:-.36; pitch=tall?clamp(H/W*.78,.86,1.28):Math.max(.54,Math.min(1.24,H/W*1.75));
  zoom=1;dx=dy=0;
  draw();
}
function redraw(){
  if(pending)return;
  pending=true;requestAnimationFrame(()=>{pending=false;draw()});
}
function draw(){
  if(!W||!H)return;
  cam=camera(yaw,pitch,data.path,W,H,zoom,dx,dy);
  render(cam,W,H); overlay(); marker();
}
function marker(){
  dot.hidden=panMode===2||!cam||!pose;
  if(dot.hidden)return;
  const [x,y]=cam.point(pose);
  dot.style.transform='translate('+x+'px,'+y+'px)';
}
function atStation(s){
  let i=Math.min(data.path.length-2,Math.floor(s/5));
  let f=(s-i*5)/Math.min(5,data.length-5*i);
  return data.path[i].map((v,j)=>v+(data.path[i+1][j]-v)*f);
}
function overlay(){
  ctx.clearRect(0,0,W,H);labels=[];
  if(panMode===2)return;
  const pts=data.path.map(cam.point), line=W<720?4.5:Math.max(5.5,Math.min(11,cam.scale*11));
  ctx.lineJoin='round';ctx.lineCap='round';
  const path=new Path2D();
  pts.forEach(([x,y])=>path.lineTo(x,y));path.closePath();
  ctx.shadowColor='#142234aa';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
  ctx.strokeStyle='#263548';ctx.lineWidth=line+5;ctx.stroke(path);
  ctx.shadowColor='transparent';ctx.strokeStyle='#fff';ctx.lineWidth=line+3.3;ctx.stroke(path);
  for(let i=0;i<3;i++){
    ctx.beginPath();ctx.strokeStyle=colors[i];ctx.lineWidth=line;
    for(let j=data.gates[i]/5;j<=Math.ceil(data.gates[i+1]/5);j++)ctx.lineTo(...pts[j]);
    ctx.stroke();
  }
  if(panMode===1)return;
  const compact=W<720||H<390, r=compact?10:12, positions=[];
  function clear(x,y){
    if(x<r+3||x>W-r-3||y<r+3||y>H-r-4)return false;
    if(x>W-(W<720?56:W*.031+56)&&Math.abs(y-H/2)<100)return false;
    if(x<305&&y<(H<380?25:W<720?64:89))return false;
    if(y>H-(H<380?20:W<=408?53:42)&&(x<295||x>W-240))return false;
    return positions.every(([a,b])=>Math.abs(a-x)>r*2+8||Math.abs(b-y)>r*2+3);
  }
  const [sx,sy]=pts[0];
  const sign=sy>H/2?1:-1;
  ctx.lineWidth=2;ctx.strokeStyle='#132235';
  ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx,sy+sign*34);ctx.stroke();
  const flagY=sy+sign*27-7;
  ctx.fillStyle='#132235';ctx.fillRect(sx-1,flagY-1,22,17);
  for(let i=0;i<12;i++){
    ctx.fillStyle=((i+(i>>2))&1)?'#101621':'#fff';
    ctx.fillRect(sx+(i%4)*5,flagY+(i>>2)*5,5,5);
  }
  positions.push([sx+8,flagY+7]);
  ctx.font='italic 800 '+(compact?10:12)+'px Arial,sans-serif';
  ctx.textBaseline='middle';ctx.textAlign='center';
  for(const [index,t] of data.turns.entries()){
    const [x,y]=cam.point(atStation(t[1]));
    if(x<0||x>W||y<0||y>H)continue;
    const angle=Math.atan2(y-H/2,x-W/2);
    let winner=-Infinity, best=null;
    for(const dist of [r+13,r+21,r+31,r+43]){
      for(let k=0;k<16;k++){
        const a=angle+k*Math.PI/8, u=x+dist*Math.cos(a),v=y+dist*Math.sin(a);
        if(!clear(u,v))continue;
        let d2=38*38;
        for(let i=0;i<pts.length;i+=2){
          const px=u-pts[i][0],py=v-pts[i][1];d2=Math.min(d2,px*px+py*py);
        }
        const score=Math.min(23,Math.sqrt(d2))-dist*.35+3*Math.cos(a-angle);
        if(score>winner){winner=score;best=[u,v]}
      }
    }
    if(!best)continue;
    const [u,v]=best;
    labels.push([u,v,t[3],index+1]);positions.push(best);
    ctx.strokeStyle='#27374d';ctx.lineWidth=1.15;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    ctx.fillStyle='#142135';ctx.strokeStyle='#ffffffed';
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(u-r-3,v-r+1,2*r+6,2*r-2,5);
    else ctx.rect(u-r-3,v-r+1,2*r+6,2*r-2);
    ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff';ctx.fillText('T'+(index+1),u-.3,v+.8);
  }
}
function magnify(f,x=W/2,y=H/2){
  const next=clamp(zoom*f,.65,6), ratio=next/zoom;
  dx=(dx+W/2-x)*ratio+x-W/2;dy=(dy+H/2-y)*ratio+y-H/2;
  zoom=next;redraw();
}
function interactions(){
  const pointers=new Map();
  let drag;
  function snapshot(){
    const list=[...pointers.values()], a=list[0], b=list[1]||a;
    return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])];
  }
  const position=e=>[e.clientX-canvas.getBoundingClientRect().left,e.clientY-canvas.getBoundingClientRect().top];
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,position(e));
    drag={moved:pointers.size>1,pan:e.button!==0||e.shiftKey,start:position(e)};
  };
  canvas.onpointermove=e=>{
    const p=position(e);
    if(!pointers.has(e.pointerId)){
      canvas.style.cursor=labels.some(([x,y])=>Math.hypot(p[0]-x,p[1]-y)<18)?'pointer':'';
      return;
    }
    if(!drag.moved&&Math.hypot(p[0]-drag.start[0],p[1]-drag.start[1])<4)return;
    drag.moved=true;
    const [x,y,d]=snapshot();pointers.set(e.pointerId,p);
    const [u,v,f]=snapshot();
    if(d||drag.pan){
      if(d)magnify(f/d,x,y);
      dx+=u-x;dy+=v-y;
    }else{
      yaw-=(u-x)*.006;pitch=clamp(pitch+(v-y)*.006,.33,1.565);
    }
    redraw();
  };
  canvas.onpointerup=e=>{
    pointers.delete(e.pointerId);
    if(!drag||drag.moved||drag.pan)return;
    const [u,v]=position(e);
    let dist=20, best;
    for(const [x,y,t] of labels){
      const d=Math.hypot(u-x,v-y);if(d<dist){best=t;dist=d}
    }
    if(best!==undefined)jump(best);
  };
  canvas.onpointercancel=e=>pointers.delete(e.pointerId);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1),-250,250)*.002),...position(e));
  },{passive:false});
  $('reset').onclick=reset;
  $('in').onclick=()=>magnify(1.32);$('out').onclick=()=>magnify(1/1.32);
  $('lines').onclick=()=>{panMode=(panMode+1)%3;overlay();marker()};
}
function clock(ms){
  const n=Math.floor(ms);
  return Math.floor(n/60000)+':'+String(Math.floor(n/1000)%60).padStart(2,'0')+'.'+String(n%1000).padStart(3,'0');
}
function seek(ms){
  time=clamp(ms,0,duration);
  const frame=time/20,i=Math.min(data.lap.length-1,Math.floor(frame)),a=data.lap[i],b=data.lap[i+1]||[data.length,...data.lap[0].slice(1)];
  const row=a.map((v,j)=>v+(b[j]-v)*(frame-i));
  const s=row[0],sector=time<data.times[1]?0:time<data.times[2]?1:2;
  pose=row.slice(5);marker();
  $('time').textContent=clock(time); $('seek').value=Math.round(time);
  $('seek').setAttribute('aria-valuetext',clock(time));
  $('gear').textContent=Math.round(row[2]); $('speed').textContent=Math.round(row[1]);
  $('gas').style.transform='scaleX('+row[3]/100+')'; $('brake').style.transform='scaleX('+row[4]/100+')';
  $('sector').textContent='S'+(sector+1); $('sector').style.color=light[sector];
  $('distance').textContent=Math.round(s).toLocaleString('en-US');
  let n=0,near=Math.min(s,data.length-s);
  data.turns.forEach((t,i)=>{const dist=Math.abs(t[1]-s);if(dist<near){near=dist;n=i+1}});
  const t=data.turns[n-1], title=n?'T'+n+' · '+t[0]:'起终点直道';
  if($('place').textContent!==title){
    $('place').textContent=title;
    $('turn').selectedIndex=n;
  }
}
function animate(now){
  if(!playing)return;
  seek(time+Math.max(0,now-last)*rate);last=now;
  if(time===duration)pause();else playing=requestAnimationFrame(animate);
}
function pause(){
  cancelAnimationFrame(playing);playing=false;
  $('play').setAttribute('aria-label',time===duration?'重新播放参考圈':'播放参考圈');
  $('play').querySelector('path').setAttribute('d','M6 3v18l15-9z');
}
function toggle(){
  if(playing){pause();setLink('ms-'+Math.round(time));return}
  if(time>=duration)seek(0);
  setLink('');last=performance.now();playing=requestAnimationFrame(animate);
  $('play').setAttribute('aria-label','暂停参考圈');
  $('play').querySelector('path').setAttribute('d','M5 3h5v18H5zM14 3h5v18h-5z');
}
function setLink(value){
  if(location.hash.slice(1)!==value)history.replaceState(null,'',location.pathname+location.search+(value?'#'+value:''));
}
function deepLink(){
  const id=location.hash.slice(1);
  const photo=data.photos.findIndex(p=>'view-'+p[0]===id);
  if(photo>=0){pause();viewMode(false);showPhoto(photo);return}
  const index=data.turns.findIndex((t,i)=>'T'+(i+1)===id.toUpperCase());
  mapTab();
  if(index>=0)jump(data.turns[index][3]);
  else if(/^ms-\d+$/.test(id))jump(+id.slice(3));
  else jump(0);
}
function jump(ms){
  pause();seek(ms);
  const index=data.turns.findIndex(t=>t[3]===time);
  setLink(index>=0?'T'+(index+1):time?'ms-'+Math.round(time):'');
  if(panMode===2){panMode=0;overlay();marker()}
  if(cam&&pose){
    const [x,y]=cam.point(pose);
    if(x<20||x>W-20||y<20||y>H-20)reset();
  }
}
function timeline(){
  duration=data.times[3];$('seek').max=duration;
  data.turns.forEach(([name,s,dir,t],i)=>$('turn').add(new Option('T'+(i+1)+' · '+name+' · '+(dir==='L'?'左':'右')+'弯',t)));
  $('turn').onchange=e=>jump(+e.target.value);
  for(let i=0;i<3;i++){
    const ms=data.times[i+1]-data.times[i], el=document.createElement('div');
    el.style.setProperty('--color',light[i]);el.style.width=ms/duration*100+'%';
    el.innerHTML='<b>S'+(i+1)+'</b>'+(ms/1000).toFixed(3)+' s';
    $('strips').append(el);
  }
  $('play').onclick=toggle;
  $('rate').onclick=()=>{rate=rate===4 ? .5 : rate*2;$('rate').textContent=rate+'×'};
  $('seek').onchange=()=>{if(!playing)setLink('ms-'+Math.round(time))};
  $('seek').oninput=e=>{seek(+e.target.value);last=performance.now()};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input,a'))return;
    if(!$('gallery').hidden){
      if(e.key==='ArrowLeft')showPhoto(activePhoto-1);
      if(e.key==='ArrowRight')showPhoto(activePhoto+1);
      if(e.key==='Escape')mapTab();
    }else if(e.code==='Space'&&!e.target.matches('button')){
      e.preventDefault();toggle();
    }else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();jump(time+(e.key==='ArrowRight'?1000:-1000));
    }
  });
}
function showPhoto(index){
  const photos=data.photos;
  activePhoto=(index+photos.length)%photos.length;
  const [key,name,frame,s]=photos[activePhoto];
  setLink('view-'+key);
  $('hero').src='views/'+key+'.webp';$('hero').alt=name+' · 车载相机静帧';
  $('title').textContent=name;
  $('counter').textContent=String(activePhoto+1).padStart(2,'0')+' / '+photos.length+'　·　CYCLES 实渲';
  $('meta').textContent=Math.round(s).toLocaleString('en-US')+' m　·　第 '+(frame+1)+' 帧　·　'+clock(frame*20);
  [...$('strip').children].forEach((btn,i)=>btn.setAttribute('aria-pressed',i===activePhoto));
  const el=$('strip').children[activePhoto];
  $('strip').scrollLeft=el.offsetLeft+el.offsetWidth/2-$('strip').clientWidth/2;
}
function viewMode(map){
  $('circuit').hidden=!map;$('gallery').hidden=map;
  $('mapTab').setAttribute('aria-pressed',map);$('photoTab').setAttribute('aria-pressed',!map);
}
function mapTab(){
  if(!$('circuit').hidden)return;
  viewMode(true);size();setLink(time?'ms-'+Math.round(time):'');
}
function gallery(){
  $('photoTab').onclick=()=>{
    if(!$('gallery').hidden)return;
    pause();viewMode(false);
    let closest=Infinity,next=0;
    data.photos.forEach((p,i)=>{
      const diff=Math.abs(time-20*p[2]), d=Math.min(duration-diff,diff);
      if(d<closest){next=i;closest=d}
    });
    showPhoto(next);
  };
  $('mapTab').onclick=mapTab;
  $('prev').onclick=()=>showPhoto(activePhoto-1);
  $('next').onclick=()=>showPhoto(activePhoto+1);
  $('locate').onclick=()=>{mapTab();jump(20*data.photos[activePhoto][2])};
  data.photos.forEach(([key,name],i)=>{
    const btn=document.createElement('button'), thumb=new Image(), title=document.createElement('span');
    btn.onclick=()=>showPhoto(i);thumb.alt='';thumb.src='views/t'+key+'.webp';
    title.textContent=name;btn.setAttribute('aria-label',name);
    btn.append(thumb,title);$('strip').append(btn);
  });
}
async function start(){
  const surface=new Image();surface.src='surface.webp';
  async function get(path){
    const response=await fetch(path);if(!response.ok)throw Error(path);
    return response;
  }
  const [course,mesh]=await Promise.all([get('course.json').then(r=>r.json()),get('campus.bin').then(r=>r.arrayBuffer()).catch(()=>null),surface.decode()]);
  data=course;
  function fallback(){
    const fresh=document.createElement('canvas');
    fresh.id='model';fresh.setAttribute('aria-hidden',true);base.replaceWith(fresh);base=fresh;
    $('mode').textContent='平面赛道';render=flatView(base,surface);
  }
  try{
    if(!mesh)throw Error('Missing mesh');
    render=initGL(base,surface,mesh);
    base.addEventListener('webglcontextlost',()=>{fallback();size()},{once:true});
  }catch(e){console.warn(e.message);fallback()}
  timeline();interactions();gallery();size();seek(0);
  new ResizeObserver(()=>{if(!$('circuit').hidden&&(viewport.clientWidth!==W||viewport.clientHeight!==H))size()}).observe(viewport);
  $('status').hidden=true;
  window.addEventListener('hashchange',deepLink);deepLink();
}
start().catch(e=>{
  console.error(e);
  $('status').textContent='载入失败，请检查网络后刷新。';
});
