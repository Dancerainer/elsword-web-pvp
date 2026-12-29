import {lineType} from './map-mechanics.mjs';

const mobile = new Set(['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING']);
const descending = /^RSI_DAMAGE_AIR_(UP|FALL|SMALL|DOWN)$/;

function isFloor(line) {
  const enabled = line.nativeFields?.ENABLE ?? line.ENABLE;
  return ![false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) &&
    [0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line));
}

function lowerLane(self, foe, map, kind) {
  const source = map?.lines?.find(line => line.lineId === self.lineId);
  if (!source || !isFloor(source) || !self.grounded || Math.abs(self.z-foe.z)>40 ||
      Math.abs(source.start[1]-source.end[1])>10 || Math.abs(source.start[2]-source.end[2])>40) return null;
  const sign=self.facing;
  const edge=Math.max(source.start[0]*sign,source.end[0]*sign);
  const room=edge-self.x*sign, gap=(foe.x-self.x)*sign, foeRoom=room-gap;
  if (kind==='fall' && (room<128 || room>305)) return null;
  if (kind==='push' && (room<128 || room>205 || foeRoom<12 || foeRoom>88 || gap<68 || gap>164)) return null;
  // An upper platform just beyond an open lip catches the ZZXX
  // launch while RF drops under it. Carry the target down with dash X.
  const carry=kind==='chase' && foe.professionId==='LK' && room>=160 && room<=200 &&
    foeRoom>=90 && foeRoom<=125 && gap>=55 && gap<=95 && foe.vx*sign>615 &&
    !self.buffControls?.dashBlock && !self.canNotAttackTime && !foe.manaBreak?.pendingDown &&
    foe.knockdown?.now+Math.max(0,foe.knockdown?.pending??0)+20<foe.knockdown?.max &&
    (sign>0?source.nextLine:source.beforeLine)===-1 &&
    map.lines.some(line=>isFloor(line) && Math.abs(line.start[1]-self.y-240)<10 &&
      Math.abs(line.end[1]-line.start[1])<10 &&
      Math.abs((sign>0?line.start:line.end)[0]*sign-edge)<=15 &&
      Math.abs(line.start[2]-self.z)<25 && Math.abs(line.end[2]-self.z)<25);
  if (!carry && kind==='chase' && (room<81 || room>158 || foeRoom<8 || foeRoom>77 || gap<45 || gap>115)) return null;
  if (kind==='blade' && (room<20 || room>192 || gap<150 || gap>232)) return null;
  const dropX=kind==='fall' ? (edge-Math.min(room,48))*sign : self.x;
  const impactX=kind==='fall' ? foe.x+foe.vx*.32 : kind==='blade' ? foe.x : foe.x+sign*155;
  if (kind==='fall' && impactX*sign<edge+43) return null;
  // Both the passthrough and the victim's landing must lead to the same
  // first floor. An intervening shelf would separate them before standing Z.
  function floorAt(x, upperY) {
    let best=null;
    for (const line of map.lines) {
      if (line.lineId===source.lineId || !isFloor(line) || line.start[0]===line.end[0] ||
          Math.abs(line.start[1]-line.end[1])>10 ||
          x<Math.min(line.start[0],line.end[0]) || x>Math.max(line.start[0],line.end[0])) continue;
      const t=(x-line.start[0])/(line.end[0]-line.start[0]);
      const z=line.start[2]+t*(line.end[2]-line.start[2]);
      const y=line.start[1]+t*(line.end[1]-line.start[1]);
      if (Math.abs(z-self.z)>40 || Math.abs(z-foe.z)>40 || y>=upperY || best && y<=best.y) continue;
      best={id:line.lineId,y};
    }
    return best;
  }
  const lower=floorAt(dropX,self.y-20), landing=floorAt(impactX,kind==='fall'?self.y+380:self.y-20);
  if (!lower || lower.id!==landing?.id || self.y-lower.y<180 || self.y-lower.y>265 ||
      kind==='blade' && foe.lineId!==lower.id) return null;
  if (carry && (Math.abs(self.y-lower.y-240)>10 || floorAt((edge+300)*sign,self.y-20)?.id!==lower.id)) return null;
  return {source:source.lineId,lower:lower.id,edge,sign,kind,stage:carry?'carry':kind==='fall'?'track':'dash',
    age:0,attempts:0,down:false,drive:false,hit:false,pushHit:false};
}

export function createRfSparringDescent() {
  let route=null;
  function reset() { route=null; return null; }
  function keys(self,foe,confirmed,map) {
    if (!route) {
      let kind;
      if (confirmed && self.state==='RSI_COMBO_ZZXX' && foe.state==='RSI_DAMAGE_AIR_UP') kind='fall';
      else if (confirmed && self.state==='RSI_COMBO_ZZX' && self.grounded && foe.grounded &&
          self.lineId===foe.lineId && /^RSI_DAMAGE_(SMALL|BIG)_/.test(foe.state)) kind='chase';
      else if (mobile.has(self.state) && foe.grounded && mobile.has(foe.state) && self.facing*(foe.x-self.x)>0)
        kind=self.lineId===foe.lineId ? 'push' : 'blade';
      else return null;
      route=lowerLane(self,foe,map,kind);
      if (!route) return null;
    }
    const r=route, dir=r.sign>0?'RIGHT':'LEFT';
    if (++r.age>135 || self.skillId!=null || self.state.startsWith('RSI_DAMAGE_') ||
        Math.abs(self.z-foe.z)>60 || /DOWN_LANDING|STANDUP_/.test(foe.state) ||
        self.grounded && self.lineId!==r.source && self.lineId!==r.lower) return reset();
    if (r.stage==='carry') {
      if (self.facing!==r.sign || !foe.state.startsWith('RSI_DAMAGE_') || self.buffControls?.dashBlock ||
          foe.manaBreak?.pendingDown || foe.manaBreak?.active || r.age>70) return reset();
      if (self.state==='RSI_COMBO_ZZX' && r.age<=6) return r.age===2?[]:[dir];
      if (self.state==='RSI_DASH' && r.age<=15) return self.animationTime*60>=3.5?[dir,'X']:[dir];
      if (self.state==='RSI_DASH_COMBO_X') {
        if (confirmed) r.strikes=(r.strikes??0)+1;
        return r.strikes>=2?[]:[dir,'DOWN'];
      }
      if (self.grounded && self.lineId===r.source && self.state==='RSI_WAIT' && r.strikes===2) return ['DOWN'];
      if (!self.grounded && self.state==='RSI_JUMP_DOWN')
        return self.vy< -220?[dir,'DOWN','X']:[dir,'DOWN'];
      if (self.state==='RSI_JUMP_COMBO_X') {
        if (confirmed) r.hit=true;
        return [dir,'DOWN'];
      }
      if (r.hit && self.grounded && self.lineId===r.lower && self.state==='RSI_JUMP_LANDING') {
        reset();return ['Z'];
      }
      return reset();
    }
    if (r.stage==='track') {
      if (!descending.test(foe.state) || !self.grounded || self.lineId!==r.source) return reset();
      if (self.state==='RSI_COMBO_ZZXX') return self.animationTime>.42 ? [dir] : [];
      if (!mobile.has(self.state)) return reset();
      if (foe.vy>=0 || foe.y-self.y>275) return r.edge-r.sign*self.x>48 ? [dir] : [];
      r.stage='drop';
    }
    if (r.stage==='dash') {
      if (self.lineId!==r.source || !self.grounded) return reset();
      if (r.kind==='chase') {
        if (!foe.state.startsWith('RSI_DAMAGE_') || r.age>24) return reset();
        if (self.state!=='RSI_DASH' || foe.grounded || foe.x*r.sign<r.edge) {
          if (self.state==='RSI_DASH') return [dir];
          return r.age%4===0 ? [] : [dir];
        }
      } else if (!foe.grounded) return reset();
      if (self.state==='RSI_DASH') {
        if (r.kind==='push') { r.stage='push'; return [dir,'X']; }
        if (r.kind==='blade' && (foe.x-self.x)*r.sign>170 && r.edge-r.sign*self.x>32) return [dir];
        r.stage='drop';
      } else {
        if (!mobile.has(self.state)) return reset();
        r.drive=!r.drive;
        return r.drive ? [dir] : [];
      }
    }
    if (r.stage==='push') {
      if (self.state==='RSI_DASH_COMBO_X') {
        if (confirmed) r.pushHit=true;
        return self.animationTime>.2 ? [dir] : [];
      }
      if (!r.pushHit || !foe.state.startsWith('RSI_DAMAGE_') || !self.grounded || self.lineId!==r.source) return reset();
      r.stage='drop';
    }
    if (r.stage==='drop') {
      if (self.grounded) {
        if (self.lineId!==r.source || ++r.attempts>5) return reset();
        r.down=!r.down;
        if (r.kind==='blade' || r.kind==='chase') return r.down ? [dir,'DOWN'] : [dir];
        return r.down ? ['DOWN'] : [];
      }
      if (!['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state)) return reset();
      r.stage='strike';
      return [dir,r.kind==='blade'||r.kind==='chase'?'Z':'X'];
    }
    if (r.stage==='strike') {
      const strike=r.kind==='blade'||r.kind==='chase'?'RSI_DASH_JUMP_COMBO_Z':'RSI_JUMP_COMBO_X';
      if (confirmed && self.state===strike) r.hit=true;
      if (!self.grounded) return [dir];
      // Dash jump Z can touch the upper lip again and lose its forward slide.
      if (r.hit && self.lineId===r.source && foe.state.startsWith('RSI_DAMAGE_')) {
        if (r.kind==='chase' && self.state==='RSI_DASH_JUMP_LANDING' &&
            !foe.grounded && foe.x*r.sign>r.edge) {
          // Drop through again. Release the keys on the lower landing before
          // the standing Z so the falling target comes into reach.
          r.down=false;
          return ['DOWN'];
        }
        return [];
      }
      if (!r.hit || self.lineId!==r.lower || !foe.state.startsWith('RSI_DAMAGE_')) return reset();
      r.stage='pickup';
      return [];
    }
    if (r.stage==='pickup') {
      if (!self.grounded || self.lineId!==r.lower || !foe.state.startsWith('RSI_DAMAGE_')) return reset();
      if (self.state==='RSI_COMBO_Z') return confirmed ? reset() : [];
      const dx=foe.x-self.x, sign=Math.sign(dx)||self.facing;
      if (Math.abs(dx)>145 || sign!==self.facing) return [sign>0?'RIGHT':'LEFT'];
      r.down=!r.down;
      return r.down ? [] : ['Z'];
    }
    return reset();
  }
  return {keys,reset,get carryingDrop(){return route?.stage==='carry';},get trackingLaunch(){return route?.stage==='track';}};
}
