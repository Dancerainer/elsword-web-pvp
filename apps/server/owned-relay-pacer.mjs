// Only independently decodable owned-state v2 clock packets belong here.
// Birth templates and reliable battle events must use the immediate path.
export function createOwnedRelayPacer({intervalMs=50,maxSources=5,clock=Date.now,earlyToleranceMs=0,adaptive=false,canAdvance=()=>true,
  timers={setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout},send,canSend=()=>true}={}) {
  if(!Number.isFinite(intervalMs)||intervalMs<=0||!Number.isSafeInteger(maxSources)||maxSources<1
    ||typeof clock!=='function'||typeof send!=='function'||typeof canSend!=='function'||typeof canAdvance!=='function'
    ||!Number.isFinite(earlyToleranceMs)||earlyToleranceMs<0||earlyToleranceMs>Math.min(intervalMs/2,1000/60)
    ||typeof adaptive!=='boolean'||adaptive&&(intervalMs!==50||earlyToleranceMs===0)
    ||typeof timers?.setTimeout!=='function'||typeof timers?.clearTimeout!=='function')throw Error('invalid-owned-relay-pacer');
  const rows=new Map(),stats={offered:0,sent:0,earlySent:0,earlyMs:0,adaptiveSent:0,replaced:0,cancelled:0,staleDropped:0,sourceLimitDropped:0,maxPending:0};
  const cancelTimer=row=>{if(row.timer!==null){timers.clearTimeout(row.timer);row.timer=null;}};
  // Require consecutive relayed reports from the same life at the ordinary
  // three-frame cadence. Lost receipts alone say nothing about link quality.
  const progresses=(row,value,at)=>Number.isSafeInteger(row.epoch)&&row.epoch===value.epoch
    &&Number.isSafeInteger(row.frameSeq)&&Number.isSafeInteger(value.frameSeq)
    &&value.frameSeq-row.frameSeq>=3&&at<=row.deadline+intervalMs;
  const deliver=(row,packet,immediate=false)=>{
    if(!canSend(packet.value,packet.context)||send(packet.value,packet.context)===false){
      row.steady=false;stats.staleDropped++;return false;
    }
    const at=clock();
    if(!immediate&&at<row.deadline){
      stats.earlySent++;stats.earlyMs+=row.deadline-at;
      if(packet.advance)stats.adaptiveSent++;
    }
    if(adaptive){
      row.steady=!immediate&&progresses(row,packet.value,at);
      row.frameSeq=immediate?undefined:packet.value.frameSeq;
      row.epoch=packet.value.epoch;
    }
    // Keep the unshifted slot as the budget for future advances, but cap
    // the next ordinary wait at one interval from this actual send. A burst
    // after an early pose cannot inherit an extra frame of queueing delay.
    row.slotAt=immediate?at:Math.max(at,row.slotAt+intervalMs);
    row.deadline=at+intervalMs;
    stats.sent++;return true;
  };
  const schedule=(source,row,deadline)=>{
    const timer=timers.setTimeout(()=>{
      if(rows.get(source)!==row||row.timer!==timer)return;
      row.timer=null;
      const now=clock();
      if(now<deadline){schedule(source,row,deadline);return;}
      const packet=row.pending;
      // An early timer is only a chance to send. A replacement or newly
      // congested receiver keeps the original deadline and one pending pose.
      if(now<row.deadline&&(!packet?.advance||!canAdvance(packet.value,packet.context))){
        schedule(source,row,row.deadline);return;
      }
      row.pending=null;
      if(packet)deliver(row,packet);
    },Math.max(0,deadline-clock()));
    row.timer=timer;timer?.unref?.();
  };
  return {
    offer(source,value,context,{immediate=false}={}) {
      stats.offered++;
      let row=rows.get(source);
      if(!row){
        if(rows.size>=maxSources){stats.sourceLimitDropped++;return false;}
        row={slotAt:-Infinity,deadline:-Infinity,lastOfferAt:-Infinity,pending:null,timer:null};rows.set(source,row);
      }
      const packet={value,context},now=clock(),gap=now-row.lastOfferAt;
      row.lastOfferAt=now;
      if(immediate||now>=row.deadline){
        cancelTimer(row);if(row.pending){row.pending=null;stats.replaced++;}
        return deliver(row,packet,immediate);
      }
      // Leave bursts and slow receivers on the newest-only queue.
      if(!row.pending&&row.slotAt+intervalMs-now<=earlyToleranceMs&&gap>=intervalMs-earlyToleranceMs
        &&canAdvance(value,context))return deliver(row,packet);
      let due=row.deadline;
      if(adaptive&&row.steady&&!row.pending&&gap>=earlyToleranceMs&&progresses(row,value,now)){
        // Allow two ticks of total lead while keeping adjacent sends at
        // least two ticks apart. Keep the nominal 50 ms slot sequence.
        const earliest=Math.max(row.deadline-earlyToleranceMs,row.slotAt+intervalMs-2*earlyToleranceMs);
        if(earliest<due&&canAdvance(value,context)){
          packet.advance=true;
          if(now>=earliest)return deliver(row,packet);
          due=Math.ceil(earliest);
        }
      }
      if(row.pending)stats.replaced++;
      row.pending=packet;
      if(row.timer===null)schedule(source,row,due);
      stats.maxPending=Math.max(stats.maxPending,[...rows.values()].filter(item=>item.pending).length);
      return true;
    },
    clear(source,{resetClock=true}={}) {
      const row=rows.get(source);if(!row)return;
      cancelTimer(row);if(row.pending){row.pending=null;stats.cancelled++;}
      if(resetClock)rows.delete(source);
      else{row.steady=false;row.frameSeq=undefined;}
    },
    clearAll() {for(const source of rows.keys())this.clear(source);},
    performance() {return {...stats,intervalMs,adaptive,sources:rows.size,pending:[...rows.values()].filter(row=>row.pending).length};},
  };
}
