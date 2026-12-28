// One numeric memo, no retained mesh, emitter, camera or frame state. Whole
// DrawCount repeats often ask for the identical distance thousands of times.
// Differences are evaluated in the original order; only pure native hypot is
// reused. +/-0 have the same positive hypot result. Invalid values still fail.
const nativeHypot=Math.hypot;
let valid=false,lastX,lastY,lastZ,lastDistance;
export function nativeSequenceDistance(position,cameraPosition){
  const hypot=Math.hypot;
  const x=position[0]*.01-cameraPosition[0],y=position[1]*.01-cameraPosition[1],z=-position[2]*.01-cameraPosition[2];
  if(hypot===nativeHypot&&valid&&x===lastX&&y===lastY&&z===lastZ)return lastDistance;
  const distance=hypot===nativeHypot?hypot(x,y,z):hypot.call(Math,x,y,z);
  if(!Number.isFinite(distance))throw Error('Non-finite native sequence distance');
  if(hypot===nativeHypot){lastX=x;lastY=y;lastZ=z;lastDistance=distance;valid=true;}
  return distance;
}
