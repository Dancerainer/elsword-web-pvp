import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createKeyBindingsDialog} from '../../apps/web/key-bindings.mjs';
import {createBuffBar} from '../../apps/web/buff-bar.mjs';
import {KEY_BINDING_ACTIONS} from '../../packages/input/key-bindings.mjs';

class Element extends EventTarget {
  children=[];
  className='';
  style={};
  dataset={};
  constructor(ownerDocument){super();this.ownerDocument=ownerDocument;}
  classList={
    contains:name=>this.className.split(/\s+/).includes(name),
    toggle:(name,active)=>{
      const names=new Set(this.className.split(/\s+/).filter(Boolean));
      if(active)names.add(name);else names.delete(name);
      this.className=[...names].join(' ');
    },
  };
  setAttribute(name,value){this[name]=String(value);}
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=items;}
  querySelectorAll(selector){
    assert.equal(selector,'[data-code]');
    return descendants(this).filter(node=>node.dataset.code);
  }
  showModal(){this.open=true;}
  close(){this.open=false;}
}
const descendants=node=>[node,...node.children.flatMap(descendants)];
function createHost(){
  const doc={createElement(){return new Element(doc);}};
  return doc.createElement('main');
}
function paired(root,current,legacy,count){
  const nodes=descendants(root);
  const found=nodes.filter(node=>node.classList.contains(current));
  if(count!==undefined)assert.equal(found.length,count,current);
  else assert.ok(found.length>0,current);
  const old=nodes.filter(node=>node.classList.contains(legacy));
  assert.equal(found.length,old.length,legacy);
  found.forEach((node,i)=>assert.equal(node,old[i],legacy));
  return found;
}

test('key settings and keyboard preview preserve the same controls for legacy selectors',()=>{
  const host=createHost(),dialog=createKeyBindingsDialog({host});
  assert.ok(dialog.open());
  for(const part of ['dialog','intro','layout','list','panel','status','primary'])
    paired(host,'key-binding-'+part,'rf-key-'+part,1);
  const rows=paired(host,'key-binding-row','rf-key-row',KEY_BINDING_ACTIONS.length);
  for(const suffix of ['','-main','-nav','-numpad','-row'])
    paired(host,'keyboard-preview'+suffix,'rf-keyboard'+suffix);
  paired(host,'key-binding-gap','rf-key-gap');
  const button=rows.find(row=>row.dataset.action==='z').children[1];
  button.dispatchEvent(new Event('click'));
  assert.ok(button.classList.contains('capturing'));
  const event=Object.assign(new Event('keydown'),{code:'KeyJ'});
  dialog.element.dispatchEvent(event);
  assert.equal(button.textContent,'J');
  dialog.close();
});

test('buff selectors keep both names on live nodes as expiration changes',()=>{
  const profile=JSON.parse(readFileSync(new URL('../../packages/combat-core/vc-profile.json',import.meta.url)));
  const host=createHost(),bar=createBuffBar({host,profile});
  const timer={kind:'time',remaining:10};
  const actor={buffs:[{templateId:37,behaviors:[],finalizers:[timer]}]};
  bar.update(actor,{mode:'online'});
  for(const part of ['bar','positive','negative','tooltip','item','fallback','time','stack'])
    paired(host,'buff-'+part,'rf-buff-'+part,1);
  paired(host,'buff-line','rf-buff-line',2);
  const item=paired(host,'buff-item','rf-buff-item',1)[0];
  for(const remaining of [4.9,10]){
    timer.remaining=remaining;
    bar.update(actor,{mode:'online'});
    assert.equal(paired(host,'buff-item','rf-buff-item',1)[0],item);
    paired(host,'buff-expiring','rf-buff-expiring',remaining<5?1:0);
  }
});
