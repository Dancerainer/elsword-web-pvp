import {Engine,Scene,Color4,Vector3,FreeCamera,HemisphericLight,SceneLoader,TransformNode} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import {createWorldColorView} from '../web/world-color.mjs';

export async function roof(canvas,options){
  const engine=new Engine(canvas,true,{stencil:true});
  const scene=new Scene(engine);
  try{
    scene.useRightHandedSystem=true;scene.clearColor=new Color4(.08,.10,.23,1);
    const camera=new FreeCamera('camera',new Vector3(0,3,16),scene);
    camera.minZ=.1;camera.maxZ=5000;
    new HemisphericLight('light',new Vector3(0,1,0),scene);
    const environment=await SceneLoader.LoadAssetContainerAsync('/pack/map/','scene.glb',scene);
    environment.addAllToScene();
    const stage=new TransformNode('stage',scene);
    for(const node of environment.rootNodes)node.parent=stage;
    stage.scaling.setAll(.01);
    const colors=createWorldColorView({});
    colors.setEnvironment(environment,{sceneId:'elder-wally-castle-roof-stage4',renderWorldSettings:options.worldSettings});
    const character=await SceneLoader.LoadAssetContainerAsync('/pack/character/','rf-runtime.glb',scene);
    const actors=new Map();
    for(const id of ['p1','p2']){
      const model=character.instantiateModelsToScene(name=>name,false);
      const root=new TransformNode(id,scene);root.scaling.setAll(.01);
      for(const node of model.rootNodes)node.parent=root;
      const clips=new Map(model.animationGroups.map(group=>[group.name.toLowerCase(),group]));
      actors.set(id,{root,clips,current:null});
    }
    let frame=null;
    function draw(view){
      frame=view;
      const [a,b]=view.actors, x=(a.x+b.x)*.005,y=(a.y+b.y)*.005+1,z=-(a.z+b.z)*.005;
      const distance=Math.max(14,Math.abs(a.x-b.x)*.009);
      camera.position.set(x,y+1.5,z+distance);camera.setTarget(new Vector3(x,y,z));
      for(const actor of view.actors){
        const row=actors.get(actor.id);
        row.root.position.set(actor.x*.01,actor.y*.01,-actor.z*.01);
        row.root.rotation.y=actor.facing>0?0:Math.PI;
        const clip=row.clips.get(actor.animation?.toLowerCase());
        if(clip!==row.current){row.current?.stop();clip?.start(true);row.current=clip;}
        if(clip)clip.goToFrame(Math.min(clip.to,clip.from+actor.animationTime*(clip.targetedAnimations[0]?.animation.framePerSecond||30)));
      }
    }
    const resize=new ResizeObserver(()=>engine.resize());resize.observe(canvas);
    engine.runRenderLoop(()=>{if(frame)scene.render();});
    return {draw,dispose(){resize.disconnect();colors.dispose();character.dispose();scene.dispose();engine.dispose();}};
  }catch(error){scene.dispose();engine.dispose();throw error;}
}
