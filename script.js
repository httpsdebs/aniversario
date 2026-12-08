'use strict';

const source=fragmentHeader+`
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
  fragColor=vec4(col,1.);
}`;

const canvas=document.querySelector('#confetti');
const particlesCtx=canvas.getContext('2d');
const particles=[];
const colors=['#fbbf24','#ffe9aa','#ec4899','#c98a2d','#fff5d7'];
function burst(state){
  if(reduced.matches) particles.length=0;
  const angleOffset=Math.random()*Math.PI*2;
  for(let i=0;i<74;i++){
    const angle=angleOffset+i*2.399963;
    const speed=.16+Math.random()*.55;
    const vx=Math.cos(angle)*speed, vy=Math.sin(angle)*speed;
    const offset=reduced.matches?.23:0;
    particles.push({
      x:state.click[0]+vx*offset,y:1-state.click[1]+vy*offset,vx,vy,
      rotation:angle,spin:(Math.random()-.5)*19,phase:i,
      life:1.25+Math.random()*1.5,color:colors[i%colors.length],spark:i%3===0
    });
  }
  if(particles.length>370) particles.splice(0,particles.length-370);
}
createScene({
  surface:document.querySelector('#atmosphere'),input:document.body,sources:[source],activate:burst,
  update(state,dt){
    fitCanvas(canvas);
    const w=canvas.width,h=canvas.height;
    particlesCtx.clearRect(0,0,w,h);
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];
      p.life-=dt;
      if(p.life<=0||p.y>1.15){particles.splice(i,1);continue;}
      const drag=Math.exp(-1.7*dt);
      p.vx*=drag;
      p.vy=p.vy*drag+dt*.64;
      p.x+=p.vx*dt;
      p.y+=p.vy*dt;
      p.rotation+=p.spin*dt;
      const size=Math.max(w,h)/215;
      particlesCtx.save();
      particlesCtx.globalAlpha=clamp(p.life*2);
      particlesCtx.translate(p.x*w,p.y*h);
      particlesCtx.rotate(p.rotation);
      particlesCtx.scale(Math.cos(p.rotation*1.6+p.phase)*.88+.12,1);
      particlesCtx.fillStyle=p.color;
      if(p.spark){
        particlesCtx.shadowColor=p.color;
        particlesCtx.shadowBlur=size*1.5;
        particlesCtx.fillRect(-size*.15,-size*.8,size*.3,size*1.6);
      }else{
        const metal=particlesCtx.createLinearGradient(-size,0,size,0);
        metal.addColorStop(0,'#634315');
        metal.addColorStop(.55,p.color);
        metal.addColorStop(1,'#fff0bd');
        particlesCtx.fillStyle=metal;
        particlesCtx.fillRect(-size,-size*.46,2*size,size*.92);
      }
      particlesCtx.restore();
    }
  },
  fallback(ctx,w,h,state){
    ctx.fillStyle='#08060c';ctx.fillRect(0,0,w,h);
    glow(ctx,w*.53,h*.55,Math.max(w,h)*.58,'#6724458c');
    for(let i=0;i<30;i++){
      const depth=1+Math.floor(i/10);
      const x=((i*71%97)/97+(state.pointer[0]-.5)*.044*depth)*w;
      const y=((i*31%93)/93-(state.pointer[1]-.5)*.044*depth)*h;
      const opacity=.10+.09*Math.sin(state.time*.8+i);
      glow(ctx,x,y,h*(.011+.01*(i%4))*depth,'rgba(251,191,36,'+opacity+')');
    }
  }
});
const button=document.querySelector('#open');
button.addEventListener('click',()=>{
  const open=document.querySelector('#card').classList.toggle('open');
  button.setAttribute('aria-expanded',String(open));
  document.querySelector('#message').setAttribute('aria-hidden',String(!open));
  button.textContent=open?'Fechar cartão':'Abrir cartão';
});
