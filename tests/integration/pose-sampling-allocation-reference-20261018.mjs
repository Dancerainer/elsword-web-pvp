/** Pre-optimization reference functions from the public JS sampler (c64cb8a).
 * This fixture checks implementation parity, not native client output. */
function quaternionValuesToRef(ax,ay,az,aw,bx,by,bz,bw,weight,result) {
  if(!Number.isFinite(weight)||weight<0||weight>1)throw new Error('Invalid native quaternion weight');
  if(!Number.isFinite(ax)||!Number.isFinite(ay)||!Number.isFinite(az)||!Number.isFinite(aw)
    ||!Number.isFinite(bx)||!Number.isFinite(by)||!Number.isFinite(bz)||!Number.isFinite(bw)
    ||Math.hypot(ax,ay,az,aw)===0||Math.hypot(bx,by,bz,bw)===0)throw new Error('Invalid quaternion');
  if(ax*bx+ay*by+az*bz+aw*bw<0){bx=-bx;by=-by;bz=-bz;bw=-bw;}
  const x=ax+(bx-ax)*weight,y=ay+(by-ay)*weight,z=az+(bz-az)*weight,w=aw+(bw-aw)*weight;
  const length=Math.hypot(x,y,z,w);
  if(!(length>0)||!Number.isFinite(length))throw new Error('Invalid quaternion');
  result[0]=x/length;result[1]=y/length;result[2]=z/length;result[3]=w/length;
  return result;
}

/** Same raw-input D3DX interpolation into caller-owned double storage.
 * Hot render paths must not create spread/map arrays for every bone and frame. */
export function nativeQuaternionNlerpToRef(left,right,weight,result) {
  if(left?.length!==4||right?.length!==4||result?.length!==4)throw new Error('Invalid quaternion');
  return quaternionValuesToRef(left[0],left[1],left[2],left[3],right[0],right[1],right[2],right[3],weight,result);
}

/** Keep exact-key raw values and binary key selection, without Float64
 * subarray wrappers or transient vectors. The caller owns result exclusively. */
export function sampleChannelToRef(channel,time,quaternion,result) {
  const stride=channel?.stride;
  if(!channel?.times?.length||(stride!==undefined&&![3,4].includes(stride))
    ||channel.times.length*(stride??1)!==channel.values.length)throw new Error('Invalid channel');
  const {times,values}=channel,width=stride??values[0].length;
  if(result?.length!==width)throw new Error('Invalid channel result');
  let low=0,high=times.length;
  while(low<high){const mid=(low+high)>>>1;if(times[mid]<=time)low=mid+1;else high=mid;}
  const right=low;
  if(right===0||right===times.length||times[right-1]===time){
    const index=right===0?0:right-1;
    for(let i=0;i<width;i++)result[i]=stride===undefined?values[index][i]:values[index*stride+i];
    return result;
  }
  const span=times[right]-times[right-1];if(!(span>0))throw new Error('Non-increasing key times');
  const factor=(time-times[right-1])/span;
  if(quaternion){
    if(width!==4)throw new Error('Invalid quaternion');
    if(stride===undefined){const a=values[right-1],b=values[right];
      return quaternionValuesToRef(a[0],a[1],a[2],a[3],b[0],b[1],b[2],b[3],factor,result);}
    const a=(right-1)*stride,b=right*stride;
    return quaternionValuesToRef(values[a],values[a+1],values[a+2],values[a+3],values[b],values[b+1],values[b+2],values[b+3],factor,result);
  }
  for(let i=0;i<width;i++){
    const a=stride===undefined?values[right-1][i]:values[(right-1)*stride+i],b=stride===undefined?values[right][i]:values[right*stride+i];
    result[i]=a+(b-a)*factor;
  }
  return result;
}
