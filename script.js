'use strict';

const source=fragmentHeader+`
uniform float uLit;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  vec2 aspect=vec2(uResolution.x/uResolution.y,1.);
  float silk=sin(uv.x*3.5+uTime*.6)*cos(uv.y*2.5-uTime*.4);
  vec3 col=vec3(.031,.024,.047)+vec3(.13,.036,.09)*pow(.5+.5*silk,3.);
  for(int layer=0;layer<3;layer++){
    float depth=float(layer)+1.;
    for(int i=0;i<10;i++){
      float index=float(i)+depth*10.;
      vec2 center=vec2(hash(vec2(index,8.)),hash(vec2(index,17.)));
      center+=(uPointer-.5)*.044*depth+vec2(cos(uTime*.14+index),sin(uTime*.17+index))*.021;
      float size=(.010+.042*hash(vec2(index,31.)))*depth;
      float d=length((uv-center)*aspect);
      float disk=1.-smoothstep(size*.38,size,d);
      float pulse=.53+.47*sin(uTime*(.5+.11*depth)+index);
      col+=vec3(1.,.64,.20)*disk*(.045+.17*pulse)/sqrt(depth);
    }
  }
  float age=uTime-uClick.z;
  col+=vec3(.24,.09,.012)*exp(-age*2.4-length((uv-uClick.xy)*aspect)*8.);
  vec2 halo=(uv-vec2(.5,.48))*aspect;
  col+=vec3(.18,.081,.022)*uLit*exp(-length(halo)*4.);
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
let nextLaunch=.18;
let ambientLight=1, animationTime=0, cakeEffectUntil=-1;
let audio, audioBus;
let scene;

const greeting=get('greeting');
const message=greeting.textContent;
greeting.setAttribute('aria-label',message);
greeting.replaceChildren(...message.split(' ').flatMap((word,wordIndex)=>{
  const letters=document.createElement('span');
  letters.style.cssText='display:inline-block;white-space:nowrap;animation:none';
  letters.setAttribute('aria-hidden','true');
  [...word].forEach((letter,index)=>{
    const glyph=document.createElement('span');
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
      tone(440,0,.14,.12,'triangle',660);
    }else if(audioBus) audioBus.gain.value=0;
  }catch{
    sound.setAttribute('aria-pressed','false');
    sound.textContent='Som indisponível';
  }
});

function addSparks(x,y,color,count,type='firework'){
  for(let i=0;i<count;i++){
    const angle=Math.random()*Math.PI*2;
    const speed=(type==='firework'?.09:.12)+Math.random()*(type==='firework'?.25:.47);
    const vx=Math.cos(angle)*speed*canvas.clientHeight/Math.max(1,canvas.clientWidth);
    const vy=Math.sin(angle)*speed;
    const offset=reduced.matches?.28:0;
    const life=.68+Math.random()*(type==='firework'?.85:2);
    sparks.push({x:x+vx*offset,y:y+vy*offset,vx,vy,color,life,max:life,
      angle,spin:(Math.random()-.5)*16,type,phase:Math.random()*Math.PI*2});
  }
  if(sparks.length>800) sparks.splice(0,sparks.length-800);
}
function launch(x,y,color){
  rockets.push({x,y,currentX:x*.57+.21,currentY:1.04,age:0,duration:.62+Math.random()*.32,color});
}
function clicked(state,event){
  if(event.target.closest('button,dialog')) return;
  const [x,y]=state.click;
  const color=colors[Math.floor(Math.random()*colors.length)];
  if(reduced.matches) sparks.length=0;
  addSparks(x,1-y,color,57);
  tone(170,0,.24,.12,'triangle',46);
}
function burstAt(element,count,kind,color){
  const box=element.getBoundingClientRect();
  const surface=get('atmosphere');
  const x=(box.left+box.width/2)/surface.clientWidth;
  const y=(box.top+box.height*.40)/surface.clientHeight;
  addSparks(x,y,color,count,kind);
}
const candleControl=createCandleControls({
  cake,button:get('candles'),micButton:get('microphone'),status:get('party-status'),
  redraw:()=>scene?.redraw(),
  extinguish(index){
    const wick=cake.querySelectorAll('.cake__candle use')[index];
    const bounds=wick.getBoundingClientRect();
    const x=(bounds.left+bounds.width/2)/canvas.clientWidth;
    const y=bounds.top/canvas.clientHeight;
    for(let i=0;i<16;i++) smoke.push({x,y,age:-i*.027,phase:i*1.77});
    tone(215,0,.22,.085,'triangle',48);
  },
  celebrate(){
    cakeEffectUntil=animationTime+.72;
    if(reduced.matches) sparks.length=0;
    colors.forEach((color,index)=>burstAt(cake,39,index%2?'ribbon':'confetti',color));
    if(!reduced.matches){
      launch(.23,.22,colors[0]);
      launch(.74,.28,colors[2]);
    }
    tone(350,.16,.27,.14,'triangle',660);
    melody();
  },
  relight(){
    cake.classList.add('relighting');
    cakeEffectUntil=animationTime+.72;
    tone(190,0,.20,.10,'sawtooth',530);
    burstAt(cake,18,'firework',colors[0]);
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
const gifts=[
  'Que o próximo ano traga bons encontros, boas histórias e muitos motivos para celebrar.',
  'Hoje tem bolo, abraço e tempo para fazer um pedido só seu.',
  'Que sobrem risadas, música e mais um pedaço de bolo.'
];
for(const gift of document.querySelectorAll('[data-gift]')){
  gift.addEventListener('click',()=>{
    gift.classList.add('open');
    get('gift-message').textContent=gifts[Number(gift.dataset.gift)];
    get('gift-dialog').showModal();
    burstAt(gift,42,'confetti',colors[Number(gift.dataset.gift)]);
    tone(520,0,.2,.12,'triangle',780);
    scene.redraw();
  });
}

const balloons=Array.from({length:10},(_,i)=>{
  const button=document.createElement('button');
  button.className='balloon';
  button.type='button';
  const color=colors[i%colors.length];
  button.setAttribute('aria-label','Estourar balão '+palette[i%palette.length]+' '+(i+1));
  button.style.setProperty('--balloon',color);
  const size=50+(i*17%32);
  button.style.setProperty('--diameter',size+'px');
  get('balloons').append(button);
  const balloon={button,color,size,offset:i*.173,poppedUntil:-1};
  button.addEventListener('click',()=>{
    if(reduced.matches) sparks.length=0;
    burstAt(button,38,'confetti',color);
    balloon.poppedUntil=animationTime+(reduced.matches?Infinity:2.15);
    button.classList.add('popped');
    if(document.activeElement===button) candles.focus({preventScroll:true});
    tone(271,0,.16,.19,'triangle',58);
    scene.redraw();
  });
  return balloon;
});
function moveBalloons(w,h){
  balloons.forEach(({button,size,offset,poppedUntil},i)=>{
    if(poppedUntil>animationTime) return;
    button.classList.remove('popped');
    const progress=(offset+animationTime*(.045+i%3*.006))%1;
    const lane=i%2===0?w*(.054+(i%3)*.042):w*(.945-(i%3)*.042);
    const sway=Math.sin(animationTime*1.5+i)*Math.min(w*.026,25);
    const x=clamp(lane+sway-size/2,0,w-size);
    const y=reduced.matches?h*(.08+Math.floor(i/2)*.17):h+28-progress*(h+190);
    button.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+sway*.52+'deg)';
    button.tabIndex=y>=0&&y<h-size?0:-1;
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
    ctx.strokeStyle=rocket.color;
    ctx.lineWidth=2.3*scale;
    ctx.beginPath();
    ctx.moveTo(rocket.currentX*w,rocket.currentY*h);
    ctx.lineTo(oldX*w,oldY*h+9*scale);
    ctx.stroke();
    if(progress>=1){
      addSparks(rocket.currentX,rocket.y,rocket.color,48);
      rockets.splice(i,1);
    }
  }
  for(let i=sparks.length-1;i>=0;i--){
    const p=sparks[i], firework=p.type==='firework';
    p.life-=dt;
    if(p.life<=0||p.y>1.25){sparks.splice(i,1);continue;}
    const drag=Math.exp(-(firework?2.1:1.4)*dt);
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
      ctx.fillRect(p.x*w,p.y*h,1.6*scale,1.6*scale);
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
      }else ctx.fillRect(-3.5*scale,-2*scale,7*scale,4*scale);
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
    const opacity=.23*(1.-age/1.45);
    glow(ctx,(puff.x+dx)*w,(puff.y-dy)*h,radius,'rgba(207,216,226,'+opacity+')');
  }
}

scene=createScene({
  surface:get('atmosphere'),input:document.body,sources:[source],activate:clicked,interactive:candleControl.active,
  update(state,dt){
    animationTime=state.time;
    const candle=candleControl.update(state,dt);
    ambientLight=reduced.matches?candle.light:ambientLight+(candle.light-ambientLight)*Math.min(1,dt*8);
    if(!reduced.matches) flags.forEach((flag,i)=>{
      const sway=Math.sin(animationTime*(1.6+i*.027)+i*.46)*(4.5+candle.wind*9);
      flag.style.setProperty('--sway',sway+'deg');
    });
    state.uniforms.uLit=ambientLight;
    if(animationTime>=cakeEffectUntil) cake.classList.remove('relighting','is-blowing');
    drawFireworks(state,reduced.matches?0:dt);
    moveBalloons(canvas.clientWidth,canvas.clientHeight);
  },
  fallback(ctx,w,h,state){
    ctx.fillStyle='#08060c';ctx.fillRect(0,0,w,h);
    glow(ctx,w*.53,h*.55,Math.max(w,h)*.58,ambientLight>.3?'#672445aa':'#46213a68');
    for(let i=0;i<30;i++){
      const depth=1+Math.floor(i/10);
      const x=((i*71%97)/97+(state.pointer[0]-.5)*.044*depth)*w;
      const y=((i*31%93)/93-(state.pointer[1]-.5)*.044*depth)*h;
      const opacity=.10+.09*Math.sin(state.time*.8+i);
      glow(ctx,x,y,h*(.011+.01*(i%4))*depth,'rgba(251,191,36,'+opacity+')');
    }
  }
});
