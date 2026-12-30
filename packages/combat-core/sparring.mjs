import {createLakeAscent} from './rf-sparring-lake-ascent.mjs';
import {createChargeEscape} from './sparring-charge-escape.mjs';
import {createDeckPickup} from './sparring-deck-pickup.mjs';
import {createRfSparringAI, createRfSparringLoadout} from './rf-sparring-ai.mjs';
import {createSwordSparringAI, createSwordSparringLoadout} from './sword-sparring-ai.mjs';
import {SPARRING_PROFESSIONS} from '../professions/catalog.mjs';
import {createHighJump} from './sparring-high-jump.mjs';
import {createOpeners} from './sparring-openers.mjs';
import {createPressure} from './sparring-pressure.mjs';

export {createSparringInputRecorder} from './sparring-input-replay.mjs';
export const SPARRING_POLICY_VERSION = 'class-sparring-v5.511';

function requireSparringProfession(id) {
  if (!SPARRING_PROFESSIONS.includes(id)) throw new RangeError('AI sparring supports LK, RF and GM');
}

export function createSparringAI(id, options={}) {
  requireSparringProfession(id);
  const escape=createChargeEscape();
  const lakeAscent=id==='RF'?createLakeAscent():null;
  const pickup=createDeckPickup();
  const jump=createHighJump(options),openers=createOpeners(options),pressure=createPressure(options);
  // Resolve the movement and attack proposals before computing input edges.
  // Every controller sees the keys the simulation actually received.
  function adjustIntent(self,foe,map,frame,previous,held,events,seekRed=false) {
    const dodge=escape.keys(self,foe,map,frame,previous,held,events);
    if(dodge!==null)return dodge;
    const ascent=lakeAscent?.keys(self,foe,map,frame,previous,held);
    if (ascent) return ascent;
    const cross=pickup.keys(self,foe,map,frame,previous,held,events);
    if(cross!==null)return cross;
    const route=jump.keys(self,foe,map,frame,previous,held,events);
    if (route!==null) return route;
    const opener=openers.keys(self,foe,map,frame,previous,held,events,seekRed);
    return pressure.keys(self,foe,map,frame,previous,held,events,opener) ?? held;
  }
  const config={...options,adjustIntent};
  const ai=id==='RF' ? createRfSparringAI(config) : createSwordSparringAI(id,config);
  return {input:ai.input,reset() {
    ai.reset();
    escape.reset();
    lakeAscent?.reset();
    pickup.reset();
    jump.reset();
    openers.reset();
    pressure.reset();
  }};
}

export function createSparringLoadout(id) {
  requireSparringProfession(id);
  return id === 'RF' ? createRfSparringLoadout() : createSwordSparringLoadout(id);
}
