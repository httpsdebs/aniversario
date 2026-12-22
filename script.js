'use strict';

const source=fragmentHeader+`
uniform float uLit;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  vec2 aspect=vec2(uResolution.x/uResolution.y,1.);
  vec2 sky=uv+(uPointer-.5)*.045;
  float cityGlow=exp(-length((sky-vec2(.55,-.16))*aspect)*1.8);
  float violet=exp(-length((sky-vec2(.14,.71))*aspect)*4.);
  float teal=exp(-length((sky-vec2(.83,.77))*aspect)*5.);
  float silk=.65+.35*sin(sky.x*8.+sky.y*3.+uTime*.15);
  vec3 col=vec3(.046,.027,.105)+vec3(.25,.081,.28)*cityGlow*silk;
  col+=vec3(.32,.069,.26)*violet+vec3(.001,.17,.24)*teal;
  vec2 starGrid=sky*aspect*53.;
  vec2 cell=floor(starGrid);
  float seed=hash(cell);
  vec2 star=fract(starGrid)-vec2(.27+.45*hash(cell+8.),.23+.5*hash(cell-1.));
  float crisp=1.-smoothstep(.018,.123,length(star));
  col+=vec3(.79,.66,.94)*crisp*step(.897,seed)*(.65+.35*cos(seed*81.+uTime*.73));
  float clickFlash=exp(-max(0.,uTime-uClick.z)*4.5-length((uv-uClick.xy)*aspect)*10.);
  col+=vec3(.33,.09,.29)*clickFlash;
  col+=vec3(.057,.026,.012)*uLit*exp(-length((uv-vec2(.5,.40))*aspect)*4.);
  fragColor=vec4(col,1.);
}`;

const get=id=>document.getElementById(id);
const canvas=get('fireworks');
const ctx=canvas.getContext('2d');
const cake=get('cake');
const sound=get('sound');
const colors=['#ffd36b','#fff3c9','#fb70a9','#7eeafe','#bd9cff','#a8eb99'];
const palette=['dourado','champagne','rosa','azul','lilás','verde'];
const sparks=[];
const rockets=[];
const smoke=[];
const gusts=[];
let nextLaunch=.18;
let ambientLight=1, animationTime=0;
let audio, audioBus, noiseBuffer;
let scene;

const greeting=get('greeting');
const message=greeting.textContent;
greeting.setAttribute('aria-label',message);
greeting.replaceChildren(...message.split(' ').flatMap((word,wordIndex)=>{
  const letters=document.createElement('span');
  letters.className='word';
  letters.setAttribute('aria-hidden','true');
  [...word].forEach((letter,index)=>{
    const glyph=document.createElement('span');
    glyph.className='letter';
    glyph.textContent=letter;
    glyph.style.setProperty('--letter',wordIndex*5+index);
    letters.append(glyph);
  });
  return wordIndex===0?[letters]:[document.createTextNode(' '),letters];
}));

function tone(frequency,delay,length,level,type='sine',end=frequency){
  if(audio?.state!=='running'||sound.getAttribute('aria-pressed')!=='true') return;
  const now=audio.currentTime+delay;
  const osc=audio.createOscillator(), volume=audio.createGain();
  osc.type=type;
  osc.frequency.setValueAtTime(frequency,now);
  osc.frequency.exponentialRampToValueAtTime(end,now+length);
  volume.gain.setValueAtTime(.001,now);
  volume.gain.exponentialRampToValueAtTime(level,now+.016);
  volume.gain.exponentialRampToValueAtTime(.001,now+length);
  osc.connect(volume).connect(audioBus);
  osc.start(now);
  osc.stop(now+length+.02);
}
function melody(){
  const notes=[392,392,440,392,523.25,493.88,392,392,440,392,587.33,523.25,
    392,392,783.99,659.25,523.25,493.88,440,698.46,698.46,659.25,523.25,587.33,523.25];
  const beats=[0,1,2,4,6,8,11,12,13,15,17,19,22,23,24,26,28,30,32,35,36,37,39,41,43];
  notes.forEach((note,i)=>tone(note,beats[i]*.17,.25,.12,'triangle'));
}
sound.addEventListener('click',async()=>{
  const enable=sound.getAttribute('aria-pressed')!=='true';
  sound.setAttribute('aria-pressed',String(enable));
  try{
    if(enable){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!audio){
        audio=new Audio();
        audioBus=audio.createGain();
        audioBus.connect(audio.destination);
      }
      await audio.resume();
      audioBus.gain.value=.55;
      for(const note of [392,493.88,587.33]) tone(note,0,.34,.08,'triangle');
    }else if(audioBus) audioBus.gain.value=0;
  }catch{
    sound.setAttribute('aria-pressed','false');
    sound.textContent='Som indisponível';
  }
});

function soundEffect(frequency,seconds,volume,kind){
  if(audio?.state!=='running'||sound.getAttribute('aria-pressed')!=='true') return;
  if(!noiseBuffer){
    noiseBuffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const samples=noiseBuffer.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=2*Math.random()-1;
  }
  const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain();
  const now=audio.currentTime;
  source.buffer=noiseBuffer;
  filter.type=kind;
  filter.frequency.value=frequency;
  gain.gain.setValueAtTime(.001,now);
  gain.gain.exponentialRampToValueAtTime(volume,now+.035);
  gain.gain.exponentialRampToValueAtTime(.001,now+seconds);
  source.connect(filter).connect(gain).connect(audioBus);
  source.start(now);
  source.stop(now+seconds+.015);
}

function addSparks(x,y,color,count,type='firework'){
  const aspect=canvas.clientHeight/Math.max(1,canvas.clientWidth);
  for(let i=0;i<count;i++){
    const angle=type==='firework'?i*2.399963:Math.random()*Math.PI*2;
    const shell=type==='firework'?Math.sqrt(1-(2*(i+.5)/count-1)**2):1;
    const speed=type==='firework'?shell*(.23+Math.random()*.17):.12+Math.random()*.45;
    const vx=Math.cos(angle)*speed*aspect;
    const vy=y<.02&&type!=='firework'? .19+Math.random()*.4:Math.sin(angle)*speed;
    const offset=reduced.matches?.28:0;
    const life=.68+Math.random()*(type==='firework'?.85:2);
    sparks.push({x:x+vx*offset,y:y+vy*offset,vx,vy,color,life,max:life,
      angle,spin:(Math.random()-.5)*16,type,phase:Math.random()*Math.PI*2});
  }
  if(sparks.length>1350) sparks.splice(0,sparks.length-1350);
}
function launch(x,y,color){
  rockets.push({x,y,currentX:x*.57+.21,currentY:1.04,age:0,duration:.62+Math.random()*.32,color});
}
function clicked(state,event){
  if(event.target.closest('button,dialog')) return;
  const [x,y]=state.click;
  const color=colors[Math.floor(Math.random()*colors.length)];
  if(reduced.matches) sparks.length=0;
  addSparks(x,1-y,color,83);
  soundEffect(590,.24,.18,'lowpass');
}
function burstAt(element,count,kind,color){
  const box=element.getBoundingClientRect();
  const surface=get('atmosphere');
  const x=(box.left+box.width/2)/surface.clientWidth;
  const y=(box.top+box.height*.40)/surface.clientHeight;
  addSparks(x,y,color,count,kind);
}
function wickPosition(tip){
  const bounds=tip.getBoundingClientRect();
  return [(bounds.left+bounds.width/2)/canvas.clientWidth,(bounds.top+bounds.height/2)/canvas.clientHeight];
}
const candleControl=createCandleControls({
  cake,cakeAction:get('cake-action'),button:get('candles'),micButton:get('microphone'),
  meter:get('breath-level'),meterPanel:get('breath-panel'),status:get('party-status'),
  redraw:()=>scene?.redraw(),
  gust(tip){
    const [x,y]=wickPosition(tip);
    gusts.push({x,y,age:0});
    soundEffect(1050,.27,.19,'bandpass');
  },
  extinguish(tip){
    const [x,y]=wickPosition(tip);
    if(reduced.matches) smoke.length=0;
    for(let i=0;i<22;i++) smoke.push({x,y,age:.045-i*.023,phase:i*1.77});
    soundEffect(430,.19,.13,'bandpass');
  },
  celebrate(){
    if(reduced.matches) sparks.length=0;
    colors.forEach((color,index)=>{
      const column=(index+.5)/colors.length;
      addSparks(column,.21+(.21*(index%2)),color,90);
      addSparks(column,.014,color,67,index%2?'ribbon':'confetti');
      if(!reduced.matches) launch(column,.14+(.1*(index%3)),color);
    });
    soundEffect(680,.38,.27,'lowpass');
    for(const note of [392,493.88,587.33]) tone(note,.13,.52,.12,'triangle');
    melody();
  },
  relight(){
    tone(300,0,.17,.09,'triangle',640);
  }
});

const flags=Array.from({length:12},(_,i)=>{
  const flag=document.createElement('span');
  const arch=Math.sin(Math.PI*(i+.5)/12);
  flag.style.setProperty('--drop','calc('+arch.toFixed(3)+' * clamp(16px,4vw,53px))');
  flag.style.setProperty('--flag',colors[i%colors.length]);
  get('bunting').append(flag);
  return flag;
});
const balloons=Array.from({length:14},(_,i)=>{
  const button=document.createElement('button');
  button.className='balloon';
  button.type='button';
  const color=colors[i%colors.length];
  button.setAttribute('aria-label','Estourar balão '+palette[i%palette.length]+' '+(i+1));
  button.style.setProperty('--balloon',color);
  const depth=1+i%3;
  const size=36+depth*14+i*17%12;
  button.style.setProperty('--depth-opacity',(.56+depth*.13).toFixed(2));
  button.style.setProperty('--diameter',size+'px');
  get('balloons').append(button);
  const balloon={button,color,size,depth,offset:i*.173,poppedUntil:-1};
  button.addEventListener('click',()=>{
    if(reduced.matches) sparks.length=0;
    burstAt(button,38,'confetti',color);
    balloon.poppedUntil=animationTime+(reduced.matches?Infinity:2.15);
    button.classList.add('popped');
    if(document.activeElement===button) get('candles').focus({preventScroll:true});
    tone(271,0,.16,.19,'triangle',58);
    scene.redraw();
  });
  return balloon;
});
function moveBalloons(w,h){
  balloons.forEach(({button,size,depth,offset,poppedUntil},i)=>{
    if(poppedUntil>animationTime) return;
    button.classList.remove('popped');
    const progress=(offset+animationTime*(.035+depth*.01))%1;
    const lane=i%2===0?w*(.045+(i%3)*.063):w*(.955-(i%3)*.063);
    const sway=Math.sin(animationTime*1.5+i)*Math.min(w*.026,25);
    const x=clamp(lane+sway-size/2,0,w-size);
    const y=reduced.matches?h*(.08+Math.floor(i/2)*.17):h+28-progress*(h+190);
    button.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+sway*.52+'deg)';
    const tabIndex=y>=0&&y<h-size?0:-1;
    if(button.tabIndex!==tabIndex) button.tabIndex=tabIndex;
  });
}
function drawFireworks(state,dt){
  fitCanvas(canvas);
  const w=canvas.width,h=canvas.height,scale=w/Math.max(1,canvas.clientWidth);
  ctx.clearRect(0,0,w,h);
  if(dt && state.time>=nextLaunch){
    const side=Math.random()<.5?.12:.68;
    launch(side+Math.random()*.20,.12+Math.random()*.38,colors[Math.floor(Math.random()*colors.length)]);
    if(Math.random()<.65) launch(side>.5?.16:.83,.15+Math.random()*.26,colors[Math.floor(Math.random()*colors.length)]);
    nextLaunch=state.time+.27+Math.random()*.29;
  }
  ctx.globalCompositeOperation='lighter';
  for(let i=rockets.length-1;i>=0;i--){
    const rocket=rockets[i];
    rocket.age+=dt;
    const progress=clamp(rocket.age/rocket.duration);
    const oldX=rocket.currentX,oldY=rocket.currentY;
    rocket.currentX+=(rocket.x-rocket.currentX)*dt*6;
    rocket.currentY=1.04+(rocket.y-1.04)*(1-(1-progress)**1.65);
    ctx.strokeStyle='#ffc176';
    ctx.globalAlpha=.24;
    ctx.lineWidth=7*scale;
    ctx.beginPath();
    ctx.moveTo(rocket.currentX*w,rocket.currentY*h);
    ctx.lineTo(oldX*w,oldY*h+17*scale);
    ctx.stroke();
    ctx.strokeStyle='#fff0b6';
    ctx.globalAlpha=1;
    ctx.lineWidth=1.7*scale;
    ctx.beginPath();
    ctx.moveTo(rocket.currentX*w,rocket.currentY*h);
    ctx.lineTo(oldX*w,oldY*h+9*scale);
    ctx.stroke();
    if(progress>=1){
      addSparks(rocket.currentX,rocket.y,rocket.color,76);
      if(get('microphone').getAttribute('aria-pressed')!=='true') soundEffect(420,.28,.055,'lowpass');
      rockets.splice(i,1);
    }
  }
  const shellDrag=Math.exp(-2.1*dt), confettiDrag=Math.exp(-1.4*dt);
  for(let i=sparks.length-1;i>=0;i--){
    const p=sparks[i], firework=p.type==='firework';
    p.life-=dt;
    if(p.life<=0||p.y>1.25){sparks.splice(i,1);continue;}
    const drag=firework?shellDrag:confettiDrag;
    p.vx*=drag;
    p.vy=p.vy*drag+dt*(firework?.19:.48);
    p.x+=p.vx*dt;
    p.y+=p.vy*dt;
    p.angle+=p.spin*dt;
    ctx.globalAlpha=clamp(p.life/p.max)*(firework?.87:1);
    ctx.strokeStyle=p.color;
    ctx.fillStyle=p.color;
    if(firework){
      const flicker=.6+.4*Math.sin(state.time*21+p.phase);
      ctx.lineWidth=(.65+flicker*1.1)*scale;
      ctx.beginPath();
      ctx.moveTo(p.x*w,p.y*h);
      ctx.lineTo((p.x-p.vx*.10)*w,(p.y-p.vy*.10)*h);
      ctx.stroke();
      if(flicker>.64){
        ctx.fillStyle='#fff4d6';
        ctx.fillRect(p.x*w,p.y*h,1.35*scale,1.35*scale);
      }
    }else{
      ctx.save();
      ctx.translate(p.x*w,p.y*h);
      ctx.rotate(p.angle);
      ctx.scale(.14+.86*Math.abs(Math.cos(p.angle+p.phase)),1);
      if(p.type==='ribbon'){
        ctx.lineWidth=1.6*scale;
        ctx.beginPath();
        ctx.moveTo(-14*scale,0);
        ctx.bezierCurveTo(-5*scale,12*scale,5*scale,-12*scale,14*scale,0);
        ctx.stroke();
      }else{
        ctx.fillRect(-3.5*scale,-2*scale,7*scale,4*scale);
        ctx.globalAlpha*=.88*Math.abs(Math.sin(p.angle-p.phase));
        ctx.fillStyle='#fff7dd';
        ctx.fillRect(-2.8*scale,-1.65*scale,5.6*scale,1.1*scale);
      }
      ctx.restore();
    }
  }
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
  for(let i=smoke.length-1;i>=0;i--){
    const puff=smoke[i];
    puff.age+=dt;
    if(puff.age<0) continue;
    if(puff.age>1.45){smoke.splice(i,1);continue;}
    const age=puff.age;
    const dx=(.019*Math.sin(age*4.+puff.phase)+.009)*age;
    const dy=age*(.07+.008*Math.cos(puff.phase));
    const radius=(2.8+age*11)*scale;
    const opacity=.35*(1.-age/1.45);
    glow(ctx,(puff.x+dx)*w,(puff.y-dy)*h,radius,'rgba(237,244,255,'+opacity+')');
  }
  for(let i=gusts.length-1;i>=0;i--){
    const gust=gusts[i];
    gust.age+=dt;
    if(gust.age>.43){gusts.splice(i,1);continue;}
    ctx.globalAlpha=.72*(1-gust.age/.43);
    ctx.strokeStyle='#d6f7ff';
    ctx.lineWidth=1.4*scale;
    const x=gust.x*w+gust.age*110*scale,y=gust.y*h;
    for(let j=0;j<3;j++){
      const length=(29+j*9)*scale;
      ctx.beginPath();
      ctx.moveTo(x-length,y+(j-1)*8*scale);
      ctx.quadraticCurveTo(x-length*.32,y+(j-1)*8*scale-7*scale,x+4*scale,y+(j-1)*8*scale);
      ctx.stroke();
    }
  }
  ctx.globalAlpha=1;
}

scene=createScene({
  surface:get('atmosphere'),input:document.body,sources:[source],activate:clicked,interactive:candleControl.active,
  update(state,dt){
    animationTime=state.time;
    const candle=candleControl.update(state,dt);
    ambientLight=candle.light;
    if(!reduced.matches) flags.forEach((flag,i)=>{
      const sway=Math.sin(animationTime*(1.6+i*.027)+i*.46)*(4.5+candle.wind*9);
      flag.style.setProperty('--sway',sway+'deg');
    });
    state.uniforms.uLit=ambientLight;
    drawFireworks(state,reduced.matches?0:dt);
    moveBalloons(canvas.clientWidth,canvas.clientHeight);
  },
  fallback(ctx,w,h,state){
    ctx.fillStyle='#100b25';ctx.fillRect(0,0,w,h);
    glow(ctx,w*.18,h*.41,Math.max(w,h)*.59,'#6928697d');
    glow(ctx,w*.85,h*.23,Math.max(w,h)*.51,'#0f60787a');
    for(let i=0;i<30;i++){
      const depth=1+Math.floor(i/10);
      const x=((i*71%97)/97+(state.pointer[0]-.5)*.044*depth)*w;
      const y=((i*31%93)/93-(state.pointer[1]-.5)*.044*depth)*h;
      const opacity=.10+.09*Math.sin(state.time*.8+i);
      glow(ctx,x,y,h*(.011+.01*(i%4))*depth,'rgba(251,191,36,'+opacity+')');
    }
  }
});
