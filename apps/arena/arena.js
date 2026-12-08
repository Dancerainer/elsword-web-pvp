const $=id=>document.getElementById(id);
const options=await fetch('/options').then(r=>r.json());
if(options.roof)$('map').add(new Option("Wally's Castle Roof",'roof'));
const keys={ArrowLeft:'LEFT',ArrowRight:'RIGHT',ArrowUp:'UP',KeyZ:'Z'};
const held=new Set(),pressed=new Set();
let session=null,renderer=null,generation=0;
async function post(message){
  const response=await fetch('/match',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(message)});
  const data=await response.json();
  if(!response.ok)throw Error(data.error);
  return data;
}
function courtyard(canvas){
  canvas.width=1280;canvas.height=720;
  const c=canvas.getContext('2d');
  return {draw(view){
    const sky=c.createLinearGradient(0,0,0,720);sky.addColorStop(0,'#101832');sky.addColorStop(1,'#566782');
    c.fillStyle=sky;c.fillRect(0,0,1280,720);
    c.fillStyle='#313e58';for(let i=0;i<12;i++)c.fillRect(i*118,340-(i%3)*36,92,240);
    c.fillStyle='#202c40';c.fillRect(0,535,1280,185);c.fillStyle='#8c9bb3';c.fillRect(0,535,1280,4);
    for(const a of view.actors){
      const x=640+a.x*.76,y=535-a.y*.76,color=a.id==='p1'?'#76ceff':'#ffb06d';
      c.save();c.translate(x,y);c.scale(a.facing,1);c.lineWidth=12;c.lineCap='round';
      c.strokeStyle=color;c.fillStyle=color;c.beginPath();c.arc(2,-109,14,0,Math.PI*2);c.fill();
      const reach=a.state.includes('COMBO')?65:24;
      c.beginPath();c.moveTo(-15,-3);c.lineTo(0,-48);c.lineTo(19,-3);c.moveTo(0,-48);c.lineTo(0,-88);
      c.lineTo(reach,-72);c.stroke();c.restore();
      c.fillStyle=color;c.textAlign='center';c.font='bold 20px system-ui';c.fillText(a.id.toUpperCase(),x,y-141);
    }
  },dispose(){}};
}
function leave(){
  generation++;session=null;renderer?.dispose();renderer=null;held.clear();pressed.clear();
  $('stage').hidden=true;$('setup').hidden=false;
  $('status').textContent='Move with the arrow keys. Press Up to jump and Z to strike. The first hit wins.';
}
async function enter(msg){
  leave();const epoch=generation;
  $('setup').hidden=true;$('status').textContent='Loading arena…';
  try{
    const joined=await post(msg);
    if(epoch!==generation)return;
    const canvas=document.createElement('canvas');canvas.id='view';canvas.setAttribute('aria-label','Arena');
    $('view').replaceWith(canvas);$('stage').hidden=false;
    const display=joined.view.scene==='public-courtyard'?courtyard(canvas):await (await import('/roof.js')).roof(canvas,options);
    if(epoch!==generation){display.dispose();return;}
    renderer=display;session=joined;let view=joined.view;
    do{
      display.draw(view);
      $('score').textContent=view.actors.map(a=>a.id.toUpperCase()+'  '+Math.ceil(a.hp)+' HP').join('     /     ');
      $('status').textContent=view.phase==='waiting'?'Waiting for player 2. Room code: '+joined.code:
        view.phase==='finished'?view.winner.toUpperCase()+' wins.':'You are '+joined.seat.toUpperCase()+'.  Move: ← →    Jump: ↑    Strike: Z';
      if(view.phase==='finished')break;
      await new Promise(resolve=>setTimeout(resolve,40));if(epoch!==generation)return;
      const edges=[...pressed];pressed.clear();
      view=await post({action:'input',code:joined.code,token:joined.token,held:[...held],pressed:edges});
    }while(epoch===generation);
  }catch(error){if(epoch===generation){leave();$('status').textContent=error.message;}}
}
for(const mode of ['practice','duel'])$(mode).onclick=()=>enter({action:'create',mode,map:$('map').value});
$('join').onsubmit=event=>{event.preventDefault();enter({action:'join',code:$('code').value.trim().toLowerCase()});};
$('leave').onclick=leave;
window.addEventListener('keydown',event=>{if(session&&keys[event.code]){
  event.preventDefault();if(!held.has(keys[event.code]))pressed.add(keys[event.code]);held.add(keys[event.code]);
}});
window.addEventListener('keyup',event=>held.delete(keys[event.code]));
window.addEventListener('blur',()=>{held.clear();pressed.clear();});
