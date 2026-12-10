const jaw={A:0,B:.16,C:.62,D:1,E:.55,F:.35,G:.22,H:.28,X:0};
export function speechPose(records,starts,time,talking){
 let i=0;for(let n=1;n<starts.length;n++)if(time>=starts[n])i=n;
 const record=records[i],t=time-starts[i];
 if(!talking||!record||t<0||t>=record.duration)return {open:0,round:0,wide:0,press:0};
 const level=record.levels[Math.min(record.levels.length-1,Math.floor(t/record.step))]||0;
 const cue=record.cues.find(c=>t>=c.start&&t<c.end)?.value||'X';
 const strength=Math.min(1,level*2.5);
 return {open:(jaw[cue]||0)*strength,round:('EF'.includes(cue)?.75:0)*strength,wide:('BCD'.includes(cue)?.45:0)*strength,press:cue==='A'?.4:0};
}
export function speechPoseBlended(records,starts,time,talking){
 if(!talking)return speechPose(records,starts,time,false);
 const offsets=[-.04,0,.035],weights=[.2,.6,.2],result={open:0,round:0,wide:0,press:0};
 let i=0;for(let n=1;n<starts.length;n++)if(time>=starts[n])i=n;
 const local=time-starts[i];if(local<0||local>=records[i].duration)return result;
 for(let n=0;n<offsets.length;n++){
  const t=Math.max(starts[i],Math.min(starts[i]+records[i].duration-.00001,time+offsets[n]));const p=speechPose(records,starts,t,true);
  for(const key in result)result[key]+=p[key]*weights[n];
 }
 return result;
}
