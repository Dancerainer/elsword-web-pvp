// Float32 active prefixes copied as words retain all bits (including NaN
// payloads/-0) without allocating two subarray views per merged source draw.
// Weak keys follow the actual typed-array identity, including buffer changes.
const words=new WeakMap();
const prefixes=new WeakMap();
function wordView(array){
 let view=words.get(array);
 if(!view){view=new Uint32Array(array.buffer,array.byteOffset,array.length);words.set(array,view);}
 return view;
}
export function copyQuadPrefix(source,target,targetOffset,count){
 if(count===0)return;
 if(count===source.length){target.set(source,targetOffset);return;}
 if(source.buffer===target.buffer){target.set(source.subarray(0,count),targetOffset);return;}
 // The measured word loop is cheap for tiny prefixes but much slower than
 // native memcpy for large merged draws. Keep the actual upload prefix and
 // at most two borrowed views (original/merged/restore), never cap instances.
 if(count>32){
  let p=prefixes.get(source),view;
  if(!p){view=source.subarray(0,count);p={n0:count,v0:view,n1:-1,v1:null,last:0};prefixes.set(source,p);}
  else if(p.n0===count){p.last=0;view=p.v0;}
  else if(p.n1===count){p.last=1;view=p.v1;}
  else if(p.last===0){p.last=1;p.n1=count;view=p.v1=source.subarray(0,count);}
  else {p.last=0;p.n0=count;view=p.v0=source.subarray(0,count);}
  target.set(view,targetOffset);return;
 }
 const from=wordView(source),to=wordView(target);
 if(count===from.length)to.set(from,targetOffset);
 else for(let i=0;i<count;i++)to[targetOffset+i]=from[i];
}
