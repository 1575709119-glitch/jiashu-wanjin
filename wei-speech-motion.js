// Continuous, frame-rate-independent motion driven by the selected original audio.
export function createWeiSpeechMotion(){
 let last=null,jaw=0,velocity=0,round=0;
 return function sample(now,time,record,talking){
  const dt=last===null?1/30:Math.min(.1,Math.max(.001,(now-last)/1000));last=now;
  const levels=record?.levels||[],at=Math.max(0,time/(record?.step||.05)),i=Math.floor(at),f=at-i;
  const energy=talking?Math.max(0,(levels[Math.min(i,levels.length-1)]||0)*(1-f)+(levels[Math.min(i+1,levels.length-1)]||0)*f):0;
  const target=Math.min(.56,energy*.58),roundTarget=Math.min(.32,energy*(.15+.17*(.5+.5*Math.sin(time*13))));
  const steps=Math.max(1,Math.ceil(dt/.008));
  for(let k=0;k<steps;k++){const h=dt/steps;velocity+=(190*(target-jaw)-28*velocity)*h;jaw+=velocity*h;}
  jaw=Math.max(0,Math.min(.6,jaw));if(!talking&&jaw<.0001){jaw=0;velocity=0;}
  round+=(roundTarget-round)*(1-Math.exp(-dt/.11));
  return {Jaw_Open:jaw,Lip_Round:round};
 };
}
