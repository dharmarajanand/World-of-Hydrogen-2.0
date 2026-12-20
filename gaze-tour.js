// Match the mint and violet layers of the city pins on both stereo canvases.
export function drawNovaOrb(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.clip();
  c.fillStyle='#6557f5';c.fillRect(-1,-1,2,2);
  function glow(x,y,size,color){
    const gradient=c.createRadialGradient(x,y,.05,x,y,size);
    gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=gradient;c.fillRect(-1,-1,2,2);
  }
  glow(.41,-.08,1.8,'#55e8cf99');
  glow(.86,.53,2.05,'#6557f5');
  glow(-.72,-.65,2.15,'#55e8cf');
  glow(-.40,-.52,.83,'#ffffff88');
  const edge=c.createRadialGradient(0,0,.79,0,0,1);
  edge.addColorStop(0,'#ffffff00');edge.addColorStop(1,'#ffffff55');
  c.fillStyle=edge;c.fillRect(-1,-1,2,2);c.restore();
}
export function drawGazeBadge(c,index,progress=null){
  c.clearRect(0,0,232,128);
  if(index>=0){
    c.beginPath();c.roundRect(6,12,220,104,52);
    c.fillStyle='rgba(233,247,251,.92)';c.fill();
    c.strokeStyle='#ffffff';c.lineWidth=4;c.stroke();
    c.font='500 54px Manrope';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#215c76';
    c.fillText(String(index+1).padStart(2,'0'),164,66);
  }
  if(index<0&&progress===null){
    const silver=c.createRadialGradient(54,51,1,64,64,28);
    silver.addColorStop(0,'#eeeeee');silver.addColorStop(.54,'#a4a4a4');silver.addColorStop(1,'#666666');
    c.beginPath();c.arc(64,64,28,0,Math.PI*2);
    c.fillStyle=silver;c.fill();c.lineWidth=1.5;c.strokeStyle='#eeeeee';c.stroke();
  }else drawNovaOrb(c,64,64,28);
  if(progress>0){
    const sweep=c.createLinearGradient(18,18,106,112);
    sweep.addColorStop(0,'#6557f5');sweep.addColorStop(1,'#55e8cf');
    const twelveOClock=-Math.PI/2;
    const sweepAngle=2*Math.PI*Math.min(1,progress);
    c.beginPath();c.arc(64,64,44,twelveOClock,twelveOClock+sweepAngle,false);
    c.lineWidth=6;c.lineCap='round';c.strokeStyle=sweep;c.stroke();
  }
}
export function createGazeTour(THREE,zones){
  const group=new THREE.Group(),offset=new THREE.Vector3();
  const badgeScale=0.5;
  const radius=Math.tan(2*Math.PI/180);
  const right=new THREE.Vector3(),screenUp=new THREE.Vector3();
  const dwellMs=2000;
  let hovered=-1,since=0,held=-1;
  for(const [index,zone] of zones.entries()){
    const canvas=document.createElement('canvas');
    canvas.width=232;canvas.height=128;
    const ctx=canvas.getContext('2d');
    drawGazeBadge(ctx,index);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const pin=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false,depthWrite:false,toneMapped:false}));
    pin.position.set(zone.x,zone.y,zone.z);pin.renderOrder=8;group.add(pin);
  }
  function reset(){hovered=-1;since=0;held=-1;}
  function update(position,direction,now,up,blocked=false){
    right.crossVectors(direction,up).normalize();
    screenUp.crossVectors(right,direction);
    let best=-1,bestScore=Infinity,overHeld=false,overCard=false;
    group.children.forEach((pin,i)=>{
      offset.subVectors(pin.position,position);
      const height=badgeScale*2*radius*offset.length();
      pin.scale.set(height*232/128,height,1);
      if(height===0||offset.dot(direction)<=0)return;
      // The painted capsule spans x=6..226, y=12..116 on a 232 by 128 canvas.
      const units=128/height;
      const x=offset.dot(right)*units,y=offset.dot(screenUp)*units;
      const end=Math.max(0,Math.abs(x)-58);
      if(end*end+y*y>54*54)return;
      // Keep a completed gaze latched across card animation until the ray leaves.
      if(i===held){overHeld=true;return;}
      // An open card replaces its pin. Don't gaze through it into another marker.
      if(!pin.visible){overCard=true;return;}
      // Tolerate slight drift but let a direct aim at another badge take priority.
      const score=(x*x+y*y)*(i===hovered?.8:1);
      if(score<bestScore){best=i;bestScore=score;}
    });
    if(!overHeld)held=-1;
    if(blocked||overHeld||overCard||document.hidden)best=-1;
    if(best!==hovered){hovered=best;since=now;}
    const fraction=best<0?0:Math.min(1,(now-since)/dwellMs);
    if(fraction===1)held=best;
    return {target:best,progress:fraction};
  }
  return {group,update,reset,dwellMs};
}
