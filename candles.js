'use strict';

function createCandleControls({cake,button,micButton,status,redraw,extinguish,celebrate,relight}) {
  const wicks=Array.from(cake.querySelectorAll('.cake__candle'));
  const exposure=wicks.map(()=>0);
  const limits=[.19,.38,.28];
  const lit=wicks.map(()=>true);
  let pressed=null, pressedAt=0, ignoreClick=false, pulse=0, elapsed=0, wind=0, lateral=0, previousX=.5;
  let stream=null, context=null, analyser=null, samples=null, spectrum=null;
  let baseline=0, calibration=0, request=0, pending=false;

  function report(text){status.textContent=text;}
  function stopMic(){
    request++;
    pending=false;
    stream?.getTracks().forEach(track=>track.stop());
    if(context) context.close().catch(()=>{});
    stream=context=analyser=null;
    micButton.textContent='Soprar pelo microfone';
    micButton.setAttribute('aria-pressed','false');
    micButton.setAttribute('aria-busy','false');
  }
  async function toggleMic(){
    if(stream || pending){
      stopMic();
      report('Microfone desligado.');
      return;
    }
    if(!lit.some(Boolean)){
      report('Reacenda as velas primeiro.');
      return;
    }
    const current=++request;
    pending=true;
    micButton.setAttribute('aria-busy','true');
    micButton.textContent='Cancelar microfone';
    let input, audio;
    try{
      if(!navigator.mediaDevices?.getUserMedia) throw Error('Microfone indisponível');
      const Audio=window.AudioContext||window.webkitAudioContext;
      audio=new Audio();
      const resumed=audio.resume().then(()=>true,()=>false);
      input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
      if(!(await resumed)) throw Error('Áudio indisponível');
      if(current!==request || document.hidden){
        input.getTracks().forEach(track=>track.stop());
        await audio.close();
        return;
      }
      const meter=audio.createAnalyser();
      meter.fftSize=1024;
      meter.smoothingTimeConstant=.28;
      audio.createMediaStreamSource(input).connect(meter);
      stream=input;
      context=audio;
      analyser=meter;
      samples=new Float32Array(meter.fftSize);
      spectrum=new Uint8Array(meter.frequencyBinCount);
      baseline=0;
      calibration=0;
      pending=false;
      micButton.setAttribute('aria-busy','false');
      micButton.setAttribute('aria-pressed','true');
      micButton.textContent='Desligar microfone';
      report('Microfone ligado. Aguardando a medição do ruído ambiente.');
      for(const track of stream.getAudioTracks()) track.addEventListener('ended',()=>{
        if(stream!==input) return;
        stopMic();
        report('Microfone desconectado.');
      });
      redraw();
    }catch{
      input?.getTracks().forEach(track=>track.stop());
      if(audio && audio.state!=='closed') audio.close().catch(()=>{});
      if(current!==request) return;
      stopMic();
      report('Microfone indisponível. Clique ou segure o bolo para assoprar.');
    }
  }
  micButton.addEventListener('click',toggleMic);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      pressed=null;
      if(stream || pending) {
        stopMic();
        report('Microfone desligado porque a página ficou oculta.');
      }
    }
  });
  window.addEventListener('pagehide',stopMic);

  function breath(dt){
    if(!analyser) return 0;
    analyser.getFloatTimeDomainData(samples);
    let energy=0;
    for(const sample of samples) energy+=sample*sample;
    const rms=Math.sqrt(energy/samples.length);
    if(calibration<.4){
      baseline=Math.max(baseline,rms*.85);
      calibration+=dt;
      if(calibration>=.4) report('Agora sopre perto do microfone.');
      return 0;
    }
    analyser.getByteFrequencyData(spectrum);
    const hzPerBin=context.sampleRate/analyser.fftSize;
    let broadband=0, total=0, occupied=0, bins=0;
    for(let i=Math.ceil(90/hzPerBin);i<spectrum.length && i*hzPerBin<4400;i++){
      const value=spectrum[i];
      total+=value;
      if(i*hzPerBin>=400){
        broadband+=value;
        occupied+=Number(value>95);
        bins++;
      }
    }
    const threshold=Math.max(.018,baseline*2.7+.008);
    const spread=broadband/Math.max(total,1);
    if(spread<.34 || occupied/Math.max(bins,1)<.15) return 0;
    return clamp((rms-threshold)/.085);
  }
  function setAction(text){
    button.textContent=text;
    cake.setAttribute('aria-label',text);
  }
  function reset(){
    lit.fill(true);
    exposure.fill(0);
    for(const wick of wicks) wick.querySelector('use').setAttribute('href','#candle');
    pulse=wind=0;
    setAction('Assoprar velas');
    report('As três velas foram reacendidas.');
    relight();
  }
  function start(target,event){
    if(event.button!==0) return;
    ignoreClick=false;
    if(!lit.some(Boolean)) return;
    pressed=event.pointerId;
    pressedAt=elapsed;
    target.setPointerCapture?.(event.pointerId);
    redraw();
  }
  function end(event){
    if(pressed!==event.pointerId) return;
    pressed=null;
    if(event.type==='pointerup' && elapsed-pressedAt<.4) pulse=.71;
    redraw();
  }
  for(const target of [cake,button]){
    target.addEventListener('pointerdown',event=>start(target,event));
    for(const type of ['pointerup','pointercancel','lostpointercapture']) target.addEventListener(type,end);
    target.addEventListener('click',event=>{
      if(!lit.some(Boolean)){
        // The end of a hold can generate a click after extinguishing the last wick.
        if(event.detail && ignoreClick){ignoreClick=false;return;}
        reset();
      }else if(!event.detail || reduced.matches) pulse=.71;
      redraw();
    });
  }
  function update(state,dt){
    elapsed+=dt;
    const movement=clamp((state.pointer[0]-previousX)*75,-1,1);
    previousX=state.pointer[0];
    lateral+=(movement-lateral)*Math.min(1,dt*10);
    const power=Math.max(pressed!==null?.95:0,pulse>0?.87:0,breath(dt));
    wind+=(power-wind)*Math.min(1,dt*15);
    pulse=Math.max(0,pulse-dt);
    const bend=reduced.matches?0:clamp(lateral*25+wind*51,-48,56);
    cake.style.setProperty('--flame-wind',bend+'deg');
    cake.classList.toggle('is-blowing',wind>.42);
    if(power>0){
      lit.forEach((on,i)=>{
        if(!on) return;
        exposure[i]+=dt*power;
        if(exposure[i]<limits[i]) return;
        lit[i]=false;
        wicks[i].querySelector('use').setAttribute('href','#candle-out');
        extinguish(i);
        if(lit.some(Boolean)) report('Restam '+lit.filter(Boolean).length.toLocaleString('pt-BR')+' vela(s) acesa(s).');
      });
      if(!lit.some(Boolean) && button.textContent!=='Reacender velas'){
        ignoreClick=pressed!==null;
        pressed=null;
        pulse=0;
        stopMic();
        setAction('Reacender velas');
        report('Todas as velas se apagaram. Viva!');
        celebrate();
      }
    }
    return {wind:Math.max(Math.abs(lateral)*.4,wind),light:lit.filter(Boolean).length/3};
  }
  return {update,active:()=>!!stream || pressed!==null || pulse>0};
}
