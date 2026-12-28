// Opt-in for the private, immutable JSON assets loaded by the ADD client.
// Only these three Normal hierarchies have been checked against real assets.
// A name alone is insufficient. Every queried path must reduce to unit
// ancestors and a single fixed local offset, without fusing transformed axes.
const cases=[
  ['ATT_Stardust_Shower_M03_Small',['ATTACK_SPHERE1']],
  ['ATT_Stardust_Shower_M01',['ATTACK_SPHERE1','TRACE_START0','TRACE_END0']],
  ['Mesh_Star_Fall_Explode',['ATTACK_LINE_END0','ATTACK_LINE_START0','ATTACK_SPHERE1']],
];
const keys=(record,allowed)=>record&&Object.keys(record).every(k=>allowed.includes(k));
const bounded=n=>Number.isFinite(n)&&Math.abs(n)<=1e12;
const equal=(a,b)=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>Object.is(a[i],v));
const zero=[0,0,0],unit=[1,1,1],identity=[0,0,0,1];
function translation(channel){
  const values=channel?.values;
  if(channel?.stride===3&&values instanceof Float64Array)return [values[0],values[1],values[2]];
  return values?.[0];
}
function fixed(channel,expected){
  if(!keys(channel,['ticks','times','time_unit','values','stride','source_key_type','source','native_key_bytes_sha256']))return false;
  const {times,values,stride}=channel;
  if(stride===undefined){
    if(!Array.isArray(times)||!Array.isArray(values)||values.length!==times.length)return false;
  }else if(stride!==expected.length||!(times instanceof Float64Array)||!(values instanceof Float64Array)||
    values.length!==times.length*stride)return false;
  for(let i=0;i<times.length;i++){
    if(!bounded(times[i])||times[i]<0||i&&times[i]<=times[i-1])return false;
    if(stride===undefined){
      if(!equal(values[i],expected))return false;
    }else for(let axis=0;axis<stride;axis++)if(!Object.is(values[i*stride+axis],expected[axis]))return false;
  }
  return times.length>0;
}
function inspect(document,library,names){
  const clip=library?.clips.get('Normal');
  if(!clip||document.clips.length!==1||document.unsupportedTracks?.length||
    !keys(document,['schemaVersion','coordinateConvention','frames','helpers','clips','unsupportedTracks','interpolation','observedClock'])||
    !keys(document.clips[0],['name','ticks_per_second','tracks','durationSeconds','nativeD3dxKeys','nativePlaybackField','staticPoseWithoutTickRate'])||
    !bounded(clip.durationSeconds)||clip.durationSeconds<0||clip.tracks.size!==names.length+2||
    document.clips[0].tracks.length!==clip.tracks.size||document.frames.length!==library.framesByName.size||
    document.helpers?.length!==names.length)return null;
  const line=names.includes('ATTACK_LINE_START0'),points=new Map();
  for(let i=0;i<document.frames.length;i++){
    const frame=document.frames[i],name=frame.name,track=clip.tracks.get(name);
    if(!keys(frame,['name','parent','nativeRowMatrix'])||typeof name!=='string'||
      !Array.isArray(frame.nativeRowMatrix)||frame.nativeRowMatrix.length!==16||!frame.nativeRowMatrix.every(bounded))return null;
    if(!track){
      // Static geometry-only children cannot affect ancestors. Still require
      // a valid earlier parent, so a malformed hierarchy takes the full path.
      if(!/^X_UnnamedFrame(?:__duplicate_\d+)?$/.test(name)||!Number.isInteger(frame.parent)||frame.parent<0||frame.parent>=i)return null;
      continue;
    }
    const root=name==='Scene_Root',dummy=name==='Dummy01',parent=root?null:dummy||!line?0:1;
    if(frame.parent!==parent||root&&i!==0||dummy&&i!==1||!root&&!dummy&&!names.includes(name)||
      !keys(track,['frame_name','warnings','matrix_decomposition_status','native_d3dx_keys','translation','scale','rotation','native_matrices'])||
      track.warnings?.length||track.matrix_decomposition_status!==undefined&&track.matrix_decomposition_status!=='decoded')return null;
    const point=root||dummy?zero:translation(track.translation);
    // In the ball pose Dummy01 is a leaf turning 180 degrees about Y. Only its
    // origin is requested. Its matrix, like every other matrix request, stays
    // on the original path. Line helpers instead require an identity parent.
    if(!Array.isArray(point)||point.length!==3||!point.every(bounded)||!fixed(track.translation,point)||
      !fixed(track.scale,unit)||!(fixed(track.rotation,identity)||dummy&&!line&&fixed(track.rotation,[0,1,0,0])))return null;
    points.set(name,point);
  }
  if(points.size!==clip.tracks.size)return null;
  for(let i=0;i<names.length;i++){
    const h=document.helpers[i];
    if(!keys(h,['name','parent','source','nativeRowMatrix','gltfColumnMatrix','nativeVertices','nativeTriangles','nativeLocalBounds','geometryBoundingSphereCandidate','nativeStoredBoundingRadius'])||
      h.name!==names[i]||h.parent!==(line?'Dummy01':'Scene_Root'))return null;
    const radius=h.nativeStoredBoundingRadius??h.geometryBoundingSphereCandidate?.radius;
    if(!bounded(radius)||radius<=0)return null;
  }
  return {library,clip,sphere:document.helpers[line?2:0],center:points.get('ATTACK_SPHERE1'),
    line:line?document.helpers[1]:null,start:points.get('ATTACK_LINE_START0'),end:points.get('ATTACK_LINE_END0')};
}
export function compileStaticEffectHelpers(effectIndex,effectPoses,libraries){
  const plans=new Map();
  for(const [name,names] of cases){
    const t=effectIndex.templates[name];
    if(t?.name!==name||t.kind!=='mesh'||t.initialAnimation?.name!=='Normal'||t.unsupported?.length)continue;
    const plan=inspect(effectPoses[t.poseData],libraries.get(t.poseData),names);
    if(plan)plans.set(t,plan);
  }
  return plans;
}
export function canSampleStatic(plan,library,clip,time,world){
  if(plan.library!==library||plan.clip!==clip||!Number.isFinite(time)||!Array.isArray(world)||world.length!==16)return false;
  for(let i=0;i<16;i++)if(!bounded(world[i]))return false;
  return true;
}
// samplePoseToRef starts each matrix dot product at +0. Multiplication by
// identity canonicalizes signed zeros. Preserve that and the original
// multiply/add order even for a tiny offset or exact cancellation.
function point(m,[x,y,z]){
  return [0+m[0]*x+m[4]*y+m[8]*z+m[12],0+m[1]*x+m[5]*y+m[9]*z+m[13],0+m[2]*x+m[6]*y+m[10]*z+m[14]];
}
function source(h,sizeEvidence,fallback){
  return {helper:h.name,radiusEvidence:h.nativeStoredBoundingRadius!=null?'original KSM stored radius':fallback,sizeEvidence};
}
export function staticAttackShapes(plan,m,sizeEvidence){
  const {sphere,line}=plan,scale=Math.hypot(m[0],m[1],m[2]);
  const shapes=[{kind:'sphere',center:point(m,plan.center),radius:(sphere.nativeStoredBoundingRadius??sphere.geometryBoundingSphereCandidate.radius)*scale,
    source:source(sphere,sizeEvidence,'source-vertex candidate; native bounding-sphere routine unverified')}];
  if(line)shapes.push({kind:'line',start:point(m,plan.start),end:point(m,plan.end),radius:(line.nativeStoredBoundingRadius??line.geometryBoundingSphereCandidate.radius)*scale,
    source:source(line,sizeEvidence,'source-vertex sphere candidate; native .X construction unverified')});
  return shapes;
}
