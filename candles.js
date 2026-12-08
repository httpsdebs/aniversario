'use strict';

function createCandleControls({cake,cakeAction,button,micButton,meter,meterPanel,status,redraw,extinguish,celebrate,relight,gust}){
  const lights=Array.from(cake.querySelectorAll('[data-light]'));
  const tips=Array.from(cake.querySelectorAll('[data-tip]'));
  const hits=Array.from(cake.querySelectorAll('[data-wick]'));
  const candles=Array.from(cake.querySelectorAll('[data-candle]'),(element,i)=>({
    element,light:lights[i],tip:tips[i],hit:hits[i],lit:true
  }));
  let press=null, skipClick=false, gustTime=0, exposure=0, lateral=0, previousX=.5;
  let stream=null, context=null, analyser=null, samples=null, spectrum=null;
  let baseline=0, calibration=0, request=0, pending=false;

  function report(text){status.textContent=text;}
  function stopMic(){
    request++;
    pending=false;
    stream?.getTracks().forEach(track=>track.stop());
    if(context) context.close().catch(()=>{});
    stream=context=analyser=null;
    meter.value=0;
    meterPanel.hidden=true;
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
    if(!candles.some(candle=>candle.lit)){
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
      meterPanel.hidden=false;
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
      press=null;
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
    meter.value=clamp(rms/.12);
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
  function reset(){
    for(const candle of candles){
      candle.lit=true;
      candle.element.classList.remove('off');
      candle.light.classList.remove('off');
      candle.tip.classList.remove('cooling');
      candle.hit.setAttribute('aria-disabled','false');
    }
    cakeAction.setAttribute('aria-disabled','false');
    button.textContent='Assoprar velas';
    exposure=gustTime=0;
    report('3 velas acesas.');
    relight();
    redraw();
  }

  function blow(candle,withGust){
    if(!candle?.lit) return;
    candle.lit=false;
    candle.element.classList.add('off');
    candle.light.classList.add('off');
    candle.tip.classList.add('cooling');
    candle.hit.setAttribute('aria-disabled','true');
    if(withGust){
      gustTime=.45;
      gust(candle.tip);
    }
    extinguish(candle.tip);
    const remaining=candles.filter(item=>item.lit).length;
    if(remaining){
      report(remaining===1?'1 vela acesa.':remaining+' velas acesas.');
    }else{
      press=null;
      exposure=0;
      stopMic();
      button.textContent='Reacender velas';
      cakeAction.setAttribute('aria-disabled','true');
      report('Todas as velas apagadas. Feliz Aniversário!!!');
      celebrate();
    }
    redraw();
  }
  function blowNext(withGust){
    blow(candles.find(candle=>candle.lit),withGust);
  }
  cakeAction.addEventListener('click',()=>blowNext(false));
  for(const candle of candles) candle.hit.addEventListener('click',()=>blow(candle,false));

  button.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    skipClick=false;
    if(!candles.some(candle=>candle.lit)) return;
    press={pointerId:event.pointerId,until:.32};
    button.setPointerCapture?.(event.pointerId);
    redraw();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    button.addEventListener(type,event=>{
      if(press?.pointerId===event.pointerId) press=null;
    });
  }
  button.addEventListener('click',event=>{
    if(skipClick && event.detail){
      skipClick=false;
      return;
    }
    skipClick=false;
    if(candles.some(candle=>candle.lit)) blowNext(true);
    else reset();
  });

  function update(state,dt){
    const movement=clamp((state.pointer[0]-previousX)*75,-1,1);
    previousX=state.pointer[0];
    lateral+=(movement-lateral)*Math.min(1,dt*10);
    gustTime=Math.max(0,gustTime-dt);
    const power=breath(dt);
    if(power>0){
      exposure+=dt*power;
      if(exposure>=.18){exposure-=.18;blowNext(true);}
    }else exposure=Math.max(0,exposure-dt*.35);
    if(press){
      press.until-=dt;
      if(press.until<=0){
        press.until+=.23;
        skipClick=true;
        blowNext(true);
      }
    }
    const wind=Math.max(power,gustTime/.45,Math.abs(lateral)*.4);
    const bend=reduced.matches?0:clamp(lateral*27+Math.max(power,gustTime/.45)*48,-52,56);
    cake.style.setProperty('--flame-wind',bend+'deg');
    return {wind,light:candles.filter(candle=>candle.lit).length/3};
  }
  return {update,active:()=>!!stream || !!press || gustTime>0};
}
