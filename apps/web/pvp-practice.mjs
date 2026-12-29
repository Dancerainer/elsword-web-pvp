import {PvpMatch,chooseTeamSpawns} from '../../packages/pvp/index.mjs';
import {SPARRING_PROFESSIONS} from '../../packages/professions/catalog.mjs';

/** Both offline modes use authored team starts and the ordinary PvP lifecycle. */
export function createPvpPractice({localId,nickname=localId,loadout,map,createSimulation,seed=2016,professionId='RF',opponentProfession=professionId,playerTeam=0,mode='2v2',specialResourcePools=[],sparringRuntime,recordInputs=true}){
  if(typeof localId!=='string'||!localId)throw new TypeError('Practice player ID required');
  if(mode!=='2v2'&&mode!=='1v1')throw new TypeError('Unsupported local practice mode');
  const sparring=mode==='1v1';
  if(playerTeam!==0&&(!sparring||playerTeam!==1))throw new TypeError('Invalid practice team');
  if(sparring&&(!SPARRING_PROFESSIONS.includes(professionId)||!SPARRING_PROFESSIONS.includes(opponentProfession)))
    throw new TypeError('AI sparring supports LK, RF and GM');
  if(sparring&&!sparringRuntime)throw new TypeError('Missing sparring runtime');
  const recorder=sparring&&recordInputs?sparringRuntime.createSparringInputRecorder():null;
  const used=new Set([localId]);
  const modelId=index=>{let id=`practice-model-${index}`;while(used.has(id))id+='-model';used.add(id);return id;};
  const model=(index,team,name,slots=loadout,modelProfession=professionId)=>({
    id:modelId(index),team,name,nickname:name,model:true,professionId:modelProfession,loadout:structuredClone(slots),
  });
  const player={id:localId,team:playerTeam,name:nickname,nickname,professionId,loadout:structuredClone(loadout)};
  const players=sparring?[player,model(1,1-playerTeam,opponentProfession+' Sparring Partner',sparringRuntime.createSparringLoadout(opponentProfession),opponentProfession)]:[
    player,model(1,0,'Practice ally'),model(2,1,'Practice opponent 1'),model(3,1,'Practice opponent 2')];
  const spawns=chooseTeamSpawns(map,players);
  const simulation=createSimulation({players:players.map((p,i)=>({...p,...spawns[i]})),seed});
  const botId=sparring?players[1].id:null;
  const bot=sparring?sparringRuntime.createSparringAI(opponentProfession,{
    seed,
    skillAvailability:slot=>simulation.skillAvailability(botId,slot),
    combatProfile:actor=>simulation.profileFor?.(actor),
  }):null;
  let priorEvents=[];
  const templates=structuredClone(simulation.state.actors);
  const match=new PvpMatch({players,map,mode,seed,versions:simulation.versions,specialResourcePools,
    rules:sparring?{}:{initialHaCooldown:0},
    onRespawn(id,spawn){
      const index=simulation.state.actors.findIndex(a=>a.id===id),actor=structuredClone(templates.find(a=>a.id===id));
      [actor.x,actor.y,actor.z]=spawn.position;actor.landPosition=[...spawn.position];
      simulation.state.actors[index]=actor;simulation.state.effects=simulation.state.effects.filter(effect=>effect.ownerId!==id);
      simulation.enter(actor,'RSI_WAIT','pvp-respawn');return actor;
    }});
  match.start(simulation);
  let ended=false;
  return {simulation,players,seed,
    get state(){return match.snapshot();},
    step(dt,input){
      if(ended)return {pvp:match.snapshot(),events:[],result:null};
      const phase=match.state.phase;
      if(phase==='fight')recorder?.record(dt,input);
      if(phase==='fight'||phase==='slow'){
        const inputs=phase==='fight'?{[localId]:input}:{};
        if(bot&&phase==='fight')inputs[botId]=bot.input(simulation.actor(botId),simulation.actor(localId),priorEvents,map);
        simulation.step(dt*match.timeScale,inputs,{snapshot:false});
      }
      const events=simulation.drainEvents();
      for(const event of events)if(event.type==='hit')match.recordHit({attackerId:event.actorId,targetId:event.targetId,damage:event.amount});
      // advance already returns a detached snapshot. Draining changes only
      // the event queue, so mirror that single change on the returned copy.
      const pvp=match.advance(dt,simulation);
      events.push(...match.drainEvents());
      pvp.events.length=0;
      const result=pvp.phase==='result'?pvp.result:null;
      if(bot)priorEvents=events;
      if(result){
        ended=true;
        if(sparring){
          const fighterSummary=player=>{
            const actor=simulation.actor(player.id);
            const skills=actor.loadout.map(slot=>slot?{id:slot.skillId,trait:slot.branchId}:null);
            return {profession:player.professionId,team:player.team,skills,hp:actor.hp,maxHp:actor.hpMax};
          };
          const inputTrace=recorder?.finish();
          result.sparringSummary={format:inputTrace?'sparring-result-v2':'sparring-result-v1',policy:simulation.versions.programVersion,
            build:simulation.versions.browserBuildVersion??simulation.versions.hostProgramSha256??null,seed,
            map:map.sceneId,seconds:result.fightTime,reason:result.reason,outcome:result.players.find(p=>p.id===localId).outcome,
            mapCollisionSha256:map.collision?.sha256,mapGeometrySha256:map.geometry?.sha256,
            player:fighterSummary(players[0]),partner:fighterSummary(players[1]),...(inputTrace?{inputTrace}:{})};
        }
      }
      return {pvp,events,result};
    },
    stop(){ended=true;},
  };
}
