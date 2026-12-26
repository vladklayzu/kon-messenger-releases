'use strict'
const $=selector=>document.querySelector(selector)
const all=selector=>[...document.querySelectorAll(selector)]
const root=document.documentElement
const light=()=>root.dataset.theme==='light'
function updateTheme(){
 $('#theme').ariaLabel=light()?'Тёмная тема':'Светлая тема'
 $('meta[name="theme-color"]').content=light()?'#faf9ff':'#08080c'
}
updateTheme()
$('#theme').onclick=()=>{
 root.dataset.theme=light()?'dark':'light'
 try{localStorage.konSite=root.dataset.theme}catch{}
 updateTheme();paintSilk();draw()
}
function menu(on){
 $('#nav').classList.toggle('open',on)
 $('#menu').setAttribute('aria-expanded',String(on))
}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
const observer=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries)if(isIntersecting){target.classList.add('ready');observer.unobserve(target)}
},{rootMargin:'0px 0px -3%'})
all('.appear').forEach(el=>observer.observe(el))

// Render fine strands only on resize. Motion is handled by the compositor.
function paintSilk(){
 const el=$('#ribbon'),ctx=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight,d=Math.min(devicePixelRatio,2)
 el.width=w*d;el.height=h*d
 const scale=w/1500,dy=w<750?110:0
 const y=Math.min(1.36,h/890)
 ctx.setTransform(scale*d,0,0,y*d,0,dy*d)
 for(let side=0;side<2;side++){
  ctx.save()
  if(side){ctx.translate(1500,0);ctx.scale(-1,1)}
  ctx.globalCompositeOperation=light()?'source-over':'lighter'
  const g=ctx.createLinearGradient(0,0,725,0)
  g.addColorStop(0,side?'#895bff':'#8954fa')
  g.addColorStop(.25,side?'#a27bff':'#c089ff')
  g.addColorStop(.54,side?'#6334ef':'#724aff')
  g.addColorStop(1,'#5a35ff00')
  ctx.strokeStyle=g
  for(let j=0;j<2;j++){
   for(let i=0;i<=360;i++){
    const t=i/360
    ctx.globalAlpha=(.05+.14*Math.pow(1-t,5)+.21*Math.pow(t,10))*(i%7===0?1.7:1)*(light()?.72:1)*(j?.46:1)
    ctx.lineWidth=i%7===0?1:1.7
    ctx.beginPath()
    if(j===0){
     ctx.moveTo(-84,side?80+370*t:125+340*t)
     ctx.bezierCurveTo(135,side?280+35*t:130+400*t,165+85*t,side?475-85*t:590-190*t,320+68*t,side?495-17*t:505+60*t)
     ctx.bezierCurveTo(530,side?520+210*t:430+330*t,650,690,810,665)
    }else{
     ctx.moveTo(-100,side?610-145*t:510-212*t)
     ctx.bezierCurveTo(120,side?370+70*t:645-220*t,290,side?300+195*t:295+210*t,535,630+80*t)
    }
    ctx.stroke()
   }
  }
  ctx.restore()
 }
}
new ResizeObserver(paintSilk).observe($('#ribbon'))

const shots=[
 ['neon-chat','Neon Glass'],['chat','Classic Blue'],['arctic-chat','Arctic'],['talk','Звонки'],
 ['arctic-contact-card','Профиль'],['neon-wall-picker','Фон чата'],['neon-preview-voice','Запись голоса'],
 ['neon-compress','Отправка фото'],['neon-pin-menu','Закрепление сообщения']
]
const picture=i=>'./'+shots[i][0]+'.png'
function renderShot(el,i){
 const img=el.querySelector('img')
 el.dataset.view=i;img.src=picture(i);img.alt=shots[i][1]
 img.classList.remove('switch');void img.offsetWidth;img.classList.add('switch')
}
all('[data-feature]').forEach((button,index)=>{
 button.onclick=()=>{
  all('[data-feature]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  const scene=$('.feature-art')
  renderShot(scene,[1,6,3,4,5,7][index])
  scene.style.setProperty('--focus',index===0?'76%':index===2?'38%':'50%')
  if(scene.getBoundingClientRect().bottom<100)scene.scrollIntoView({block:'center'})
 }
})
const views=[1,0,2,3,4,5,6,7,8]
function selectShot(i){
 renderShot($('.main-shot'),i)
 all('[data-gallery]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.gallery)===i)))
}
for(const i of views){
 const b=document.createElement('button')
 b.dataset.gallery=i;b.title=shots[i][1];b.setAttribute('aria-pressed',String(i===1))
 const img=new Image()
 img.loading='lazy';img.src=picture(i);img.alt=shots[i][1]
 b.append(img);$('.thumbs').append(b)
}
all('[data-gallery]').forEach(b=>b.onclick=()=>selectShot(Number(b.dataset.gallery)))
const viewer=$('#viewer')
let index=0
function show(i){
 index=i;renderShot(viewer,index)
 $('#viewer span').textContent=shots[index][1]
 if(!viewer.open)viewer.showModal()
}
all('button[data-view]').forEach(b=>b.onclick=()=>show(Number(b.dataset.view)))
const step=n=>show(views[(views.indexOf(index)+views.length+n)%views.length])
$('#prev').onclick=()=>step(-1)
$('#next').onclick=()=>step(1)
viewer.onkeydown=e=>{if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)}
all('[data-doc]').forEach(b=>b.onclick=()=>{
 all('article').forEach(el=>el.hidden=el.id!==b.dataset.doc)
 const dlg=$('#docs');dlg.setAttribute('aria-label',b.textContent);dlg.showModal();dlg.scrollTop=0
})
all('dialog').forEach(dlg=>{
 dlg.querySelector('.close').onclick=()=>dlg.close()
 dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
})

// The bars come from decoded PCM samples, including for a local file.
const audio=$('audio'),play=$('#play'),seek=$('#seek'),wave=$('#wave'),ctx=wave.getContext('2d')
let peaks=[],speed=1,url='',revision=0,frame=0,decoder
const clock=n=>Number.isFinite(n)?Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0'):'0:00'
function setSamples(samples){
 peaks=[]
 const size=Math.max(1,Math.ceil(samples.length/540))
 for(let i=0;i<samples.length;i+=size){
  let max=0
  for(let j=i;j<Math.min(i+size,samples.length);j++)max=Math.max(max,Math.abs(samples[j]))
  peaks.push(max)
 }
 const top=Math.max(.0001,...peaks)
 peaks=peaks.map(v=>Math.pow(v/top,.7))
 draw()
}
function draw(){
 const w=wave.clientWidth,h=wave.clientHeight
 if(!w||!h)return
 const n=Math.floor(w/5),gap=w/n,t=audio.currentTime/audio.duration||0
 ctx.clearRect(0,0,w,h)
 const g=ctx.createLinearGradient(0,0,w,0)
 g.addColorStop(0,light()?'#5621cc':'#ebd8ff');g.addColorStop(.55,'#9c68ff');g.addColorStop(1,'#6c74ff')
 for(let i=0;i<n;i++){
  const x=i*gap
  const val=Math.max(0,...peaks.slice(Math.floor(i*peaks.length/n),Math.ceil((i+1)*peaks.length/n)))
  const height=Math.max(4,val*h*.88)
  ctx.fillStyle=g
  ctx.globalAlpha=i/n<=t?1:audio.paused?.64:.36
  ctx.beginPath();ctx.roundRect(x+1,(h-height)/2,gap*.63,height,2);ctx.fill()
 }
 ctx.globalAlpha=1
 if(t>0){ctx.fillStyle=light()?'#5527b8':'#fff';ctx.fillRect(t*w-1,2,2,h-4)}
 seek.value=String(t*1000)
 seek.setAttribute('aria-valuetext',clock(audio.currentTime)+' из '+clock(audio.duration))
 $('#elapsed').textContent=clock(audio.currentTime)
 if(Number.isFinite(audio.duration))$('#total').textContent=clock(audio.duration)
}
new ResizeObserver(()=>{
 const d=Math.min(2,devicePixelRatio)
 wave.width=wave.clientWidth*d;wave.height=wave.clientHeight*d
 ctx.setTransform(d,0,0,d,0,0);draw()
}).observe(wave)
function sync(){
 const running=!audio.paused
 play.classList.toggle('playing',running);play.ariaLabel=running?'Пауза':'Воспроизвести'
 cancelAnimationFrame(frame)
 function tick(){draw();if(!audio.paused)frame=requestAnimationFrame(tick)}
 tick()
}
audio.onplay=audio.onpause=audio.onended=sync
audio.onloadedmetadata=()=>{audio.playbackRate=speed;draw()}
audio.onseeked=draw
audio.onerror=()=>{$('.error').textContent='Браузер не смог открыть запись. Попробуйте MP3 или WAV.'}
play.onclick=async()=>{
 if(!audio.paused){audio.pause();return}
 try{audio.playbackRate=speed;await audio.play();$('.error').textContent=''}catch{$('.error').textContent='Запись не воспроизводится. Проверьте формат файла.'}
}
$('#speed').onclick=()=>{
 speed=speed===2?1:speed+.5
 audio.playbackRate=speed;$('#speed').textContent=speed+'×'
}
seek.oninput=()=>{
 if(audio.duration){audio.currentTime=audio.duration*(+seek.value/1000);draw()}
}
$('#local').onclick=()=>$('#file').click()
function reset(){
 ++revision;audio.pause();if(url)URL.revokeObjectURL(url);url=''
 $('#reset').hidden=true
 audio.src='./phrase.wav';audio.preload='metadata'
 $('#clip').textContent='Тест микрофона · EN';$('.error').textContent=''
 setSamples(defaultPeaks)
}
$('#reset').onclick=reset
$('#file').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 if(file.size>18*1024*1024){$('.error').textContent='Для примера выберите файл до 18 МБ.';return}
 const id=++revision
 audio.pause();$('.error').textContent=''
 try{
  decoder??=new OfflineAudioContext(1,1,22050)
  const data=await decoder.decodeAudioData(await file.arrayBuffer())
  if(id!==revision)return
  if(url)URL.revokeObjectURL(url)
  url=URL.createObjectURL(file);audio.src=url;audio.preload='metadata'
  $('#clip').textContent=file.name;$('#reset').hidden=false
  setSamples(data.getChannelData(0))
 }catch{if(id===revision)$('.error').textContent='Не удалось прочитать файл. Попробуйте MP3 или WAV.'}
}
const defaultPeaks=[0,0,0,3,7,7,20,1918,3503,6197,19640,25143,26464,19759,11584,9278,10592,8349,8323,5231,2906,4374,9325,11231,10751,5953,6590,9127,6544,4802,11637,17468,18328,14325,10495,8830,8159,9575,24889,31577,27793,22500,19758,10137,5456,1046,432,1626,6717,22193,22122,22766,23196,20871,18128,13914,11372,11569,12388,19180,26071,28492,28662,29743,26132,19012,13581,7286,995,695,1152,4373,10908,16276,19530,16751,9557,3997,936,512,597,956,2675,10725,21986,22978,22352,19401,19843,19848,17448,13045,10809,10385,6735,3544,1784,2205,4467,2040,7510,15151,16845,23665,25071,25433,24908,18990,8870,2653,1780,1675,4610,5872,5666,4448,4949,3470,1035,198,295,838,567,242,135,65,14,8,7,7,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,6,7,5,103,1038,3202,5146,5220,4455,1987,239,58,110,2138,8224,15344,15973,14568,12360,10153,3545,505,1762,1178,6001,14940,16895,14236,16751,15687,14002,12310,6330,5035,7464,9755,9466,11393,10894,7065,16046,19621,26359,27818,26927,27078,25474,24932,17619,10118,4593,2601,180,75,491,911,3697,8096,8316,15558,18704,16701,18365,16607,11224,9871,9954,5110,4740,9539,12521,14561,26314,29282,30976,30861,30834,29502,23110,22359,19735,8172,3459,3358,10954,14657,16977,11100,5198,993,328,357,379,880,5767,15456,20493,23593,26523,27282,31250,25577,23605,15650,12236,10926,8713,7551,9928,13933,14295,12839,8102,7015,4551,2546,3531,4973,8639,13799,19785,26489,29836,28352,28881,25925,23619,15451,10181,13962,14045,12954,11132,9633,6515,6038,4463,3215,2206,953,545,402,197,63,23,9,10,7,10,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,5,5,5,10,9,5,7,7,16,384,873,595,1868,10878,16341,16643,15817,15589,14807,13022,10789,7933,5623,5995,4812,3268,1518,521,322,1276,4084,7942,5747,8212,16816,25271,29013,28232,18943,6145,1116,283,263,104,133,1185,5960,10992,12341,6634,4977,7112,8506,8354,10257,6808,5956,6235,12157,18617,24436,29960,29647,30415,29194,28457,21463,18916,11811,7684,6543,9704,13562,17398,19441,17061,9093,5365,1725,1211,2008,7844,11354,22502,28217,27372,26420,25384,20644,19509,15214,9136,4256,1220,3429,9269,12473,15211,18201,18892,20328,24219,22341,20808,16079,13040,6148,3992,1289,2478,6154,4311,4518,5393,4160,5618,5989,2297,1085,285,34,9,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
reset()
