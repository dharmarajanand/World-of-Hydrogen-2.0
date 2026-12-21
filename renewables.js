const {detailMotionDuration,detailSurfaceFrames}=await import(new URL('./detail-motion.js',document.baseURI).href);
import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
const [cityFont]=await document.fonts.load('500 16px Manrope');
if(!cityFont)throw new Error('Manrope is required for city lettering');
const cityParams=new URLSearchParams(location.search);
const xrRequested=cityParams.get('xr')==='1';
// City-space textures and motion stay registered when the XR stage rotates or scales.
const cityFromStage={value:new THREE.Matrix4()};
function bindCitySpace(shader){
 if(shader.uniforms.cityFromStage)return;
 shader.uniforms.cityFromStage=cityFromStage;
 shader.vertexShader='uniform mat4 cityFromStage;\n'+shader.vertexShader;
}
const detailedPlant=(cityParams.get('plant')??'detailed')==='detailed';
async function bootStep(progress,label){if(globalThis.atlasBoot)await globalThis.atlasBoot.step(progress,label);}
await bootStep(44,'Preparing the 3D workspace');
const pinkNight={value:0},sketchBlend={value:0},signLineMaps=new WeakMap();
const scene=new THREE.Scene();scene.background=new THREE.Color('#e5e7fa');scene.fog=null;
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;document.querySelector('#scene').appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(34,innerWidth/innerHeight,.5,4000);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=14;controls.maxDistance=1200;controls.maxPolarAngle=Math.PI*.46;controls.minPolarAngle=.15;controls.autoRotate=true;controls.autoRotateSpeed=.15;controls.target.set(-5,1,0);
const skyLight=new THREE.HemisphereLight('#f4fcff','#b3c6d4',3);scene.add(skyLight);const sun=new THREE.DirectionalLight('#ffffff',3.3);sun.position.set(-70,86,52);sun.color.set('#fff0dd');sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-153,right:153,top:108,bottom:-108});sun.shadow.camera.far=360;sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;sun.shadow.radius=4;scene.add(sun);
const materials=new Map();function material(color){if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.08}));return materials.get(color);}
function part(geo,color,x,y,z,parent=scene){const m=new THREE.Mesh(geo,typeof color==='string'?material(color):color);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function roofBox(...args){const mesh=box(...args);mesh.userData.roofTiles=true;return mesh;}
function pavedBox(...args){
 const mesh=box(...args);mesh.userData.stoneFloor=true;return mesh;
}
function boundaryPost(...args){
 const post=box(...args);post.userData.lightPost=true;return post;
}
function boundaryBox(...args){
 const wall=box(...args);wall.userData.boundaryTile=true;return wall;
}
// A designated white roof or facade stays white through the district paint pass.
const architecturalWhite=new THREE.MeshStandardMaterial({color:'#fcfdff',roughness:.51,metalness:.045});
function masonryBox(...args){
 const mesh=box(...args);mesh.userData.masonryFacade=true;return mesh;
}
function box(w,h,d,c,x,y,z,p){return part(new THREE.BoxGeometry(w,h,d),c,x,y,z,p);}
function cyl(r,h,c,x,y,z,p,top=r){return part(new THREE.CylinderGeometry(top,r,h,20),c,x,y,z,p);}
function beam(a,b,r,c,p=scene){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A),m=cyl(r,v.length(),c,0,0,0,p);m.position.copy(A.add(B).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;}
const cyan=new THREE.MeshStandardMaterial({color:'#55e8cf',emissive:'#24cbb7',emissiveIntensity:.4,roughness:.22,metalness:.25});const glass=new THREE.MeshPhysicalMaterial({color:'#91c5e8',roughness:.15,metalness:.08,transparent:true,opacity:.52,depthWrite:false,side:THREE.DoubleSide});
const groups={solar:new THREE.Group(),wind:new THREE.Group(),grid:new THREE.Group(),hydrogen:new THREE.Group(),power:new THREE.Group(),hydro:new THREE.Group(),refuel:new THREE.Group(),rail:new THREE.Group(),steel:new THREE.Group(),warehouse:new THREE.Group(),welding:new THREE.Group(),harbour:new THREE.Group(),pass:new THREE.Group(),capture:new THREE.Group()};Object.values(groups).forEach(g=>scene.add(g));
// One board footprint shared by all four edges, land, sand and water.
const boardWidth=262,boardDepth=164.24,boardZ=24.12;
const floor=box(boardWidth,.4,boardDepth,'#888dc1',33,-1.30,boardZ);floor.castShadow=false;
// Recess only the underwater part of the base, retaining the original outer white rim.
const coastalBreak=64,waterDepthZ=boardZ+boardDepth/2-coastalBreak;
box(boardWidth,.9,boardDepth-waterDepthZ,'#f9fdff',33,-.65,boardZ-waterDepthZ/2);
box(boardWidth,.105,waterDepthZ,'#f9fdff',33,-1.0475,coastalBreak+waterDepthZ/2);
for(const side of [-1,1])box(.07,.795,waterDepthZ,'#f9fdff',33+side*(boardWidth/2-.035),-.5975,coastalBreak+waterDepthZ/2);
box(boardWidth-.14,.795,.07,'#f9fdff',33,-.5975,coastalBreak+waterDepthZ-.035);
const northDistrictEdge=boardZ-boardDepth/2;
const riverGround=box(boardWidth,.095,51-northDistrictEdge,'#cdd7ea',33,-.1525,(51+northDistrictEdge)/2);
// Individual terraces and cool-grey roads give the landscape its white model aesthetic.
// Use the same edge for the asphalt, grass and both airport driveways.
const avenueHalfWidth=2.15,avenueWestEdge=61-avenueHalfWidth,coastalNorthEdge=45.8;
box(avenueWestEdge+20,.08,3.4,'#38445c',(avenueWestEdge-20)/2,-.07,3);
box(2*avenueHalfWidth,.08,coastalNorthEdge-northDistrictEdge,'#38445c',61,-.07,(coastalNorthEdge+northDistrictEdge)/2);
// Clean intersection: markings, curbs and planting stop before crossing traffic lanes.
for(let x=-19;x<62.6;x+=2.1)if(Math.abs(x-61)>3)box(.85,.02,.07,'#ffffff',x,-.005,3);
for(let z=northDistrictEdge+.6;z<49;z+=2.1)if(Math.abs(z-3)>3&&Math.abs(z-47.5)>3&&Math.abs(z+29.5)>2.4&&Math.abs(z+51)>3.5&&Math.abs(z+37)>3.5)box(.07,.02,.85,'#ffffff',61,-.005,z);
for(const z of[.95,5.05])for(const [lo,hi] of(z<3?[[-20,58.9]]:[[-20,16.6],[18.8,38],[42,58.9]])){box(hi-lo,.18,.25,'#fcffff',(lo+hi)/2,.01,z);const spans=z<3?[[lo,hi]]:[[lo,Math.min(hi,8.59)],[Math.max(lo,28.21),hi]];
 for(const [start,end] of spans)if(end>start)box(end-start,.04,1.8,'#85cd93',(start+end)/2,-.02,z+(z<3?-1.1:1.1));}
function verticalVerge(x,width,ranges,green=false){for(const [lo,hi] of ranges)box(width,green?.04:.18,hi-lo,green?'#85cd93':'#ffffff',x,green?-.02:.01,(lo+hi)/2);}
const westVergeRanges=[[northDistrictEdge,-38],[-34,-31.9],[-27.1,.7],[5.3,36.2],[39.8,45.2]],eastVergeRanges=[[northDistrictEdge,-4.26],[-.74,29.6],[32.4,45.2]];
verticalVerge(58.95,.2,westVergeRanges);verticalVerge(63.05,.2,eastVergeRanges);
verticalVerge(57.8,2.1,westVergeRanges,true);verticalVerge(64.1,1.8,eastVergeRanges,true);
// Continuous L-shaped green corners connect the avenue verge to the North-South road.
for(const z of[.25,5.75])box(.35,.04,.9,'#85cd93',59.025,-.02,z);
// Western planting is generated once, along the actual pass below.
let treeIndex=0;
const foliageMaterials=['#116349','#22a363','#047c5b','#185d42','#399a54','#66bc69','#23834e'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.96,metalness:0,flatShading:true})),goldenFoliageMaterials=['#138a78','#55e8cf','#19ae8b','#40c795'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.96,metalness:0,flatShading:true})),barkMaterial=new THREE.MeshStandardMaterial({color:'#8c5e3c',roughness:1,metalness:0}),treeModels=[];
// Shared low-poly geometry: softly bevelled blocks, cut facets and tiered conifers.
const treeCubeShape=new THREE.Shape();treeCubeShape.moveTo(-.46,-.46);treeCubeShape.lineTo(.46,-.46);treeCubeShape.lineTo(.46,.46);treeCubeShape.lineTo(-.46,.46);treeCubeShape.closePath();const treeCubeGeometry=new THREE.ExtrudeGeometry(treeCubeShape,{depth:.92,steps:1,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:1});treeCubeGeometry.translate(0,0,-.46);
const treeFacetGeometry=new THREE.IcosahedronGeometry(1,0),treeConiferGeometry=new THREE.ConeGeometry(1,1,6),treeTimberGeometry=new THREE.BoxGeometry(1,1,1);
const treeStyles=['branching cubes','clustered blocks','stacked blocks','tiered conifer','faceted broadleaf','angular broadleaf'];
function tree(x,z,s=1){const index=treeIndex++,variant=index%6;s*=.78+((index*7+3)%13)/12*.4;const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=(index*2.399963)%(Math.PI*2);group.userData.treeStyle=treeStyles[variant];scene.add(group);const golden=variant===2||variant===4,palette=golden?goldenFoliageMaterials:foliageMaterials;let leaves=0;
 function timber(a,b,width=.12){const p=new THREE.Vector3(...a).multiplyScalar(s),q=new THREE.Vector3(...b).multiplyScalar(s),direction=q.clone().sub(p),mesh=part(treeTimberGeometry,barkMaterial,0,0,0,group);mesh.position.copy(p.add(q).multiplyScalar(.5));mesh.scale.set(width*s*1.2,direction.length(),width*s*1.2);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());return mesh;}
 function canopy(geometry,dx,y,dz,w,h,d,turn=0){const m=part(geometry,palette[(index+leaves*2)%palette.length],dx*s,y*s,dz*s,group);m.scale.set(w*s,h*s,d*s);m.rotation.y=turn;leaves++;return m;}
 function branch(dx,y,dz){timber([0,.72,0],[dx,.72,dz],.1);timber([dx,.72,dz],[dx,y,dz],.085);}
 const trunkTop=variant===2?2.42:variant===3?1.45:1.65;timber([0,-.035,0],[variant===5?.12:0,trunkTop,0],variant===1?.19:.15);
 for(let i=0;i<3;i++){const angle=i*Math.PI*2/3;timber([0,.11,0],[Math.cos(angle)*.22,-.015,Math.sin(angle)*.22],.065);}
 if(variant===0){for(const [dx,y,dz,w]of[[-.47,1.57,.03,.57],[.43,1.82,.04,.62],[0,2.16,-.06,.78],[-.2,1.87,-.37,.52],[.2,1.53,.36,.49]]){branch(dx,y-.15,dz);canopy(treeCubeGeometry,dx,y,dz,w,w*.95,w*.86);}}
 else if(variant===1){canopy(treeCubeGeometry,0,1.98,0,1.18,1.12,1.02);branch(.48,1.7,.12);canopy(treeCubeGeometry,.48,1.8,.12,.53,.7,.56);branch(-.43,1.66,.24);canopy(treeCubeGeometry,-.43,1.66,.24,.45,.54,.45);}
 else if(variant===2){for(const [y,w,h]of[[1.1,.92,.68],[1.88,.65,.55],[2.51,.42,.38]])canopy(treeCubeGeometry,0,y,0,w,h,w*.88);}
 else if(variant===3){for(const [y,w,h]of[[1.03,.72,1.07],[1.61,.56,1.02],[2.17,.36,.96]])canopy(treeConiferGeometry,0,y,0,w,h,w,index*.1);}
 else{const clusters=variant===4?[[-.43,1.55,.08,.48],[.4,1.64,.05,.51],[0,2.21,-.05,.54],[-.12,1.9,-.36,.4],[.04,1.5,.4,.39]]:[[-.38,1.63,.05,.47],[.4,1.9,.02,.48],[.04,2.3,-.1,.47],[-.05,1.92,-.34,.37]];for(const [dx,y,dz,r]of clusters){timber([variant===5?.08:0,.75,0],[dx*.45,1.15,dz*.45],.07);timber([dx*.45,1.15,dz*.45],[dx,y-.15,dz],.05);canopy(treeFacetGeometry,dx,y,dz,r,r*(variant===4?.76:1.02),r*.9,index*.27+leaves*.4);}}
 treeModels.push({group,variant,golden,leaves,style:treeStyles[variant]});return group;
}
// Trees sit between panel columns, so their fuller canopies remain clear during rotation.
for(let x=-17;x<=7;x+=8){tree(x,.25,.85);tree(x,5.75,.85);}
for(const [lo,hi] of westVergeRanges)for(let z=lo+1.2;z<=hi-1.2;z+=4.3)tree(58,z,.78);
for(const [lo,hi] of eastVergeRanges)for(let z=lo+1.2;z<=hi-1.2;z+=4.3)tree(63.8,z,.82);
// Five slow vehicles on the main road; opposing lanes remain continuous through the junction.
const cars=[];
function car(x,z,direction,color,speed){const g=new THREE.Group();g.position.set(x,.04,z);g.rotation.y=direction===1?0:Math.PI;scene.add(g);box(1.6,.42,.77,color,0,.38,0,g).userData.carPaint=true;box(.82,.38,.67,glass,-.08,.75,0,g);box(.84,.055,.7,color,-.08,.97,0,g).userData.carPaint=true;for(const dx of[-.5,.5])for(const dz of[-.39,.39]){const wheel=cyl(.19,.1,'#4c6576',dx,.25,dz,g);wheel.rotation.x=Math.PI/2;}for(const dz of[-.23,.23]){box(.045,.12,.14,'#faffdd',.81,.44,dz,g);box(.045,.1,.14,'#e59389',-.81,.44,dz,g);}cars.push({group:g,direction,speed,baseSpeed:speed});}
for(const [x,d,c,s] of[[-52,1,'#f9fdff',1.1],[-36,1,'#56aac8',.85],[13,1,'#b6dbca',.95],[52,-1,'#f9fdff',1.05],[26,-1,'#638eae',.9]])car(x,d===1?2.1:3.9,d,c,s);
// Ground the lowest wheel contacts against the actual road/bridge surface.
const carWheelContacts=[[-.46,.06,-.351],[-.46,.06,.351],[.46,.06,-.351],[.46,.06,.351]];const wheelContact=new THREE.Vector3();
function roadSurfaceHeight(x){if(x> -50&&x< -20)return bridgeHeight(x)+.035;if(x>=-54&&x<=-50)return -.025+.06*THREE.MathUtils.smoothstep(x,-54,-50);return x< -25.5?-.025:-.03;}
function groundMovingCar(group){let y=-Infinity;for(const point of carWheelContacts){wheelContact.set(...point).applyEuler(group.rotation);y=Math.max(y,roadSurfaceHeight(group.position.x+wheelContact.x)-wheelContact.y);}group.position.y=y;}
// Continuous arc-length routes and short-angle steering prevent snapping at segment joins.
function smoothDrivingRoute(route){const length=route.getLength(),count=Math.max(80,Math.ceil(length/.5)),points=[];for(let i=0;i<count;i++)points.push(route.getPointAt(i/count));const smooth=new THREE.CatmullRomCurve3(points,true,'centripetal');smooth.arcLengthDivisions=Math.max(600,count*3);smooth.updateArcLengths();return smooth;}
function drivingDirection(route,distance,lookAhead=1){const length=route.getLength(),before=((distance-lookAhead*.55)%length+length)%length,after=(distance+lookAhead)%length;return route.getPointAt(after/length).sub(route.getPointAt(before/length)).normalize();}
function smoothVehicleYaw(group,target,dt){if(!group.userData.steeringReady){group.rotation.y=target;group.userData.steeringReady=true;}else{const delta=Math.atan2(Math.sin(target-group.rotation.y),Math.cos(target-group.rotation.y));group.rotation.y+=delta*(1-Math.exp(-7*dt));}}
let roadTrafficReady=false,roadTrafficClock=0,trafficSnapshot=null;
function roadTrafficActors(){const actors=[];function add(owner,route,distance,truck,priority,offset=0,speed=1){const p=route.getPointAt(distance/route.getLength()),t=drivingDirection(route,distance,truck?1.6:1);p.x+=offset;if(cars.includes(owner)){p.z+=roadShift(p.x);t.z+=roadShiftSlope(p.x)*t.x;t.normalize();}actors.push({owner,p,t,truck,priority,speed,halfLength:truck?2.1:.82,halfWidth:truck?.67:.4});}cars.forEach((c,i)=>add(c,c.route,c.distance,false,i,0,c.motionSpeed??c.baseSpeed));refuellingVisits.forEach((v,i)=>add(v,v.route,v.distance,v.isTruck,10+i,0,v.fuelLeft>0?0:(v.motionSpeed??v.speed)));harbourVehicles.forEach((v,i)=>add(v,v.route,v.distance,v.truck,20+i,43.5,v.motionSpeed));northRoadVehicles.forEach((v,i)=>add(v,v.route,v.distance,false,40+i,0,v.motionSpeed));return actors;}
function roadEnvelopesOverlap(a,b,pa=a.p,pb=b.p,pad=.12){const dx=pb.x-pa.x,dz=pb.z-pa.z;for(const axis of[a.t,new THREE.Vector3(-a.t.z,0,a.t.x),b.t,new THREE.Vector3(-b.t.z,0,b.t.x)]){const extent=v=>Math.abs(axis.dot(v.t))*v.halfLength+Math.abs(axis.x*(-v.t.z)+axis.z*v.t.x)*v.halfWidth;if(Math.abs(dx*axis.x+dz*axis.z)>extent(a)+extent(b)+pad)return false;}return true;}
const roadJunctions=[{x:-54,z:3+roadShift(-54)},{x:61,z:-30.75},{x:61,z:47.5},{x:104.5,z:47.5},{x:61,z:-46},{x:61,z:3}];
function junctionApproach(actor,junction){
 const dx=junction.x-actor.p.x,dz=junction.z-actor.p.z;
 return dx*actor.t.x+dz*actor.t.z>0 && Math.abs(dx*actor.t.z-dz*actor.t.x)<3;
}
function reserveRoadJunctions(actors){for(const junction of roadJunctions){const holder=actors.find(a=>a.owner===junction.owner);if(holder&&Math.hypot(holder.p.x-junction.x,holder.p.z-junction.z)<=5.2+holder.halfLength)continue;junction.owner=null;let nearest=Infinity;for(const actor of actors){if(actor.owner.fuelLeft>0)continue;const dx=junction.x-actor.p.x,dz=junction.z-actor.p.z,distance=Math.hypot(dx,dz);if(distance>5+actor.halfLength||!junctionApproach(actor,junction))continue;if(distance<nearest){nearest=distance;junction.owner=actor.owner;}}}}
function safeRoadStep(owner,step){if(!roadTrafficReady||step<=0)return step;const actors=trafficSnapshot??(trafficSnapshot=roadTrafficActors()),self=actors.find(a=>a.owner===owner);if(!self)return step;reserveRoadJunctions(actors);let allowed=step;for(const junction of roadJunctions){if(!junction.owner||junction.owner===owner)continue;const dx=junction.x-self.p.x,dz=junction.z-self.p.z,distance=Math.hypot(dx,dz);if(junctionApproach(self,junction)&&distance<12)allowed=Math.min(allowed,Math.max(0,distance-4.5-self.halfLength));}for(const other of actors){if(other===self||self.p.distanceToSquared(other.p)>144)continue;const delta=other.p.clone().sub(self.p),forward=delta.dot(self.t),lateral=Math.abs(delta.x*self.t.z-delta.z*self.t.x);if(self.t.dot(other.t)>.45&&forward>0&&lateral<self.halfWidth+other.halfWidth+.15)allowed=Math.min(allowed,Math.max(0,forward-self.halfLength-other.halfLength-(self.owner.fuelLeft!==undefined ? .8 : 3.4)));const next=self.p.clone().addScaledVector(self.t,allowed);if(roadEnvelopesOverlap(self,other,next)){const separating=next.distanceToSquared(other.p)>self.p.distanceToSquared(other.p)+.000001;if(!separating)allowed=0;}}return allowed;}
// Restore spacing gradually after a junction. Compare both neighbours by
// distance along the route so traffic on the other side of a bend is ignored.
function cruisingSpeed(v,fleet){
 const length=v.route.getLength();
 let ahead=length,behind=length,count=1;
 for(const other of fleet){
  if(v===other||v.route!==other.route)continue;
  const d=(other.distance-v.distance+length)%length;
  ahead=Math.min(ahead,d);behind=Math.min(behind,length-d);count++;
 }
 return v.baseSpeed*(1+THREE.MathUtils.clamp((ahead-behind)*count/length*.40,-.20,.16));
}
function updateTraffic(dt){trafficSnapshot=null;roadTrafficClock+=dt;
 const minGap=2.8,steps=new Map();
 for(const c of cars){const route=c.route,length=route.getLength();let gap=length;for(const other of cars){if(other===c||other.route!==route)continue;const d=(other.distance-c.distance+length)%length;gap=Math.min(gap,d);}c.trafficGap=gap;c.speed=THREE.MathUtils.lerp(c.speed,cruisingSpeed(c,cars),Math.min(1,dt));let step=Math.max(0,Math.min(c.speed*dt,gap-minGap));
c.motionSpeed=THREE.MathUtils.damp(c.motionSpeed??c.baseSpeed,dt>0?step/dt:0,2.5,dt);const safeStep=safeRoadStep(c,Math.min(step,c.motionSpeed*dt));if(dt>0)c.motionSpeed=safeStep/dt;steps.set(c,safeStep);}
 for(const c of cars){const route=c.route,length=route.getLength();c.distance=(c.distance+steps.get(c))%length;const p=route.getPointAt(c.distance/length),t=drivingDirection(route,c.distance,1);c.group.position.set(p.x,0,p.z+roadShift(p.x));smoothVehicleYaw(c.group,Math.atan2(-(t.z+roadShiftSlope(p.x)*t.x),t.x),dt);c.group.rotation.z=THREE.MathUtils.damp(c.group.rotation.z,Math.atan(bridgeSlope(p.x)*t.x),9,dt);groundMovingCar(c.group);}
}
await bootStep(49,'Creating terrain, roads and trees');
// Silver seams subdivide the dark blue glass. The cells have no fine busbar stripes.
const solarColumns=12,solarRows=6;
function solarCellSurface(){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),pitch=96;
 canvas.width=solarColumns*pitch;canvas.height=solarRows*pitch;
 ctx.fillStyle='#d6e0eb';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle='#143770';
 for(let row=0;row<solarRows;row++)for(let col=0;col<solarColumns;col++){
   const left=col*pitch+1,right=left+pitch-2,top=row*pitch+1,bottom=top+pitch-2,r=4.2;
   ctx.beginPath();ctx.moveTo(left+r,top);ctx.lineTo(right-r,top);
   ctx.lineTo(right,top+r);ctx.lineTo(right,bottom-r);
   ctx.lineTo(right-r,bottom);ctx.lineTo(left+r,bottom);
   ctx.lineTo(left,bottom-r);ctx.lineTo(left,top+r);ctx.closePath();ctx.fill();
 }
 ctx.fillStyle='#e5edf3';
 ctx.fillRect(canvas.width/2-2.4,0,4.8,canvas.height);
 ctx.fillRect(0,canvas.height/2-2.4,canvas.width,4.8);
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 return map;
}

const panels=[],solar=groups.solar;
const solarGlass=new THREE.MeshPhysicalMaterial({name:'NOVA solar glass',map:solarCellSurface(),roughness:.32,metalness:.36,clearcoat:.36,clearcoatRoughness:.275,envMapIntensity:.39});
const solarAluminium=new THREE.MeshStandardMaterial({name:'Anodised photovoltaic frame',color:'#b9cbdc',roughness:.29,metalness:.82,envMapIntensity:1.04});
const solarBacking=new THREE.MeshStandardMaterial({color:'#445674',metalness:.55,roughness:.37});
const solarFace=new THREE.PlaneGeometry(4.12,2.07);solarFace.rotateX(-Math.PI/2);
const pvEdges=solarFace.userData.outlineProfile=[];
for(let i=1;i<solarColumns;i++){const x=4.12*(i/solarColumns-.5);pvEdges.push(x,.003,-1.035,x,.003,1.035);}
for(let j=1;j<solarRows;j++){const z=2.07*(j/solarRows-.5);pvEdges.push(-2.06,.003,z,2.06,.003,z);}
const solarRim=new THREE.Shape();solarRim.moveTo(-2.14,-1.12);solarRim.lineTo(2.14,-1.12);solarRim.lineTo(2.14,1.12);solarRim.lineTo(-2.14,1.12);solarRim.closePath();
const solarCutout=new THREE.Path();solarCutout.moveTo(-2.07,-1.045);solarCutout.lineTo(-2.07,1.045);solarCutout.lineTo(2.07,1.045);solarCutout.lineTo(2.07,-1.045);solarCutout.closePath();solarRim.holes.push(solarCutout);
const solarRimGeometry=new THREE.ExtrudeGeometry(solarRim,{depth:.132,bevelSize:.012,bevelThickness:.012,bevelSegments:3});solarRimGeometry.rotateX(-Math.PI/2);
// Mirror both asset types around the main road centerline at z=3.
const roadCenter=3;
for(const side of[-1,1])for(let row=0;row<3;row++)for(let col=0;col<3;col++){
 const x=-21+col*8,z=roadCenter+side*(9+row*6),g=new THREE.Group();g.position.set(x,1.35,z);g.rotation.set(.42,Math.PI/2,0,'YXZ');solar.add(g);
 part(solarRimGeometry,solarAluminium,0,-.06,0,g).name='Aluminium module surround';
 box(4.135,.11,2.085,solarBacking,0,.001,0,g);
 const face=part(solarFace,solarGlass,0,.069,0,g);face.name='Blue photovoltaic glass';face.castShadow=false;
 const support=new THREE.Group();support.position.set(x,0,z);support.rotation.y=g.rotation.y;solar.add(support);
 for(const dx of[-1.53,1.53]){
  box(.116,.1,1.94,solarAluminium,dx,-.109,0,g);
  for(const dz of[-.6,.6]){
   const top=1.35-.154/Math.cos(.42)-dz*Math.tan(.42);
   box(.34,.13,.31,solarAluminium,dx,.036,dz,support);
   box(.096,top-.09,.096,solarAluminium,dx,(top+.09)/2,dz,support);
   beam([dx,.21,dz],[dx,.82,-dz],.033,solarAluminium,support);
  }
 }
 box(.49,.135,.36,solarBacking,0,-.12,.43,g);
 g.scale.setScalar(.82);g.position.y=1.35*.82;support.scale.setScalar(.82);g.userData.support=support;panels.push(g);
}
// Wind field with six tapered turbines and shaped, three-blade rotors.
const rotors=[];const wind=groups.wind;
const turbineEnamel=new THREE.MeshStandardMaterial({color:'#fafbff',roughness:.36,metalness:.14});
const turbineStripe=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.115});
const turbinePink=new THREE.Color('#ff718a'),turbinePearl=new THREE.Color('#fbfcff');
// A single paint layer follows the curved section, including the edges and the reverse face.
function turbineSkin(rows,segments,section){
 const p=[],colors=[],idx=[];
 rows.forEach(([d,accent],j)=>{
  const color=accent?turbinePink:turbinePearl;
  for(let k=0;k<segments;k++){
   const a=k*Math.PI*2/segments;p.push(...section(d,a));colors.push(color.r,color.g,color.b);
   if(j){const i=(j-1)*segments+k,m=(j-1)*segments+(k+1)%segments;idx.push(i,i+segments,m,m,i+segments,m+segments);}
  }
 });
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.setIndex(idx);g.computeVertexNormals();return g;
}
const mastSkin=turbineSkin([[0],[.113],[.114,1],[.131,1],[.132],[.145],[.146,1],[.163,1],[.164],[1]],44,(d,a)=>{
 const r=.278-.142*d;return [r*Math.cos(a),d,r*Math.sin(a)];
});
const aeroBlade=turbineSkin([[.155],[.28],[.44],[.62],[.72],[.724,1],[.824,1],[.828],[.896],[.9,1],[1.,1],[1.004],[1.14],[1.46],[1.96],[2.5],[2.9],[3.19],[3.4],[3.45],[3.465]],20,(d,a)=>{
 const t=d/3.465,root=THREE.MathUtils.smoothstep(d,.19,.74);
 const chord=THREE.MathUtils.lerp(.094,.214*(1-t)+.01,root)*(1-THREE.MathUtils.smoothstep(d,3.42,3.47));
 const u=Math.cos(a),across=chord*u,thickness=chord*(.93-.69*root)*Math.sin(a)*(1-.39*u*root);
 const pitch=.46-.39*t;
 return [across*Math.cos(pitch)-thickness*Math.sin(pitch)-.056*Math.sin(t*Math.PI),d,across*Math.sin(pitch)+thickness*Math.cos(pitch)+.072*t*t];
});
const turbineShell=new THREE.LatheGeometry([[0,-.99],[.122,-.963],[.201,-.875],[.251,-.738],[.29,-.51],[.306,-.31],[.304,.12],[.275,.207],[.211,.254],[0,.26]].map(v=>new THREE.Vector2(...v)),48);
const turbineHub=new THREE.LatheGeometry([[0,-.185],[.205,-.18],[.262,-.135],[.284,-.045],[.278,.066],[.235,.173],[.177,.242],[.095,.286],[0,.30]].map(v=>new THREE.Vector2(...v)),48);
function turbine(x,z,h){
 const parent=new THREE.Group();parent.position.set(x,0,z);parent.scale.setScalar(.82);parent.rotation.y=Math.PI/2;wind.add(parent);
 box(2.1,.16,2.1,'#ffffff',0,.08,0,parent);
 part(new THREE.CylinderGeometry(.29,.355,.154,44),turbineEnamel,0,.237,0,parent);
 part(mastSkin,turbineStripe,0,.304,0,parent).scale.y=h-.23;
 part(new THREE.CylinderGeometry(.204,.16,.145,40),turbineEnamel,0,h+.032,0,parent);
 const shell=part(turbineShell,turbineEnamel,0,h+.35,0,parent);shell.rotation.x=Math.PI/2;
 part(new THREE.CylinderGeometry(.197,.197,.214,36),'#b5c4cd',0,h+.35,.237,parent).rotation.x=Math.PI/2;
 const rotor=new THREE.Group();rotor.name='Wind turbine';rotor.position.set(0,h+.35,.428);parent.add(rotor);
 part(turbineHub,turbineEnamel,0,0,0,rotor).rotation.x=Math.PI/2;
 for(let i=0;i<3;i++)part(aeroBlade,turbineStripe,0,0,0,rotor).rotation.z=i*Math.PI*2/3;
 rotor.rotation.z=(rotors.length*2.399963+.37)%(Math.PI*2);rotor.userData.active=[0,2,4,7,9,11].includes(rotors.length);rotor.userData.faster=[0,4,7,11].includes(rotors.length);rotor.userData.rotationSpeed=(.065+((rotors.length*5+2)%17)/16*.055)*(rotor.userData.faster?9:1);rotors.push(rotor);
}
// Two columns by three rows per side, in the gaps behind the east-facing solar panels.
for(const side of[-1,1])for(const x of[-17,-9])for(let row=0;row<3;row++)turbine(x,roadCenter+side*(9+row*6),7.5);
// Equal service access on each side of the road.
for(const side of[-1,1])for(const x of[-17,-9])box(.65,.025,19,'#d2e2e9',x,-.075,roadCenter+side*12,wind);
// Grid connection. White structural steel with cyan insulators and suspended conductors.
const grid=groups.grid;
// Galvanized members, brushed silver braces and darker equipment frames.
const steelGrain=new Uint8Array(128*64*4);
for(let y=0;y<64;y++)for(let x=0;x<128;x++){
 const i=(y*128+x)*4,v=Math.round(183+32*Math.sin(y*2.7)+15*Math.sin(y*.9+x*.12));
 steelGrain.set([v,v,v,255],i);
}
const brushedRoughness=new THREE.DataTexture(steelGrain,128,64,THREE.RGBAFormat);
brushedRoughness.wrapS=brushedRoughness.wrapT=THREE.RepeatWrapping;
brushedRoughness.generateMipmaps=true;brushedRoughness.minFilter=THREE.LinearMipmapLinearFilter;
brushedRoughness.magFilter=THREE.LinearFilter;brushedRoughness.needsUpdate=true;
function electricalMetal(color,roughness){
 return new THREE.MeshStandardMaterial({color,roughness,roughnessMap:brushedRoughness,metalness:.83,envMapIntensity:.9});
}
function gridChrome(color,roughness){
 return new THREE.MeshStandardMaterial({name:'Polished grid steel',color,metalness:.96,roughness,envMapIntensity:1.14});
}
const gridSteel={column:gridChrome('#e2ecf6',.165),brace:gridChrome('#f2f7ff',.195),frame:gridChrome('#a1b7cb',.21),housing:gridChrome('#cedee9',.255)};
// Six helical strands share a seamless, mipmapped relief texture. Tube UVs
// measure distance along the span, so the twist pitch stays constant.
function strandedConductor(){
 const size=128,tones=new Uint8Array(size*size*4),normals=new Uint8Array(tones.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,angle=2*Math.PI*(x+6*y)/size;
  const groove=Math.pow(.5-.5*Math.cos(angle),3);
  const level=Math.round(236-77*groove);
  tones.set([level,level,level,255],i);
  const slope=.48*Math.sin(angle);
  normals.set([Math.round(128+49*slope),Math.round(128+109*slope),Math.round(128+127*Math.sqrt(1-slope*slope)),255],i);
 }
 function tile(bytes){
  const map=new THREE.DataTexture(bytes,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.generateMipmaps=true;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());map.needsUpdate=true;
  return map;
 }
 const metal=gridChrome('#a0b2c4',.28);
 metal.name='Helical steel conductor';metal.map=tile(tones);metal.normalMap=tile(normals);
 return metal;
}
const ropeSteel=strandedConductor();
function overheadCable(curve){
 const g=new THREE.TubeGeometry(curve,96,.031,12,false),uv=g.attributes.uv;
 const repeats=curve.getLength()/.087;
 for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*repeats);
 const wire=part(g,ropeSteel,0,0,0,grid);
 wire.name='Stranded power line';wire.castShadow=false;
 return wire;
}
// A separate finish lets the upright storage shells reflect bright vertical features and darker surroundings.
const storageSilver=electricalMetal('#e1e5e8',.38);
storageSilver.name='Stationary satin silver';
storageSilver.metalness=.86;
const finishPixels=new Uint8Array(256*128*4);
let grainSeed=37;
for(let y=0;y<128;y++){
 grainSeed=(Math.imul(grainSeed,1664525)+1013904223)>>>0;
 const stroke=grainSeed/4294967296;
 for(let x=0;x<256;x++){
  const i=(y*256+x)*4;
  const value=Math.round(235+13*(stroke-.5)+5*Math.cos(x*2*Math.PI/256+stroke*11));
  finishPixels.set([value,value,value,255],i);
 }
}
const finishMap=new THREE.DataTexture(finishPixels,256,128);
finishMap.wrapS=finishMap.wrapT=THREE.RepeatWrapping;finishMap.repeat.set(3,2);
finishMap.generateMipmaps=true;finishMap.minFilter=THREE.LinearMipmapLinearFilter;finishMap.magFilter=THREE.LinearFilter;
finishMap.colorSpace=THREE.SRGBColorSpace;finishMap.needsUpdate=true;storageSilver.map=finishMap;
const lidPixels=new Uint8Array(finishPixels.length);
for(let i=0;i<lidPixels.length;i+=4){const v=Math.round(242+(finishPixels[i]-235)*.24);lidPixels.set([v,v,v,255],i);}
const lidGrain=finishMap.clone();lidGrain.source=new THREE.Source({data:lidPixels,width:256,height:128});lidGrain.needsUpdate=true;
const steelTankLid=new THREE.MeshStandardMaterial({color:'#d3d9df',map:lidGrain,metalness:.59,roughness:.69,envMapIntensity:.65});
const crownSilver=storageSilver.clone();
crownSilver.name='Satin brushed tank roof';
crownSilver.color.set('#d5dde3');crownSilver.roughness=.52;crownSilver.metalness=.75;
// Flat-ended vessels retain their exact envelope. Both tangent rims share the lid circumference.
function softEndedTank(r,h,body,x,y,z,parent){
 const bevel=Math.min(.12,r*.10,h*.32),rim=r-bevel,half=h/2;
 const points=[];
 for(let i=0;i<=8;i++){const a=i*Math.PI/16;points.push(new THREE.Vector2(rim+bevel*Math.sin(a),-half+bevel*(1-Math.cos(a))));}
 for(let i=0;i<=8;i++){const a=i*Math.PI/16;points.push(new THREE.Vector2(rim+bevel*Math.cos(a),half-bevel+bevel*Math.sin(a)));}
 const geometry=new THREE.LatheGeometry(points,48),uv=geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setY(i,(geometry.attributes.position.getY(i)+half)/h);
 const assembly=new THREE.Group();assembly.position.set(x,y,z);parent.add(assembly);
 part(geometry,body,0,0,0,assembly);
 for(const sign of [-1,1]){const face=new THREE.CircleGeometry(rim,48);face.rotateX(-sign*Math.PI/2);part(face,steelTankLid,0,sign*half,0,assembly);}
 return assembly;
}
const coilSteel=electricalMetal('#b2bac3',.43);
coilSteel.name='Brushed rolled steel';
function pylon(x,z){box(3.1,.22,3.1,'#ffffff',x,.11,z,grid);const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];for(const [dx,dz] of corners)beam([x+dx, .2,z+dz],[x+dx*.32,6.7,z+dz*.32],.065,gridSteel.column,grid);for(let y=.5;y<5.5;y+=1.35){const a=1-y*.1,b=1-(y+1.35)*.1;for(let side=0;side<4;side++){const c=corners[side],d=corners[(side+1)%4];beam([x+c[0]*a,y,z+c[1]*a],[x+d[0]*b,y+1.35,z+d[1]*b],.038,gridSteel.brace,grid);beam([x+d[0]*a,y,z+d[1]*a],[x+c[0]*b,y+1.35,z+c[1]*b],.038,gridSteel.brace,grid);}}beam([x-2.3,6.2,z],[x+2.3,6.2,z],.07,gridSteel.frame,grid);for(let dx of[-1.8,0,1.8])cyl(.095,.5,cyan,x+dx,5.94,z,grid);// Complete the tapered head, upper crossarms, bracing and hanging insulators.
for(const [dx,dz] of corners)beam([x+dx*.32,6.7,z+dz*.32],[x,10.15,z],.055,gridSteel.column,grid);
for(const [height,width] of[[7.7,2.1],[9.2,1.45]]){
 beam([x-width,height,z],[x+width,height,z],.065,gridSteel.column,grid);
 beam([x-width,height,z],[x,height+.7,z],.045,gridSteel.brace,grid);beam([x+width,height,z],[x,height+.7,z],.045,gridSteel.brace,grid);
 for(const dx of[-width,width]){cyl(.08,.48,cyan,x+dx,height-.25,z,grid);for(let j=0;j<4;j++)cyl(.12,.035,'#def8ff',x+dx,height-.1-j*.1,z,grid);}
}
beam([x-.24,7.3,z-.24],[x+.17,8.4,z-.17],.035,gridSteel.frame,grid);beam([x+.24,7.3,z+.24],[x-.17,8.4,z+.17],.035,gridSteel.frame,grid);}
pylon(3.5,-7);pylon(3.5,13);
// Restore the three overhead conductors linking the two completed transmission towers.
for(const offset of[-1.45,0,1.45]){const points=[];for(let i=0;i<=40;i++){const t=i/40;points.push(new THREE.Vector3(3.5+offset,8.7-Math.sin(t*Math.PI)*1.1,-7+20*t));}const curve=new THREE.CatmullRomCurve3(points);const cable=part(new THREE.TubeGeometry(curve,40,.023,5,false),'#648394',0,0,0,grid);cable.castShadow=false;}
for(const z of[-7,13]){cyl(.08,.48,cyan,3.5,8.95,z,grid);beam([3.5,9.2,z],[3.5,9.8,z],.045,gridSteel.column,grid);}
// Transparent ground conduits use only straight axis-aligned segments.
const conduitGlass=new THREE.MeshPhysicalMaterial({color:'#ffffff',transparent:true,opacity:.1,roughness:.04,metalness:.05,clearcoat:1,depthWrite:false});
const conduitEdge=new THREE.LineBasicMaterial({color:'#62bfdc',transparent:true,opacity:.55});const flowRoutes=[];let rebuildingEnergy=false;
const glowCanvas=document.createElement('canvas');glowCanvas.width=64;glowCanvas.height=64;const glowCtx=glowCanvas.getContext('2d');const gradient=glowCtx.createRadialGradient(32,32,0,32,32,32);gradient.addColorStop(0,'rgba(255,207,0,.55)');gradient.addColorStop(.2,'rgba(255,198,0,.32)');gradient.addColorStop(1,'rgba(255,184,0,0)');glowCtx.fillStyle=gradient;glowCtx.fillRect(0,0,64,64);const glowTexture=new THREE.CanvasTexture(glowCanvas);const glowMaterial=new THREE.SpriteMaterial({map:glowTexture,transparent:true,blending:THREE.NormalBlending,depthWrite:false,toneMapped:false});const pulseMaterial=new THREE.MeshBasicMaterial({color:'#ffd000',transparent:true,opacity:1,toneMapped:false});const pulseGeometry=new THREE.SphereGeometry(.065,12,8);
const sparkGeometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.035,0,-.17),new THREE.Vector3(.055,0,-.06),new THREE.Vector3(-.045,0,.015),new THREE.Vector3(.04,0,.08),new THREE.Vector3(-.02,0,.17)]);const sparkMaterial=new THREE.LineBasicMaterial({color:'#ffe86c',transparent:true,opacity:.9,depthWrite:false,toneMapped:false});
const conduitSegments=new Map();let mergedConduitCount=0;
function conduit(points){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],axes=[0,1,2].filter(k=>Math.abs(a[k]-b[k])>.0001);if(!axes.length)continue;if(axes.length!==1)throw Error('Expected axis-aligned conduit');const axis=axes[0],fixed=[0,1,2].filter(k=>k!==axis),key=axis+':'+fixed.map(k=>a[k].toFixed(4)).join(':');if(!conduitSegments.has(key))conduitSegments.set(key,{axis,origin:[...a],ranges:[]});conduitSegments.get(key).ranges.push([Math.min(a[axis],b[axis]),Math.max(a[axis],b[axis])]);}}
function finalizeConduits(){for(const {axis,origin,ranges} of conduitSegments.values()){ranges.sort((a,b)=>a[0]-b[0]);const merged=[];for(const range of ranges){const last=merged.at(-1);if(last&&range[0]<=last[1]+.0001){last[1]=Math.max(last[1],range[1]);mergedConduitCount++;}else merged.push([...range]);}for(const [lo,hi] of merged){const a=[...origin],b=[...origin];a[axis]=lo;b[axis]=hi;const tube=beam(a,b,.09,conduitGlass,grid);tube.castShadow=false;}}}
function flowingRoute(points){if(!rebuildingEnergy)return;const pts=points.map(p=>new THREE.Vector3(...p));const lengths=[];let total=0;for(let i=1;i<pts.length;i++){const length=pts[i].distanceTo(pts[i-1]);lengths.push(length);total+=length;}const pulses=[];for(let i=0;i<Math.ceil(total/8)+1;i++){const pulse=new THREE.Group();const core=new THREE.Mesh(pulseGeometry,pulseMaterial);const halo=new THREE.Sprite(glowMaterial);halo.scale.set(.3,.3,.3);const ring=new THREE.Mesh(new THREE.RingGeometry(.1,.12,24),new THREE.MeshBasicMaterial({color:'#ffd523',transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));const spark=new THREE.Line(sparkGeometry,sparkMaterial);pulse.add(core,halo,ring,spark);pulse.userData.spark=spark;pulse.userData.ring=ring;grid.add(pulse);pulses.push(pulse);}flowRoutes.push({pts,lengths,total,pulses});}
let flowTravel=0,flowClock=0;const pulseAxis=new THREE.Vector3(0,0,1),pulseDirection=new THREE.Vector3();const currentPosition=new THREE.Vector3();
function updateCurrent(dt){
 // Use distance to the common tower to phase every route identically at shared junctions.
 // Shared pulses merge into one; a spatial buffer prevents overlap at junctions.
 flowClock+=dt;flowTravel=(flowTravel+dt*1.5)%8;const occupied=new Map();
 function accept(v){const bx=Math.floor(v.x/.3),by=Math.floor(v.y/.3),bz=Math.floor(v.z/.3);for(let x=bx-1;x<=bx+1;x++)for(let y=by-1;y<=by+1;y++)for(let z=bz-1;z<=bz+1;z++){const entries=occupied.get(x+','+y+','+z);if(entries&&entries.some(p=>p.distanceToSquared(v)<.09))return false;}const key=bx+','+by+','+bz;if(!occupied.has(key))occupied.set(key,[]);occupied.get(key).push(v.clone());return true;}
 for(const route of flowRoutes){for(let i=0;i<route.pulses.length;i++){const pulse=route.pulses[i];const fromEnd=i*8+(8-flowTravel);const distance=route.total-fromEnd;if(distance<0||distance>route.total){pulse.visible=false;continue;}let remaining=distance;let found=false;for(let j=0;j<route.lengths.length;j++){const length=route.lengths[j];if(remaining<=length&&length>0){currentPosition.lerpVectors(route.pts[j],route.pts[j+1],remaining/length);pulseDirection.subVectors(route.pts[j+1],route.pts[j]).normalize();pulse.quaternion.setFromUnitVectors(pulseAxis,pulseDirection);found=true;break;}remaining-=length;}let scale=1;
   if(found&&route.fieldBox){
    // Hide the enclosed span; taper the ring and spark into each cable gland.
    const b=route.fieldBox,clearance=Math.max(Math.abs(currentPosition.x-b.x)-.23,Math.abs(currentPosition.z-b.z)-.31);
    scale=.27*THREE.MathUtils.smoothstep(clearance,0,.20);
    pulse.scale.setScalar(scale);
   }
   pulse.visible=found&&scale>.001&&accept(currentPosition);if(pulse.visible){pulse.position.copy(currentPosition);pulse.userData.spark.rotation.z=Math.sin(flowClock*2+i)*.35;pulse.userData.spark.scale.setScalar(.85+.15*Math.sin(flowClock*3+i));const phase=(flowClock*1.35+i*.17)%1;pulse.userData.ring.scale.setScalar(1+phase*2.5);pulse.userData.ring.material.opacity=.55*(1-phase);}}}
}function connectionBox(x,z,field=false){box(.62,.08,.62,'#f8feff',x,.04,z,grid);box(.46,.5,.46,gridSteel.housing,x,.32,z,grid);box(.5,.06,.5,field?gridSteel.brace:glass,x,.6,z,grid);
 if(field)for(const side of [-1,1]){const socket=cyl(.105,.09,gridSteel.frame,x,.22,z+side*.265,grid);socket.rotation.x=Math.PI/2;}
 box(.025,.16,.21,cyan,x+.24,.4,z,grid);}
function powerStation(x,z,side){
 box(4.1,.2,3.1,'#fcffff',x,.12,z,grid);box(2.05,1.35,1.65,gridSteel.housing,x,.88,z,grid);box(2.2,.13,1.8,gridSteel.brace,x,1.61,z,grid);
 for(let i=0;i<10;i++)box(.08,1.05,1.95,gridSteel.frame,x-.94+i*.21,.9,z,grid);
 // Nine evenly spaced terminals in a compact 3 by 3 grid.
const terminals=[-.65,0,.65].flatMap(dx=>[-.53,0,.53].map(dz=>[dx,dz]));
for(const [dx,dz] of terminals){cyl(.09,.55,cyan,x+dx,1.95,z+dz,grid);for(let k=0;k<3;k++)cyl(.15,.05,'#d8f6ff',x+dx,1.78+k*.14,z+dz,grid);}
 for(const dx of[-1.85,1.85])for(const dz of[-1.35,1.35])cyl(.035,.72,gridSteel.column,x+dx,.55,z+dz,grid);
 for(const dz of[-1.35,1.35])beam([x-1.85,.85,z+dz],[x+1.85,.85,z+dz],.026,gridSteel.column,grid);
 }
for(const side of[-1,1]){
 const stationX=3.5,stationZ=side<0?-12:18,towerX=stationX,towerZ=side<0?-7:13; // Original stations stay anchored here.
 powerStation(stationX,stationZ,side);
 // Main collector bus joins the row circuits, station and tower with right-angle turns.
 const trunkZ=[0,1,2].map(row=>roadCenter+side*(11.5+row*6));
 conduit([[-.5,.12,trunkZ[0]],[-.5,.12,trunkZ[2]]]);
 conduit([[-.5,.12,stationZ],[stationX,.12,stationZ],[stationX,2.2,stationZ],[stationX+2.6,2.2,stationZ],[stationX+2.6,.12,stationZ],[stationX+2.6,.12,towerZ],[towerX,.12,towerZ],[towerX,8.7,towerZ]]);
 for(let row=0;row<3;row++){
  const rz=roadCenter+side*(9+row*6),tz=trunkZ[row];
  conduit([[-19.5,.12,tz],[-.5,.12,tz]]);
  for(const [kind,x] of[['solar',-21],['solar',-13],['solar',-5],['wind',-17],['wind',-9]]){
   const nx=x+(kind==='solar'?1.5:1.2),nz=rz+side*.65;connectionBox(nx,nz,true);
   const branch=[[x,.12,rz],[nx,.12,rz],[nx,.12,nz],[nx,.12,tz]];conduit(branch);
   flowingRoute([...branch,[-.5,.12,tz],[-.5,.12,stationZ],[stationX,.12,stationZ],[stationX,2.2,stationZ],[stationX+2.6,2.2,stationZ],[stationX+2.6,.12,stationZ],[stationX+2.6,.12,towerZ],[towerX,.12,towerZ],[towerX,8.7,towerZ]]);
  }
 }
}
// Compact office district in the clear parcel between the avenue and forecourt.
// The four roof lamps share a soft radial lens glow but blink independently.
const officeBeacons=[];
const officeHaloMap=(()=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(48,48,0,48,48,48);
 fade.addColorStop(0,'#fff8f7');fade.addColorStop(.15,'#ffadc5eb');
 fade.addColorStop(.29,'#ff719883');fade.addColorStop(.61,'#ff718a30');fade.addColorStop(1,'#ff718a00');
 ctx.fillStyle=fade;ctx.fillRect(0,0,96,96);
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return map;
})();
function officeBeacon(parent,x,y,z){
 cyl(.102,.07,'#526775',x,y+.035,z,parent);
 const bulb=new THREE.MeshStandardMaterial({color:'#82304d',emissive:'#ff719b',emissiveIntensity:0,roughness:.22,toneMapped:false});
 const lens=part(new THREE.SphereGeometry(.112,20,12),bulb,x,y+.145,z,parent);
 lens.name='Office rooftop beacon';lens.scale.y=1.07;
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:officeHaloMap,transparent:true,depthWrite:false,toneMapped:false}));
 halo.name='Office beacon glow';halo.userData.outlineExcluded=true;
 halo.position.copy(lens.position);halo.renderOrder=3;parent.add(halo);
 officeBeacons.push({bulb,halo,offset:officeBeacons.length*435});
}
function updateOfficeBeacons(now){
 for(const {bulb,halo,offset} of officeBeacons){
  const phase=(now+offset)%1740;
  const pulse=THREE.MathUtils.smoothstep(phase,0,95)*(1-THREE.MathUtils.smoothstep(phase,610,770))*(1-sceneSketchMix);
  bulb.emissiveIntensity=pulse*(3.3-dayNightState.night*.85);
  halo.visible=pulse>.01;
  halo.material.opacity=pulse*(.75+.22*dayNightState.night);
  halo.scale.setScalar(.86+.47*dayNightState.night);
 }
}
function cityOffice(x,z,width,depth,height,style){
 const group=new THREE.Group();
 group.name='City office · '+style; group.position.set(x,0,z); grid.add(group);
 const colors={
  'ribbed office':['#6557f5','#318f89'],
  'banded mid-rise':['#55e8cf','#5c6495'],
  'stepped tower':['#6557f5','#42546c'],
  'banded low-rise':['#ff718a','#5c647c']
 };const [ledge,windows]=colors[style],wall=architecturalWhite;
 const block=(w,h,d,c,px,py,pz)=>box(w,h,d,c,px,py,pz,group);
 block(width+.42,.14,depth+.42,ledge,0,.07,0);
 const lobbyHeight=.78;
 block(width-.2,lobbyHeight,depth-.2,architecturalWhite,0,.14+lobbyHeight/2,0);
 block(.76,.65,.04,'#34445b',0,.47,-depth/2+.08);
 function tier(w,d,base,h,vertical){
  block(w,h,d,wall,0,base+h/2,0);
  for(const side of [-1,1]){
   if(vertical){
    for(let i=1;i<=5;i++){
     block(w*.078,h-.38,.028,windows,w*(i/6-.5),base+h/2,side*(d/2+.016));
     block(.028,h-.38,d*.078,windows,side*(w/2+.016),base+h/2,d*(i/6-.5));
    }
   }else{
    const floors=Math.max(3,Math.round(h/.65));
    for(let i=0;i<floors;i++){
     const y=base+h*(i+.5)/floors;
     block(w-.42,.20,.028,windows,0,y,side*(d/2+.016));
     block(.028,.20,d-.42,windows,side*(w/2+.016),y,0);
    }
   }
  }
  block(w+.09,.12,d+.09,ledge,0,base+h+.061,0).userData.roofTiles='office';
 }
 const base=.92;
 if(style==='stepped tower'){
  tier(width,depth,base,height*.53,true);
  tier(width*.77,depth*.81,base+height*.53,height*.47,true);
  block(width*.53,.33,depth*.59,ledge,0,base+height+.165,0).userData.roofTiles='office';
  block(.64,.35,.64,'#638ba2',0,base+height+.505,0);
  cyl(.035,.85,'#688da0',0,base+height+1.105,0,group);
  officeBeacon(group,0,base+height+1.53,0);
 }else{
  tier(width,depth,base,height,style==='ribbed office');
  block(width*.39,.32,depth*.37,ledge,-width*.14,base+height+.16,depth*.12).userData.roofTiles='office';
  cyl(.034,.28,'#688da0',-width*.14,base+height+.46,depth*.12,group);
  officeBeacon(group,-width*.14,base+height+.60,depth*.12);
 }
}
// One office campus. Each island faces a street, with the avenue gate on the central axis.
const officeXs=[10.06,17.7,26.74],officeZs=[6.76,14.66,22.56],officeHalf=1.10;
const officeWall=new THREE.Group();officeWall.name='Shared four-office compound';grid.add(officeWall);
const officeIslands=[];
for(let row=0;row<2;row++)for(let col=0;col<2;col++){
 const x0=officeXs[col]+officeHalf,x1=officeXs[col+1]-officeHalf;
 const z0=officeZs[row]+officeHalf,z1=officeZs[row+1]-officeHalf;
 const x=(x0+x1)/2,z=(z0+z1)/2;
 officeIslands.push({x0,x1,z0,z1,x,z});
 const [w,d,h,style]=[[4.1,4,4.9,'banded mid-rise'],[4.25,3.7,2.4,'ribbed office'],[3.75,3.7,7.2,'stepped tower'],[3.85,3.45,3.25,'banded low-rise']][row*2+col];
 cityOffice(x,z,w,d,h,style);
 box(x1-x0,.121,z1-z0,'#f8fcff',x,-.0445,z,grid);
 pavedBox(x1-x0-.2,.022,z1-z0-.2,'#dbe6ef',x,.027,z,grid);
 const lobbyEdge=z-d/2-.21;
 box(1.13,.055,lobbyEdge-z0,'#b2c8db',x,.0655,(lobbyEdge+z0)/2,grid);
}
// Pale masonry with one continuous cap and a single opening to the main avenue.
function officeBoundary(x0,z0,x1,z1){
 const runX=x0!==x1,span=Math.hypot(x1-x0,z1-z0),mx=(x0+x1)/2,mz=(z0+z1)/2;
 const w=runX?span-.19:.15,d=runX?.15:span-.19;
 boundaryBox(w,.824,d,'#eff8fb',mx,.307,mz,officeWall);
 box(w+.022,.067,d+.022,'#7b71e6',mx,.7525,mz,officeWall);
 const count=Math.ceil(span/4.35);
 for(let j=x0===18.92?1:0;j<count;j++){
   const px=x0+(x1-x0)*j/count,pz=z0+(z1-z0)*j/count;
   boundaryPost(.214,1.011,.214,'#f6fcff',px,.4,pz,officeWall);
   box(.247,.052,.247,'#b7d4df',px,.9315,pz,officeWall);
 }
}
const perimeter=[[18.92,5.35],[28.16,5.35],[28.16,23.97],[8.64,23.97],[8.64,5.35],[16.48,5.35]];
for(let i=1;i<perimeter.length;i++)officeBoundary(...perimeter[i-1],...perimeter[i]);
for(const x of [16.48,18.92]){
 boundaryPost(.24,1.23,.24,'#f6fcff',x,.523,5.35,officeWall);
 box(.27,.066,.27,'#7b71e6',x,1.172,5.35,officeWall);
}
// Partition the union of road rectangles so each junction has a single asphalt surface.
const officeAsphalt=new THREE.MeshStandardMaterial({color:'#38445c',roughness:.9});
function officeAccess(rects){
 const cuts=[...new Set(rects.flatMap(r=>r.slice(0,2)))].sort((a,b)=>a-b);
 for(let i=1;i<cuts.length;i++){
  const left=cuts[i-1],right=cuts[i];
  const spans=rects.filter(r=>r[0]<right&&r[1]>left).map(r=>r.slice(2)).sort((a,b)=>a[0]-b[0]);
  const merged=[];
  for(const span of spans){
   const last=merged.at(-1);
   if(last&&span[0]<=last[1])last[1]=Math.max(last[1],span[1]);
   else merged.push(span);
  }
  for(const [lo,hi] of merged){
    const asphalt=box(right-left,.075,hi-lo,officeAsphalt,(left+right)/2,-.0675,(lo+hi)/2,grid);
    asphalt.name='Office access road';asphalt.castShadow=false;
   }
 }
}
// Perimeter circuit and two perpendicular streets, partitioned into a single surface.
const officeRoads=[[16.6,18.8,4.7,5.66]];
for(const x of officeXs)officeRoads.push([x-officeHalf,x+officeHalf,5.66,23.66]);
for(const z of officeZs)officeRoads.push([8.96,27.84,z-officeHalf,z+officeHalf]);
officeAccess(officeRoads);
const drivePaint=material('#f8faff');
function campusDashes(axes,cross,horizontal){
 for(const a of axes)for(let j=1;j<cross.length;j++){
   const start=cross[j-1]+1.58,end=cross[j]-1.58,n=Math.ceil((end-start)/1.72);
   for(let i=0;i<n;i++){
     const b=start+(end-start)*(i+.5)/n;
     box(horizontal?.67:.051,.009,horizontal?.051:.67,drivePaint,horizontal?b:a,-.019,horizontal?a:b,grid).castShadow=false;
   }
 }
}
campusDashes(officeXs,officeZs,false);campusDashes(officeZs,officeXs,true);
// East expansion: a third transmission tower turned east, followed by the hydrogen plant.
function eastFacingTower(x,z){const group=new THREE.Group();const first=grid.children.length;pylon(0,0);for(const child of grid.children.slice(first))group.add(child);group.position.set(x,0,z);group.rotation.y=Math.PI/2;grid.add(group);cyl(.08,.48,cyan,x,8.95,z,grid);beam([x,9.2,z],[x,9.8,z],.045,gridSteel.column,grid);return group;}
const eastTower=eastFacingTower(10.5,-12);const hydrogenTower=eastFacingTower(24,-12);
// Visible incoming wires terminate on the station's three insulator terminals.
for(const offset of[-1.45,0,1.45]){const points=[];for(let i=0;i<=32;i++){const t=i/32;points.push(new THREE.Vector3(THREE.MathUtils.lerp(3.5+offset,3.5+offset*.65/1.45,t),THREE.MathUtils.lerp(8.7,2.22,t)-Math.sin(Math.PI*t)*.25,THREE.MathUtils.lerp(-7,-12+.53,t)));}part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.023,5,false),'#648394',0,0,0,grid);if(offset===0)flowingRoute(points.map(p=>[p.x,p.y,p.z]));}
// South-side tower feeds the nearby South station through its North-facing terminal row.
for(const offset of[-1.45,0,1.45]){const points=[];for(let i=0;i<=32;i++){const t=i/32;points.push(new THREE.Vector3(THREE.MathUtils.lerp(3.5+offset,3.5+offset*.65/1.45,t),THREE.MathUtils.lerp(8.7,2.22,t)-Math.sin(Math.PI*t)*.25,THREE.MathUtils.lerp(13,18-.53,t)));}part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.023,5,false),'#648394',0,0,0,grid);if(offset===0)flowingRoute(points.map(p=>[p.x,p.y,p.z]));}
// North tower -> North power station -> East-facing tower. No tower-to-tower bypass.
for(const offset of[-1.45,0,1.45]){
 const points=[];for(let i=0;i<=48;i++){const t=i/48;points.push(new THREE.Vector3(THREE.MathUtils.lerp(3.5+.65,10.5,t),THREE.MathUtils.lerp(2.22,8.7,t)-Math.sin(Math.PI*t)*.65,THREE.MathUtils.lerp(-12+offset*.53/1.45,-12+offset,t)));}
 part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),48,.023,5,false),'#648394',0,0,0,grid);
 if(offset===0)flowingRoute(points.map(p=>[p.x,p.y,p.z]));
}
// Matching east-facing crossarms link the station-side tower to the hydrogen-side tower.
for(const offset of[-1.45,0,1.45]){const points=[];for(let i=0;i<=40;i++){const t=i/40;points.push(new THREE.Vector3(10.5+13.5*t,8.7-Math.sin(Math.PI*t)*.75,-12+offset));}part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),40,.023,5,false),'#648394',0,0,0,grid);if(offset===0)flowingRoute(points.map(p=>[p.x,p.y,p.z]));}
// Local station beside the hydrogen district, clear of both the tower and process equipment.
powerStation(29.5,-12,1);
// Incoming wires land on the West-facing row of the station's 3 by 3 terminal grid.
for(const offset of[-1.45,0,1.45]){const points=[];for(let i=0;i<=32;i++){const t=i/32;points.push(new THREE.Vector3(THREE.MathUtils.lerp(24,29.5-.65,t),THREE.MathUtils.lerp(8.7,2.22,t)-Math.sin(Math.PI*t)*.22,THREE.MathUtils.lerp(-12+offset,-12+offset*.53/1.45,t)));}part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.023,5,false),'#648394',0,0,0,grid);if(offset===0)flowingRoute(points.map(p=>[p.x,p.y,p.z]));}
const hydrogen=groups.hydrogen;hydrogen.position.set(1,0,-2.75); // Centre the 21m compound between roads at z=-29.5 and z=3.
box(25.35,.22,22.98,'#f8faff',43.175,.02,-11.49,hydrogen);pavedBox(24.75,.035,22.38,'#deedf3',43.175,.15,-11.49,hydrogen);
// Teal electrolyser hall with a white roof and blue glazing.
masonryBox(10.5,3.1,7,'#e6ecfc',38,1.75,-10,hydrogen);roofBox(10.9,.2,7.4,architecturalWhite,38,3.38,-10,hydrogen);
for(let x=33.6;x<43;x+=1.55){box(.94,1.65,.04,glass,x,1.85,-6.47,hydrogen);box(.06,1.9,.06,'#ffffff',x+.6,1.9,-6.4,hydrogen);}

// Open electrolyser skids: white frames, cyan process cells, and straight manifolds.
for(let i=0;i<4;i++){const x=33.8+i*2.5;box(1.9,.18,3.2,'#ffffff',x,.3,-17,hydrogen);for(const dx of[-.8,.8])for(const dz of[-1.4,1.4])box(.08,2.2,.08,'#faffff',x+dx,1.5,-17+dz,hydrogen);for(let j=0;j<5;j++)box(.16,1.6,1.45,glass,x-.55+j*.27,1.3,-17,hydrogen);roofBox(1.9,.12,3.2,'#ffffff',x,2.65,-17,hydrogen);}
// Storage vessels stand separately, keeping clear access around the hall.
for(const x of[47,50.5,54]){part(new THREE.CylinderGeometry(1.05,1.05,5.4,48),storageSilver,x,2.95,-15,hydrogen);tankCrown(hydrogen,x,5.65,-15,1.05,.378);cyl(1.075,.25,cyan,x,3.65,-15,hydrogen);box(2.5,.2,2.5,'#ffffff',x,.28,-15,hydrogen);beam([x,5.95,-15],[x,6.4,-15],.075,'#7cc8dd',hydrogen);}
// Low horizontal buffer vessels and a compact compressor building.
for(let i=0;i<3;i++){const vessel=softEndedTank(.64,4.2,storageSilver,48+i*2.5,1.1,-8,hydrogen);vessel.rotation.x=Math.PI/2;for(const z of[-9.3,-6.7])box(.65,.55,.3,'#ccdee7',48+i*2.5,.45,z,hydrogen);}
masonryBox(5,1.8,3,architecturalWhite,48,1.1,-3,hydrogen);roofBox(5.3,.15,3.3,'#24b4a5',48,2.08,-3,hydrogen);for(let i=0;i<3;i++)box(.9,.8,.04,glass,46.5+i*1.4,1.2,-1.47,hydrogen);
// Sample each elbow independently so a short bend on a long run stays round.
function smoothPipeGeometry(path,radius){
 const centres=[],directions=[],distances=[];
 let length=0;
 for(const segment of path.curves){
  const rings=segment.isLineCurve3?1:32;
  const segmentLength=segment.getLength();
  for(let i=centres.length?1:0;i<=rings;i++){
   const t=i/rings;
   centres.push(segment.getPointAt(t));
   directions.push(segment.getTangentAt(t).normalize());
   distances.push(length+t*segmentLength);
  }
  length+=segmentLength;
 }
 const last=centres.length-1;
 const sampled=new THREE.Curve();
 sampled.getPointAt=(t,target=new THREE.Vector3())=>target.copy(centres[Math.round(t*last)]);
 sampled.getTangentAt=(t,target=new THREE.Vector3())=>target.copy(directions[Math.round(t*last)]);
 const sides=40,geometry=new THREE.TubeGeometry(sampled,last,radius,sides,false);
 const uv=geometry.attributes.uv;
 for(let ring=0;ring<=last;ring++)for(let side=0;side<=sides;side++)uv.setX(ring*(sides+1)+side,distances[ring]/length);
 return geometry;
}
function bentProcessPipe(points,radius,finish,parent){
  const path=roundedPipeCentreline(points,Math.max(.34,radius*3));
  return part(smoothPipeGeometry(path,radius),finish,0,0,0,parent);
}
function processPipe(points){return bentProcessPipe(points,.075,'#69c9d7',hydrogen);}
processPipe([[34,.6,-18.8],[54,.6,-18.8],[54,.6,-15]]);processPipe([[44.5,.6,-18.8],[44.5,.6,-5],[52,.6,-5],[52,.6,-8]]);
// Optional close-up detail for the local tour preview.
if (detailedPlant) {
  const steel = new THREE.MeshStandardMaterial({color: '#8da5ae', metalness: .42, roughness: .4});
  for (const x of [47, 50.5, 54]) {
    // A narrow inspection ladder on the outer face of each storage vessel.
    for (const offset of [-.2, .2]) {
      beam([x + offset, .42, -13.84], [x + offset, 5.94, -13.84], .035, steel, hydrogen);
      for (const y of [1, 3, 5]) {
        beam([x + offset, y, -14.04], [x + offset, y, -13.84], .03, steel, hydrogen);
      }
    }
    for (let step = 0; step < 17; step++) {
      const y = .55 + step * .31;
      beam([x - .2, y, -13.84], [x + .2, y, -13.84], .027, steel, hydrogen);
    }
  }
  // Paired support legs and saddles beneath the exposed rear pipe header.
  for (const x of [35, 39, 43, 47, 51, 53.5]) {
    for (const z of [-19, -18.6]) box(.09, .32, .09, steel, x, .34, z, hydrogen);
    box(.19, .08, .54, steel, x, .50, -18.8, hydrogen);
  }
}
// Grid feed to the hydrogen district remains schematic, using the same yellow current.
// Enclose the hydrogen district; leave a four-unit entrance facing the main avenue.
function compoundWall(w,d,x,z){boundaryBox(w,.92,d,'#eff8fb',x,.68,z,hydrogen);box(w+.04,.08,d+.04,'#ff718a',x,1.18,z,hydrogen);}
compoundWall(.2,22.98,30.5,-11.49);compoundWall(.2,22.98,55.85,-11.49);compoundWall(25.35,.2,43.175,-22.98);
compoundWall(6,.2,33.5,0);compoundWall(15.35,.2,48.175,0);
for(const x of[36.5,40.5]){boundaryPost(.4,1.4,.4,'#f8faff',x,.9,0,hydrogen);box(.46,.12,.46,'#bbdce9',x,1.65,0,hydrogen);}
box(3.7,.025,2.1,'#c8dce6',38.5,.2,-.9,hydrogen);
// Three parked, insulated liquid-hydrogen tankers inside the compound forecourt.
const tankerMarking=industrialSign('LIQUID HYDROGEN\nLH₂ · CRYOGENIC',3.1,{maxHeight:.54,background:'#436776',ink:'#ffffff'});
const hydrogenTrucks=[];
const truckMarking=industrialSign('LIQUID HYDROGEN\nLH₂ · CRYOGENIC',3.1,{maxHeight:.54,background:'#436776',ink:'#ffffff'});
const tankerLamp=new THREE.MeshStandardMaterial({color:'#e9e9df',emissive:'#fff4d9',emissiveIntensity:0});
function tankLightRing(group,radius,y,z){
 const ring=part(new THREE.TorusGeometry(radius,.028,8,48),tankerLamp,0,y,z,group);
 ring.name='Illuminated tanker band';
}
function addHydrogenTank(truck,depth,back){
  for(const offset of [.16,depth-.16])tankLightRing(truck,.692,1.38,back+offset);
  const radius=.68;
  const shell=softEndedTank(radius,depth,storageSilver,0,1.38,back+depth/2,truck);shell.rotation.x=Math.PI/2;
  const inner=part(new THREE.CylinderGeometry(.42,.42,depth-.16,48),'#e6e8e6',0,1.18,back+depth/2,truck);
  inner.rotation.x=Math.PI/2;
  for(const side of[-1,1]){
    const label=part(truckMarking.geometry,truckMarking.material,side*(radius+.004),1.38,back+depth/2,truck);
    label.scale.setScalar(Math.min(1,depth*.61/truckMarking.geometry.parameters.width));label.rotation.y=side*Math.PI/2;
  }
}
function vehicleCabFairing(truck){
  const side=new THREE.Shape();
  side.moveTo(-.62,.61);side.lineTo(.66,.61);
  side.quadraticCurveTo(.64,1.34,.27,1.64);
  side.quadraticCurveTo(.19,1.72,-.57,1.72);
  side.lineTo(-.62,.61);
  const geometry=new THREE.ExtrudeGeometry(side,{depth:1.46,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:2});
  const cab=part(geometry,'#9abfd0',-.73,0,1.72,truck);
  cab.rotation.y=-Math.PI/2;
  cab.position.x=.73;
  cab.userData.carPaint=true;
}
function hydrogenTanker(x,z){const truck=new THREE.Group();truck.position.set(x,.1335,z);truck.scale.setScalar(.85);hydrogen.add(truck);box(1.35,.22,4.7,'#6b8795',0,.55,0,truck);box(1.45,1.15,1.15,'#f8faff',0,1.04,1.72,truck).userData.carPaint=true;box(1.1,.48,.02,glass,0,1.32,2.35,truck);box(1.45,.1,1.2,cyan,0,1.67,1.72,truck);for(const x of[-.76,.76])for(const z of[-1.7,-.35,1.65]){const wheel=cyl(.28,.18,'#455c69',x,.32,z,truck);wheel.rotation.z=Math.PI/2;const hub=cyl(.13,.19,'#b5d0dd',x,.32,z,truck);hub.rotation.z=Math.PI/2;}
addHydrogenTank(truck,3.05,-2.1);
vehicleCabFairing(truck);
for(const x of[-.43,.43])box(.24,.13,.025,'#fff0b0',x,.85,2.35,truck);hydrogenTrucks.push(truck);}
for(const x of[34.5,38.5,42.5])hydrogenTanker(x,-3.25);
// One wall entry box replaces the three overhead wires into the hydrogen hall.
box(.62,.72,.78,'#edf8fc',31.65,.75,-14.75,grid);box(.035,.25,.4,glass,31.325,.84,-14.75,grid);box(.08,.06,.16,cyan,31.29,.7,-14.75,grid);
const hydrogenEntry=[[30.6,.18,-12],[30.6,.18,-14.75],[31.65,.18,-14.75],[31.65,.75,-14.75],[32.45,.75,-14.75],[32.45,.18,-14.75],[33.76,.18,-14.75],[33.76,1.3,-14.75]];conduit(hydrogenEntry);flowingRoute(hydrogenEntry);
for(let x=29;x<57;x+=4){if(x<37.5||x>41.5)tree(x,.65,.85);tree(x,5.8,.85);}
// A compact hydrogen-to-power facility beside the hydrogen district, across the main avenue.
const power=groups.power;box(25.35,.2,18.65,'#f8faff',44.175,.04,15.675,power);pavedBox(24.75,.025,18.15,'#e0eef4',44.175,.16,15.625,power);
masonryBox(11,3.1,7,'#e6ecfc',40,1.8,13,power);roofBox(11.4,.18,7.4,architecturalWhite,40,3.45,13,power);
for(let x=35.3;x<45;x+=1.55){box(.95,1.8,.02,glass,x,1.9,9.44,power);box(.065,2,.08,'#ffffff',x+.62,1.9,9.42,power);}


masonryBox(4,1.9,4,'#f7fcff',49,1.2,12,power);roofBox(4.3,.15,4.3,architecturalWhite,49,2.22,12,power);
const powerFeed=[[29.5,2.22,-12],[31,2.22,-12],[31,.12,-12],[31,.12,7],[33,.12,7],[33,.12,13],[34.5,.12,13],[34.5,1.3,13]];conduit(powerFeed);flowingRoute(powerFeed);
// Compound wall around the power-generation site, with an entrance onto the avenue.
function powerWall(w,d,x,z){boundaryBox(w,.95,d,'#eff8fb',x,.68,z,power);box(w+.04,.09,d+.04,'#ff718a',x,1.2,z,power);}
powerWall(.2,18.55,31.5,15.725);powerWall(.2,18.55,56.85,15.725);powerWall(25.35,.2,44.175,25);
powerWall(6.5,.2,34.75,6.45);powerWall(14.85,.2,49.425,6.45);
for(const x of[38,42]){boundaryPost(.4,1.35,.4,'#f8faff',x,.9,6.45,power);box(.46,.1,.46,'#bbdce9',x,1.63,6.45,power);}
box(3.6,.025,2.2,'#cbdfe8',40,.19,7.15,power);
const gateRamp=new THREE.BufferGeometry();
gateRamp.setAttribute('position',new THREE.Float32BufferAttribute([38.2,-.029,4.69,41.8,-.029,4.69,38.2,.20,6.06,41.8,.20,6.06],3));
gateRamp.setIndex([0,2,1,1,2,3]);gateRamp.computeVertexNormals();
part(gateRamp,'#526673',0,0,0,power);
for(let x=34;x<=50;x+=4)tree(x,26,.8);
// Compact carbon-capture facility in the vacant plot South of the power plant.
const carbonCapture=groups.capture;box(25.35,.18,16,'#f7fcff',44.175,.025,35.5,carbonCapture);pavedBox(24.75,.035,15.4,'#dfedf3',44.175,.135,35.5,carbonCapture);
const captureHall=masonryBox(7,3.2,6,'#f8faff',42,1.77,35.5,carbonCapture);roofBox(7.4,.2,6.4,architecturalWhite,42,3.47,35.5,carbonCapture);
for(const x of[39.8,44.2])box(1.1,1.45,.025,glass,x,1.54,38.515,carbonCapture);const captureSign=industrialSign('CO₂ CAPTURE',6.2,{maxHeight:.54});mountedNameboard(captureSign,carbonCapture,42,2.89,38.5);
for(const [x,height] of[[44,7.2],[48,5.8]]){box(2.5,.2,2.5,'#f8faff',x,.25,29.5,carbonCapture);cyl(.92,height,storageSilver,x,height/2+.35,29.5,carbonCapture);const cap=part(new THREE.SphereGeometry(.92,20,12),steelTankLid,x,height+.35,29.5,carbonCapture);cap.scale.y=.3;for(const y of[1.5,3.6,5.2])if(y<height){cyl(.945,.16,'#80c5d7',x,y,29.5,carbonCapture);const deck=part(new THREE.TorusGeometry(1.1,.045,6,28),'#a4c5d3',x,y+.27,29.5,carbonCapture);deck.rotation.x=Math.PI/2;}for(const dx of[-1.1,1.1])beam([x+dx,.3,29.5],[x+dx,height-.3,29.5],.045,'#a1bdcb',carbonCapture);}
// Five columns and three vertical tiers, with half the previous gap between modules.
// The two capture arrays and all plant roofs use the same fan in city units.
const industrialFanScale=.5,fanCaseWidth=2*industrialFanScale;
// A continuous satin finish and a small rolled edge catch the sky on each enclosure.
const fanSteel=new THREE.MeshStandardMaterial({name:'Satin aluminium fan casings',color:'#b8c7d2',metalness:.74,roughness:.39,envMapIntensity:.91});
// Reflect the cylinder lighting directly across the curved shoulders.
const fanChrome=new THREE.MeshStandardMaterial({name:'Reflective chrome fan boxes',color:'#eff5fa',metalness:.975,roughness:.215,envMapIntensity:1.18});
// Tiny silver inclusions stay fixed on the casing while the highlights move with the eye.
const fanGlitter={value:1},cabinetGlitter={value:.21};
function applyChromeFlecks(shader,brightness,automotive=false){
 if(!automotive)bindCitySpace(shader);
 shader.uniforms.fanGlitter=brightness;
 const coords='varying vec3 fanPoint,fanEye;\n';
 // Automotive flakes must travel with each panel, even when the car steers.
 const fleckSpace=automotive?`
  fanPoint=position;
  fanEye=(-mvPosition.xyz)*mat3(modelViewMatrix);`:`
  vec4 fanWorld=modelMatrix*vec4(transformed,1.);
  fanPoint=(cityFromStage*fanWorld).xyz;
  fanEye=mat3(cityFromStage)*(cameraPosition-fanWorld.xyz);`;
 shader.vertexShader=coords+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>'+fleckSpace);
 shader.fragmentShader=coords+`
 uniform float fanGlitter;
 vec3 fanHash(vec2 p){
  vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.xxy+h.yzz)*h.zyx);
 }
 // As with the quartz in the sand, broaden subpixel glints before fading them out.
 float silverFlecks(vec2 panel,vec3 eye,float pixel,float density){
  float footprint=pixel*density;
  if(footprint>=.75)return 0.;
  vec2 cell=panel*density;
  vec3 seed=fanHash(floor(cell));
  vec2 offset=fract(cell)-.18-.64*seed.xy;
  float radius=.041+.039*seed.y;
  float width=max(radius,.52*footprint);
  float grain=exp(-dot(offset,offset)/(width*width))*min(1.,1.65*radius/width);
  float facing=dot(eye,seed*2.-1.);
  float glint=pow(max(0.,cos(7.*facing+seed.z*42.)),6.);
  return step(.66,seed.z)*grain*(.42+2.1*glint)*(1.-smoothstep(.32,.75,footprint));
 }
 `+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 du=dFdx(fanPoint),dv=dFdy(fanPoint),axis=abs(cross(du,dv));
  vec2 panel=axis.y>max(axis.x,axis.z)?fanPoint.xz:(axis.x>axis.z?fanPoint.zy:fanPoint.xy);
  panel=mat2(.8,.6,-.6,.8)*panel;
  vec3 eye=normalize(fanEye);
  float pixel=max(length(du),length(dv));
  ${automotive?`
  // Fine pigment under the clear coat, with sparse flakes that catch the light.
  float grain=(fanHash(floor(panel*226.)).x-.5)*(1.-smoothstep(.32,.98,226.*pixel));
  outgoingLight*=1.+.24*grain;
  float silver=.79*silverFlecks(panel,eye,pixel,24.)+.87*silverFlecks(panel,eye,pixel,81.);
  outgoingLight+=mix(diffuseColor.rgb,vec3(1.),.66)*silver*fanGlitter;`:`
  float silver=silverFlecks(panel,eye,pixel,18.)+.57*silverFlecks(panel,eye,pixel,63.);
  outgoingLight+=vec3(.94,.98,1.)*silver*fanGlitter;`}
  #include <opaque_fragment>`);
}
fanChrome.onBeforeCompile=shader=>applyChromeFlecks(shader,fanGlitter);
fanChrome.customProgramCacheKey=()=>'nova-silver-flecks';
function chromeHousing(w,h,d,x,y,z,parent,finish=fanChrome,r=Math.min(w*.04,h*.115)){
 const g=new THREE.BoxGeometry(2,2,2,5,5,5),{position,normal}=g.attributes;
 const corner=new THREE.Vector3(),n=new THREE.Vector3();
 const half=new THREE.Vector3(w/2-r,h/2-r,d/2-r);
 for(let i=0;i<position.count;i++){
  corner.fromBufferAttribute(position,i);
  n.copy(corner);
  for(const axis of ['x','y','z']){
   const q=corner[axis];
   n[axis]=Math.sign(q)*Math.max(0,Math.abs(q)-.200001);
   corner[axis]=Math.sign(q)*half[axis];
  }
  n.normalize();corner.addScaledVector(n,r);
  // A slight crown bends the reflected environment over the flat panels.
  n.set(n.x+.19*corner.x/w,n.y+.23*corner.y/h,n.z+.19*corner.z/d).normalize();
  // Project the brush at a consistent scale across differently sized castings.
  if(finish!==fanChrome)g.attributes.uv.setXY(i,(normal.getX(i)?corner.z:corner.x)*.55,(normal.getY(i)?corner.z:corner.y)*1.25);
  position.setXYZ(i,corner.x,corner.y,corner.z);normal.setXYZ(i,n.x,n.y,n.z);
 }
 return part(g,finish,x,y,z,parent);
}
// The four power cabinets share the fan metal's reflections and small silver flecks.
function cabinetChrome(name,color,roughness){
 const finish=fanChrome.clone();
 finish.name=name;finish.color.set(color);finish.roughness=roughness;
 finish.onBeforeCompile=shader=>applyChromeFlecks(shader,cabinetGlitter);
 finish.customProgramCacheKey=fanChrome.customProgramCacheKey;
 return finish;
}
const cabinetShell=cabinetChrome('Brushed chrome cabinet frame','#eaf1f8',.305);
const cabinetPanel=cabinetChrome('Blue steel cabinet panel','#a6c1d7',.37);
for(const x of [35,39,43,47]){
 box(2.6,.16,4,'#ffffff',x,.35,21,power);
 chromeHousing(2,2.25,3.4,x,1.55,21,power,cabinetShell).name='Power cabinet shell';
 chromeHousing(.07,1.7,2.8,x+1.032,1.65,21,power,cabinetPanel,.022).name='Power cabinet panel';
 for(let i=0;i<5;i++)box(.08,1.5,.095,cabinetPanel,x-.65+i*.32,1.6,22.73,power).name='Power cabinet cooling fin';
}

// Reflection-only satin aluminium keeps blade highlights smooth as the fans rotate.
const rotorAluminium=new THREE.MeshStandardMaterial({name:'Smooth aluminium fan blades and rings',color:'#d4dee5',metalness:.78,roughness:.35,envMapIntensity:.95});
const fanBladeShape=new THREE.Shape();
fanBladeShape.moveTo(-.08,.074);fanBladeShape.lineTo(-.08,.52);fanBladeShape.quadraticCurveTo(-.08,.566,-.034,.566);
fanBladeShape.lineTo(.034,.566);fanBladeShape.quadraticCurveTo(.08,.566,.08,.52);fanBladeShape.lineTo(.08,.074);fanBladeShape.closePath();
const fanBladeGeometry=new THREE.ExtrudeGeometry(fanBladeShape,{depth:.011,bevelThickness:.007,bevelSize:.008,bevelSegments:3,curveSegments:5});
fanBladeGeometry.translate(0,0,-.0055);fanBladeGeometry.rotateY(.135);
const fanHubGeometry=new THREE.SphereGeometry(.14,32,18);
const captureFans=[];
function exhaustUnit(parent,x,y,z,roof,label,phase,speed){
 const mount=new THREE.Group();mount.name=label+' fan assembly';mount.position.set(x,y,z);
 if(roof){mount.rotation.x=-Math.PI/2;mount.scale.setScalar(industrialFanScale);}
 parent.add(mount);
 cyl(.72,.035,'#364e64',0,0,.019,mount).rotation.x=Math.PI/2;
 part(new THREE.TorusGeometry(.72,.055,12,48),rotorAluminium,0,0,.053,mount);
 const rotor=new THREE.Group();rotor.position.z=.082;rotor.rotation.z=phase;rotor.userData.rotationSpeed=speed;
 rotor.name=label+(roof?' rooftop exhaust rotor':' filter rotor');mount.add(rotor);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  part(fanBladeGeometry,rotorAluminium,0,0,0,rotor).rotation.z=-a;
 }
 part(fanHubGeometry,rotorAluminium,0,0,.027,rotor).scale.z=.35;
 captureFans.push(rotor);
}
const captureFanBank=new THREE.Group();captureFanBank.position.set(16.3,1.195,20.85);captureFanBank.scale.setScalar(industrialFanScale);carbonCapture.add(captureFanBank);
for(let row=0;row<3;row++)for(let col=0;col<5;col++){
 const x=32+col*2.1,y=1.55+row*2.6,index=row*5+col;
 chromeHousing(2,2.5,2.3,x,y-.1,39.5,captureFanBank).name='Carbon Capture fan housing';
 exhaustUnit(captureFanBank,x,y,40.65,false,'Carbon Capture',index*.71,.45+((index*17)%31)*.025);
}
// Fan deck matches the compound wall cap height, supported by an open X-braced frame.
const captureStandStart=carbonCapture.children.length;const captureFanPlatform=box(5.4,.12,1.55,'#c8e1ed',34.4,1.235,35.5,carbonCapture);for(const x of[31.85,37])for(const z of[34.85,36.15])box(.1,1.025,.1,'#97b6c7',x,.6625,z,carbonCapture);for(const z of[34.85,36.15]){beam([31.85,.23,z],[37,.23,z],.04,'#aac8d7',carbonCapture);for(let i=0;i<5;i++){const x=31.85+i*1.03;beam([x,.23,z],[x+1.03,1.175,z],.035,'#9fbfce',carbonCapture);beam([x,1.175,z],[x+1.03,.23,z],.035,'#9fbfce',carbonCapture);}}for(const x of[31.85,37]){beam([x,.23,34.85],[x,1.175,36.15],.035,'#9fbfce',carbonCapture);beam([x,1.175,34.85],[x,.23,36.15],.035,'#9fbfce',carbonCapture);}beam([37,.32,35.5],[37,1.4,35.5],.08,'#76bdcf',carbonCapture);const captureFanStand=new THREE.Group();for(const child of carbonCapture.children.slice(captureStandStart))captureFanStand.add(child);captureFanStand.position.z=5.1;carbonCapture.add(captureFanStand);
// A matching raised fan bank faces East beside the station-side compound wall.
const eastCaptureFanAssembly=new THREE.Group();eastCaptureFanAssembly.position.set(50.4,0,31.8);eastCaptureFanAssembly.rotation.y=Math.PI/2;carbonCapture.add(eastCaptureFanAssembly);const eastCaptureFanBank=captureFanBank.clone(true);eastCaptureFanBank.position.sub(new THREE.Vector3(34.4,0,40.6));eastCaptureFanAssembly.add(eastCaptureFanBank);const eastCaptureFanStand=captureFanStand.clone(true);eastCaptureFanStand.position.sub(new THREE.Vector3(34.4,0,40.6));eastCaptureFanAssembly.add(eastCaptureFanStand);eastCaptureFanBank.traverse(node=>{if(node.userData.rotationSpeed!==undefined){node.userData.rotationSpeed*=.91;node.rotation.z+=.17;captureFans.push(node);}});
const industrialFansPaused=new URLSearchParams(location.search).get('fans')==='off';
function updateCaptureFans(dt){if(industrialFansPaused)return;for(const rotor of captureFans)rotor.rotation.z-=dt*rotor.userData.rotationSpeed;}
box(3,1.5,2.5,'#f3fbff',35.5,1.03,35.5,carbonCapture);for(let i=0;i<6;i++)box(.1,1.1,2.6,'#98bdcd',34.4+i*.4,1.05,35.5,carbonCapture);
for(const x of[47.1,49.6]){const tank=cyl(.8,3.5,storageSilver,x,1.15,40.3,carbonCapture);tank.rotation.x=Math.PI/2;for(const z of[38.55,42.05]){const cap=part(new THREE.SphereGeometry(.8,20,12),steelTankLid,x,1.15,z,carbonCapture);cap.scale.z=.25;}for(const z of[39.1,41.5]){box(1.5,.35,.3,'#abcad8',x,.36,z,carbonCapture);const band=cyl(.815,.1,'#80c7d7',x,1.15,z,carbonCapture);band.rotation.x=Math.PI/2;}}
const capturePipeRoutes=[];function capturePipe(points,color='#76bdcf',radius=.095){capturePipeRoutes.push(points);return bentProcessPipe(points,radius,color,carbonCapture);}
capturePipe([[47,.32,21],[53,.32,21],[53,-.65,21],[53,-.65,29.5],[53,.32,29.5],[48,.32,29.5]],'#9cbac7',.14);
capturePipe([[44,.32,29.5],[44,.32,31],[46.2,.32,31],[46.2,.32,40.3],[49.6,.32,40.3]]);
capturePipe([[37,.32,40.6],[38,.32,40.6],[38,.32,31],[43,.32,31],[43,.32,29.5],[44,.32,29.5]]);
capturePipe([[35.5,.32,35.5],[38,.32,35.5]]);
capturePipe([[46.2,.32,35.5],[45.5,.32,35.5]]);capturePipe([[48,.32,29.5],[50.4,.32,29.5],[50.4,.32,29.2]]);
function captureWall(w,d,x,z){boundaryBox(w,1.05,d,'#eef8fb',x,.69,z,carbonCapture);box(w+.04,.08,d+.04,'#c3deea',x,1.255,z,carbonCapture);}captureWall(.2,16,31.5,35.5);captureWall(25.35,.2,44.175,27.5);captureWall(8.7,.2,35.85,43.5);captureWall(13.05,.2,50.325,43.5);captureWall(.2,8.5,56.85,31.75);captureWall(.2,3.5,56.85,41.75);for(const z of[36,40])boundaryPost(.4,1.5,.4,'#f8faff',56.85,.92,z,carbonCapture);
// South-facing front door and driveway connect directly to the coastal road.
box(1.9,2.18,.07,'#e6f2f8',42,1.25,38.55,carbonCapture);box(1.55,2,.025,glass,42,1.25,38.605,carbonCapture);box(.035,.48,.035,'#6f9eb3',42.5,1.2,38.64,carbonCapture);for(const x of[40.2,43.8])boundaryPost(.4,1.5,.4,'#f8faff',x,.92,43.5,carbonCapture);const captureFrontDrive=new THREE.BufferGeometry();captureFrontDrive.setAttribute('position',new THREE.Float32BufferAttribute([40.2,.17,43.8,43.8,.17,43.8,40.2,-.03,45.8,43.8,-.03,45.8],3));captureFrontDrive.setIndex([0,2,1,1,2,3]);captureFrontDrive.computeVertexNormals();part(captureFrontDrive,new THREE.MeshStandardMaterial({color:'#38445c',roughness:.85,side:THREE.DoubleSide}),0,0,0,carbonCapture);
const captureEastRamp=new THREE.BufferGeometry();
captureEastRamp.setAttribute('position',new THREE.Float32BufferAttribute([
  57.15,.17,36.2, 57.15,.17,39.8, avenueWestEdge,-.03,36.2, avenueWestEdge,-.03,39.8
],3));
captureEastRamp.setIndex([0,1,2,2,1,3]);captureEastRamp.computeVertexNormals();
part(captureEastRamp,'#38445c',0,0,0,carbonCapture);box(1.1,.04,16,'#85cd93',30.7,-.02,35.5,carbonCapture);for(const z of[29,34,39,43])tree(30.7,z,.7);
await bootStep(57,'Connecting renewable energy and hydrogen');
// Western mountain valley: reservoir -> dam -> tailrace -> river.
const hydro=groups.hydro;hydro.position.x=-14;const rockMaterial=new THREE.MeshStandardMaterial({color:'#ab7754',roughness:1,metalness:0,flatShading:true,vertexColors:true});const snowMaterial=new THREE.MeshStandardMaterial({color:'#f3fbff',roughness:1});
// A single closed surface carries rock and snow materials, so no snow cone
// competes with an underlying rock cone at the mountain tip.
const mountainModels=[],classicPeaks=cityParams.get('peaks')==='classic';
function finishMountainStone(material,peak){
 material.onBeforeCompile=shader=>{
  bindCitySpace(shader);shader.uniforms.sketchBlend=sketchBlend;shader.uniforms.coralRock={value:new THREE.Color('#ff718a')};
  shader.uniforms.sunnyRock={value:new THREE.Color('#ffd95a')};
  shader.vertexShader=(peak?'attribute float elevation;':'')+'varying float ridgeHeight; varying vec3 ridgePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nridgeHeight='+(peak?'elevation':'0.')+';ridgePoint=(cityFromStage*modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader=`varying float ridgeHeight; varying vec3 ridgePoint; uniform float sketchBlend;uniform vec3 coralRock,sunnyRock;
  float stoneHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float stoneNoise(vec3 p){
   vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(mix(stoneHash(i),stoneHash(i+vec3(1,0,0)),f.x),mix(stoneHash(i+vec3(0,1,0)),stoneHash(i+vec3(1,1,0)),f.x),f.y),
              mix(mix(stoneHash(i+vec3(0,0,1)),stoneHash(i+vec3(1,0,1)),f.x),mix(stoneHash(i+vec3(0,1,1)),stoneHash(i+1.),f.x),f.y),f.z);
  }\n`+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 p=ridgePoint;float layers=stoneNoise(p*1.2),chips=stoneNoise(p*5.5);
   float fine=mix(stoneNoise(p*19.),.5,smoothstep(.012,.065,length(fwidth(p))));
   float vein=2.*stoneNoise(p*vec3(.74,2.7,.96)+vec3(layers*1.6,0.,chips*.52))-1.;
   vec3 baseRock=mix(diffuseColor.rgb,coralRock,.40);
   vec3 detail=mix(diffuseColor.rgb,coralRock,.24+.32*layers);
   detail=mix(detail,sunnyRock,.25*smoothstep(.52,.83,layers)*smoothstep(.2,.9,vein));
   detail*=.66+.53*chips+.24*fine-.22*smoothstep(.64,.96,vein);
   vec3 rock=mix(baseRock,detail,.10);
   float snow=smoothstep(${classicPeaks?'.805,.838':'.7465,.7894'},ridgeHeight+(layers-.5)*.054+(chips-.5)*.012);
   vec3 ice=mix(vec3(.82,.87,.92),vec3(.94,.96,.98),.42*chips+.58*fine);
   diffuseColor.rgb=mix(mix(rock,ice,snow),vec3(.89,.89,.86),sketchBlend);
  `);
 };
 material.customProgramCacheKey=()=>peak?'nova-summit-stone-snow':'nova-outcrop-stone';
}
finishMountainStone(rockMaterial,true);
function mountain(x,z,r,h,turn=0){
 if(classicPeaks)return classicMountain(x,z,r,h,turn);
 const H=h*1.035;
 const geo=new THREE.CylinderGeometry(0,r,H,28,12,false);
 geo.translate(0,H/2,0);
 const p=geo.attributes.position,tones=[],elevations=[];
 for(let i=0;i<p.count;i++){
  const X=p.getX(i),Z=p.getZ(i),a=Math.atan2(Z,X),t=THREE.MathUtils.clamp(p.getY(i)/H,0,1);
  const ridge=.956+.042*Math.sin(3*a+turn+t*.8)+.026*Math.cos(5*a-.4*t);
  const taper=(1-.16*t-.045*Math.sin(Math.PI*t))*ridge;
  p.setXYZ(i,X*taper+.038*r*t*t,t*H,Z*taper+.045*r*t*(1-t));
  const v=.9+.05*Math.sin(4*a+turn)+.04*Math.cos(7*a+t);
  tones.push(v,v*.985,v*.965);elevations.push(t);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
 geo.setAttribute('elevation',new THREE.Float32BufferAttribute(elevations,1));
 geo.computeVertexNormals();geo.clearGroups();geo.addGroup(0,geo.index.count,0);
 const peak=part(geo,[rockMaterial],x,-.05,z,hydro);peak.rotation.y=turn;peak.name='Seamless rock and snow mountain';
 peak.userData.mountain=true;mountainModels.push(peak);
 const base=part(new THREE.ConeGeometry(r*1.12,h*.25,28),new THREE.MeshStandardMaterial({color:'#a6c7a1',roughness:1,flatShading:true}),x,h*.125-.12,z,hydro);
 base.rotation.y=turn;base.name='Mountain foothill';
}
function classicMountain(x,z,r,h,turn=0){const positions=[],sides=7,seamY=h*.77,seamR=r*.23,point=(radius,y,i)=>[Math.sin((i%sides)*Math.PI*2/sides)*radius,y,Math.cos((i%sides)*Math.PI*2/sides)*radius],tri=(a,b,c)=>positions.push(...a,...b,...c);for(let i=0;i<sides;i++){const a=point(r,0,i),b=point(r,0,i+1),c=point(seamR,seamY,i),d=point(seamR,seamY,i+1);tri(a,b,c);tri(b,d,c);}const snowStart=positions.length/3;for(let i=0;i<sides;i++)tri(point(seamR,seamY,i),point(seamR,seamY,i+1),[0,h+.025,0]);const baseStart=positions.length/3;for(let i=0;i<sides;i++)tri([0,0,0],point(r,0,i+1),point(r,0,i));const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));const tones=[];for(let i=0;i<positions.length/3;i++){const f=i<snowStart?.76+.23*((Math.floor(i/6)*5)%7)/6:1;tones.push(f,f*(.95+.05*f),f*(.9+.1*f));}geometry.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));geometry.setAttribute('elevation',new THREE.Float32BufferAttribute(positions.filter((_,i)=>i%3===1).map(y=>y/h),1));geometry.addGroup(0,snowStart,0);geometry.addGroup(snowStart,baseStart-snowStart,1);geometry.addGroup(baseStart,positions.length/3-baseStart,0);geometry.computeVertexNormals();const peak=part(geometry,[rockMaterial,rockMaterial],x,-.05,z,hydro);peak.rotation.y=turn;peak.name='Seamless rock and snow mountain';peak.userData.mountain=true;mountainModels.push(peak);const foothill=part(new THREE.ConeGeometry(r*1.12,h*.25,8),new THREE.MeshStandardMaterial({color:'#a6c7a1',roughness:1,flatShading:true}),x,h*.125-.12,z,hydro);foothill.rotation.y=turn;foothill.name='Mountain foothill';}
mountain(-54,-10,10.5,18,.2);mountain(-61,6,7,12,.6);mountain(-50,22,8,13,.1);mountain(-45,-16,6.2,10,.4);
// A full mountain shoulder merges with the reservoir and dam beside the taller range.
const ridge=new THREE.Group();const ridgeStart=hydro.children.length;mountain(0,0,6.8,10.5,.5);for(const child of hydro.children.slice(ridgeStart))ridge.add(child);ridge.position.set(-46,0,-6.85);hydro.add(ridge);
// Smaller shoulder at the user's yellow-marked gap beside the road bend.
// Blend the low ground between the two inside foothills into the curved verge.
const passMeadow=part(new THREE.ConeGeometry(1,.16,28),new THREE.MeshStandardMaterial({color:'#a6c7a1',roughness:1,flatShading:true}),-66,-.056,1.9);
passMeadow.scale.set(6.5,1,4.4);passMeadow.castShadow=false;
const markedMountain=new THREE.Group();const markedMountainStart=hydro.children.length;mountain(0,0,2.1,5.8,.35);for(const child of hydro.children.slice(markedMountainStart))markedMountain.add(child);markedMountain.position.set(-46.5,0,-1.65);hydro.add(markedMountain);
const waterMaterial=new THREE.MeshPhysicalMaterial({color:'#007fac',roughness:.095,metalness:.22,transparent:true,opacity:.96,clearcoat:1,clearcoatRoughness:.085,depthWrite:false});
function watercourse(points,width){let distance=0,previous=null;const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const vertices=[],uvs=[],indices=[];const up=new THREE.Vector3(0,1,0);for(let i=0;i<=100;i++){const t=i/100,p=curve.getPoint(t),tangent=curve.getTangent(t),side=new THREE.Vector3().crossVectors(tangent,up).normalize().multiplyScalar((typeof width==='function'?width(t,p):width)/2);if(previous)distance+=p.distanceTo(previous);previous=p;for(const sign of[-1,1]){vertices.push(p.x+side.x*sign,p.y+.02,p.z+side.z*sign);uvs.push(sign*side.length(),distance);}if(i<100){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();const water=part(geometry,waterMaterial,0,0,0,hydro);water.material.side=THREE.DoubleSide;water.castShadow=false;water.renderOrder=-10;curve.waterSurface=water;return curve;}
// East-facing dam: mountain water is retained to the West and released toward the East.
const lakeGround=box(15,3.5,11,'#b9c9c5',-43,1.6,-9,hydro);const reservoirFinish=waterMaterial.clone();const reservoirSurface=box(12.6,.12,9.2,reservoirFinish,-42.3,3.45,-9,hydro);reservoirSurface.name='Reservoir surface';reservoirSurface.renderOrder=-10;for(const z of[-14.1,-3.9])box(15,1,.55,'#c9d8d6',-43,3.5,z,hydro);
box(1.15,4.9,12.4,'#e2eced',-35,2.3,-9,hydro);box(1.5,.25,12.8,'#faffff',-35,4.9,-9,hydro);for(const z of[-15,-12.3,-10.1,-7.9,-5.7,-3])box(1.8,4.6,.24,'#cadade',-34.5,2.15,z,hydro);
for(const z of[-11.2,-9,-6.8]){box(.06,3.7,1.1,'#92b4c2',-34.39,2.15,z,hydro);box(.9,.45,1.5,'#b7cdd7',-35,4.3,z,hydro);}
// Recessed outlet throats and three water curtains, staggered in depth across each opening.
const spillways=[];
for(const z of[-11.2,-9,-6.8]){
  box(.10,.83,1.42,'#487582',-34.31,3.44,z,hydro);
  for(const side of[-1,1])box(.94,.95,.14,'#c1d3d8',-33.94,3.46,z+side*.76,hydro);
  box(.99,.16,1.68,'#d9e6e9',-33.92,3.96,z,hydro);
  box(.99,.13,1.66,'#b3cbd2',-33.92,3.01,z,hydro);
  for(const lane of[-1,0,1]){
    const reach=lane===0?.34:lane<0?.08:0;
    const side=z+lane*.44;
    const sheet=watercourse([[-34.24,3.28,side],[-33.48,3.26,side],
      [-33.06+reach,3.04,side],[-32.64+reach,2.28,side],
      [-32.33+reach,1.22,side],[-32.08+reach,.34,side],
      [-31.72+reach,.12,z+lane*.47],[-31.37+reach,.055,z+lane*.48],
      [-30.92+reach,-.045,z+lane*.49]],t=>.44+.048*t);
    sheet.waterSurface.name='Layered spillway curtain';
    spillways.push(sheet);
  }
}
const spillway=spillways[4];
const river=watercourse([[-34.35,.06,-9],[-31.5,.06,-9],[-28.5,.06,-8.85],[-25.1,.06,-8.25],[-21.8,.06,-6.1],[-19.7,.06,-2.9],[-19,.06,1],[-20,.06,6],[-22,.06,11],[-20.5,.06,17],[-20,.06,23],[-18,.06,27],[-15,.06,33],[-10,.06,39],[-7,.06,47.5],[-5,.06,54],[-2,.06,60],[-2,.06,62],[-2,.06,64]],(t,p)=>2*riverHalfWidth(p));
// Round bubbles travel over the water sheets and continue along the lower river.
river.waterSurface.name='Downstream river';const waterBubbleCurve=river,waterBubbles=[],waterBubbleGeometry=new THREE.SphereGeometry(1,10,8),waterBubbleMaterial=new THREE.MeshPhysicalMaterial({color:'#e0faff',transparent:true,opacity:.62,roughness:.2,metalness:0,clearcoat:.4,depthWrite:false});
for(const track of[...spillways.map(curve=>({curve,count:3,speed:.20,falling:true})),{curve:river,count:38,speed:.028,falling:false}])for(let i=0;i<track.count;i++){const radius=(track.falling?.0275:.075)+(i%4)*(track.falling?.009:.022),mesh=part(waterBubbleGeometry,waterBubbleMaterial,0,0,0,hydro);mesh.name=track.falling?'Spillway water bubble':'River water bubble';mesh.scale.set(radius,radius*(track.falling?1:.65),radius);mesh.castShadow=false;waterBubbles.push({mesh,curve:track.curve,t:i/track.count,speed:track.speed,falling:track.falling,radius,lateral:track.falling?(i%3-1)*.20:((i*7)%11-5)*.22});}
function updateWaterBubbles(dt){for(const bubble of waterBubbles){bubble.t=(bubble.t+dt*bubble.speed)%1;const p=bubble.curve.getPointAt(bubble.t),tangent=bubble.curve.getTangentAt(bubble.t);if(bubble.falling){const normal=new THREE.Vector3(-tangent.y,tangent.x,0).normalize();bubble.mesh.position.copy(p).addScaledVector(normal,.026+bubble.radius*.3);bubble.mesh.position.z+=bubble.lateral;}else{const side=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();bubble.mesh.position.copy(p).addScaledVector(side,bubble.lateral);bubble.mesh.position.y+=.055+Math.sin(bubble.t*70)*.012;}}}
pavedBox(5.5,.22,4.5,'#f4fcff',-33,.11,-18,hydro);masonryBox(5,2.7,4,'#e6ecfc',-33,1.55,-18,hydro);roofBox(5.3,.2,4.3,architecturalWhite,-33,3,-18,hydro);const hydroWindowMaterial=new THREE.MeshStandardMaterial({color:'#87bfd1',roughness:.45,metalness:.05});for(let z=-19.2;z<-16.5;z+=1.1){const pane=part(new THREE.PlaneGeometry(.7,1.25),hydroWindowMaterial,-30.455,1.7,z,hydro);pane.rotation.y=Math.PI/2;pane.name='Separated powerhouse window pane';pane.userData.hydroPowerhouseWindow=true;pane.castShadow=false;pane.receiveShadow=false;}
const hydroPenstocks=[];
for(const dx of[-.5,.5]){const points=[[-35+dx,3.3,-13],[-33+dx,3.3,-13],[-33+dx,3.3,-16.5],[-33+dx,1.45,-16.5]].map(p=>new THREE.Vector3(...p)),path=roundedPipeCentreline(points.map(p=>p.toArray()),.65);const pipe=part(smoothPipeGeometry(path,.24),'#79b6ce',0,0,0,hydro);pipe.name='Continuous hydro penstock with rounded elbows';pipe.userData.continuousHydroPipe=true;hydroPenstocks.push({pipe,path,points});}
// No line or dash meshes are used on the dam or river.
const waterStreaks=[];function updateWater(){}
for(const [x,z] of[[-42,20],[-43,23],[-30,17],[-30,21],[-29,-20],[-58,17]])tree(x,z,.9);
// The dam powerhouse exports electricity through a dedicated, east-facing transmission tower.
const hydroTower=eastFacingTower(-44,-23);connectionBox(-44.2,-18);
const hydroFeed=[[-44.2,.32,-18],[-42,.32,-18],[-42,.12,-18],[-42,.12,-23],[-44,.12,-23],[-44,8.7,-23]];conduit(hydroFeed);flowingRoute(hydroFeed);
// Balanced solar collection: nine panels on each side feed one dedicated collector tower.
const middleCollector=eastFacingTower(-22.5,-23);const stationApproachTower=eastFacingTower(-4.5,-23);powerStation(3.5,-23,1);
for(const side of[-1]){const towerX=-22.5,towerZ=-23;
 const collectorMin=Math.min(roadCenter+side*9.65,roadCenter+side*21.65,towerZ),collectorMax=Math.max(roadCenter+side*9.65,roadCenter+side*21.65,towerZ);conduit([[-2,.12,collectorMin],[-2,.12,collectorMax]]);conduit([[-2,.12,towerZ],[towerX,.12,towerZ],[towerX,8.7,towerZ]]);
 for(let row=0;row<3;row++){const rz=roadCenter+side*(9+row*6),nz=rz+side*.65;conduit([[-19.5,.12,nz],[-2,.12,nz]]);for(const x of[-21,-13,-5]){const nx=x+1.5;flowingRoute([[nx,.32,nz],[nx,.12,nz],[-2,.12,nz],[-2,.12,towerZ],[towerX,.12,towerZ],[towerX,8.7,towerZ]]);}}
 // Three tower wires enter the matching North or South terminal row of the new station.
 for(const offset of[-1.45,0,1.45]){const points=[];for(let i=0;i<=40;i++){const t=i/40,stationZ=-23+offset*.53/1.45;points.push(new THREE.Vector3(THREE.MathUtils.lerp(-4.5,2.85,t),THREE.MathUtils.lerp(8.7,2.22,t)-Math.sin(Math.PI*t)*.5,THREE.MathUtils.lerp(towerZ+offset,stationZ,t)));}part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),40,.023,5,false),'#648394',0,0,0,grid);if(offset===0)flowingRoute(points.map(p=>[p.x,p.y,p.z]));}
}
// The two North-side stations are joined East-bank to West-bank.
for(const dz of[-.53,0,.53]){const points=[];for(let i=0;i<=24;i++){const t=i/24;points.push(new THREE.Vector3(3.5+dz*.65/.53,2.22,THREE.MathUtils.lerp(-23+.53,-12-.53,t)));}part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,.023,5,false),'#648394',0,0,0,grid);if(dz===0)flowingRoute(points.map(p=>[p.x,p.y,p.z]));}
// Dam-side tower and solar collector meet at the aligned midpoint station.
for(const offset of[-1.45,0,1.45]){const points=[];for(let i=0;i<=40;i++){const t=i/40;points.push(new THREE.Vector3(THREE.MathUtils.lerp(-44,-22.5,t),8.7-Math.sin(Math.PI*t)*.7,-23+offset));}part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),40,.023,5,false),'#648394',0,0,0,grid);if(offset===0)flowingRoute(points.map(p=>[p.x,p.y,p.z]));}


// A third aligned tower shortens the final span into the new North station.
for(const offset of[-1.45,0,1.45]){const points=[];for(let i=0;i<=40;i++){const t=i/40;points.push(new THREE.Vector3(THREE.MathUtils.lerp(-22.5,-4.5,t),8.7-Math.sin(Math.PI*t)*.65,-23+offset));}part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),40,.023,5,false),'#648394',0,0,0,grid);if(offset===0)flowingRoute(points.map(p=>[p.x,p.y,p.z]));}
// High bridge with a smooth crest, continuous approach grades, and visible piers.
function roadShift(x){if(x<=-65||x>=-46)return 0;return 2.1*Math.sin(Math.PI*(x+65)/19)**2;}
function roadShiftSlope(x){return x<=-65||x>=-46?0:2.1*Math.PI/19*Math.sin(2*Math.PI*(x+65)/19);}
// A modest curve follows the exposed mountain toe, returning smoothly to the bridge.
const approachVertices=[],approachIndices=[];for(let i=0;i<=70;i++){const x=-54+i*4/70,z=3+roadShift(x);const blend=(x+54)/4,normal=new THREE.Vector3(-roadShiftSlope(x),0,1).normalize().lerp(new THREE.Vector3(0,0,1),blend).normalize().multiplyScalar(1.7+.2*blend);approachVertices.push(x-normal.x,roadSurfaceHeight(x),z-normal.z,x+normal.x,roadSurfaceHeight(x),z+normal.z);if(i<70){const n=i*2;approachIndices.push(n,n+2,n+1,n+1,n+2,n+3);}}const approachGeometry=new THREE.BufferGeometry();approachGeometry.setAttribute('position',new THREE.Float32BufferAttribute(approachVertices,3));approachGeometry.setIndex(approachIndices);approachGeometry.computeVertexNormals();const passApproach=part(approachGeometry,new THREE.MeshStandardMaterial({color:'#38445c',roughness:.9,side:THREE.DoubleSide}),0,0,0);
for(let x=-53.5;x<-50;x+=2.1){const dash=box(.85,.02,.07,'#ffffff',x,roadSurfaceHeight(x)+.025,3+roadShift(x));dash.rotation.y=-Math.atan(roadShiftSlope(x));}
function bridgeHeight(x){if(x<=-50)return 0;if(x>=-20)return -.065;return 2.4*Math.sin(Math.PI*(x+50)/30)**2-.065*THREE.MathUtils.smoothstep(x,-22,-20);}
function bridgeSlope(x){const t=(x+50)/30;return x<=-50||x>=-20?0:2.4*Math.PI/30*Math.sin(2*Math.PI*t);}
const bridgeVertices=[],bridgeIndices=[];
for(let i=0;i<=100;i++){const x=-50+i*.3,h=bridgeHeight(x)+.035;bridgeVertices.push(x,h,1.1+roadShift(x),x,h,4.9+roadShift(x),x,h-.3,1.1+roadShift(x),x,h-.3,4.9+roadShift(x));if(i<100){const a=i*4,b=a+4;bridgeIndices.push(a,a+1,b,a+1,b+1,b,a+2,b+2,a+3,a+3,b+2,b+3);}}
const bridgeGeometry=new THREE.BufferGeometry();bridgeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(bridgeVertices,3));bridgeGeometry.setIndex(bridgeIndices);bridgeGeometry.computeVertexNormals();const bridgeDeck=part(bridgeGeometry,new THREE.MeshStandardMaterial({color:'#38445c',roughness:.75,side:THREE.DoubleSide}),0,0,0);
for(let x=-49;x<-20;x+=2.1){const dash=box(.8,.025,.075,'#ffffff',x,bridgeHeight(x)+.06,3+roadShift(x));dash.rotation.y=-Math.atan(roadShiftSlope(x));dash.rotation.z=Math.atan(bridgeSlope(x));}
// Both bridges use the same raised kerb, bevel and concrete fascia.
const bridgeSeatHeight=.065,shoulderWidth=.72;
const bridgeConcrete=new THREE.MeshStandardMaterial({color:'#d3dee4',roughness:.89});
const bridgeWalk=bridgeConcrete.clone();
const damSpan={name:'Dam bridge',start:-50,end:-20,halfWidth:1.9,depth:.30,surface:roadSurfaceHeight,center:x=>3+roadShift(x)};
const coastalSpan={name:'Coastal bridge',start:-34,end:-9,halfWidth:1.7,depth:.24,surface:southBridgeSurface,center:()=>47.5};
function bridgeShoulders({name,start,end,halfWidth,depth,surface,center}){
 const outer=halfWidth+shoulderWidth,span=end-start;
 const section=[[halfWidth,bridgeSeatHeight],[outer-.05,bridgeSeatHeight],[outer,.015],[outer,-depth],[halfWidth,-depth],[halfWidth,bridgeSeatHeight]];
 for(const sign of [-1,1]){
  const vertices=[],indices=[];
  function addPoint(x,[inset,rise]){vertices.push(x,surface(x)+rise,center(x)+sign*inset);}
  function face(a,b,c,orientation=sign){if(orientation>0)indices.push(a,b,c);else indices.push(a,c,b);}
  // The strips share all 101 deck samples. Keep the bevel normals separate.
  for(let j=0;j<section.length-1;j++){
   for(let i=0;i<=100;i++){
    const n=vertices.length/3,x=start+span*i/100;
    addPoint(x,section[j]);addPoint(x,section[j+1]);
    if(i){face(n-2,n-1,n);face(n,n-1,n+1);}
   }
  }
  for(const x of [start,end]){
   const n=vertices.length/3;
   for(let j=0;j<5;j++)addPoint(x,section[j]);
   for(let j=1;j<4;j++)face(n,n+j,n+j+1,x===end?sign:-sign);
  }
  const shoulder=new THREE.BufferGeometry();
  shoulder.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  shoulder.setIndex(indices);shoulder.computeVertexNormals();
  const slab=part(shoulder,bridgeWalk,0,0,0);
  slab.name=name+' concrete shoulder';slab.castShadow=false;slab.receiveShadow=true;
  const steps=4*Math.round(span/1.55),railZ=x=>center(x)+sign*(outer-.14);
  const railPoint=x=>[x,surface(x)+.82,railZ(x)];
  for(let i=0;i<=steps;i++){
   const x=start+.06+(span-.12)*i/steps;
   if(i<steps)beam(railPoint(x),railPoint(x+(span-.12)/steps),.045,'#edf8fc');
   if(i%4===0)box(.075,.78,.075,'#d6e9f2',x,surface(x)+.43,railZ(x));
  }
 }
}
function bridgeBearing({name,halfWidth,surface,depth,center},x,capBottom,width){
 const crosshead=new THREE.BoxGeometry(width,1,2*(halfWidth+shoulderWidth-.16),4,1,1);
 const points=crosshead.attributes.position;
 for(let i=0;i<points.count;i++){
  const top=surface(x+points.getX(i))-depth+.012;
  points.setY(i,points.getY(i)>0?top-capBottom:0);
 }
 crosshead.computeVertexNormals();
 part(crosshead,bridgeConcrete,x,capBottom,center(x)).name=name+' bearing beam';
}
function bridgeLampSeat(x,z,ground){
 // A horizontal base plate needs a level seat on the inclined concrete.
 part(new THREE.CylinderGeometry(.18,.19,.12,20),bridgeConcrete,x,ground+bridgeSeatHeight,z).castShadow=false;
 return ground+bridgeSeatHeight+.06;
}
bridgeShoulders(damSpan);
for(const x of[-43,-38,-29,-24]){
  const underside=Math.min(bridgeHeight(x-.5),bridgeHeight(x+.5))+.035-.3;
  const capBottom=underside-.18,base=-.45;
  for(const z of[1.65,4.35]){
    box(.65,capBottom-base,.65,'#c4d7df',x,(base+capBottom)/2,z+roadShift(x));
    box(1,.14,1,'#b6cdd7',x,Math.min(.04,capBottom-.07),z+roadShift(x));
  }
  bridgeBearing(damSpan,x,capBottom,1);
}
// Main-avenue traffic turns on the visible paved approach, never inside a mountain.
const carRoute=new THREE.CurvePath();carRoute.add(new THREE.LineCurve3(new THREE.Vector3(-54,0,2.1),new THREE.Vector3(61,0,2.1)));
const eastTurnPoints=[];for(let i=0;i<=24;i++){const angle=-Math.PI/2+i/24*Math.PI;eastTurnPoints.push(new THREE.Vector3(61+.9*Math.cos(angle),0,3+.9*Math.sin(angle)));}carRoute.add(new THREE.CatmullRomCurve3(eastTurnPoints));carRoute.add(new THREE.LineCurve3(new THREE.Vector3(61,0,3.9),new THREE.Vector3(-54,0,3.9)));
const visibleWestTurn=[];for(let i=0;i<=32;i++){const angle=Math.PI/2+i/32*Math.PI;visibleWestTurn.push(new THREE.Vector3(-54+.9*Math.cos(angle),0,3+.9*Math.sin(angle)));}carRoute.add(new THREE.CatmullRomCurve3(visibleWestTurn));
// Leave the terminal stretch to the bus and drop-off car. Turn before their exit.
const verticalCarRoute=new THREE.CurvePath();verticalCarRoute.add(new THREE.LineCurve3(new THREE.Vector3(60.2,0,-32.65),new THREE.Vector3(60.2,0,46)));
const southRoadTurn=[];for(let i=0;i<=24;i++){const a=Math.PI-i/24*Math.PI;southRoadTurn.push(new THREE.Vector3(61+.8*Math.cos(a),0,46+.8*Math.sin(a)));}verticalCarRoute.add(new THREE.CatmullRomCurve3(southRoadTurn));verticalCarRoute.add(new THREE.LineCurve3(new THREE.Vector3(61.8,0,46),new THREE.Vector3(61.8,0,-32.65)));
const northRoadTurn=[];for(let i=0;i<=24;i++){const a=-i/24*Math.PI;northRoadTurn.push(new THREE.Vector3(61+.8*Math.cos(a),0,-32.65+.8*Math.sin(a)));}verticalCarRoute.add(new THREE.CatmullRomCurve3(northRoadTurn));
cars.forEach((c,i)=>{c.route=i<3?carRoute:verticalCarRoute;c.distance=c.route.getLength()*(i<3?[.08,.35,.7][i]:i===3?.09:.61);});
await bootStep(63,'Shaping the mountain valley and river');
// North-road hydrogen refuelling station, separate from the production compounds.
const refuel=groups.refuel;function fuelPoint(x,y,z){return new THREE.Vector3(-23-z,y,x-11.5);}box(25,.2,19,'#f6fcff',46,.03,-39,refuel);pavedBox(24.5,.025,18.5,'#dceaf0',46,.145,-39,refuel);
// Driveway openings are added in world space after orienting the station East.
// Shared canopy with higher clearance above the dedicated truck lane.
roofBox(19,.3,9,'#f8faff',46,4.8,-38.5,refuel);box(19.1,.17,9.1,cyan,46,4.59,-38.5,refuel);for(const x of[37.4,54.6])for(const z of[-42,-35])box(.2,4.4,.2,'#e4f2f8',x,2.35,z,refuel);
function dispenser(x,z,tall=false){
  const unit=new THREE.Group();unit.name=tall?'Truck hydrogen dispenser':'Car hydrogen dispenser';
  unit.position.set(x,0,z);refuel.add(unit);
  const h=tall?2.18:1.89;
  box(1.45,.12,1.15,'#edf5f7',0,.25,0,unit);
  box(.71,.98,.55,'#bbced4',-.08,.8,0,unit);
  box(.78,h-1.04,.57,'#f5fafb',-.08,(h+1.04)/2,0,unit);
  box(.84,.10,.64,'#3e9fb0',-.08,h+.04,0,unit);
  box(.58,.42,.045,'#30495b',-.08,h-.27,.295,unit);
  const display=industrialSign('0.00 kg',.54,{maxHeight:.18,background:'#244955',ink:'#abebde'});
  part(display.geometry,display.material,-.08,h-.24,.322,unit);
  for(let j=0;j<3;j++)box(.075,.045,.025,'#a4c7cc',-.22+j*.14,h-.41,.325,unit);
  const id=industrialSign(tall?'H₂  TRUCK':'H₂  CAR',.64,{maxHeight:.18});
  part(id.geometry,id.material,-.08,h-.64,.296,unit);
  for(const [cx,finish] of [[-.24,'#da735e'],[.05,'#62b58f']]){
    const button=cyl(.046,.034,finish,cx,h-.80,.302,unit);button.rotation.x=Math.PI/2;
  }
  for(let i=0;i<4;i++)box(.39,.023,.02,'#75919d',-.08,.48+i*.067,.282,unit);
  box(.14,.34,.20,'#375667',.30,h-.47,.065,unit);
  const hose=new THREE.CatmullRomCurve3([[.25,h-.13,-.04],[.56,h-.26,-.04],[.64,.73,-.02],[.57,.48,.06],[.43,.49,.14],[.39,h-.61,.16]].map(v=>new THREE.Vector3(...v)));
  part(new THREE.TubeGeometry(hose,60,.037,10,false),'#405968',0,0,0,unit);
  beam([.39,h-.61,.16],[.36,h-.39,.16],.066,'#227c89',unit);
  beam([.36,h-.39,.16],[.27,h-.34,.06],.043,'#b3c3cc',unit);
}
dispenser(40,-39);dispenser(46,-39);dispenser(52.2,-39,true);
for(const x of[40,46,52.2]){box(.06,.015,5.7,'#f9fdff',x-1.5,.17,-38.5,refuel);box(.06,.015,5.7,'#f9fdff',x+1.5,.17,-38.5,refuel);}
// Customer cars occupy separate bays, clear of the truck dispenser and circulation aisle.
const parkedFuelCars=[];
// Match the original road-car dimensions; this model's forward axis is Z.
function parkedFuelCar(x,z,color){const g=new THREE.Group();g.position.set(x,.0975,z);refuel.add(g);parkedFuelCars.push(g);box(.77,.42,1.6,color,0,.38,0,g);box(.67,.38,.82,glass,0,.75,-.08,g);box(.7,.055,.84,color,0,.97,-.08,g);for(const dx of[-.39,.39])for(const dz of[-.5,.5]){const wheel=cyl(.19,.1,'#4c6576',dx,.25,dz,g);wheel.rotation.z=Math.PI/2;}for(const dx of[-.23,.23]){box(.14,.12,.045,'#faffdd',dx,.44,.81,g);box(.14,.1,.045,'#e59389',dx,.44,-.81,g);}}parkedFuelCar(41.1,-38.2,'#f9fdff');parkedFuelCar(47.1,-38.2,'#8bd3df');parkedFuelCar(42,-37,'#a4cbbb');parkedFuelCar(45,-37,'#9eb8d0');parkedFuelCar(48,-37,'#d7e9f0');
const fuellingTruck=new THREE.Group();fuellingTruck.position.set(53.35,.132,-37.6);fuellingTruck.scale.setScalar(.85);refuel.add(fuellingTruck);box(1.45,.22,4.5,'#718e9d',0,.5,0,fuellingTruck);box(1.5,1.25,1.1,'#f8faff',0,1.05,1.5,fuellingTruck).userData.carPaint=true;box(1.1,.48,.02,glass,0,1.3,2.1,fuellingTruck);addHydrogenTank(fuellingTruck,2.65,-1.98);
for(const dx of[-.76,.76])for(const dz of[-1.45,-.4,1.45]){const wheel=cyl(.27,.16,'#496372',dx,.3,dz,fuellingTruck);wheel.rotation.z=Math.PI/2;}
masonryBox(6,2.3,3.4,architecturalWhite,38.5,1.35,-46,refuel);roofBox(6.25,.16,3.65,'#cce9f4',38.5,2.6,-46,refuel);for(const x of[36.7,38.4,40.1])box(1.1,1.25,.025,glass,x,1.5,-44.265,refuel);
for(const x of[49,52,55]){const storage=softEndedTank(.65,3.4,storageSilver,x,1.05,-45.8,refuel);storage.rotation.x=Math.PI/2;box(1.6,.15,4,'#ffffff',x,.24,-45.8,refuel);}
// Native canvas sign identifies the station without adding an image download.
const fuelSign=industrialSign('H\u2082 REFUELING STATION',6.65,{maxHeight:.40});mountedNameboard(fuelSign,refuel,46,4.72,-34);
for(const x of[2.8,29.2])for(const z of[24.5,44.3])tree(x,z,.8);
// Rotate the complete forecourt around its center so the pumps, vehicles and canopy face East.
for(const child of refuel.children){child.position.x-=46;child.position.z+=39;}refuel.position.set(16,0,34.5);refuel.rotation.y=0;
// Separate entrance and exit connect the East-facing forecourt directly to the North road.
// The graded driveway meshes below meet the coastal asphalt directly.
// Large H2 emblems identify each visible dispenser from the road.
// Five customer cars and the tanker remain visible on continuous station-and-road circuits.
const refuellingVisits=[];const refuellingService={fuelSeconds:8};const fuelWorldPoint=new THREE.Vector3();refuel.updateWorldMatrix(true,true);
function refuelSurfaceHeight(z){return THREE.MathUtils.lerp(.1575,-.03,THREE.MathUtils.smoothstep(z,44,45.8));}
// Approach wedges make the road-to-forecourt height changes continuous.
const refuelGateHalf=1.7,refuelGateCenters=[9,23];
const refuelGateCuts=refuelGateCenters.map(x=>[x-refuelGateHalf,x+refuelGateHalf]);
const captureGateCut=[40.2,43.8];
for(const x of refuelGateCenters){const verts=[],indices=[];for(let i=0;i<=16;i++){const z=44+i*1.8/16;verts.push(x-refuelGateHalf,refuelSurfaceHeight(z),z,x+refuelGateHalf,refuelSurfaceHeight(z),z);if(i<16){const n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geometry.setIndex(indices);geometry.computeVertexNormals();part(geometry,new THREE.MeshStandardMaterial({color:'#38445c',roughness:.9,side:THREE.DoubleSide}),0,0,0);}
// Each dispenser has an independent pull-through lane. A shared approach aisle
// lets waiting customers reach any available pump without passing a stopped car.
const stationBayRoutes=new Map();
function stationVehicleRoute(bayZ,isTruck){const bayX=-23-bayZ,key=bayX+':'+isTruck;if(stationBayRoutes.has(key))return stationBayRoutes.get(key);const route=new THREE.CurvePath(),V=(x,z)=>new THREE.Vector3(x,0,z),K=.5522847498307936;let current=V(bayX,37);
function line(x,z){const next=V(x,z);if(current.distanceTo(next)>.00001)route.add(new THREE.LineCurve3(current,next));current=next;}
function bend(cx,cz,ex,ez,inX,inZ,outX,outZ,r){const next=V(ex,ez);route.add(new THREE.CubicBezierCurve3(current,current.clone().add(V(inX,inZ).multiplyScalar(K*r)),next.clone().sub(V(outX,outZ).multiplyScalar(K*r)),next));current=next;}
function shift(x,z,c1x,c1z,c2x,c2z){const next=V(x,z);route.add(new THREE.CubicBezierCurve3(current,V(c1x,c1z),V(c2x,c2z),next));current=next;}
// Pull forward from the pump, then converge smoothly on the exit driveway.
if(bayX<21){const r=2.5;line(bayX,38.3);bend(0,0,bayX+r,40.8,0,1,1,0,r);line(23-r,40.8);bend(0,0,23,43.3,1,0,0,1,r);}else shift(23,43.3,bayX,39.5,23,41);
line(23,45.8);bend(0,0,20.7,48.1,0,1,-1,0,2.3);line(11.3,48.1);bend(0,0,9,45.8,-1,0,0,-1,2.3);
// All customers share a long, gradual entry before choosing a free dispenser.
line(9,43.3);shift(4.8,37.5,9,40.5,4.8,40.3);const radius=isTruck?3.4:2.6;line(4.8,30.5+radius);bend(0,0,4.8+radius,30.5,0,-1,1,0,radius);line(bayX-radius,30.5);bend(0,0,bayX,30.5+radius,1,0,0,1,radius);line(bayX,37);
route.arcLengthDivisions=2400;route.updateArcLengths();route.userData={stationFlow:true,turnRadius:radius,pullThrough:true};stationBayRoutes.set(key,route);return route;}
function refuelingCornerSpeed(route,distance,isTruck){const length=route.getLength(),ahead=route.getTangentAt(((distance+1)%length)/length),later=route.getTangentAt(((distance+3)%length)/length),curvature=ahead.angleTo(later)/2;return Math.sqrt((isTruck?.6:.85)/Math.max(.015,curvature));}

const customers=[...parkedFuelCars,fuellingTruck];
// Keep vehicle materials compatible with the existing world clipping boundary.
const northVehicleBoundary=new THREE.Plane(new THREE.Vector3(0,0,1),-northDistrictEdge),stationVehicleMaterials=new Map();for(const vehicle of customers)vehicle.traverse(object=>{if(!object.isMesh)return;const base=object.material;if(!stationVehicleMaterials.has(base.uuid)){const material=base.clone();material.clippingPlanes=[northVehicleBoundary];material.clipShadows=true;stationVehicleMaterials.set(base.uuid,material);}object.material=stationVehicleMaterials.get(base.uuid);});for(let i=0;i<customers.length;i++){const isTruck=i===parkedFuelCars.length,bay=isTruck?2:i===4?1:i%2,bayZ=isTruck?-46.35:bay===0?-34.1:-40.1,route=stationVehicleRoute(bayZ,isTruck),fraction=[0,.15,.3,.45,.55,.8][i];refuellingVisits.push({car:customers[i],route,length:route.getLength(),distance:route.getLength()*fraction,bay,bayZ,isTruck,fuelLeft:i===0?8:0,reservedBay:i===0||i===4||isTruck?bay:null,waitingForPump:false,speed:isTruck?1.35:1.8,index:i});}
// Seed the relocated station circuit with safe spacing for its five cars and tanker.
for(let i=0;i<refuellingVisits.length;i++){const visit=refuellingVisits[i];for(let attempt=0;attempt<100;attempt++){const p=visit.route.getPointAt(visit.distance/visit.length);if(refuellingVisits.slice(0,i).every(other=>p.distanceTo(other.route.getPointAt(other.distance/other.length))>(visit.isTruck||other.isTruck?6.5:3.8)))break;visit.distance=(visit.distance+3.7)%visit.length;}}
// Keep the existing vertical traffic on the outer road; the station fleet uses this road loop.
for(const car of cars)if(car.route===verticalCarRoute){car.route=carRoute;car.distance=carRoute.getLength()*.4;}
let refuellingClock=0;
// Reservations cover the approach, fuel stop and departure clearance, so no
// two customers can be sent to the same dispenser in the same frame.
function closestStationDistance(route,p){let distance=0,best=Infinity;const length=route.getLength();for(let i=0;i<=1600;i++){const score=route.getPointAt(i/1600).distanceToSquared(p);if(score<best){best=score;distance=length*i/1600;}}return distance;}
function dispatchRefuellingBays(){const occupied=new Map();for(const v of refuellingVisits){const p=v.route.getPointAt(v.distance/v.length);if(v.reservedBay!==null&&v.fuelLeft<=0&&v.distance>(v.isTruck?4.6:2.8)&&v.distance<v.length*.5&&p.z>39.1)v.reservedBay=null;if(v.fuelLeft>0)v.reservedBay=v.bay;if(v.reservedBay!==null)occupied.set(v.reservedBay,v);}const queue=[...refuellingVisits].sort((a,b)=>{const q=new THREE.Vector3(7,0,41.2);return a.route.getPointAt(a.distance/a.length).distanceToSquared(q)-b.route.getPointAt(b.distance/b.length).distanceToSquared(q);});for(const v of queue){if(v.fuelLeft>0||v.reservedBay!==null)continue;const p=v.route.getPointAt(v.distance/v.length),incoming=v.distance>v.length*.55&&(p.x<10&&p.z>40.5&&p.z<44.5||v.distance>v.length*.88);if(!incoming&&!v.waitingForPump)continue;const sharedApproach=p.z>37.5&&p.x<10;const compatible=v.isTruck?[2]:sharedApproach?[v.bay,...[0,1,2].filter(b=>b!==v.bay)]:[v.bay],bay=compatible.find(b=>!occupied.has(b));if(bay===undefined){v.waitingForPump=true;continue;}v.waitingForPump=false;v.reservedBay=bay;occupied.set(bay,v);if(v.bay!==bay){v.bay=bay;v.bayZ=bay===2?-46.35:bay===0?-34.1:-40.1;v.route=smoothCachedRoute(stationVehicleRoute(v.bayZ,v.isTruck));v.length=v.route.getLength();v.distance=closestStationDistance(v.route,p);}v.car.userData.assignedPump=bay+1;}}

function updateRefuelling(dt){trafficSnapshot=null;refuellingClock+=dt;dispatchRefuellingBays();const snapshots=refuellingVisits.map(v=>({visit:v,p:v.route.getPointAt(v.distance/v.length),t:v.route.getTangentAt(v.distance/v.length)}));for(const state of snapshots){const v=state.visit;let phase;if(v.fuelLeft>0){v.fuelLeft=Math.max(0,v.fuelLeft-dt);v.motionSpeed=0;phase='refuelling';}else{let step=Math.min(v.speed,refuelingCornerSpeed(v.route,v.distance,v.isTruck),Math.sqrt(1.4*Math.max(0,v.length-v.distance)))*dt;for(const other of snapshots){if(other.visit===v)continue;const delta=other.p.clone().sub(state.p),forward=delta.dot(state.t),lateral=Math.abs(delta.x*state.t.z-delta.z*state.t.x),gap=v.isTruck||other.visit.isTruck?6:3.5;if(forward>0&&forward<gap&&lateral<1.1&&state.t.dot(other.t)>-.3)step=0;if(v.bay!==2&&v.distance<v.length*.3&&state.p.z>38.3&&state.p.x<22&&other.p.x>22&&other.p.z>38.8&&other.p.z<45.5&&other.visit.distance<other.visit.length*.4)step=Math.min(step,Math.max(0,20.1-state.p.x));}const busy=refuellingVisits.some(other=>other!==v&&other.reservedBay===v.bay);if(v.waitingForPump)step=0;if(busy&&v.distance+step>v.length-4)step=Math.max(0,v.length-4-v.distance);v.motionSpeed=THREE.MathUtils.damp(v.motionSpeed??v.speed,dt>0?step/dt:0,2,dt);step=Math.min(step,v.motionSpeed*dt);if(v.length-v.distance<.015&&!busy)step=v.length-v.distance;step=safeRoadStep(v,step);if(dt>0)v.motionSpeed=step/dt;v.distance+=step;if(v.distance>=v.length){v.distance%=v.length;v.fuelLeft=refuellingService.fuelSeconds;v.reservedBay=v.bay;v.distance=0;v.car.userData.completedFuelVisits=(v.car.userData.completedFuelVisits??0)+1;phase='refuelling';}else phase=v.distance<v.length*.16?'leaving':v.distance>v.length*.78?'arriving':'road loop';}
const p=v.route.getPointAt(v.distance/v.length),t=drivingDirection(v.route,v.distance,v.isTruck?1:.65);p.y=refuelSurfaceHeight(p.z)-(v.isTruck?.0255:.06);fuelWorldPoint.copy(p);refuel.worldToLocal(fuelWorldPoint);v.car.position.copy(fuelWorldPoint);smoothVehicleYaw(v.car,Math.atan2(t.x,t.z)-refuel.rotation.y,dt);v.car.visible=true;v.car.userData.roadWorldZ=p.z;v.car.userData.phase=phase;v.car.userData.groundHeight=p.y+(v.isTruck?.0255:.06);if(v.waitingForPump)v.car.userData.phase='waiting for pump';}}
// Refuelling boundary encloses the forecourt while keeping both East driveways open.
// One-storey operations office on the inland plot west of the refuelling wall.
const energyOffice=new THREE.Group();energyOffice.name='Energy operations office';energyOffice.position.set(-8.20,0,36.65);scene.add(energyOffice);
pavedBox(8.8,.16,6.25,'#dceaf0',0,-.018,0,energyOffice);
const operationsPathLength=45.8-energyOffice.position.z-3.125;
pavedBox(1.6,.13,operationsPathLength,'#dceaf0',1.85,-.035,3.125+operationsPathLength/2,energyOffice);
masonryBox(8,2.45,4.85,architecturalWhite,0,1.28,-.18,energyOffice);
box(8.44,.16,5.26,'#6557f5',0,2.585,-.18,energyOffice);
roofBox(8.18,.10,5.04,'#e5e8ef',0,2.715,-.18,energyOffice);
const officeWindow=new THREE.MeshStandardMaterial({color:'#55e8cf',metalness:.28,roughness:.22,emissive:'#246059',emissiveIntensity:.30});
// Fit the glass inside an open frame. A backing plate just behind the glazing
// breaks up when distant views quantize the two depths to the same value.
function operationsPane(x,y,z,yaw,w,h,rim=.07,trim='#546279'){
 const frame=new THREE.Group();frame.name='Energy Operations framed glazing';
 frame.position.set(x,y,z);frame.rotation.y=yaw;energyOffice.add(frame);
 const clearW=w-2*rim,clearH=h-2*rim;
 for(const side of [-1,1]){
  box(w,rim,.12,trim,0,side*(h-rim)/2,.055,frame);
  box(rim,clearH,.12,trim,side*(w-rim)/2,0,.055,frame);
 }
 box(clearW,clearH,.082,officeWindow,0,0,.051,frame);
}
for(const x of [-2.84,-1.46,-.08]){
 operationsPane(x,1.36,2.245,0,1.23,1.2);
 operationsPane(x,1.36,-2.605,Math.PI,1.23,1.2);
}
for(const side of [-1,1])for(const z of [-1.29,.25,1.44])operationsPane(4*side,1.36,z,side*Math.PI/2,.95,1.2);
operationsPane(1.87,1.01,2.245,0,1.65,1.86,.12,'#47526b');
box(.05,.42,.075,'#f8faff',2.33,.98,2.37,energyOffice);roofBox(2.83,.12,1.12,'#6557f5',1.86,2.13,2.70,energyOffice);
for(const x of [.60,3.12])box(.085,1.98,.085,'#bbc5cf',x,1.07,3.10,energyOffice);
const officeSign=industrialSign('ENERGY OPERATIONS',4.24,{maxHeight:.34});
mountedNameboard(officeSign,energyOffice,-1.50,2.245,2.245);
box(2.8,.25,1.02,'#aab8c6',-.95,2.89,-1.07,energyOffice);
for(let i=0;i<8;i++)box(.18,.04,.85,'#7b899a',-2.08+i*.32,3.03,-1.07,energyOffice);
const refuellingBoundary=new THREE.Group();scene.add(refuellingBoundary);
function refuellingWall(w,d,x,z){boundaryBox(w,.9,d,'#eff8fb',x,.65,z,refuellingBoundary);box(w+.04,.08,d+.04,'#ff718a',x,1.14,z,refuellingBoundary);}
refuellingWall(.18,25,36.5,-39);refuellingWall(19,.18,46,-51.5);refuellingWall(19,.18,46,-26.5);
refuellingWall(.18,3.4,55.5,-49.8);refuellingWall(.18,9.8,55.5,-39);refuellingWall(.18,3.4,55.5,-28.2);
for(const z of[-48.1,-43.9,-34.1,-29.9]){boundaryPost(.35,1.3,.35,'#f8faff',55.5,.85,z,refuellingBoundary);box(.4,.1,.4,'#acd5e5',55.5,1.55,z,refuellingBoundary);}
for(const child of refuellingBoundary.children){child.position.copy(fuelPoint(child.position.x,child.position.y,child.position.z));child.rotation.y-=Math.PI/2;}refuel.attach(refuellingBoundary);
const stationWallLines={west:62.85,east:97.65};
// East perimeter wall behind the continuous tree verge; the rail district can extend beyond it.
const eastBoundary=new THREE.Group();eastBoundary.position.x=2.55;scene.add(eastBoundary);for(const [lo,hi]of[[northDistrictEdge,-5.7],[-5.7,-4.75],[-.25,.7],[.7,28.5],[33.5,45.4]]){const x=stationWallLines.west;boundaryBox(.24,1.65,hi-lo,'#eef7fa',x,.72,(lo+hi)/2,eastBoundary);box(.3,.12,hi-lo,'#c4dfe9',x,1.605,(lo+hi)/2,eastBoundary);}for(const z of[-5.7,.7]){boundaryBox(.6,1.65,.24,'#eef7fa',stationWallLines.west,.72,z,eastBoundary);box(.65,.12,.3,'#c4dfe9',stationWallLines.west,1.605,z,eastBoundary);}
for(let z=northDistrictEdge+.25;z<=45.4;z+=5){if(z>-5.9&&z<.9||z>27&&z<35)continue;boundaryPost(.42,1.9,.42,'#f7fcff',stationWallLines.west,.84,z,eastBoundary);box(.48,.1,.48,'#bbd9e7',stationWallLines.west,1.84,z,eastBoundary);}
await bootStep(68,'Building transport and refueling');
// Grand South-facing terminal: the hall closes the South end and tracks begin behind it.
const rail=groups.rail;rail.position.x=2.55;box(34.8,.2,43,'#f5fbfe',80.25,.03,23.5,rail);pavedBox(34.2,.025,42.4,'#dfedf3',80.25,.145,23.5,rail);
for(const z of[28.5,33.5]){box(.55,2.05,.55,'#f8faff',stationWallLines.west,.94,z,rail);box(.62,.12,.62,'#bddde9',stationWallLines.west,2.03,z,rail);}
const stationArchitecture=new THREE.Group();stationArchitecture.position.z=-7;rail.add(stationArchitecture);
// Broad terminal wings and a tall glass central concourse face the coastal avenue.
const stationSideWalls=[];for(const x of[67.1,89.9]){for(const [lo,hi]of[[33.11,36.85],[39.15,42.89]]){const wall=masonryBox(.2,4.8,hi-lo,'#f8faff',x,3.18,(lo+hi)/2,stationArchitecture);stationSideWalls.push(wall);}stationSideWalls.push(masonryBox(.2,1.78,2.3,'#f8faff',x,4.69,38,stationArchitecture));}for(const x of[69.6,87.4])masonryBox(5.2,4.8,.22,'#f8faff',x,3.18,43,stationArchitecture);roofBox(23.5,.28,10.7,'#d3ebf6',78.5,5.72,38,stationArchitecture);
// Solid full-height concourse facades meet both wings and the roof without gaps.
const stationOpaqueGlass=new THREE.MeshPhysicalMaterial({color:'#7fb7cf',roughness:.32,metalness:.08,transparent:false,opacity:1,depthWrite:true,emissive:'#76cfff',emissiveIntensity:0});
const stationPassengerDoors=[];
function stationConcourseFacade(z,front){const low=72.2,high=84.8,base=.78,top=5.58,doorTop=3.58,doorWidth=1.8,centres=[73.4,78.5,83.6],face=z+(front?.125:-.125);let left=low;for(const x of centres){const edge=x-doorWidth/2;if(edge>left)masonryBox(edge-left,top-base,.22,'#f8faff',(left+edge)/2,(base+top)/2,z,stationArchitecture);masonryBox(doorWidth,top-doorTop,.22,'#f8faff',x,(doorTop+top)/2,z,stationArchitecture);for(const side of[-1,1]){box(.075,doorTop-base,.1,'#c1dbe7',x+side*(doorWidth/2+.015),(base+doorTop)/2,face,stationArchitecture);box(doorWidth/2-.075,doorTop-base-.14,.045,stationOpaqueGlass,x+side*doorWidth/4,(base+doorTop)/2,face,stationArchitecture);box(.025,.48,.065,'#e9f5fb',x+side*.11,1.9,face+(front?.045:-.045),stationArchitecture);}box(.06,doorTop-base,.1,'#bdd6e4',x,(base+doorTop)/2,face,stationArchitecture);box(doorWidth+.15,.08,.12,'#c1dbe7',x,doorTop,face,stationArchitecture);stationPassengerDoors.push({x,z,front});left=x+doorWidth/2;}if(left<high)masonryBox(high-left,top-base,.22,'#f8faff',(left+high)/2,(base+top)/2,z,stationArchitecture);box(12.6,.14,.24,'#d5e8f0',78.5,5.51,z,stationArchitecture);}
stationConcourseFacade(43,true);
// A single rear wall with three genuine open archways, aligned with the platform centres.
const stationPlatformEntrances=[72.2,78.5,84.8],stationRearShape=new THREE.Shape();stationRearShape.moveTo(67,.78);
for(const x of stationPlatformEntrances){stationRearShape.lineTo(x-1.05,.78);stationRearShape.lineTo(x-1.05,2.65);stationRearShape.absarc(x,2.65,1.05,Math.PI,0,true);stationRearShape.lineTo(x+1.05,.78);stationPassengerDoors.push({x,z:33,front:false,open:true});const outline=[];outline.push(new THREE.Vector3(x-1.12,.79,32.855),new THREE.Vector3(x-1.12,2.65,32.855));for(let i=1;i<=32;i++){const a=Math.PI-Math.PI*i/32;outline.push(new THREE.Vector3(x+Math.cos(a)*1.12,2.65+Math.sin(a)*1.12,32.855));}outline.push(new THREE.Vector3(x+1.12,.79,32.855));const curve=new THREE.CurvePath();for(let i=1;i<outline.length;i++)curve.add(new THREE.LineCurve3(outline[i-1],outline[i]));part(new THREE.TubeGeometry(curve,64,.055,6,false),'#bdd9e8',0,0,0,stationArchitecture);}
stationRearShape.lineTo(90,.78);stationRearShape.lineTo(90,5.58);stationRearShape.lineTo(67,5.58);stationRearShape.closePath();
const stationRearWall=part(new THREE.ExtrudeGeometry(stationRearShape,{depth:.22,bevelEnabled:false,curveSegments:24}),'#f8faff',0,0,32.89,stationArchitecture);stationRearWall.name='Three open platform arches';
for(const x of[68.2,69.6,71,86,87.4,88.8])box(.82,2.7,.025,stationOpaqueGlass,x,2.6,43.145,stationArchitecture);for(const x of[68,69.35,70.5,86.5,87.85,89.2]){const pane=box(.82,2.7,.025,stationOpaqueGlass,x,2.6,32.86,stationArchitecture);pane.name='Rear window clear of platform arch';}
// Raised central crown, clock and entrance portico give the terminus a civic scale.
roofBox(14.2,.24,7.7,'#faffff',78.5,6.05,39.5,stationArchitecture);
// Four-sided rooftop clock tower, driven by each visitor's local device clock.
const stationClockTower=new THREE.Group();stationClockTower.position.set(78.5,0,41.35);stationArchitecture.add(stationClockTower);box(4,.22,4,'#c9e2ed',0,6.28,0,stationClockTower);
const clockHousing=masonryBox(3.4,5.45,3.4,'#f5fcff',0,9.1,0,stationClockTower);
// Split out the sign-facing wall so its lighting stays even around the front dial.
const housingGeometry=clockHousing.geometry.clone(),frontIndices=[],otherIndices=[];
for(const index of housingGeometry.index.array){
 const front=housingGeometry.attributes.normal.getZ(index)>.99;
 (front?frontIndices:otherIndices).push(index);
}
const frontGeometry=housingGeometry.clone();
frontGeometry.clearGroups();frontGeometry.setIndex(frontIndices);
housingGeometry.clearGroups();housingGeometry.setIndex(otherIndices);
clockHousing.geometry=housingGeometry;
const clockFront=part(frontGeometry,clockHousing.material,0,9.1,0,stationClockTower);
clockFront.userData.masonryFacade=true;clockFront.receiveShadow=false;
for(const x of[-1.55,1.55])for(const z of[-1.55,1.55])box(.18,5.5,.18,'#c9e3ee',x,9.1,z,stationClockTower);box(3.9,.16,3.9,'#d4eaf3',0,8.55,0,stationClockTower);
// Stack the cornice courses edge to edge beneath the four planar roof faces.
for(const [width,height,y,finish] of [[3.9,.16,11.905,'#b5adef'],[3.7,.14,12.055,'#e6fff8'],[3.9,.16,12.205,'#aaa1ec']]){
 const course=box(width,height,width,finish,0,y,0,stationClockTower);
 course.receiveShadow=false;
}
// Interlocking pantiles on the station spire. Each hip clips a regular
// grid in its own slope coordinates, so no tile stretches towards the tip.
function buildClockRoof(){
 const half=2.8/Math.SQRT2,rise=1.25,peak=13.535,rows=9,segments=rows*12;
 const positions=[],uv=[],indices=[];
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');
 // The exposed toe of each course casts a narrow shadow over the next tile.
 const lap=ctx.createLinearGradient(0,0,0,128);
 for(const [stop,value] of [[0,160],[.024,183],[.085,229],[.24,243],[.87,248],[.955,255],[.973,240],[1,166]]){
  lap.addColorStop(stop,'rgb('+[value,value,value]+')');
 }
 ctx.fillStyle=lap;ctx.fillRect(0,0,128,128);
 const glaze=new THREE.CanvasTexture(canvas);
 glaze.wrapS=glaze.wrapT=THREE.RepeatWrapping;glaze.colorSpace=THREE.SRGBColorSpace;
 glaze.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const tile=new THREE.MeshStandardMaterial({color:'#6557f5',roughness:.54,metalness:.04,map:glaze,bumpMap:glaze,bumpScale:.006});
 tile.name='Violet glazed drainage tiles';
 for(const [c,s] of [[1,0],[0,1],[-1,0],[0,-1]]){
  const base=positions.length/3;
  for(let i=-segments;i<=segments;i++){
   const u=i*rows/segments,x=half*i/segments;
   const roll=.025*(.5+.5*Math.cos(2*Math.PI*u))**2;
   for(const v of [Math.abs(u),rows]){
    const z=half*v/rows;
    positions.push(c*x+s*z,peak-rise*v/rows+roll,c*z-s*x);
    uv.push(u,-v);
   }
   if(i<segments){
    const a=base+(i+segments)*2;
    if(i> -segments)indices.push(a,a+1,a+2);
    if(i<segments-1)indices.push(a+1,a+3,a+2);
   }
  }
  // Close the small scalloped openings between the channels and fascia.
  const toe=positions.length/3;
  for(let i=-segments;i<=segments;i++){
   const eave=(base+2*(i+segments)+1)*3;
   const x=positions[eave],z=positions[eave+2],u=i*rows/segments;
   positions.push(x,positions[eave+1],z,x,peak-rise-.02,z);
   uv.push(u,.02,u,-.04);
   const n=toe+2*(i+segments);
   if(i<segments)indices.push(n,n+1,n+2,n+1,n+3,n+2);
  }
  // Cover the mitres with round hip tiles and finish the overhanging eaves.
  const hip=beam([0,peak+.012,0],[(c+s)*half,peak-rise+.012,(c-s)*half],.046,'#7365f8',stationClockTower);
  hip.receiveShadow=false;
  const fascia=box(2*half,.06,.057,'#5648d8',half*s,peak-rise-.023,half*c,stationClockTower);
  if(s)fascia.rotation.y=Math.PI/2;
  fascia.receiveShadow=false;
 }
 const roof=new THREE.BufferGeometry();
 roof.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 roof.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 roof.setIndex(indices);roof.computeVertexNormals();
 const mesh=part(roof,tile,0,0,0,stationClockTower);
 mesh.name='Clock tower rain tiles';mesh.receiveShadow=false;
 return mesh;
}
const clockRoof=buildClockRoof();
beam([0,13.4,0],[0,14.8,0],.045,'#c4e3f0',stationClockTower);part(new THREE.SphereGeometry(.11,12,8),'#b1dce9',0,14.83,0,stationClockTower);
const clockDialCanvas=document.createElement('canvas');clockDialCanvas.width=512;clockDialCanvas.height=512;const clockCtx=clockDialCanvas.getContext('2d');clockCtx.fillStyle='#f8faff';clockCtx.fillRect(0,0,512,512);clockCtx.fillStyle='#18243a';clockCtx.font='bold 44px Manrope';clockCtx.textAlign='center';clockCtx.textBaseline='middle';for(let hour=1;hour<=12;hour++){const a=hour*Math.PI/6;clockCtx.fillText(String(hour),256+Math.sin(a)*177,256-Math.cos(a)*177);}const dialTexture=new THREE.CanvasTexture(clockDialCanvas);dialTexture.colorSpace=THREE.SRGBColorSpace;const clockDialMaterial=new THREE.MeshBasicMaterial({map:dialTexture,toneMapped:false,color:'#ffffff'}),clockTickMaterial=new THREE.MeshStandardMaterial({color:'#18243a',roughness:.65,emissive:'#000000',emissiveIntensity:0}),clockHandMaterials={hour:new THREE.MeshStandardMaterial({color:'#18243a',emissive:'#000000',emissiveIntensity:0}),minute:new THREE.MeshStandardMaterial({color:'#18243a',emissive:'#000000',emissiveIntensity:0}),second:new THREE.MeshStandardMaterial({color:'#18243a',emissive:'#000000',emissiveIntensity:0})},stationClockFaces=[];
for(const angle of[0,Math.PI/2,Math.PI,-Math.PI/2]){const face=new THREE.Group();face.position.set(Math.sin(angle)*1.74,10.35,Math.cos(angle)*1.74);face.rotation.y=angle;stationClockTower.add(face);part(new THREE.CircleGeometry(1.17,48),clockDialMaterial,0,0,.015,face);part(new THREE.TorusGeometry(1.2,.065,8,48),'#6557f5',0,0,.035,face);for(let i=0;i<60;i++){const a=i*Math.PI/30,tick=box(i%5===0?.035:.015,i%5===0?.1:.045,.015,clockTickMaterial,Math.sin(a)*1.08,Math.cos(a)*1.08,.035,face);tick.rotation.z=-a;}for(const [length,width,color,name,z] of[[.57,.085,'#315c75','hour',.075],[.86,.055,'#315c75','minute',.11],[.99,.018,'#16a8c7','second',.145]]){const pivot=new THREE.Group();pivot.position.z=z;const shape=new THREE.Shape(),half=width/2;
if(name==='second'){
 // Disc counterpoise and a needle with parallel edges for most of its length.
 shape.moveTo(-half,-.18);
 shape.bezierCurveTo(-.074,-.21,-.063,-.30,0,-.30);
 shape.bezierCurveTo(.063,-.30,.074,-.21,half,-.18);
 shape.lineTo(half,.16);shape.lineTo(.009,length-.10);
 shape.lineTo(0,length);shape.lineTo(-.009,length-.10);shape.lineTo(-half,.16);
}else{
 shape.moveTo(-half,-.08);shape.quadraticCurveTo(0,-.105,half,-.08);
 shape.lineTo(half,.055);shape.lineTo(half*1.3,.14);shape.lineTo(half*.68,.21);
 if(name==='hour'){
  shape.lineTo(.025,.29);
  shape.bezierCurveTo(.045,.307,.116,.325,.101,.389);
  shape.bezierCurveTo(.09,.447,.034,.465,0,length);
  shape.bezierCurveTo(-.034,.465,-.09,.447,-.101,.389);
  shape.bezierCurveTo(-.116,.325,-.045,.307,-.025,.29);
 }else{
  shape.lineTo(.023,.43);shape.lineTo(.071,.57);shape.lineTo(0,length);
  shape.lineTo(-.071,.57);shape.lineTo(-.023,.43);
  const opening=new THREE.Path();opening.moveTo(0,.49);
  opening.lineTo(-.036,.574);opening.lineTo(0,.729);opening.lineTo(.036,.574);opening.closePath();
  shape.holes.push(opening);
 }
 shape.lineTo(-half*.68,.21);shape.lineTo(-half*1.3,.14);shape.lineTo(-half,.055);
}
shape.closePath();
const handGeometry=new THREE.ExtrudeGeometry(shape,{depth:.019,bevelEnabled:true,bevelSize:Math.min(.006,width*.12),bevelThickness:.003,bevelSegments:2,steps:1});
// Press a shallow offset into the neck while keeping the pivot seated and the blade level.
const positions=handGeometry.attributes.position;
for(let i=0;i<positions.count;i++){
 const lift=.028*THREE.MathUtils.smoothstep(positions.getY(i),.055,.21);
 positions.setZ(i,positions.getZ(i)+lift);
}
handGeometry.computeVertexNormals();
const hand=part(handGeometry,clockHandMaterials[name],0,0,0,pivot);hand.name='Tapered beveled '+name+' hand';face.add(pivot);face.userData[name]=pivot;}part(new THREE.SphereGeometry(.075,12,8),'#55e8cf',0,0,.18,face);if(angle===0)face.traverse(mesh=>{if(mesh.isMesh)mesh.receiveShadow=false;});stationClockFaces.push(face);const slot=box(.55,1.05,.025,stationOpaqueGlass,Math.sin(angle)*1.715,7.5,Math.cos(angle)*1.715,stationClockTower);slot.rotation.y=angle;}
const plainFlagCloth=new THREE.MeshStandardMaterial({name:'Plain white landmark flags',color:'#f8faff',roughness:.85,side:THREE.DoubleSide});
const stationFlagPositions=[],stationFlagIndices=[];for(let row=0;row<=3;row++)for(let col=0;col<=14;col++){const u=col/14,v=row/3;stationFlagPositions.push(u*1.4,14.65-v*.6,0);if(row<3&&col<14){const n=row*15+col;stationFlagIndices.push(n,n+15,n+1,n+1,n+15,n+16);}}const stationFlagGeometry=new THREE.BufferGeometry();stationFlagGeometry.setAttribute('position',new THREE.Float32BufferAttribute(stationFlagPositions,3));stationFlagGeometry.setIndex(stationFlagIndices);stationFlagGeometry.computeVertexNormals();const stationFlag=part(stationFlagGeometry,plainFlagCloth,0,0,0,stationClockTower);
stationFlag.name='Railway landmark flag';
function updateStationFlag(now){const t=now*.001,vertices=stationFlagGeometry.attributes.position;for(let i=0;i<vertices.count;i++){const u=(i%15)/14,v=Math.floor(i/15)/3;vertices.setXYZ(i,u*1.4,14.65-v*.6-u*.08+Math.sin(u*7-t*2)*u*.025,Math.sin(u*8-t*2.5)*u*.13);}vertices.needsUpdate=true;stationFlagGeometry.computeVertexNormals();}updateStationFlag(0);
function updateStationClock(date=new Date()){const second=date.getSeconds()+date.getMilliseconds()/1000,minute=date.getMinutes()+second/60,hour=date.getHours()%12+minute/60;for(const face of stationClockFaces){face.userData.hour.rotation.z=-hour*Math.PI/6;face.userData.minute.rotation.z=-minute*Math.PI/30;face.userData.second.rotation.z=-second*Math.PI/30;}if(stationClockTower.userData.clockSecond!==date.getSeconds()){stationClockTower.userData.localTime=date.toLocaleTimeString();stationClockTower.userData.clockSecond=date.getSeconds();}}updateStationClock();
box(14,.2,2.5,'#d7eef8',78.5,3.6,44,stationArchitecture);for(const x of[72.2,84.8])box(.18,3.2,.18,'#f8faff',x,1.95,44.75,stationArchitecture);box(13,.04,2.1,'#c6dfe9',78.5,.19,44.65,stationArchitecture);
// Tracks terminate at the back of the hall and extend only North from the terminal.
// One seamless, mipmapped aggregate texture serves both beds at a constant world scale.
function stationBallast(){
 const tile=document.createElement('canvas');tile.width=tile.height=256;
 const c=tile.getContext('2d');c.fillStyle='#6f7478';c.fillRect(0,0,256,256);let seed=713;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<5400;i++){
  const x=random()*256,y=random()*256,r=1+random()*2.4,angle=random()*6.283,l=Math.floor(82+random()*77);
  const shape=Array.from({length:5},(_,k)=>{const t=angle+k*2*Math.PI/5;return [Math.cos(t)*r*(.7+.5*random()),Math.sin(t)*r];});
  c.fillStyle='rgb('+l+','+(l+2)+','+(l+4)+')';
  for(const dx of (x<4?[0,256]:x>252?[0,-256]:[0]))for(const dy of (y<4?[0,256]:y>252?[0,-256]:[0])){
   c.beginPath();shape.forEach(([px,py],k)=>k?c.lineTo(x+dx+px,y+dy+py):c.moveTo(x+dx+px,y+dy+py));c.closePath();c.fill();
  }
 }
 const map=new THREE.CanvasTexture(tile);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.repeat.set(1,(25-northDistrictEdge)/3.4);map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 return new THREE.MeshStandardMaterial({map,roughness:.97});
}
const trackBallast=stationBallast();trackBallast.name='Railway ballast';
// Shared contact dimensions for both platforms and all rolling stock.
const trackHalfGauge=1.02,sleeperY=.209,sleeperHeight=.074,railBaseY=sleeperY+sleeperHeight/2,railHeadY=railBaseY+.14,wheelY=.36,wheelR=.28,freightRideY=railHeadY-wheelY+wheelR;
const stationTrackBeds=[];for(const x of[75.5,81.5]){const bed=box(3.4,.16,25-northDistrictEdge,trackBallast,x,.094,(25+northDistrictEdge)/2,rail);bed.name='Train track ballast bed';stationTrackBeds.push(bed);for(let z=northDistrictEdge+.12;z<24.5;z+=.85)box(2.7,sleeperHeight,.19,'#776e68',x,sleeperY,z,rail).userData.sleeper=true;
 for(const sign of[-1,1]){
  const rx=x+sign*trackHalfGauge;
  let y=railBaseY;
  for(const [w,h,finish,tag] of [[.17,.025,'#657581','foot'],[.065,.08,'#586a76','web'],[.112,.035,coilSteel,'head']]){
   const strip=box(w,h,25-northDistrictEdge,finish,rx,y+h/2,(25+northDistrictEdge)/2,rail);
   strip.name='Station rail '+tag;y+=h;
  }
 }
 box(2.2,.22,.25,'#88a8b9',x,.53,24.5,rail);for(const dx of[-.75,.75])box(.18,.55,.24,'#547f94',x+dx,.48,24.5,rail);}
const platformAccentMaterial=new THREE.MeshStandardMaterial({color:'#a5d9eb',roughness:.45,emissive:'#42cbe8',emissiveIntensity:.06});
const stationPlatformBenches=[],stationCanopyPosts=[];
function platformBench(x,z){const bench=new THREE.Group();bench.name='Supported platform passenger bench';bench.position.set(x,.56,z);rail.add(bench);for(const dx of[-.2,.2])for(const dz of[-.67,.67]){const foot=box(.13,.035,.16,'#9fbfce',dx,.0175,dz,bench);foot.userData.benchFoot=true;box(.065,.355,.065,'#9fbfce',dx,.2125,dz,bench);}for(const dz of[-.67,.67])box(.5,.055,.07,'#9fbfce',0,.385,dz,bench);for(const dx of[-.195,-.065,.065,.195])box(.12,.08,1.8,'#86b3c6',dx,.43,0,bench);for(const dz of[-.67,.67])box(.065,.52,.065,'#9fbfce',-.25,.65,dz,bench);for(const y of[.59,.72,.85])box(.07,.095,1.8,'#86b3c6',-.25,y,0,bench);for(const dz of[-.78,.78]){box(.065,.19,.065,'#9fbfce',.2,.565,dz,bench);box(.55,.065,.07,'#9fbfce',-.025,.66,dz,bench);}stationPlatformBenches.push(bench);return bench;}
const stationPlatforms=[],platformRoofSections=[];for(const [x,width]of[[72.2,3],[78.5,2.4],[84.8,3]]){const platform=pavedBox(width,.48,55,'#e5f1f6',x,.32,-2.5,rail);platform.name='Aligned passenger platform';platform.userData.width=width;platform.userData.centre=x;stationPlatforms.push(platform);for(const dx of[-width/2+.14,width/2-.14])box(.1,.025,54.6,'#e3c761',x+dx,.575,-2.5,rail);for(const [lo,hi]of[[-29.5,-13],[8,24.5]]){const roof=roofBox(width,.18,hi-lo,'#f9fdff',x,4.02,(lo+hi)/2,rail);roof.name='Platform canopy section';roof.userData.platformX=x;roof.userData.range=[lo,hi];platformRoofSections.push(roof);box(width,.055,hi-lo,platformAccentMaterial,x,3.9025,(lo+hi)/2,rail);for(const z of[lo+.6,hi-.6])for(const side of[-1,1])stationCanopyPosts.push(box(.1,3.37,.1,'#d6e9f1',x+side*(width/2-.18),2.245,z,rail));}for(const z of[-25,-17,12,20.5])for(const side of[-1,1]){const bench=platformBench(x+side*.3,z);bench.rotation.y=side<0?Math.PI:0;Object.assign(bench.userData,{platformCentre:x,pairZ:z,facing:side,backToBack:true});}}
// Compact up/down escalator pairs leave continuous walking space on both platform sides.
await bootStep(70,'Building station access');
const stationFootbridge=new THREE.Group();stationFootbridge.name='Internal station circulation bridge';stationFootbridge.position.z=-10.5;rail.add(stationFootbridge);const footbridgeDeckHeight=3.39,stationBridgeWidth=2.8*1.8,footbridgeStairs=[],stationAccessBays=[68.5,72.2,78.5,84.8,88.5],stationEscalators=[],escalatorMatrix=new THREE.Matrix4(),escalatorMaterial=new THREE.MeshStandardMaterial({color:'#8ba7b8',roughness:.6});let escalatorClock=0;
const eastEscalatorArrivalX=93.4-((footbridgeDeckHeight-.575)/Math.tan(Math.PI/6)+1.8);const bridgeDeckOutline=new THREE.Shape();[[70.35,5.48],[88.8,5.48],[88.8,7.27],[eastEscalatorArrivalX,7.27],[eastEscalatorArrivalX,8.73],[88.8,8.73],[88.8,10.52],[70.35,10.52]].forEach(([x,z],i)=>i?bridgeDeckOutline.lineTo(x,-z):bridgeDeckOutline.moveTo(x,-z));bridgeDeckOutline.closePath();const bridgeDeckGeometry=new THREE.ExtrudeGeometry(bridgeDeckOutline,{depth:.18,bevelEnabled:false,steps:1});bridgeDeckGeometry.rotateX(-Math.PI/2);// Bake the softly ribbed, transmitted light directly into the walkway so it stops at the deck openings.
const tintedDeck=new THREE.MeshStandardMaterial({color:'#e2eff4',emissive:'#55e8cf',roughness:.70});
tintedDeck.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 deckPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n deckPoint=position;');
 shader.fragmentShader='varying vec3 deckPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float along=(deckPoint.x-70.35)/18.45;
  float glow=smoothstep(.15,.175,deckPoint.y)*(1.-smoothstep(1.35,2.52,abs(deckPoint.z-8.)));
  glow*=smoothstep(0.,.08,along)*(1.-smoothstep(.92,1.,along));
  glow*=.90+.10*cos(along*150.796);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.83,.68),glow*.55);
  totalEmissiveRadiance*=glow;
 `);
};
const stationBridgeDeck=part(bridgeDeckGeometry,tintedDeck,0,footbridgeDeckHeight-.18,0,stationFootbridge);stationBridgeDeck.name='Widened station pedestrian bridge deck';stationBridgeDeck.userData.walkwayWidth=stationBridgeWidth;for(const z of[8-stationBridgeWidth/2+.06,8+stationBridgeWidth/2-.06])box(18.45,.04,.055,platformAccentMaterial,79.575,footbridgeDeckHeight-.195,z,stationFootbridge);for(const [lo,hi]of[[stationWallLines.west+.16,70.65],[86.3,stationWallLines.east]])box(hi-lo,.48,hi===stationWallLines.east?3.52:4.2,'#e5f1f6',(lo+hi)/2,.32,-2.5,rail);for(const x of[70.85,88.3])box(.2,footbridgeDeckHeight-.18,.25,'#c7dfe9',x,(footbridgeDeckHeight-.18)/2,8,stationFootbridge);
function footbridgeRail(a,b){beam(a,b,.028,'#8eb9cd',stationFootbridge);}for(const z of[8-stationBridgeWidth/2,8+stationBridgeWidth/2]){let left=70.35;const gaps=stationPlatformEntrances.map(x=>[x-.73,x+.73]);for(const [lo,hi]of[...gaps,[88.8,88.8]]){if(lo>left){footbridgeRail([left,footbridgeDeckHeight+1,z],[lo,footbridgeDeckHeight+1,z]);const n=Math.max(1,Math.ceil((lo-left)/1.4));for(let i=0;i<=n;i++)box(.045,1,.045,'#b9d6e5',left+(lo-left)*i/n,footbridgeDeckHeight+.5,z,stationFootbridge);}left=Math.max(left,hi);}}
// Guard the widened end edges, leaving the paired escalator entrances open.
for(const x of[70.35,88.8])for(const [lo,hi]of[[8-stationBridgeWidth/2,7.27],[8.73,8+stationBridgeWidth/2]]){footbridgeRail([x,footbridgeDeckHeight+1,lo],[x,footbridgeDeckHeight+1,hi]);for(const z of[(lo+hi)/2,lo===8.73?lo:hi])box(.045,1,.045,'#b9d6e5',x,footbridgeDeckHeight+.5,z,stationFootbridge);}
// Guard the east arrival slot while leaving its landing entrance open.
for(const z of[7.27,8.73]){footbridgeRail([eastEscalatorArrivalX,footbridgeDeckHeight+1,z],[88.8,footbridgeDeckHeight+1,z]);for(const x of[eastEscalatorArrivalX,87.83])box(.045,1,.045,'#b9d6e5',x,footbridgeDeckHeight+.5,z,stationFootbridge);}
// Fresh, full-size escalator module. All geometry is built in physical dimensions, never squeezed.
const stationEscalatorCanopies=[],stationOuterAccessGroups=[],stationEscalatorLanding=.9;
const escalatorRise=footbridgeDeckHeight-.575,stationEscalatorRun=escalatorRise/Math.tan(Math.PI/6)+stationEscalatorLanding*2;
const clearPipeGlass=new THREE.MeshPhysicalMaterial({color:'#55e8cf',transparent:true,opacity:.40,roughness:.105,metalness:0,clearcoat:1,clearcoatRoughness:.075,side:THREE.DoubleSide,depthWrite:false});
const escalatorGlassMaterial=frostedCanopy();
escalatorGlassMaterial.name='Frosted escalator balustrade';escalatorGlassMaterial.opacity=.968;
escalatorGlassMaterial.emissiveIntensity=.075;escalatorGlassMaterial.clearcoatRoughness=.29;
escalatorGlassMaterial.side=THREE.FrontSide;
const escalatorHandrailMaterial=new THREE.MeshStandardMaterial({color:'#202c33',roughness:.63,metalness:.02}),escalatorTrimMaterial=new THREE.MeshStandardMaterial({color:'#b7cbd5',roughness:.3,metalness:.65});
function escalatorElevation(u,base){return base+escalatorRise*THREE.MathUtils.clamp((u-stationEscalatorLanding)/(stationEscalatorRun-2*stationEscalatorLanding),0,1);}
const stationPathLED=new THREE.MeshStandardMaterial({name:'Station opal path lighting',color:'#d8edf3',metalness:.18,roughness:.32,emissive:'#bafaff',emissiveIntensity:0,toneMapped:false});
const skirtGlow=new THREE.MeshStandardMaterial({name:'Escalator lower edge wash',color:'#a8c0cf',roughness:.55,emissive:'#79e5fb',emissiveIntensity:0});
{
 const surface=document.createElement('canvas');surface.width=4;surface.height=128;
 const c=surface.getContext('2d'),g=c.createLinearGradient(0,128,0,0);
 for(const [t,shade] of [[0,108],[.11,242],[.26,116],[.55,57],[.86,74],[1,124]])g.addColorStop(t,'rgb('+[shade,shade,shade]+')');
 c.fillStyle=g;c.fillRect(0,0,4,128);
 skirtGlow.emissiveMap=new THREE.CanvasTexture(surface);skirtGlow.emissiveMap.colorSpace=THREE.SRGBColorSpace;
}
escalatorMaterial.emissive.set('#7accdf');escalatorMaterial.emissiveIntensity=0;
function freshEscalator(assembly,base){
 const R=stationEscalatorRun,L=stationEscalatorLanding,top=footbridgeDeckHeight,r=.38,k=.5522847498,noseLo=-.18,noseHi=R+.18;
 const outline=new THREE.Shape();outline.moveTo(0,base-.32);outline.lineTo(R,base-.32);outline.lineTo(R,top-.17);outline.lineTo(R-L,top-.17);outline.lineTo(L,base-.17);outline.lineTo(0,base-.17);outline.closePath();
 const solidGeometry=new THREE.ExtrudeGeometry(outline,{depth:.52,bevelEnabled:false,steps:1});solidGeometry.translate(0,0,-.26);solidGeometry.rotateY(-Math.PI/2);const solid=new THREE.Mesh(solidGeometry,material('#b7cedc'));solid.name='Solid fresh escalator enclosure';solid.userData.closedEscalatorBody=true;solid.castShadow=solid.receiveShadow=true;assembly.add(solid);
 // Exact line segments with circular-style fillets at the two changes of gradient.
 const topPath=new THREE.CurvePath(),v=(u,y,x=0)=>new THREE.Vector3(x,y,u);
 function line(path,a,b){path.add(new THREE.LineCurve3(a,b));}function cubic(path,a,b,c,d){path.add(new THREE.CubicBezierCurve3(a,b,c,d));}
 const level=1,blendRadius=.55,angle=Math.PI/6,tangent=blendRadius*Math.tan(angle/2),h=4/3*blendRadius*Math.tan(angle/4),dy=Math.sin(angle),dz=Math.cos(angle);
 const lowerBefore=v(L-tangent,base+level),lowerAfter=v(L+tangent*dz,base+level+tangent*dy),upperBefore=v(R-L-tangent*dz,top+level-tangent*dy),upperAfter=v(R-L+tangent,top+level);
 line(topPath,v(noseLo,base+level),lowerBefore);cubic(topPath,lowerBefore,v(L-tangent+h,base+level),v(L+(tangent-h)*dz,base+level+(tangent-h)*dy),lowerAfter);line(topPath,lowerAfter,upperBefore);cubic(topPath,upperBefore,v(R-L-(tangent-h)*dz,top+level-(tangent-h)*dy),v(R-L+tangent-h,top+level),upperAfter);line(topPath,upperAfter,v(noseHi,top+level));
 function sweep(path,width,thickness,closed){const segments=closed?224:128,sides=16,positions=[],uvs=[],indices=[];for(let i=0;i<=segments;i++){const t=i/segments,p=path.getPointAt(t),tangent=path.getTangentAt(t).normalize(),lateral=new THREE.Vector3(1,0,0).addScaledVector(tangent,-tangent.x).normalize(),normal=new THREE.Vector3().crossVectors(tangent,lateral).normalize();for(let j=0;j<=sides;j++){const angle=j/sides*Math.PI*2,c=Math.cos(angle),sn=Math.sin(angle),x=Math.sign(c)*Math.pow(Math.abs(c),.6)*width/2,y=Math.sign(sn)*Math.pow(Math.abs(sn),.6)*thickness/2,q=p.clone().addScaledVector(lateral,x).addScaledVector(normal,y);positions.push(q.x,q.y,q.z);uvs.push(t,j/sides);if(i<segments&&j<sides){const a=i*(sides+1)+j,b=a+1,c=a+sides+1,d=c+1;indices.push(a,b,c,b,d,c);}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();return g;}
 for(const side of[-1,1]){
  const rx=side*.275,belt=new THREE.CurvePath();for(const curve of topPath.curves)belt.add(curve);
  const highY=top+level-r,lowY=base+level-r;
  cubic(belt,v(noseHi,top+level),v(noseHi+k*r,highY+r),v(noseHi+r,highY+k*r),v(noseHi+r,highY));cubic(belt,v(noseHi+r,highY),v(noseHi+r,highY-k*r),v(noseHi+k*r,highY-r),v(noseHi,highY-r));
  cubic(belt,v(noseHi,highY-r),v(R+.15,top+.02,-side*.04),v(R-.1,top-.24,-side*.09),v(R-L,top-.27,-side*.09));line(belt,v(R-L,top-.27,-side*.09),v(L,base-.27,-side*.09));cubic(belt,v(L,base-.27,-side*.09),v(.1,base-.24,-side*.09),v(noseLo,base+.02,-side*.04),v(noseLo,lowY-r));
  cubic(belt,v(noseLo,lowY-r),v(noseLo-k*r,lowY-r),v(noseLo-r,lowY-k*r),v(noseLo-r,lowY));cubic(belt,v(noseLo-r,lowY),v(noseLo-r,lowY+k*r),v(noseLo-k*r,lowY+r),v(noseLo,base+level));
  const rubber=new THREE.Mesh(sweep(belt,.056,.026,true),escalatorHandrailMaterial);rubber.position.x=rx;rubber.name='Fresh reference-profile escalator handrest';Object.assign(rubber.userData,{escalatorHandrail:true,closedReturn:true,returnInsideSkirt:true,freshPhysicalModel:true,inclineDegrees:30,landingLength:L});assembly.add(rubber);
  const trim=new THREE.Mesh(sweep(topPath,.06,.012,false),escalatorTrimMaterial);trim.position.set(rx,-.025,0);trim.name='Handrest underside support trim';assembly.add(trim);
  // Recess a continuous light below each stationary trim and along the bottom casing.
  const strip=new THREE.TubeGeometry(topPath,52,.017,6,false);
  part(strip,stationPathLED,rx+side*.019,-.054,0,assembly).name='Escalator handrail light';
  part(strip,stationPathLED,side*.341,-1.266,0,assembly).name='Escalator underlight';
  // Explicit watertight strips avoid long polygon diagonals and follow both
  // landing levels, the incline and the rounded handrail noses exactly.
  const glassRadius=r-.026,sections=[],bottomOffset=level-r-glassRadius;
  for(let i=0;i<16;i++){const a=i/16*Math.PI/2;sections.push({z:noseLo-glassRadius*Math.cos(a),upper:lowY+glassRadius*Math.sin(a),lower:lowY-glassRadius*Math.sin(a)});}
  for(let i=0;i<=128;i++){const p=topPath.getPointAt(i/128);sections.push({z:p.z,upper:p.y-.026,lower:escalatorElevation(p.z,base)+bottomOffset});}
  for(let i=1;i<=16;i++){const a=i/16*Math.PI/2;sections.push({z:noseHi+glassRadius*Math.sin(a),upper:highY+glassRadius*Math.cos(a),lower:highY-glassRadius*Math.cos(a)});}
  const positions=[],indices=[];
  for(const section of sections)for(const x of[-.009,.009]){positions.push(x,section.lower,section.z,x,section.upper,section.z);}
  for(let i=0;i<sections.length-1;i++){const a=i*4,b=a+4;
   // Two broad glass faces and the top/bottom thickness faces.
   indices.push(a,a+1,b,a+1,b+1,b,a+2,b+2,a+3,a+3,b+2,b+3,a+1,a+3,b+1,a+3,b+3,b+1,a,b,a+2,a+2,b,b+2);
  }
  // At the two round tips the upper and lower edge meet, closing the pane.
  const glassGeometry=new THREE.BufferGeometry();glassGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));const panelUV=[];
  for(const s of sections){
   const u=(s.z-sections[0].z)/(sections.at(-1).z-sections[0].z);
   const extent=Math.min(.5,(s.upper-s.lower)/(4*glassRadius));
   panelUV.push(u,.5-extent,u,.5+extent,u,.5-extent,u,.5+extent);
  }
  glassGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(panelUV,2));
  glassGeometry.setIndex(indices);glassGeometry.computeVertexNormals();glassGeometry.computeBoundingSphere();
  const glass=new THREE.Mesh(glassGeometry,escalatorGlassMaterial);glass.position.x=rx;glass.name='Continuous fitted escalator glass';Object.assign(glass.userData,{escalatorGlass:true,continuousGlassStrip:true,glassSections:sections});assembly.add(glass);
  const skirtShape=new THREE.Shape();skirtShape.moveTo(noseLo-.40,base-.34);skirtShape.lineTo(L,base-.34);skirtShape.lineTo(R-L,top-.34);skirtShape.lineTo(noseHi+.40,top-.34);skirtShape.lineTo(noseHi+.40,top+.30);skirtShape.lineTo(R-L,top+.30);skirtShape.lineTo(L,base+.30);skirtShape.lineTo(noseLo-.40,base+.30);skirtShape.closePath();const skirtGeometry=new THREE.ExtrudeGeometry(skirtShape,{depth:.095,bevelEnabled:false,steps:1});skirtGeometry.translate(0,0,-.0475);skirtGeometry.rotateY(-Math.PI/2);
  const skirtPos=skirtGeometry.attributes.position;
  for(let n=0;n<skirtPos.count;n++){
   const z=skirtPos.getZ(n),height=skirtPos.getY(n)-escalatorElevation(z,base);
   skirtGeometry.attributes.uv.setXY(n,.5,(height+.34)/.64);
  }
  const skirt=new THREE.Mesh(skirtGeometry,skirtGlow);skirt.position.x=rx+side*.015;skirt.name='Fresh concealed belt-return casing';skirt.userData.escalatorSkirt=true;assembly.add(skirt);for(const [u,y]of[[noseLo-.12,base-.02],[noseHi+.12,top-.02]]){const cover=box(.18,.62,.56,'#a8c0cf',side*.25,y,u,assembly);cover.name='Escalator landing belt-return end housing';cover.userData.beltReturnEndHousing=true;}
 }
 for(const [u,height,upper]of[[.15,base,false],[R-.15,top+.006,true]]){const landing=new THREE.Mesh(new THREE.BoxGeometry(.48,.035,.9),escalatorTrimMaterial);landing.position.set(0,height-.0175,u);landing.name='Flush escalator comb landing';landing.userData.walkwayJoint=true;landing.userData.upperLanding=upper;assembly.add(landing);const support=box(.52,.18,.4,'#e5f1f7',0,height-.125,upper?R+.1:-.1,assembly);support.name='Closed escalator landing floor joint';support.userData.upperLanding=upper;}
 const treads=new THREE.InstancedMesh(new THREE.BoxGeometry(.48,.15,.21),escalatorMaterial,28);treads.name='Fresh escalator moving steps';treads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);treads.frustumCulled=false;assembly.add(treads);return treads;
}
for(const centre of stationAccessBays){const outer=centre===68.5||centre===88.5;
 if(outer){const group=new THREE.Group();group.name=centre===68.5?'Bay one wall access':'Bay five wall access';group.position.set(centre===68.5?70.35-stationEscalatorRun:93.4,0,8);group.rotation.y=centre===68.5?Math.PI/2:-Math.PI/2;group.userData.bay=centre;stationFootbridge.add(group);stationOuterAccessGroups.push(group);for(const side of[-1,1]){const assembly=new THREE.Group();assembly.name='Fresh full-size escalator assembly';assembly.position.x=side*.345;group.add(assembly);const base=.575,treads=freshEscalator(assembly,base);stationEscalators.push({treads,base,direction:side<0?1:-1,bay:centre,approach:1,run:stationEscalatorRun,upperEdge:6.64,assembly});}}
 else for(const approach of[1,-1])for(const side of[-1,1]){const upperEdge=8-approach*stationBridgeWidth/2,bottom=upperEdge-approach*stationEscalatorRun,assembly=new THREE.Group();assembly.name='Fresh full-size escalator assembly';assembly.position.set(centre+side*.345,0,bottom);assembly.rotation.y=approach===1?0:Math.PI;stationFootbridge.add(assembly);const base=.575,treads=freshEscalator(assembly,base);stationEscalators.push({treads,base,direction:side<0?1:-1,bay:centre,approach,run:stationEscalatorRun,upperEdge,assembly});}
}
// The continuous rail entrance slabs already support both lower landings.
// One light tensile canopy over the bridge deck only; escalator runs remain uncovered.
const stationBridgeCanopy=new THREE.Group();stationBridgeCanopy.name='Modern bridge-only tensile canopy';stationFootbridge.add(stationBridgeCanopy);
const canopyX0=70.35,canopyX1=88.8,canopyZ0=8-stationBridgeWidth/2,canopyZ1=8+stationBridgeWidth/2,canopyEave=footbridgeDeckHeight+2.35;
function bridgeCanopyPoint(u,v){return new THREE.Vector3(THREE.MathUtils.lerp(canopyX0,canopyX1,u),canopyEave+.72*Math.sin(Math.PI*v)-.12*Math.sin(Math.PI*u),THREE.MathUtils.lerp(canopyZ0,canopyZ1,v));}
const canopyVertices=[],canopyIndices=[],canopyU=192,canopyV=20;for(let i=0;i<=canopyU;i++)for(let j=0;j<=canopyV;j++){const p=bridgeCanopyPoint(i/canopyU,j/canopyV);const rib=Math.max(0,Math.cos(2*Math.PI*(i/canopyU*24+.5)));canopyVertices.push(p.x,p.y+.05*rib**6,p.z);if(i<canopyU&&j<canopyV){const n=i*(canopyV+1)+j;canopyIndices.push(n,n+1,n+canopyV+1,n+1,n+canopyV+2,n+canopyV+1);}}
const canopyGeometry=new THREE.BufferGeometry();canopyGeometry.setAttribute('position',new THREE.Float32BufferAttribute(canopyVertices,3));canopyGeometry.setIndex(canopyIndices);canopyGeometry.computeVertexNormals();
// The roof UVs follow the arc from one eave to the other.
const canopyUV=[];
for(let i=0;i<=canopyU;i++)for(let j=0;j<=canopyV;j++)canopyUV.push(i/canopyU,j/canopyV);
canopyGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(canopyUV,2));
function frostedCanopy(){
 const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=288;
 const c=sheet.getContext('2d'),wash=c.createLinearGradient(0,0,0,sheet.height);
 wash.addColorStop(0,'#4dc9ba');wash.addColorStop(.43,'#8eeede');wash.addColorStop(.63,'#80ebd6');wash.addColorStop(1,'#50cbbb');
 c.fillStyle=wash;c.fillRect(0,0,1024,288);
 c.save();c.filter='blur(19px)';c.fillStyle='rgba(40,127,136,.26)';
 for(const x of [16,341,674,1007])c.fillRect(x-12,-60,24,408);
 c.restore();
 const sheen=c.createLinearGradient(0,0,945,360);
 for(const [t,a] of [[0,0],[.26,.19],[.37,.02],[.69,.09],[.78,.24],[1,.02]])sheen.addColorStop(t,'rgba(255,255,255,'+a+')');
 c.fillStyle=sheen;c.fillRect(0,0,1024,288);
 const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;
 return new THREE.MeshPhysicalMaterial({name:'Glossy frosted aqua canopy',map,metalness:.03,roughness:.56,clearcoat:.82,clearcoatRoughness:.22,side:THREE.DoubleSide,transparent:true,opacity:.955,depthWrite:true,emissiveMap:map,emissive:'#27bda8'});
}
// Diffused aluminum roof panels. Align each folded seam with its raised arch.
const canopyArches=[70.65,76.5,82.5,88.5];
function stationRoofTexture(lighting){
 const sheet=document.createElement('canvas'),w=sheet.width=1536,h=sheet.height=448;
 const c=sheet.getContext('2d');
 if(lighting){
  c.fillStyle='#161616';c.fillRect(0,0,w,h);
  c.globalCompositeOperation='lighter';
  function wash(x,y,dx,dy){
   const g=c.createLinearGradient(x,y,x+dx,y+dy);
   for(const [p,b] of [[0,230],[.085,159],[.26,84],[.58,28],[1,0]])g.addColorStop(p,'rgb('+[b,b,b]+')');
   c.fillStyle=g;c.fillRect(dx<0?x+dx:x,dy<0?y+dy:y,Math.abs(dx)||w,Math.abs(dy)||h);
  }
  for(const x of canopyArches)for(const sign of[-1,1])wash((x-canopyX0)/(canopyX1-canopyX0)*w,0,sign*112,0);
  wash(0,0,0,102);wash(0,h,0,-102);
 }else{
  const satin=c.createLinearGradient(0,0,0,h);
  for(const [t,color] of [[0,'#6391ae'],[.14,'#97c2d1'],[.37,'#c3e0ee'],[.55,'#d8eaf6'],[.78,'#a8cddd'],[1,'#7298b9']])satin.addColorStop(t,color);
  c.fillStyle=satin;c.fillRect(0,0,w,h);
  for(let x=0;x<w;x++){
   c.fillStyle='rgba(30,73,99,'+(.027+.018*Math.sin(x*141.8)+.008*Math.cos(x*57))+')';c.fillRect(x,0,1,h);
  }
  for(let x=32;x<w;x+=64){
   c.fillStyle='rgba(47,71,103,.28)';c.fillRect(x-5,0,8,h);
   c.fillStyle='#527b96';c.fillRect(x-2,0,4,h);
   c.fillStyle='#e5f9ff';c.fillRect(x,0,2,h);
   for(const y of [14,h-14]){c.fillStyle='#51748c';c.fillRect(x+7,y,3,3);}
  }
 }
 const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}
const roofSkin=new THREE.MeshStandardMaterial({name:'Station standing seam ice blue aluminium',map:stationRoofTexture(false),metalness:.34,roughness:.46,side:THREE.DoubleSide,emissiveMap:stationRoofTexture(true),emissive:'#97eaff',emissiveIntensity:0});
const membrane=part(canopyGeometry,roofSkin,0,0,0,stationBridgeCanopy);
membrane.name='Arched standing seam bridge roof';membrane.castShadow=false;membrane.userData.bridgeOnly=true;
for(const x of canopyArches){
 const u=(x-canopyX0)/(canopyX1-canopyX0);
 for(const v of[0,1]){const roof=bridgeCanopyPoint(u,v);beam([roof.x,footbridgeDeckHeight,roof.z],roof.toArray(),.04,'#b6cfdd',stationBridgeCanopy);}
 const points=Array.from({length:33},(_,i)=>bridgeCanopyPoint(u,i/32));
 const arch=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),40,.037,8,false);
 part(arch,stationPathLED,0,.052,0,stationBridgeCanopy).name='Bridge crown light';
 part(arch,stationPathLED,0,-.045,0,stationBridgeCanopy).name='Bridge soffit light';
}
for(const v of[0,1]){
 const points=Array.from({length:49},(_,i)=>bridgeCanopyPoint(i/48,v));
 part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),64,.041,8,false),stationPathLED,0,.012,(v-.5)*.074,stationBridgeCanopy).name='Canopy edge light';
}
function updateStationEscalators(dt){escalatorClock+=Math.max(0,dt)*.5;for(const lift of stationEscalators){const count=lift.treads.count;for(let i=0;i<count;i++){const phase=((i+escalatorClock)%count)/count,t=lift.direction>0?phase:1-phase,u=lift.run*t;// Treads pass below stationary comb plates instead of sharing their surface.
const combOverlap=u<.705||u>lift.run-.705;escalatorMatrix.makeTranslation(0,escalatorElevation(u,lift.base)-.075-(combOverlap?.025:0),u);lift.treads.setMatrixAt(i,escalatorMatrix);}lift.treads.instanceMatrix.needsUpdate=true;}}updateStationEscalators(0);
// Open entry/exit portals at the two compound edges, aligned with the turned approaches.
const stationAccessGates=[],stationEntranceSigns=[];for(const x of[stationWallLines.west,stationWallLines.east]){const gate=new THREE.Group();gate.name=x<70?'West arched station entrance':'East arched station entrance';gate.position.set(x,0,-2.5);rail.add(gate);// Two freestanding pillars support the semicircular arch at their cap level.
for(const z of[-2.125,2.125]){const pillar=new THREE.Group();pillar.name='Station entrance arch pillar';pillar.userData.archPillar=true;gate.add(pillar);box(.7,.16,.7,'#d2e5ed',0,-.025,z,pillar);box(.5,1.865,.46,'#f2f9fc',0,.9875,z,pillar);box(.65,.13,.65,'#bcd8e4',0,1.985,z,pillar);}
const shape=new THREE.Shape();shape.moveTo(-2.25,2.05);shape.absarc(0,2.05,2.25,Math.PI,0,true);shape.lineTo(2,2.05);shape.absarc(0,2.05,2,0,Math.PI,false);shape.closePath();const geometry=new THREE.ExtrudeGeometry(shape,{depth:.3,bevelEnabled:false,curveSegments:32});geometry.rotateY(Math.PI/2);const arch=part(geometry,'#edf7fc',-.15,0,0,gate);arch.name='Open arched pedestrian portal';const points=[];for(let i=0;i<=40;i++){const a=i*Math.PI/40;points.push(new THREE.Vector3(x<70?-.17:.17,2.05+Math.sin(a)*2.1,Math.cos(a)*2.1));}const curve=new THREE.CatmullRomCurve3(points);part(new THREE.TubeGeometry(curve,48,.025,6,false),platformAccentMaterial,0,0,0,gate);// Both edge hangers attach directly to the inner/lower arc, inside its thickness.
const entranceText=x<70?'WEST ENTRANCE':'EAST ENTRANCE',side=x<70?-1:1,entranceAsset=industrialSign(entranceText,3),signY=2.98,signTop=signY+entranceAsset.geometry.parameters.height/2,hangZ=entranceAsset.geometry.parameters.width*.40,anchorY=2.05+Math.sqrt(4-hangZ*hangZ)+.02;
const suspendedSign=new THREE.Group();suspendedSign.position.set(0,anchorY,0);suspendedSign.name='Wind-sway '+entranceText;suspendedSign.userData.hangingEntranceSign=true;suspendedSign.userData.windSway=true;gate.add(suspendedSign);
// Paint both outward faces on the board itself. No overlay planes or depth bias.
const exitText=x<70?'WEST EXIT':'EAST EXIT',exitAsset=industrialSign(exitText,3);
const rim=material('#d4e0e7'),size=entranceAsset.geometry.parameters;
function boardFace(asset){
 const texture=asset.material.map,original=texture.image,canvas=document.createElement('canvas');
 canvas.width=entranceAsset.material.map.image.width;canvas.height=entranceAsset.material.map.image.height;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
 const scale=Math.min(canvas.width/original.width,canvas.height/original.height);
 const w=original.width*scale,h=original.height*scale;
 ctx.drawImage(original,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
 texture.image=canvas;texture.needsUpdate=true;
 Object.assign(asset.material,{side:THREE.FrontSide,transparent:false,alphaTest:0,polygonOffset:false,depthTest:true,depthWrite:true});
 asset.geometry.dispose();return asset.material;
}
const entryFace=boardFace(entranceAsset),exitFace=boardFace(exitAsset);
const board=box(.10,size.height,size.width,rim,0,signY-anchorY,0,suspendedSign);
board.material=[side>0?entryFace:exitFace,side>0?exitFace:entryFace,rim,rim,rim,rim];
board.name=entranceText;board.userData.archEntranceLabel=true;board.userData.archExitLabel=true;
gate.userData.entranceLabel=entranceText;gate.userData.exitLabel=exitText;
for(const z of[-hangZ,hangZ]){const anchor=new THREE.Group();anchor.name='Inner arch sign attachment';anchor.userData.signSuspension=true;anchor.userData.anchor=[0,anchorY,z];gate.add(anchor);const upperRing=part(new THREE.TorusGeometry(.046,.011,6,16),material('#7ba6b9'),0,anchorY-.015,z,anchor);upperRing.rotation.y=Math.PI/2;beam([0,signTop+.035-anchorY,z],[0,-.035,z],.017,'#6f99ac',suspendedSign);const lowerRing=part(new THREE.TorusGeometry(.046,.011,6,16),material('#7ba6b9'),0,signTop+.025-anchorY,z,suspendedSign);lowerRing.rotation.y=Math.PI/2;}
stationEntranceSigns.push({pivot:suspendedSign,anchorY,hangZ,phase:stationEntranceSigns.length*1.1});
gate.userData.entryExit=true;gate.userData.arched=true;stationAccessGates.push(gate);
{
 // End the tread mesh at the face of the landing. No overlapping horizontal faces.
 const west=x===stationWallLines.west;
 const back=west?x+.16:0,front=west?back-3*.27:-(102.8-rail.position.x-x),run=(back-front)/3,profile=new THREE.Shape();
  profile.moveTo(front,-.105);
 for(let i=0;i<3;i++){
  const y=.125+.145*i;profile.lineTo(front+run*i,y);profile.lineTo(front+run*(i+1),y);
 }
 profile.lineTo(back,-.105);profile.closePath();
 const steps=new THREE.ExtrudeGeometry(profile,{depth:3.52,steps:1,bevelEnabled:false});
 const tex=document.createElement('canvas');tex.width=512;tex.height=256;
 const c=tex.getContext('2d');c.fillStyle='#b9a692';c.fillRect(0,0,512,256);
 for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
  const xx=col*128+(row%2)*64,yy=row*64;
  c.fillStyle=['#ad7450','#b47c56','#a56d4d','#b38360'][(col+4+row*3)%4];c.fillRect(xx+2,yy+2,124,60);
  c.fillStyle='#d3a581';c.fillRect(xx+3,yy+3,122,2);
 }
 const map=new THREE.CanvasTexture(tex);map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const {position,normal,uv}=steps.attributes;
 for(let i=0;i<position.count;i++){
  const xx=position.getX(i)-front,yy=position.getY(i);
  const top=normal.getY(i)>.5;
  uv.setXY(i,(Math.abs(normal.getZ(i))>.5?xx:position.getZ(i))/1.76,top?xx/1.08:(yy+.02)/.58);
 }
 const stair=part(steps,new THREE.MeshStandardMaterial({map,roughness:.87,bumpMap:map,bumpScale:.009}),0,0,-4.26,rail);
 if(!west){stair.scale.x=-1;stair.position.x=x;}
 stair.name=west?'West entrance three brick steps':'East entrance brick stairs to road';
}}
// The horizontal hinge through both anchor points keeps the hangers attached while swaying.
function updateStationEntranceSigns(now){const t=now*.001;for(const sign of stationEntranceSigns){const angle=.023*Math.sin(t*.52+sign.phase)+.008*Math.sin(t*.29+sign.phase*.7);sign.pivot.rotation.z=angle;sign.pivot.userData.windAngle=angle;}}updateStationEntranceSigns(0);
// Rear passenger arches meet the covered platform concourse with a clear access ramp.
const stationAccessRamps=[];for(const x of stationPlatformEntrances){const vertices=[x-1.05,.575,23.8,x+1.05,.575,23.8,x+1.05,.78,25.75,x-1.05,.78,25.75],geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex([0,2,1,0,3,2]);geometry.computeVertexNormals();const ramp=part(geometry,new THREE.MeshStandardMaterial({color:'#edf8fc',roughness:.85,side:THREE.DoubleSide}),0,0,0,rail);ramp.name='Clear aligned platform access';stationAccessRamps.push(ramp);}
// A roofed link from the back concourse reaches both platforms.
box(18,.25,3.1,'#edf8fc',78.5,.45,26.4,rail);const stationRearCanopy=roofBox(18,.16,3.1,'#d6eff8',78.5,4.02,26.4,rail);stationRearCanopy.name='Raised canopy clear above all three arches';for(const x of[70,75.5,81.5,87])stationCanopyPosts.push(box(.13,3.365,.13,'#f7fdff',x,2.2575,26.4,rail));
// Hydrogen freight consist: a locomotive at each end and five insulated tank wagons.
const stationTrain=new THREE.Group();stationTrain.position.set(75.5,freightRideY,-7);rail.add(stationTrain);
function freightWheels(z){for(const dx of[-trackHalfGauge,trackHalfGauge])for(const dz of[-2.05,2.05]){const wheel=part(new THREE.CylinderGeometry(wheelR,wheelR,.14,32),'#29334f',dx,wheelY,z+dz,stationTrain);wheel.name='Rail wheel tread';wheel.rotation.z=Math.PI/2;const hub=cyl(.13,.15,'#bec7d4',dx,wheelY,z+dz,stationTrain);hub.rotation.z=Math.PI/2;}}
const engineCabWindowMaterial=new THREE.MeshStandardMaterial({color:'#222c48',roughness:.38,emissive:'#ffda8a',emissiveIntensity:.04,toneMapped:false});engineCabWindowMaterial.userData.engineCabWindow=true;
const locomotiveStart=stationTrain.children.length,engineZ=24;
// Build in local coordinates, nose toward +Z. Both trains share the cab and running gear.
function buildFreightEngine(){
 const shell=new THREE.Group();
 const paint='#ff718a', shade='#a93a63', white='#f8faff', stripe='#fff5f9', dark='#25314a', frame='#424d66', trim='#b9c8d6', safety='#ffca54';
 const block=(w,h,d,c,x,y,z)=>box(w,h,d,c,x,y,z,shell);
 const rod=(a,b,r=.016,c=coilSteel)=>beam(a,b,r,c,shell);
 function pipe(points,r,c){for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,c);}
 function round(x,y,z,r,depth,c,axis='z',end=r){
   const m=part(new THREE.CylinderGeometry(end,r,depth,24),c,x,y,z,shell);
   if(axis==='x')m.rotation.z=-Math.PI/2;else if(axis==='z')m.rotation.x=Math.PI/2;
   return m;
 }
 function panel(outline,depth,finish,x,y,z,rotation,bevel=.025){
   const s=new THREE.Shape(outline.map(([u,v])=>new THREE.Vector2(u,v)));
   const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
   g.translate(0,0,-depth/2);
   if(rotation==='side')g.rotateY(-Math.PI/2);
   if(rotation==='plan')g.rotateX(Math.PI/2);
   return part(g,finish,x,y,z,shell);
 }
 // Narrow long hood leaves full walkways on both sides. The deck sits above the wheel treads.
 block(1.79,.202,5.77,dark,0,.543,0);
 block(2.12,.11,5.96,frame,0,.70,0);
 block(2.14,.041,5.98,trim,0,.765,0);
 panel([[-2.826,.815],[-2.826,1.72],[-2.64,1.895],[.54,1.895],[.54,.815]],1.26,paint,0,0,0,'side');
 // Slightly crowned roof, cut-back nose corners and recessed-looking cab glass.
 panel([[-.86,.818],[-.86,2.379],[-.629,2.525],[.629,2.525],[.86,2.379],[.86,.818]],1.236,white,0,0,1.202);
 panel([[-.94,2.389],[-.654,2.558],[.654,2.558],[.94,2.389],[.94,2.443],[.666,2.625],[-.666,2.625],[-.94,2.443]],1.43,paint,0,0,1.209,null,.012);
 panel([[-.607,1.87],[.607,1.87],[.607,2.503],[.443,2.692],[-.443,2.692],[-.607,2.503]],.86,paint,0,1.245,0,'plan',.03);
 block(.864,.079,.022,stripe,0,1.118,2.737);
 block(1.72,.065,.095,dark,0,.693,2.999);
 const headlamp=new THREE.MeshStandardMaterial({color:'#fffbe7',emissive:'#fff3ca',emissiveIntensity:1.15,toneMapped:false});
 const number=industrialSign('8313',.55,{maxHeight:.103,background:'#202b44',ink:'#ffffff'});
 block(.22,.34,.093,dark,0,2.389,1.891);
 for(const y of [2.316,2.466]){
   round(0,y,1.953,.071,.048,coilSteel);
   round(0,y,1.982,.052,.017,headlamp);
 }
 // Twin air horns on short saddles, clear of the station footbridge.
 for(const side of [-1,1]){
   const x=side*.127,z=side>0?1.397:1.32;
   block(.074,.093,.11,frame,x,2.674,1.194);
   round(x,2.73,(z+1.044)/2,.038,z-1.044,coilSteel,'z',.086);
   round(x,2.73,z+.003,.07,.01,dark);
   block(.552,.168,.069,shade,side*.423,2.443,1.872);
   part(number.geometry,number.material,side*.423,2.443,1.91,shell);
   block(.735,.507,.036,dark,side*.445,2.067,1.851);
   block(.67,.442,.02,engineCabWindowMaterial,side*.445,2.067,1.875);
   rod([side*.6,2.29,1.897],[side*.349,1.895,1.897],.011,trim);
   rod([side*.28,1.90,1.902],[side*.49,1.937,1.902],.013,dark);
   block(.044,.534,1.006,dark,side*.887,2.055,1.23);
   for(const offset of [-.233,.233])block(.017,.465,.432,engineCabWindowMaterial,side*.915,2.055,1.23+offset);
   block(.174,.043,1.092,paint,side*.939,2.346,1.23).rotation.z=-side*.135;
   block(.021,.813,.92,paint,side*.883,1.205,1.224);
   block(.025,.065,.92,stripe,side*.897,1.174,1.224);
   block(.04,.052,.157,coilSteel,side*.917,1.474,.903);
   block(.02,.076,.58,stripe,side*.642,1.118,2.188);
   rod([side*.648,1.118,2.482],[side*.427,1.118,2.737],.038,stripe);
   // Service hatch reveals, latches and ventilator louvers.
   block(.018,1.005,3.198,shade,side*.658,1.323,-1.105);
   for(let j=0;j<6;j++){
     const at=-2.433+j*.53;
     block(.019,.958,.506,paint,side*.675,1.323,at);
     block(.023,.112,.042,frame,side*.696,1.169,at+.17);
     block(.021,.047,.503,stripe,side*.69,.92,at);
   }
   for(const [z,d] of [[-2.082,1.245],[-.393,1.528]]){
     block(.037,.34,d,dark,side*.701,1.616,z);
     for(let j=0;j<4;j++)block(.052,.022,d-.049,frame,side*.737,1.499+.079*j,z).rotation.z=side*.19;
   }
   // Continuous rail around the service walkway and down the front stairs.
   block(.029,.053,5.938,safety,side*1.062,.704,0);
   const rx=side*1.003;
   for(const z of [-2.85,-2.041,-1.232,-.423,.386])rod([rx,.779,z],[rx,1.333,z],.017,frame);
   pipe([[rx,1.331,-2.852],[rx,1.331,.396],[rx,1.465,.566],[side*.883,1.465,.634]],.019);
   pipe([[side*.88,1.633,1.814],[rx,1.633,1.97],[rx,1.417,2.55],[rx,1.394,2.79],[side*.81,1.394,2.947],[side*.29,1.394,2.947],[side*.29,.78,2.947]],.019);
   rod([rx,.78,2.55],[rx,1.416,2.55]);
   rod([side*.81,.78,2.947],[side*.81,1.394,2.947]);
   for(const y of [.299,.47,.638]){
     block(.393,.048,.238,frame,side*.855,y,2.873);
     block(.39,.026,.025,safety,side*.855,y+.023,2.993);
   }
   pipe([[side*1.043,.273,2.771],[side*1.043,.272,3.026],[side*1.043,.65,3.026],[rx,.93,2.88],[rx,1.393,2.79]],.014);
   round(side*.323,.927,2.748,.109,.068,coilSteel);
   round(side*.323,.927,2.787,.081,.02,headlamp);
   round(side*.417,1.54,2.728,.052,.041,shade);
   round(side*.417,1.54,2.757,.035,.019,safety);
   // Two sprung, two-axle trucks. All running surfaces use the track's gauge and datum.
   for(const truck of [-1.875,1.875]){
     block(.091,.132,1.15,frame,side*1.117,.419,truck);
     for(const axle of [truck-.408,truck+.408]){
       const tread=round(side*trackHalfGauge,wheelY,axle,wheelR,.14,dark,'x');
       tread.name='Rail wheel tread';
       round(side*1.099,wheelY,axle,.215,.028,coilSteel,'x');
       round(side*1.12,wheelY,axle,.168,.032,dark,'x');
       block(.068,.204,.205,frame,side*1.165,wheelY,axle);
       round(side*1.207,wheelY,axle,.073,.035,trim,'x');
     }
     block(.122,.057,.452,dark,side*1.126,.278,truck);
     for(const dz of [-.118,.118]){
       round(side*1.134,.391,truck+dz,.06,.222,dark,'y');
       for(let k=0;k<4;k++)round(side*1.142,.325+k*.054,truck+dz,.07,.024,trim,'y');
     }
   }
   round(side*.7,.391,0,.207,1.808,storageSilver);
   for(const z of [-.622,.622])round(side*.7,.391,z,.219,.074,frame);
   round(side*.466,.525,3.067,.094,.268,coilSteel);
   round(side*.466,.525,3.201,.153,.06,dark);
   round(side*.466,.525,3.236,.112,.022,trim);
 }
 block(2.01,.037,.037,coilSteel,0,1.331,-2.852);
 pipe([[-.29,1.369,2.948],[0,1.306,2.956],[.29,1.369,2.948]],.011,frame);
 panel([[-.716,.619],[.716,.619],[.778,.184],[.542,.126],[-.542,.126],[-.778,.184]],.146,frame,0,0,2.861,null,.016);
 block(.29,.17,.382,dark,0,.533,3.109);
 block(.235,.219,.137,frame,-.058,.533,3.297);
 block(.106,.151,.177,coilSteel,.09,.533,3.243);
 // Only the rotors need separate transforms. Combine fixed fittings per material
 // into triangle lists so the arrival effect keeps its per-triangle edge coordinates.
 const buckets=new Map();
 for(const mesh of [...shell.children]){
   if(mesh.name==='Rail wheel tread'){mesh.position.z+=engineZ;stationTrain.add(mesh);continue;}
   mesh.updateMatrix();
   const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
   g.applyMatrix4(mesh.matrix);
   if(!buckets.has(mesh.material))buckets.set(mesh.material,[]);
   buckets.get(mesh.material).push(g);
 }
 for(const [finish,pieces] of buckets){
   const geo=new THREE.BufferGeometry();
   for(const key of ['position','normal','uv']){
     const data=new Float32Array(pieces.reduce((n,g)=>n+g.attributes[key].array.length,0));
     let offset=0;
     for(const g of pieces){const a=g.attributes[key].array;data.set(a,offset);offset+=a.length;}
     geo.setAttribute(key,new THREE.BufferAttribute(data,pieces[0].attributes[key].itemSize));
   }
   part(geo,finish,0,0,engineZ,stationTrain).name='NOVA freight locomotive body';
 }
}
buildFreightEngine();
// The train clones its own materials for the northern clipping transition.
const fanSatin=new THREE.MeshStandardMaterial({name:'Brushed locomotive aluminium',color:'#eff6fc',map:finishMap,roughnessMap:brushedRoughness,roughness:.36,metalness:.68,emissiveMap:finishMap,emissive:'#c4dfef',emissiveIntensity:.06});
function turnedEndFinish(){
 const canvas=document.createElement('canvas'),n=canvas.width=canvas.height=384;
 const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(n,n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=x+.5-n/2,dy=y+.5-n/2,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  const polish=215+Math.min(r/12,1)*(19*Math.cos(2*a-.86)+10*Math.sin(4*a+.27))+6*Math.sin(r*2.23)+3*Math.cos(r*.88);
  pixels.data.set([polish-5,polish+2,polish+7,255],(y*n+x)*4);
 }
 ctx.putImageData(pixels,0,0);
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 return new THREE.MeshStandardMaterial({name:'Spun brushed rail tanker end',map,metalness:.72,roughness:.34,emissive:'#c5d9ee',emissiveMap:map,emissiveIntensity:.04});
}
const railCap=turnedEndFinish(),endDome=new THREE.SphereGeometry(.78,40,18,0,Math.PI*2,0,Math.PI/2);
endDome.rotateX(Math.PI/2);
for(let i=0;i<endDome.attributes.position.count;i++){
 const p=endDome.attributes.position;
 endDome.attributes.uv.setXY(i,.5+p.getX(i)/1.56,.5+p.getY(i)/1.56);
}
for(const [i,z] of [-2.20,-1.41,-.62,.17].entries()){
 const housing=part(new THREE.CylinderGeometry(.346,.35,.105,40),fanSatin,0,1.9725,engineZ+z,stationTrain);
 housing.name='Locomotive fan housing';
 cyl(.306,.018,'#26304a',0,2.034,engineZ+z,stationTrain);
 part(new THREE.TorusGeometry(.314,.034,10,40),fanSatin,0,2.064,engineZ+z,stationTrain).rotation.x=Math.PI/2;
 const mount=new THREE.Group();mount.rotation.x=-Math.PI/2;mount.position.set(0,2.067,engineZ+z);stationTrain.add(mount);
 const rotor=captureFans[0].clone(true);rotor.position.set(0,0,0);rotor.scale.setScalar(.46);
 rotor.traverse(o=>{if(o.isMesh)o.material=fanSatin;});
 rotor.name='Locomotive exhaust rotor';rotor.rotation.z=i*.39;
 rotor.userData.locomotiveFan=true;rotor.userData.rotationSpeed=2.35+.17*i;mount.add(rotor);
}

const frontLocomotive=new THREE.Group();frontLocomotive.userData.isLocomotive=true;for(const child of stationTrain.children.slice(locomotiveStart))frontLocomotive.add(child);stationTrain.add(frontLocomotive);
const rearLocomotive=frontLocomotive.clone(true);rearLocomotive.rotation.y=Math.PI;rearLocomotive.position.z=6;stationTrain.add(rearLocomotive);box(.18,.12,1.6,'#42485c',0,.55,-14.3,stationTrain);stationTrain.userData.locomotiveCount=2;
const railMarking=industrialSign('Liquid LH2 Cryogenic',3.1,{maxHeight:.54,background:'#403787',ink:'#f8faff'});
const hydrogenRailTanks=[];
const handwheelMetal=new THREE.MeshStandardMaterial({name:'Tanker hatch stainless steel',color:'#a4b6c5',metalness:.8,roughness:.275,envMapIntensity:1.1});
for(let i=0;i<5;i++){const z=17-i*7;box(1.9,.2,5.8,'#5a6181',0,.5,z,stationTrain);const tank=cyl(.78,4.6,storageSilver,0,1.42,z,stationTrain);tank.rotation.x=Math.PI/2;for(const dz of[-2.3,2.3]){const end=part(endDome,railCap,0,1.42,z+dz,stationTrain);end.scale.z=.28;if(dz<0)end.rotation.y=Math.PI;}for(const dz of[-1.8,1.8]){const band=cyl(.795,.12,'#55e8cf',0,1.42,z+dz,stationTrain);band.rotation.x=Math.PI/2;tankLightRing(stationTrain,.805,1.42,z+dz);}cyl(.16,.2,handwheelMetal,0,2.26,z,stationTrain);cyl(.34,.085,fanSatin,0,2.39,z,stationTrain);
cyl(.045,.13,handwheelMetal,0,2.49,z,stationTrain);
cyl(.066,.058,handwheelMetal,0,2.565,z,stationTrain);
const handwheel=part(new THREE.TorusGeometry(.24,.03,12,48),handwheelMetal,0,2.56,z,stationTrain);
handwheel.name='Tanker hatch handwheel';handwheel.rotation.x=Math.PI/2;
for(let k=0;k<3;k++){const angle=k*Math.PI/3,dx=.23*Math.cos(angle),dz=.23*Math.sin(angle);beam([-dx,2.56,z-dz],[dx,2.56,z+dz],.021,handwheelMetal,stationTrain);}
for(const side of[-1,1]){const label=part(railMarking.geometry,railMarking.material,side*.8,1.44,z,stationTrain);label.rotation.y=side*Math.PI/2;}
box(.18,.12,1.2,'#42485c',0,.55,z+3.2,stationTrain);freightWheels(z);hydrogenRailTanks.push(tank);}
// Repeating terminal service: arrive Southbound, dwell, reverse Northbound, then wait off scene.
renderer.localClippingEnabled=true;const northTrainBoundary=new THREE.Plane(new THREE.Vector3(0,0,1),-northDistrictEdge);const trainExitTime={value:0};
function finishTrainMaterial(material){
 material.onBeforeCompile=shader=>{
  bindCitySpace(shader);shader.uniforms.exitTime=trainExitTime;
  shader.uniforms.exitZ={value:northDistrictEdge};shader.uniforms.exitDay=beachSunlight;
  // Non-indexed triangles carry a barycentric edge distance without a second model.
  shader.vertexShader='varying vec3 clayNormal; varying vec3 exitPosition; varying vec3 triangleEdge;\n'+shader.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\nclayNormal=normalMatrix*normal;exitPosition=(cityFromStage*modelMatrix*vec4(transformed,1.)).xyz;\nint corner=gl_VertexID%3; triangleEdge=corner==0?vec3(1,0,0):corner==1?vec3(0,1,0):vec3(0,0,1);');
  shader.fragmentShader='uniform float exitDay; varying vec3 clayNormal; varying vec3 exitPosition; varying vec3 triangleEdge; uniform float exitTime; uniform float exitZ;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float gap=exitPosition.z-exitZ;
   vec3 pixels=triangleEdge/max(fwidth(triangleEdge),vec3(.00001));
   if(gap<3.75){
    // The clipped end is solid clay. The colored edge overlay clears before the paint arrives.
    vec2 p=exitPosition.xy;
    float clock=exitTime*1.42;
    float lobes=sin(4.7*p.x+1.8*p.y+clock)+.79*sin(5.8*p.y-clock+.8*sin(4.*p.x+clock));
    float flecks=.43*sin(12.*p.x-9.*p.y-clock*1.8)+.22*cos(22.*p.y+13.*p.x+clock*2.3);
    float d=gap-(.171*lobes+.128*flecks)*smoothstep(.0,.55,gap);
    float edgeDist=min(pixels.x,min(pixels.y,pixels.z));
    float line=(1.-smoothstep(.09,.66,edgeDist))*(1.-smoothstep(1.32,1.72,d));
    float paint=smoothstep(2.07,2.96,d+.10*flecks);
    // Derive the line color from the lit clay, so the two gradients stay aligned
    // through the irregular front, lighting changes and both travel directions.
    vec3 tint=mix(vec3(.015,.94,.31),vec3(1.,.89,.018),smoothstep(.10,.64,d));
    tint=mix(tint,vec3(1.,.255,.009),smoothstep(.65,1.02,d));
    tint=mix(tint,vec3(1.,.048,.032),smoothstep(1.02,1.34,d));
    float light=.53+.45*max(dot(normalize(clayNormal),normalize(vec3(-.37,.83,.52))),0.);
    vec3 stone=mix(vec3(.922,.943,.965),tint,.85*(1.-smoothstep(1.34,1.78,d)));
    stone*=light*mix(.46,1.,exitDay);
    vec3 ink=stone*.48;
    vec3 glazedClay=mix(stone,ink,line*.88);
    outgoingLight=mix(glazedClay,outgoingLight,paint);
    diffuseColor.a=mix(1.,diffuseColor.a,paint);
   }
   #include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=> 'nova-train-matched-edges-7';
}
const trainMaterials=new Map();stationTrain.traverse(object=>{if(!object.isMesh)return;if(object.geometry.index)object.geometry=object.geometry.toNonIndexed();const base=object.material;if(!trainMaterials.has(base.uuid)){const material=base.clone();finishTrainMaterial(material);material.transparent=true;material.clippingPlanes=[northTrainBoundary];material.clipShadows=true;trainMaterials.set(base.uuid,material);}object.material=trainMaterials.get(base.uuid);});
// Two shared-geometry freight trains alternate visits on separate tracks.
stationTrain.userData.tankerCount=5;const secondStationTrain=stationTrain.clone(true);secondStationTrain.position.set(81.5,freightRideY,-115);secondStationTrain.visible=false;rail.add(secondStationTrain);const freightTrains=[stationTrain,secondStationTrain];
const trainFans=[];for(const train of freightTrains)train.traverse(node=>{if(node.userData.locomotiveFan)trainFans.push(node);});
const trainOffstageZ=northDistrictEdge-engineZ-3.5;
let trainLoopTime=0;const trainService={arrivalSeconds:22,dwellSeconds:7,departureSeconds:22,awaySeconds:7};
function updateTrain(dt){trainExitTime.value+=dt;
 for(const rotor of trainFans)rotor.rotation.z-=rotor.userData.rotationSpeed*dt;
 const {arrivalSeconds:a,dwellSeconds:d,departureSeconds:r,awaySeconds:w}=trainService,period=a+d+r+w,offset=a+d;trainLoopTime=(trainLoopTime+dt)%period;for(let i=0;i<freightTrains.length;i++){const train=freightTrains[i],local=(trainLoopTime+i*offset)%period;let z=trainOffstageZ,phase='away';if(local<a){const t=local/a;z=THREE.MathUtils.lerp(trainOffstageZ,-7,1-(1-t)**3);phase='arriving';}else if(local<a+d){z=-7;phase='stopped';}else if(local<a+d+r){const t=(local-a-d)/r;z=THREE.MathUtils.lerp(-7,trainOffstageZ,t*t);phase='departing';}train.position.z=z;train.visible=phase!=='away';train.userData.phase=phase;}}// Secondary East entrance and approach remain available beside the terminal wing.
// The east side opening uses the compound-wall posts; no recessed duplicate portal.
// East side entry remains genuinely open through the terminal wall.

const stationSign=industrialSign('RAILWAY TERMINAL',12.8,{maxHeight:1.23});mountedNameboard(stationSign,stationArchitecture,78.5,4.7,43.11);
// Rooftop viewing-terrace guardrails, returning neatly into the clock tower on the front edge.
function stationRoofRail(a,b){beam([a[0],7.2,a[1]],[b[0],7.2,b[1]],.045,'#a8cbdc',stationArchitecture);beam([a[0],6.72,a[1]],[b[0],6.72,b[1]],.026,'#c3dfe9',stationArchitecture);const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.35);for(let i=0;i<=count;i++){const t=i/count,x=THREE.MathUtils.lerp(a[0],b[0],t),z=THREE.MathUtils.lerp(a[1],b[1],t);box(.075,1.03,.075,'#bbd8e5',x,6.685,z,stationArchitecture);}}
stationRoofRail([71.58,35.83],[85.42,35.83]);stationRoofRail([71.58,35.9],[71.58,43.17]);stationRoofRail([85.42,35.9],[85.42,43.17]);stationRoofRail([71.65,43.17],[76.45,43.17]);stationRoofRail([80.55,43.17],[85.35,43.17]);
// Broad main staircase rises from the South plaza to the terminal concourse.
pavedBox(23,.6,10.5,'#e8f4f9',78.5,.48,38,stationArchitecture);
// One contiguous entrance staircase: no overlapping treads or extra intermediate strips.
const stationStairVertices=[],stationStairIndices=[];function stationStairQuad(a,b,c,d){const n=stationStairVertices.length/3;stationStairVertices.push(...a,...b,...c,...d);stationStairIndices.push(n,n+1,n+2,n,n+2,n+3);}for(let i=0;i<6;i++){const front=45.56-i*(2.06/6),back=45.56-(i+1)*(2.06/6),top=.28+i*.1,bottom=.18+i*.1,left=72.2,right=84.8;stationStairQuad([left,top,front],[right,top,front],[right,top,back],[left,top,back]);stationStairQuad([left,bottom,front],[right,bottom,front],[right,top,front],[left,top,front]);stationStairQuad([left,.18,front],[left,top,front],[left,top,back],[left,.18,back]);stationStairQuad([right,.18,back],[right,top,back],[right,top,front],[right,.18,front]);}const stationStairGeometry=new THREE.BufferGeometry();stationStairGeometry.setAttribute('position',new THREE.Float32BufferAttribute(stationStairVertices,3));stationStairGeometry.setIndex(stationStairIndices);stationStairGeometry.computeVertexNormals();part(stationStairGeometry,new THREE.MeshStandardMaterial({color:'#f2f9fc',roughness:.85,side:THREE.DoubleSide}),0,0,0,stationArchitecture);
for(const x of[72.2,84.8]){beam([x,1.15,45.56],[x,1.65,43.5],.04,'#b6d4e3',stationArchitecture);beam([x,1.65,43.5],[x,1.65,42.8],.04,'#b6d4e3',stationArchitecture);for(let i=0;i<4;i++){const z=45.56-i*(2.06/3),top=1.15+i*.5/3,base=.18+Math.min(6,Math.floor(i*2)+1)*.1;beam([x,base,z],[x,top,z],.025,'#b6d4e3',stationArchitecture);}for(const z of[41,42.8]){cyl(.15,3.2,'#f8faff',x,1.95,z,stationArchitecture);box(.42,.18,.42,'#d1e6f0',x,.42,z,stationArchitecture);box(.4,.1,.4,'#e8f5fb',x,3.6,z,stationArchitecture);}}
// West-side door and steps connect to the original compound-wall entrance.
const stationWestSideDoor=new THREE.Group();stationWestSideDoor.position.set(66.95,2.25,38);stationArchitecture.add(stationWestSideDoor);stationWestSideDoor.name='Station west building side door';stationWestSideDoor.userData.open=true;
const stationSideDoorLeaves=[],stationSideWindows=[],stationSideCanopies=[];
for(const [x,side]of[[67.1,-1],[89.9,1]]){const face=x+side*.15;for(const offset of[-.55,.55]){const leaf=box(.045,2.84,1.02,stationOpaqueGlass,face,2.29,38+offset,stationArchitecture);leaf.name=side<0?'West entrance glass door leaf':'East entrance glass door leaf';stationSideDoorLeaves.push(leaf);box(.065,.48,.025,'#e9f5fb',face+side*.045,1.9,38+Math.sign(offset)*.11,stationArchitecture);}for(const offset of[-1.115,0,1.115])box(.1,3.02,.065,'#c1dbe7',face,2.29,38+offset,stationArchitecture);for(const y of[.78,3.8])box(.1,.08,2.3,'#c1dbe7',face,y,38,stationArchitecture);for(const z of[34.5,35.75,40.25,41.5]){const pane=box(.025,2.7,.82,stationOpaqueGlass,face,2.6,z,stationArchitecture);pane.name='Matching station side window';stationSideWindows.push(pane);}}

for(let i=0;i<4;i++){const h=.15*(i+1);box(.25,h,2.6,'#f2f9fc',65.9+i*.25,.18+h/2,38,stationArchitecture);}const westDoorCanopy=roofBox(1.2,.15,3,'#d8edf6',66.3,4.1,38,stationArchitecture);westDoorCanopy.name='Raised west entrance canopy';stationSideCanopies.push(westDoorCanopy);
// The larger South forecourt provides a one-way entry, drop-off curb and exit.
// Straight open side approaches share the building door centreline z=31.
const stationSideEntranceZ=31,stationSideApproaches=[];
// Closed walkways meet the street flush and rise to the paved landing at each gate.
function stationFootpath(profile,centre,alongZ,name){
 const walk=new THREE.Group();walk.name=name;rail.add(walk);
 function course(lo,hi,finish,pavers){
   const shape=new THREE.Shape();
   shape.moveTo(profile[0][0],-.106);
   for(const [s,h] of profile)shape.lineTo(s,h);
   shape.lineTo(profile[profile.length-1][0],-.106);shape.closePath();
   const g=new THREE.ExtrudeGeometry(shape,{depth:hi-lo,bevelEnabled:false});
   if(alongZ){g.rotateY(-Math.PI/2);g.translate(centre+hi,0,0);}
   else g.translate(0,0,centre+lo);
   const mesh=part(g,finish,0,0,0,walk);mesh.userData.stoneFloor=pavers;
   mesh.castShadow=false;
 }
 course(-1.26,1.26,'#a2b8cd',true);
 for(const sign of [-1,1])course(sign>0?1.26:-1.4,sign>0?1.4:-1.26,'#edf5f9',false);
 return walk;
}
function stationSideWalk(points,name){
 const path=stationFootpath(points,stationSideEntranceZ,false,name);
 stationSideApproaches.push(path);
}
stationSideWalk([[61+avenueHalfWidth-rail.position.x,-.03],[stationWallLines.west,.18],[65.775,.18]],'Straight west entrance aligned with building door');
stationSideWalk([[91.125,.18],[stationWallLines.east,.18],[100.25,-.03]],'Straight east entrance aligned with building door');
for(let i=0;i<4;i++){const h=.15*(i+1);box(.25,h,2.6,'#f2f9fc',91-i*.25,.18+h/2,stationSideEntranceZ,rail);}const eastDoorCanopy=roofBox(1.2,.15,3,'#d8edf6',90.7,4.1,stationSideEntranceZ,rail);eastDoorCanopy.name='Raised east entrance canopy';stationSideCanopies.push(eastDoorCanopy);

// Straight drop-off lane with square entry and exit connections; no curved asphalt edges.
const stationDropoffPoints=[[69.5,45.8],[69.5,40.6],[89,40.6],[89,45.8]],stationDropoff=new THREE.CurvePath();for(let i=1;i<stationDropoffPoints.length;i++){const a=stationDropoffPoints[i-1],b=stationDropoffPoints[i];stationDropoff.add(new THREE.LineCurve3(new THREE.Vector3(a[0],.205,a[1]),new THREE.Vector3(b[0],.205,b[1])));}stationDropoff.updateArcLengths();
const dropOutline=new THREE.Shape();[[68.1,45.8],[70.9,45.8],[70.9,42],[87.6,42],[87.6,45.8],[90.4,45.8],[90.4,39.2],[68.1,39.2]].forEach(([x,z],i)=>i?dropOutline.lineTo(x,-z):dropOutline.moveTo(x,-z));dropOutline.closePath();const dropGeometry=new THREE.ShapeGeometry(dropOutline);dropGeometry.rotateX(-Math.PI/2);const stationDropoffSurface=part(dropGeometry,new THREE.MeshStandardMaterial({color:'#38445c',roughness:.9,side:THREE.DoubleSide}),0,.205,0,rail);stationDropoffSurface.name='Straight station drop-off road';
const lanePaintPath=new THREE.Path();lanePaintPath.moveTo(69.5,45.7);lanePaintPath.lineTo(69.5,41.35);
lanePaintPath.quadraticCurveTo(69.5,40.6,70.25,40.6);lanePaintPath.lineTo(88.25,40.6);
lanePaintPath.quadraticCurveTo(89,40.6,89,41.35);lanePaintPath.lineTo(89,45.7);
const stripeVertices=[],stripeIndices=[],paintLength=lanePaintPath.getLength();
for(let d=.15;d+.85<paintLength;d+=2.1){
 if(Math.abs(lanePaintPath.getPointAt((d+.425)/paintLength).x-78.5)<1.8)continue;
 for(let i=0;i<=6;i++){
  const t=(d+i*.85/6)/paintLength,p=lanePaintPath.getPointAt(t),v=lanePaintPath.getTangentAt(t),n=stripeVertices.length/3;
  for(const sign of [-1,1])stripeVertices.push(p.x-sign*v.y*.045,.214,p.y+sign*v.x*.045);
  if(i<6)stripeIndices.push(n,n+1,n+2,n+2,n+1,n+3);
 }
}
const laneMarkings=new THREE.BufferGeometry();laneMarkings.setAttribute('position',new THREE.Float32BufferAttribute(stripeVertices,3));laneMarkings.setIndex(stripeIndices);laneMarkings.computeVertexNormals();
const dashes=part(laneMarkings,new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide}),0,0,0,rail);dashes.name='Drop-off centre markings';dashes.castShadow=false;

for(const side of [-1,1])box(4.6,.12,.18,'#f6fcff',78.5+side*3.7,.24,38.98,rail);
stationFootpath([[38.56,.18],[39.2,.205]],78.5,true,'Terminal stair landing');
stationFootpath([[42,.205],[45,.205],[45.8,-.03]],78.5,true,'South pedestrian approach');
for(let i=-3;i<=3;i++)box(.225,.008,2.20,'#f4f9fb',78.5+i*.385,.216,40.6,rail).castShadow=false;
// Seating pockets beside the main staircase, clear of the stair and drop-off lanes.
const streetAluminum=new THREE.MeshStandardMaterial({color:'#d6d9df',metalness:.57,roughness:.33,envMapIntensity:.9});
const stationSideBenches=[];for(const x of[69.5,87.8]){const bench=new THREE.Group();bench.position.set(x,.18,37.2);rail.add(bench);box(2.2,.12,.7,'#6557f5',0,.5,0,bench);box(2.2,.65,.12,'#6557f5',0,.85,-.3,bench);for(const dx of[-.8,.8]){box(.12,.45,.5,streetAluminum,dx,.225,0,bench);beam([dx,.56,-.25],[dx,.82,-.25],.04,streetAluminum,bench);beam([dx,.56,.25],[dx,.82,.25],.04,streetAluminum,bench);beam([dx,.82,-.25],[dx,.82,.25],.055,'#55e8cf',bench);for(const end of[-.25,.25])part(new THREE.SphereGeometry(.055,12,8),'#55e8cf',dx,.82,end,bench);}stationSideBenches.push(bench);}
// The former station tree planters are omitted; planting belongs to the fresh road verges.
// Outer closure for the rail district, with a secondary East gateway.
const railBoundary=new THREE.Group();rail.add(railBoundary);
for(const [lo,hi] of[[northDistrictEdge,-4.75],[-.25,28.5],[33.5,45.4]]){boundaryBox(.22,1.65,hi-lo,'#eef7fa',stationWallLines.east,.72,(lo+hi)/2,railBoundary);box(.28,.12,hi-lo,'#c4dfe9',stationWallLines.east,1.605,(lo+hi)/2,railBoundary);}
for(const [lo,hi] of[[stationWallLines.west,67.7],[71.3,76.5],[80.5,87.2],[90.8,stationWallLines.east]]){boundaryBox(hi-lo,1.65,.22,'#eef7fa',(lo+hi)/2,.72,45.4,railBoundary);box(hi-lo,.12,.28,'#c4dfe9',(lo+hi)/2,1.605,45.4,railBoundary);}for(const x of[67.7,71.3,76.5,80.5,87.2,90.8])boundaryPost(.5,2,.5,'#f8faff',x,.9,45.4,railBoundary);for(let z=northDistrictEdge+.25;z<=45;z+=5){if(z>-5&&z<0||z>27&&z<35)continue;boundaryPost(.4,1.9,.4,'#f7fcff',stationWallLines.east,.84,z,railBoundary);}for(const z of[28.5,33.5])boundaryPost(.5,2,.5,'#f8faff',stationWallLines.east,.9,z,railBoundary);
// A tree-lined road runs beyond the new East compound wall.
// The east avenue stops at the through road. Only the coastal deck spans this T-junction.
const eastAvenue=box(3.4,.08,coastalNorthEdge-northDistrictEdge,'#38445c',104.5,-.07,(coastalNorthEdge+northDistrictEdge)/2);
eastAvenue.name='East avenue to coastal junction';
for(let z=northDistrictEdge+.6;z<48;z+=2.1)if(Math.abs(z-47.5)>3)box(.07,.02,.85,'#ffffff',104.5,-.005,z);
for(const x of[102.4,106.6])for(const [lo,hi] of(x<104.5?[[northDistrictEdge,-4.26],[-.74,29.6],[32.4,45.4]]:[[northDistrictEdge,-38.4],[-31.6,-8.4],[-1.6,21.8],[28.2,45.4]])){box(.2,.18,hi-lo,'#ffffff',x,.01,(lo+hi)/2);box(1.7,.04,hi-lo,'#85cd93',x+(x<104.5?-.95:.95),-.02,(lo+hi)/2);}
for(let z=-52;z<=43;z+=4.6){if(z>33&&z<43)continue;if(z< -4.85||z>-.15)tree(101.75,z,.78);if([-35,-5,25].every(gate=>Math.abs(z-gate)>4))tree(107.25,z,.8);}
const outerEastRoute=new THREE.CurvePath();outerEastRoute.add(new THREE.LineCurve3(new THREE.Vector3(103.7,0,-53),new THREE.Vector3(103.7,0,46)));const outerSouthTurn=[];for(let i=0;i<=24;i++){const a=Math.PI-i/24*Math.PI;outerSouthTurn.push(new THREE.Vector3(104.5+.8*Math.cos(a),0,46+.8*Math.sin(a)));}outerEastRoute.add(new THREE.CatmullRomCurve3(outerSouthTurn));outerEastRoute.add(new THREE.LineCurve3(new THREE.Vector3(105.3,0,46),new THREE.Vector3(105.3,0,-53)));const outerNorthTurn=[];for(let i=0;i<=24;i++){const a=-i/24*Math.PI;outerNorthTurn.push(new THREE.Vector3(104.5+.8*Math.cos(a),0,-53+.8*Math.sin(a)));}outerEastRoute.add(new THREE.CatmullRomCurve3(outerNorthTurn));
cars.forEach((c,i)=>{c.route=i<2?carRoute:i===2?verticalCarRoute:outerEastRoute;c.distance=c.route.getLength()*[.12,.65,.2,.15,.67][i];});

// South road ties into the North-South road and serves the main station entrance.
const coastWalk=.45,coastLampInset=1.7+coastWalk+.38;
const coastalRoad=box(173,.08,3.4,'#38445c',77.5,-.07,47.5);coastalRoad.name='Coastal road outside raised bridge';
for(let x=-41;x<163;x+=2.1)if(Math.abs(x-61)>3&&Math.abs(x-104.5)>3){const marking=box(.85,.02,.07,'#ffffff',x,southBridgeSurface(x)+.025,47.5);marking.rotation.z=Math.atan(southBridgeSlope(x));}
for(const z of[45.4,49.6])for(const [lo,hi] of(z<47.5?[[-9,58.9],[63.15,70.65],[73.45,79.65],[82.45,90.15],[92.95,102.4],[106.6,164]]:[[-9,58.9],[63.1,67.7],[71.3,76.5],[80.5,87.2],[90.8,102.4],[106.6,164]])){let ranges=[[lo,hi]];const openings=z<47.5?[...refuelGateCuts,captureGateCut]:[[47.9,55.1],[111.9,119.1]];for(const [cutLo,cutHi]of openings)ranges=ranges.flatMap(([a,b])=>b<=cutLo||a>=cutHi?[[a,b]]:[[a,Math.min(b,cutLo)],[Math.max(a,cutHi),b]].filter(([x,y])=>y>x));for(const [a,b]of ranges)box(b-a,.18,z===45.4&&a>=65.4&&b<=102.4?.20:.22,'#f8faff',(a+b)/2,.01,z);}

// Continuous coastal planting reaches the riverbanks; only water and access lanes interrupt it.
const riverEdges=[[],[]],channelVertices=river.waterSurface.geometry.attributes.position;
for(let i=0;i<channelVertices.count;i++)riverEdges[i%2].push([channelVertices.getX(i)+hydro.position.x,channelVertices.getZ(i)]);
function bridgeBankX(z,west){
 const hits=[];
 for(const edge of riverEdges)for(let i=1;i<edge.length;i++){const [x0,z0]=edge[i-1],[x1,z1]=edge[i];if(z0<=z&&z<=z1&&z1>z0)hits.push(x0+(x1-x0)*(z-z0)/(z1-z0));}
 return west?Math.min(...hits):Math.max(...hits);
}
function bridgeVerge(lo,hi,z,west){
 const positions=[],indices=[],center=z+(z<47.5?-.35:.35);
 for(let i=0;i<=12;i++){const zz=center-.9+1.8*i/12,b=bridgeBankX(zz,west);
  positions.push(west?lo:b,-.001,zz,west?b:hi,-.001,zz);
  if(i){const a=i*2-2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return part(g,'#85cd93',0,0,0);
}
const coastalPlanting=[];
function plantedStrip(lo,hi,z){if(z===44.8){for(const [a,b]of refuelGateCuts)if(lo<b&&hi>a){if(lo<a)plantedStrip(lo,a,z);if(hi>b)plantedStrip(b,hi,z);return;}}const bridgeWest=hi===-24.4||hi===-22.8,bridgeEast=lo===-20||lo===-18.4;const strip=bridgeWest||bridgeEast?bridgeVerge(lo,hi,z,bridgeWest):box(hi-lo,.04,1.8,'#85cd93',(lo+hi)/2,-.02,z+(z<47.5?-.35:.35));coastalPlanting.push(strip);for(let x=lo+1.4;x<hi-1;x+=4.5){if(Math.abs(x-58)<2||Math.abs(x-63.8)<2||Math.abs(x-101.75)<2||Math.abs(x-107.25)<2)continue;tree(x,z,.7);}}
for(const [lo,hi] of[[-42,-24.4],[-20,40.2],[43.8,58.85],[63.15,65.4],[100.2,102.4],[106.6,164]])plantedStrip(lo,hi,44.8);
for(const [lo,hi] of[[-42,-22.8],[-18.4,34.9],[42.1,58.9],[63.1,102.4],[106.6,164]]){if(lo>=29.5&&hi<=127.5)continue;const end=Math.min(hi,29.5);if(end>lo)plantedStrip(lo,end,50.2);if(hi>127.5)plantedStrip(Math.max(lo,127.5),hi,50.2);}
// The river passes visibly under the South coastal bridge before joining the sea.
function southBridgeSurface(x){if(x<=-34||x>=-9)return -.03;return -.03+2*Math.sin(Math.PI*(x+34)/25)**2;}
function southBridgeSlope(x){return x<=-34||x>=-9?0:2*Math.PI/25*Math.sin(2*Math.PI*(x+34)/25);}
const southBridgeVertices=[],southBridgeIndices=[];function coastalDeckQuad(a,b,c,d){const n=southBridgeVertices.length/3;southBridgeVertices.push(...a,...b,...c,...d);southBridgeIndices.push(n,n+1,n+2,n,n+2,n+3);}
for(let i=0;i<100;i++){const x=-34+i*.25,next=x+.25,y=southBridgeSurface(x),yn=southBridgeSurface(next);coastalDeckQuad([x,y,45.8],[x,y,49.2],[next,yn,49.2],[next,yn,45.8]);coastalDeckQuad([x,y-.24,45.8],[next,yn-.24,45.8],[next,yn-.24,49.2],[x,y-.24,49.2]);}
coastalDeckQuad([-34,-.03,45.8],[-34,-.27,45.8],[-34,-.27,49.2],[-34,-.03,49.2]);coastalDeckQuad([-9,-.03,45.8],[-9,-.03,49.2],[-9,-.27,49.2],[-9,-.27,45.8]);
const southBridgeGeometry=new THREE.BufferGeometry();southBridgeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(southBridgeVertices,3));southBridgeGeometry.setIndex(southBridgeIndices);southBridgeGeometry.computeVertexNormals();const coastalBridgeDeck=part(southBridgeGeometry,new THREE.MeshStandardMaterial({color:'#38445c',roughness:.8,side:THREE.FrontSide}),0,0,0);coastalBridgeDeck.name='Coastal bridge solid deck';coastalBridgeDeck.castShadow=true;coastalBridgeDeck.receiveShadow=true;
bridgeShoulders(coastalSpan);
for(const x of[-30,-27,-15,-12]){
  const underside=Math.min(southBridgeSurface(x-.4),southBridgeSurface(x+.4))-.24;
  const capBottom=underside-.16,base=-.45;
  for(const z of[46.2,48.8])box(.55,capBottom-base,.55,'#bed5df',x,(base+capBottom)/2,z);
  bridgeBearing(coastalSpan,x,capBottom,.8);
}
// Sand and sea appear beyond the southern coastal road.
const coastWidth=floor.geometry.parameters.width,coastCenterX=floor.position.x;const beachFinish=new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.92,metalness:0,ior:1.42});
const beachSunlight={value:1};
beachFinish.onBeforeCompile=shader=>{
 bindCitySpace(shader);shader.uniforms.beachSunlight=beachSunlight;
 shader.vertexShader='varying vec2 beachXZ;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n beachXZ=(cityFromStage*modelMatrix*vec4(transformed,1.)).xz;');
 shader.fragmentShader='uniform float beachSunlight; varying vec2 beachXZ;\nfloat sandHash(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 cell=beachXZ*12.; vec2 id=floor(cell);
 float h=sandHash(id);vec2 center=.23+.54*vec2(h,sandHash(id+27.));
 float aa=max(.02,max(fwidth(cell.x),fwidth(cell.y)));
 float grit=(1.-smoothstep(.16-aa*.4,.24+aa*.4,length(fract(cell)-center)))*(1.-smoothstep(.3,1.4,aa));
 float drift=.30*sin(beachXZ.x*.81)+.38*sin(beachXZ.x*.27+1.8)+.12*sin(beachXZ.x*2.11);
 float wet=smoothstep(58.1,63.85,beachXZ.y+drift);
 float tone=.019*sin(beachXZ.x*.75+sin(beachXZ.y*.57))*cos(beachXZ.y*.89);
 diffuseColor.rgb*=mix(vec3(.83,.69,.48),vec3(.47,.345,.205),wet*.70)*(1.+tone+grit*(h-.53)*.82);
 // Sparse quartz grains stay anchored to the sand. A different facet catches the light as the camera moves.
 vec2 patchUV=mat2(.8,.6,-.6,.8)*beachXZ*2.8;
 vec2 patchID=floor(patchUV);
 float seed=sandHash(patchID+12.4);
 vec2 offset=fract(patchUV)-.17-.66*vec2(sandHash(patchID),sandHash(patchID+9.5));
 float footprint=max(.008,max(fwidth(patchUV.x),fwidth(patchUV.y)));
 vec2 viewXZ=normalize(cameraPosition-vec3(beachXZ.x,-.03,beachXZ.y)).xz;
 float facet=dot(viewXZ,vec2(cos(seed*85.),sin(seed*85.)));
 float catchLight=pow(max(0.,cos(facet*6.+seed*38.)),5.);
 float radius=.032+.045*sandHash(patchID+19.);
 float width=max(radius,.5*footprint);
 float core=exp(-dot(offset,offset)/(width*width));
 float quartz=step(.59,seed)*core*min(1.,radius*1.55/width)*(1.-smoothstep(.27,.72,footprint));
 float sparkle=quartz*(.27+2.7*catchLight)*beachSunlight;

 `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.94,.25,wet);')
 .replace('#include <opaque_fragment>', 'outgoingLight+=vec3(1.,.96,.79)*sparkle;\n#include <opaque_fragment>');
};
const coastalSand=box(coastWidth,.17,13,beachFinish,coastCenterX,-.115,57.5);coastalSand.name='Full-width coastal sand';const seaMaterial=waterMaterial.clone();seaMaterial.side=THREE.FrontSide;seaMaterial.forceSinglePass=true;const sea=part(new THREE.PlaneGeometry(coastWidth,42.24),seaMaterial,coastCenterX,.08,85.12);sea.rotation.x=-Math.PI/2;sea.castShadow=false;sea.renderOrder=-10;
const waterSection=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.39,side:THREE.DoubleSide,vertexColors:true});
function seaCut(width,height,side=false,edgeDepth=0){
 const g=new THREE.PlaneGeometry(width,height,side?32:1),col=[];
 for(let i=0;i<g.attributes.position.count;i++){
  const depth=side?21.12-g.attributes.position.getX(i):edgeDepth;
  const color=new THREE.Color('#8edfd5').lerp(new THREE.Color('#65b6d5'),THREE.MathUtils.smoothstep(depth,-1,14));
  color.lerp(new THREE.Color('#375981'),THREE.MathUtils.smoothstep(depth,7,41));col.push(...color.toArray());
 }
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
}
for(const x of [coastCenterX-coastWidth/2,coastCenterX+coastWidth/2]){
 const cut=part(seaCut(42.24,.28,true),waterSection,x,-.06,85.12);
 cut.rotation.y=Math.PI/2;cut.castShadow=false;
}
for(const [z,height]of[[106.24,.28],[64,.11]])part(seaCut(coastWidth,height,false,z-64),waterSection,coastCenterX,.08-height/2,z).castShadow=false;
// Three small working fishing boats gather offshore from the river mouth.
// One shared, smooth launch hull. The axes are +X forward, +Y up.
const marineCabWindowMaterial=new THREE.MeshStandardMaterial({color:'#487b93',roughness:.35,emissive:'#ffe3a6',emissiveIntensity:.02});
function launchModel(){
 const model=new THREE.Group(),fittings=new THREE.Group(),N=96,turn=Math.PI*2;
 const contour=[];
 function trace(points){
  for(let i=1;i<points.length;i++)contour.push(...points[i-1],...points[i]);
 }
 const cream='#f5f8f7',navy='#273759',blue='#355585',rubber='#162537',coral='#f35464',shell='#ff997d',trim='#ffbf96';
 // Loft flared sections through the waterline, following the sheer up to the bow.
 function hullPoint(a,r,y,lift=1){
  const u=Math.cos(a),v=Math.sin(a),curve=.29*Math.max(0,u)**4+.065*Math.max(0,-u)**3;
  return new THREE.Vector3(2.26*u*r,y+curve*lift,.929*v*(1-.23*u+.28*u*u)*r);
 }
 function skin(rings,paint,cap=false){
  const v=[],idx=[];
  rings.forEach(([r,y,h],j)=>{
   for(let i=0;i<N;i++){
    v.push(...hullPoint(i*turn/N,r,y,h).toArray());
    if(j){const k=(j-1)*N+i,m=(j-1)*N+(i+1)%N;idx.push(k,k+N,m,m,k+N,m+N);}
   }
  });
  if(cap){const c=v.length/3;v.push(0,rings.at(-1)[1],0);for(let i=0;i<N;i++)idx.push(c,c-N+(i+1)%N,c-N+i);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();part(g,paint,0,0,0,fittings);
 }
 skin([[.15,-.56,0],[.54,-.42,.05],[.77,-.23,.22],[.874,.04,.36],[.9,.175,.43]],'#df425b');
 skin([[.9,.175,.43],[.914,.185,.44],[.917,.21,.45],[.912,.224,.46]],blue);
 skin([[.912,.224,.46],[.959,.41,.72],[.992,.61,.95],[1,.69,1]],cream);
 skin([[1,.69,1],[1.012,.701,1],[1.018,.724,1],[1.013,.751,1],[1,.765,1],[.956,.765,1],[.948,.747,1],[.949,.68,1]],blue);
 skin([[.949,.68,1],[.88,.659,.43],[.72,.656,.04],[.55,.656,0]],'#bcd6df',true);
 // Radius the edges of the wheelhouse and the lip above its windscreen.
 function cabin(w,h,d,r,c,x,y,z=0){
  const b=Math.min(.027,r*.4,h*.27),u=w/2-b,v=d/2-b,s=new THREE.Shape();
  s.moveTo(-u+r,-v);s.lineTo(u-r,-v);s.quadraticCurveTo(u,-v,u,-v+r);s.lineTo(u,v-r);s.quadraticCurveTo(u,v,u-r,v);
  s.lineTo(-u+r,v);s.quadraticCurveTo(-u,v,-u,v-r);s.lineTo(-u,-v+r);s.quadraticCurveTo(-u,-v,-u+r,-v);
  const g=new THREE.ExtrudeGeometry(s,{depth:h-2*b,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:8});
  g.rotateX(-Math.PI/2);part(g,c,x,y-h/2+b,z,fittings);
  // Preserve the rolled edges in the line view, where smooth bevels have no hard crease.
  const boundary=s.getPoints(8);
  const levels=h>.1?[y-h/2+b,y+h/2-b]:[y];
  for(const level of levels)trace(boundary.map(p=>[x+p.x*(1+b/u),level,z-p.y*(1+b/v)]));
 }
 const drum=(r,h,c,x,y,z=0)=>part(new THREE.CylinderGeometry(r,r,h,36),c,x,y,z,fittings);
 const ring=(r,t,c,x,y,z)=>part(new THREE.TorusGeometry(r,t,10,36),c,x,y,z,fittings);
 const wheelhouse=-.22;
 cabin(2.12,.55,1.22,.115,shell,wheelhouse,.924);
 cabin(2.17,.065,1.265,.11,trim,wheelhouse,1.188);
 cabin(.98,.53,1.16,.12,shell,.325,1.443);
 cabin(.964,.34,1.19,.105,navy,.365,1.465);
 cabin(.925,.289,1.203,.095,marineCabWindowMaterial,.393,1.465);
 for(const z of [-.432,0,.432])box(.045,.332,.036,navy,.861,1.464,z,fittings);
 cabin(1.195,.105,1.364,.15,blue,.345,1.724);
 cabin(1.11,.028,1.29,.13,navy,.345,1.668);
 drum(.125,.055,navy,.59,1.8);drum(.092,.1,coral,.59,1.871);
 part(new THREE.SphereGeometry(.092,20,10),cream,.59,1.918,0,fittings).scale.y=.49;
 for(const side of [-1,1]){
  box(.037,.339,.035,navy,.253,1.466,side*.606,fittings);
  for(const x of [-1.02,-.688,-.356]){
   ring(.103,.021,navy,x,.948,.616*side);
   const pane=drum(.094,.031,marineCabWindowMaterial,x,.948,side*.62);pane.rotation.x=Math.PI/2;
  }
  for(const [a,y] of [[.745,.635],[1.028,.555],[1.27,.521]]){
   const p=hullPoint(side*a,.977,y,.43),rim=hullPoint(side*a,1.006,.73);
   const n=hullPoint(side*(a+.002),1,0,0).sub(hullPoint(side*(a-.002),1,0,0)).normalize();
   const outward=new THREE.Vector3(n.z,0,-n.x).multiplyScalar(side);
   p.addScaledVector(outward,.075);rim.addScaledVector(outward,.026);
   const tyre=ring(.147,.042,rubber,p.x,p.y,p.z);
   tyre.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),outward);
   beam(rim.toArray(),[p.x,p.y+.14,p.z],.019,navy,fittings);
   beam(rim.toArray(),hullPoint(side*a,.96,.746).toArray(),.016,navy,fittings);
  }
  lifebelt(.087,.926,side*.664,false);
  beam([-.52,1.19,side*.36],[-.61,2.38,side*.36],.013,navy,fittings);
  drum(.045,.13,blue,-.52,1.27,side*.36);
  for(const x of [1.31,-1.61]){drum(.045,.137,navy,x,.738,.355*side);drum(.069,.035,blue,x,.814,.355*side);}
 }
 function lifebelt(x,y,z,front){
  for(const r of [.12,.2])trace(Array.from({length:45},(_,i)=>{
   const a=i*turn/44;return front?[x+.021,y+r*Math.sin(a),r*Math.cos(a)]:[x+r*Math.cos(a),y+r*Math.sin(a),z+Math.sign(z)*.021];
  }));
  for(let i=0;i<4;i++)for(const white of [false,true]){
   const arc=white?.45:Math.PI/2-.45,a=i*Math.PI/2+.56+(white?0:.45);
   const geo=new THREE.TorusGeometry(.16,.044,12,white?5:12,arc);geo.rotateZ(a);
   if(front)geo.rotateY(Math.PI/2);part(geo,white?cream:coral,x,y,z,fittings);
  }
 }
 lifebelt(.858,.93,0,true);
 for(const [rad,lo,hi,c] of [[.296,1.201,1.29,navy],[.239,1.29,1.51,cream],[.24,1.51,1.69,coral],[.239,1.69,1.99,cream],[.24,1.99,2.16,coral],[.272,2.16,2.216,blue],[.225,2.216,2.222,rubber]])drum(rad,hi-lo,c,-.85,(lo+hi)/2);
 ring(.234,.037,blue,-.85,2.219,0).rotation.x=Math.PI/2;
 beam([-1.79,.71,0],[-1.84,1.42,0],.017,navy,fittings);
 // A small swallowtail at the stern.
 const flag=new THREE.Shape();flag.moveTo(0,0);flag.lineTo(-.46,.03);flag.lineTo(-.33,-.107);flag.lineTo(-.46,-.24);flag.lineTo(0,-.268);flag.closePath();
 part(new THREE.ExtrudeGeometry(flag,{depth:.014,bevelEnabled:false}),blue,-1.84,1.383,-.007,fittings);
 box(.064,.263,.02,coral,-1.972,1.381-.131,0,fittings);
 // Bake the static fittings once. All seven moving hulls share just two draws apiece.
 for(const glass of [false,true]){
  const xyz=[],norm=[],colors=[],index=[];
  for(const m of fittings.children){
   if((m.material===marineCabWindowMaterial)!==glass)continue;
   m.updateMatrix();const g=m.geometry.applyMatrix4(m.matrix),p=g.attributes.position,offset=xyz.length/3;
   xyz.push(...p.array);norm.push(...g.attributes.normal.array);
   if(!glass)for(let i=0;i<p.count;i++)colors.push(...m.material.color.toArray());
   for(let i=0;i<(g.index?.count??p.count);i++)index.push(offset+(g.index?g.index.getX(i):i));
   g.dispose();
  }
  const geo=new THREE.BufferGeometry();geo.setIndex(index);geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
  if(!glass)geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const finish=glass?marineCabWindowMaterial:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.405,metalness:.065,clearcoat:.36,clearcoatRoughness:.25});
  const batch=part(geo,finish,0,0,0,model);
  batch.name=glass?'Launch glazing':'Launch hull and fittings';
  if(!glass)geo.userData.outlineProfile=contour;
 }
 return model;
}
const launch=launchModel(),fishingBoats=[];groups.fishing=new THREE.Group();scene.add(groups.fishing);
for(const [i,x,z,heading]of[[0,-18,68,.3],[1,-9,72,-.8],[2,-27,74,.9]]){
 const boat=launch.clone();boat.name='River launch '+(i+1);boat.scale.set(.80,.87,.78);
 boat.position.set(x,0,z);boat.rotation.y=heading;groups.fishing.add(boat);fishingBoats.push({group:boat,x,z,heading,phase:i*2.1});
}
function updateFishingBoats(now){const t=now*.001;for(const boat of fishingBoats){const a=t*.035+boat.phase;boat.group.userData.speed=.035*Math.hypot(.65*Math.sin(a),.45*Math.cos(a));boat.group.position.set(boat.x+.65*(Math.cos(a)-Math.cos(boat.phase)),Math.sin(t*.75+boat.phase)*.055,boat.z+.45*(Math.sin(a)-Math.sin(boat.phase)));boat.group.rotation.set(Math.sin(t*.6+boat.phase)*.03,Math.atan2(-.45*Math.cos(a),-.65*Math.sin(a)),Math.sin(t*.65+boat.phase)*.02);}}

// Coastal wildlife uses the same water level and clock as the working launches.
const shoreLife=new THREE.Group();shoreLife.name='River mouth fishing';groups.fishing.add(shoreLife);
const shoals=[
 [-13.9,65.67,2.4,.84,0,'coast'],[-4.3,68.5,2.65,1.7,0,'coast'],[-23.6,69.6,2.45,1.3,0,'coast'],
 [-47,73,5,2.85,0,'coast'],[18,70.5,4.5,2.3,0,'coast'],
 [-53.35,-10.89,1.91,1.34,0,'reservoir'],[-52.98,-6.99,1.52,1.01,1,'reservoir'],
 [6.42,0,2.15,1.5,0,'channel'],[16.5,0,2.47,.75,1,'channel'],
 [35,0,2.58,.78,0,'channel'],[53,0,2.4,.75,1,'channel'],
 [river.getLength()-6.3,0,2.04,.81,0,'shallows']
];
const reefTints=[
 ['#154762','#228a9d','#a6e2e7','#e7faf7'],
 ['#c8481b','#ffad29','#ffe278','#fff0d1'],
 ['#ac234b','#f66662','#ffbb8e','#ffefdb'],
 ['#493180','#8066d9','#a6c5fc','#e4f2ff']
];
function makeFishGeometry(tail,tint){
 const pos=[],colors=[];
 function tri(a,b,c,color){
  pos.push(...a,...b,...c);
  const tint=new THREE.Color(color);
  for(let k=0;k<3;k++)colors.push(tint.r,tint.g,tint.b);
 }
 const [deep,blue,silver,belly]=tint;
 if(tail){
  for(const s of [-1,1]){
   const root=[.02,0,0],tip=[-.255,.173*s,0],fork=[-.165,0,0],base=[-.065,.044*s,0];
   for(const side of [-1,1]){
    const lobe=[-.103,.065*s,.027*side];
    tri(root,base,lobe,blue);tri(base,tip,lobe,deep);
    tri(tip,fork,lobe,deep);tri(fork,root,lobe,blue);
   }
  }
 }else{
  const sections=[[-.30,.03,.024],[-.18,.092,.053],[.065,.146,.093],[.235,.116,.079],[.35,.049,.037],[.38,.008,.005]];
  const point=([x,h,w],k)=>[x,h*Math.cos(k*Math.PI/4),w*Math.sin(k*Math.PI/4)];
  for(let i=1;i<sections.length;i++)for(let k=0;k<8;k++){
   const a=sections[i-1],b=sections[i],color=[deep,blue,silver,belly,belly,silver,blue,deep][k];
   tri(point(a,k),point(b,k),point(a,k+1),color);tri(point(b,k),point(b,k+1),point(a,k+1),color);
  }
  tri([-.13,.09,0],[-.095,.21,0],[.075,.12,0],deep);
  for(const s of [-1,1]){
   tri([.12,.01,s*.088],[-.1,-.046,s*.18],[.018,-.028,s*.08],blue);
   for(let j=0;j<8;j++){
    const eye=i=>[.246+.022*Math.cos(i*Math.PI/4),.033+.022*Math.sin(i*Math.PI/4),s*.078];
    tri([.246,.033,s*.078],eye(j),eye(j+1),'#142c43');
   }
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.scale(1,.76,1);g.computeVertexNormals();
 return g;
}
// Keep fish at the same physical scale through the shallows, offshore and in the nets.
// The largest fork and dorsal fin fit between the sand at -.03 and water at .08.
const fishScaleRange=[.308,.346];
const fishColours=reefTints.map(tint=>[makeFishGeometry(false,tint),makeFishGeometry(true,tint)]);
const fishFinish=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.36,metalness:.13});
const submergedFish=fishFinish.clone();submergedFish.transparent=true;submergedFish.opacity=.8;submergedFish.forceSinglePass=true;
const schoolsByColour=fishColours.map(([body,fin],colour)=>{
 const count=shoals.filter(s=>s[4]===colour).length*6;
 if(!count)return {units:[],used:0};
 const units=[body,fin].map(geo=>{
  const unit=new THREE.InstancedMesh(geo,submergedFish,count);
  unit.instanceMatrix.setUsage(THREE.DynamicDrawUsage);unit.frustumCulled=false;unit.renderOrder=-9;shoreLife.add(unit);
  return unit;
 });
 return {units,used:0};
});
const schoolBatches=shoals.map(s=>{
 const batch=schoolsByColour[s[4]];
 const first=batch.used;batch.used+=6;
 return {first,units:batch.units};
});
const swimmer=new THREE.Object3D(),tailPose=new THREE.Object3D();tailPose.position.x=-.29;
// The reservoir and river use separate heights. Channel coordinates are distances
// along the same curve that defines the banks, so each shoal rounds the bends.
const flowLength=river.getLength(),channelPath=river.getSpacedPoints(512);
function placeChannelFish(distance,lateral){
 const u=distance/flowLength*(channelPath.length-1),k=Math.floor(u);
 const a=channelPath[k],b=channelPath[k+1],heading=Math.atan2(b.z-a.z,b.x-a.x);
 swimmer.position.lerpVectors(a,b,u-k);
 swimmer.position.x+=hydro.position.x-lateral*Math.sin(heading);
 swimmer.position.z+=lateral*Math.cos(heading);
 swimmer.rotation.y-=heading;
}
function swimCoast(t){
 for(let school=0;school<shoals.length;school++){
  const {first,units:[shoalBodies,shoalTails]}=schoolBatches[school];
  const [cx,cz,w,d,,habitat]=shoals[school],sense=school%2===0?1:-1;
  const [small,large]=fishScaleRange;
  for(let j=0;j<6;j++){
   const i=school*6+j,phase=1.37*i,beat=t*(5.1+.24*(i%5))+phase;
   const wave=Math.sin(beat),a=school*1.46+sense*(t*(.76/w)+.09*Math.sin(t*.78+school)-.45*Math.floor(j/2)-(j%2)*.22);
   const r=(j%2 ? .75 : 1.14)+.05*Math.sin(t*.8+phase),size=THREE.MathUtils.lerp(small,large,(i%5)/4);
   swimmer.position.set(cx+r*w*Math.cos(a),-.168+.039*Math.sin(t*1.12+phase),cz+r*d*Math.sin(a));
   swimmer.rotation.set(0,Math.atan2(-sense*d*Math.cos(a),-sense*w*Math.sin(a))+.068*wave,.022*Math.sin(t+phase),'YXZ');
   if(habitat==='reservoir'){
    swimmer.position.y=3.425+.004*Math.sin(t+phase);
   }else if(habitat==='channel'||habitat==='shallows'){
    placeChannelFish(swimmer.position.x,swimmer.position.z);
    // Leave clearance for the dorsal fin and the fork of the tail at both extremes.
    swimmer.position.y=habitat==='shallows' ? .0205+.0014*Math.sin(t+phase) : -.016+.005*Math.sin(t+phase);
   }
   swimmer.scale.setScalar(size);
   swimmer.updateMatrix();shoalBodies.setMatrixAt(first+j,swimmer.matrix);
   tailPose.rotation.y=.52*Math.sin(beat-.65);tailPose.updateMatrix();
   tailPose.matrix.premultiply(swimmer.matrix);shoalTails.setMatrixAt(first+j,tailPose.matrix);
  }
 }
 for(const batch of schoolsByColour)for(const unit of batch.units)unit.instanceMatrix.needsUpdate=true;
}

// Only the three river launches have stern davits. The harbour patrols use the bare launch.
const fishingRigs=[];
function fishingRig(boat,index){
 const hull=boat.group,rig=new THREE.Group();hull.add(rig);rig.name='Stern lift net';
 const steel='#3b5970',rope='#223950',trim='#f0ae46',cream='#f3efd9',coral='#fa6348';
 const x=-3.34;
 for(const s of [-1,1]){
  beam([-1.54,.72,.52*s],[-2.07,2.12,.45*s],.058,steel,rig);
  beam([-2.04,.765,.22*s],[-2.07,2.12,.45*s],.038,steel,rig);
  beam([-2.07,2.12,.45*s],[x,2.57,0],.044,trim,rig);
  beam([-2.06,1.67,.44*s],[x,2.57,0],.018,steel,rig);
 }
 beam([-2.07,2.12,-.5],[-2.07,2.12,.5],.051,steel,rig);
 beam([-1.98,.95,-.36],[-1.98,.95,.36],.098,trim,rig);
 const sheave=cyl(.113,.11,steel,x,2.55,0,rig);sheave.rotation.x=Math.PI/2;
 const hoist=cyl(.021,1,rope,x,1.8,0,rig);
 const bag=new THREE.Group();rig.add(bag);bag.position.x=x;
 const rim=part(new THREE.TorusGeometry(1,.033,7,40),steel,0,0,0,bag);rim.rotation.x=Math.PI/2;
 for(let i=0;i<12;i++){
  const a=Math.PI*i/6,px=Math.cos(a),pz=Math.sin(a);
  const cork=part(new THREE.SphereGeometry(.074,9,6),i%2?cream:coral,px,0,pz,bag);
  cork.scale.set(.79,.81,1.38);cork.rotation.y=-a;
  if(i%3===0)beam([px,0,pz],[0,.84,0],.017,rope,bag);
 }
 // Two interlaced diagonal runs follow a weighted bowl instead of a flat grid.
 const web=[],levels=[1,.975,.927,.837,.723,.587,.402,.203,0],steps=24;
 function knot(k,j){
  const u=k*Math.PI*2/steps,r=levels[j];
  return [r*Math.cos(u),-.955*Math.sin(j*Math.PI/16),r*Math.sin(u)];
 }
 for(let j=0;j<8;j++)for(let k=0;k<steps;k++)for(const d of [-.5,.5]){
  const l=k+j%2*.5;
  web.push(...knot(l,j),...knot(l+d,j+1));
 }
 const netGeo=new THREE.BufferGeometry();netGeo.setAttribute('position',new THREE.Float32BufferAttribute(web,3));
 const webbing=new THREE.LineSegments(netGeo,new THREE.LineBasicMaterial({color:'#113d55',transparent:true,opacity:.8,depthWrite:false}));
 webbing.renderOrder=-6;bag.add(webbing);
 // The launch has different length, height and beam scales. Cancel those for the catch.
 const catchGroup=new THREE.Group();bag.add(catchGroup);catchGroup.name='Net catch';
 catchGroup.scale.set(1/hull.scale.x,1/hull.scale.y,1/hull.scale.z);
 const catchFish=[],netFish=wetFish.clone();
 for(let j=0;j<4;j++){
  const fish=new THREE.Group();catchGroup.add(fish);
  const [body,fin]=fishColours[(j+index)%3];
  part(body,netFish,0,0,0,fish);
  const tail=part(fin,netFish,-.29,0,0,fish);
  fish.scale.setScalar(THREE.MathUtils.lerp(...fishScaleRange,j/3));
  catchFish.push({fish,tail});
 }
 const wake=part(new THREE.RingGeometry(.972,1,48),new THREE.MeshBasicMaterial({color:'#e3ffff',transparent:true,opacity:.6,depthWrite:false}),0,.096,0,shoreLife);
 wake.castShadow=false;wake.rotation.x=-Math.PI/2;
 const centre=new THREE.Vector3();
 fishingRigs.push(t=>{
  const p=(t+index*5)%15;
  const lift=THREE.MathUtils.smoothstep(p,4.2,7.4)*(1-THREE.MathUtils.smoothstep(p,10.1,13.3));
  // Keep the rim at the water when the hull bobs. The bridle stays taut on the way up.
  const low=(.065-hull.position.y-x*hull.scale.x*Math.sin(hull.rotation.z))/hull.scale.y;
  bag.position.y=THREE.MathUtils.lerp(low,1.45,lift);
  const dry=THREE.MathUtils.smoothstep(lift,.08,.66);
  webbing.material.opacity=.27+.56*dry;netFish.opacity=.56+.435*dry;
  const join=bag.position.y+.84;
  hoist.scale.y=2.55-join;hoist.position.y=(2.55+join)*.5;
  for(let j=0;j<catchFish.length;j++){
   const {fish,tail}=catchFish[j],a=j*Math.PI/2+t*.61+index;
   const flop=Math.sin(t*9.4+2*j),radius=.302+.08*(j%2);
   fish.position.set(radius*Math.cos(a),-.67+j*.134+.033*flop,radius*Math.sin(a)).multiply(hull.scale);
   fish.rotation.set(.27*Math.sin(a+t*4),-a-Math.PI/2,.18*flop,'YXZ');
   tail.rotation.y=.55*Math.sin(t*11+j);
  }
  centre.set(x*hull.scale.x,bag.position.y*hull.scale.y,0).applyQuaternion(hull.quaternion).add(hull.position);
  wake.position.x=centre.x;wake.position.z=centre.z;
  const cycle=(t*.83+index*.4)%1;
  wake.scale.setScalar(.8+.55*cycle);wake.material.opacity=.69*(1-cycle)*(1-lift);
  wake.visible=lift<.88;
 });
}
const wetFish=fishFinish.clone();wetFish.transparent=true;wetFish.opacity=.94;wetFish.forceSinglePass=true;
fishingBoats.forEach(fishingRig);

// Ocean models share a shallow-water finish and render through the translucent sea.
// Water in this miniature is translucent and has no depth writes. Shade each
// patch of the swimmer at its own depth, even when just the dorsal fin is dry.
function swimmerFinish(mat){
 mat.onBeforeCompile=shader=>{
  bindCitySpace(shader);
  shader.vertexShader='varying float diveDepth;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   diveDepth=.08-(cityFromStage*modelMatrix*vec4(transformed,1.)).y;
   #include <project_vertex>
  `);
  shader.fragmentShader='varying float diveDepth;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float wet=smoothstep(-.009,.074,diveDepth);
   float depth=smoothstep(.01,.78,diveDepth);
   // Feather the underwater contour and veil fine detail with scattered blue light.
   float facing=abs(dot(normal,normalize(vViewPosition)));
   float edge=smoothstep(.03,.37+.37*depth,facing);
   vec3 haze=mix(vec3(.027,.176,.244),vec3(.015,.104,.172),depth);
   outgoingLight=mix(outgoingLight,haze,wet*(.15+.48*depth));
   diffuseColor.a=mix(1.,(.83-.51*depth)*mix(.12,1.,edge),wet);
   #include <opaque_fragment>
  `);
 };
 mat.customProgramCacheKey=()=> 'nova-swimmer-waterline';
 return mat;
}
const seaPaint=new Map(),swimmerBody=swimmerFinish(wetFish.clone());
function oceanPiece(parent,geo,colour,x=0,y=0,z=0){
 if(!seaPaint.has(colour))seaPaint.set(colour,new THREE.MeshStandardMaterial({
  color:colour,roughness:.42,metalness:.025,transparent:true,opacity:.91,side:THREE.DoubleSide,forceSinglePass:true
 }));
 const paint=seaPaint.get(colour);
 if(!paint.userData.swimmer){swimmerFinish(paint);paint.userData.swimmer=true;}
 const mesh=part(geo,paint,x,y,z,parent);
 mesh.renderOrder=-8;mesh.castShadow=false;
 return mesh;
}
function marineOval(parent,colour,x,y,z,rx,ry,rz){
 const m=oceanPiece(parent,new THREE.SphereGeometry(1,16,10),colour,x,y,z);
 m.scale.set(rx,ry,rz);return m;
}
// Rounded tapered foils, swept from the root to the tip.
function foil(parent,colour,points,vertical=false){
 const vertices=[],indices=[],n=10;
 points.forEach(([x,y,z,w,h],i)=>{
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n,d=h*Math.sin(a);
   vertices.push(x+w*Math.cos(a),y+(vertical?0:d),z+(vertical?d:0));
   if(i){const k=(i-1)*n+j,l=(i-1)*n+(j+1)%n;indices.push(k,l,k+n,l,l+n,k+n);}
  }
 });
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
 return oceanPiece(parent,geo,colour);
}

function dolphinModel(root){
 const back='#477798',sides='#75a5ba',cream='#d4ebee',ink='#182f44';
 // Vary the girth from the tail stock through the melon down to the beak.
 const rings=[[-1.1,-.01,.047,.053],[-.92,-.004,.085,.066],[-.66,0,.143,.11],[-.37,.01,.203,.166],[-.12,.011,.253,.22],[.19,.026,.277,.244],[.45,.034,.272,.245],[.69,.04,.237,.203],[.83,.038,.187,.168],[.922,.012,.134,.122],[.965,-.041,.076,.101],[1.13,-.036,.061,.074],[1.234,-.021,.043,.05],[1.266,-.017,.005,.006]];
 const pos=[],idx=[],col=[],n=20;
 rings.forEach(([x,y,h,w],i)=>{
  for(let j=0;j<n;j++){
   const a=j*Math.PI*2/n,up=Math.cos(a);
   pos.push(x,y+h*up,w*Math.sin(a));
   const c=new THREE.Color(up>.14?back:up>-.33?sides:cream);
   col.push(c.r,c.g,c.b);
   if(i){const k=(i-1)*n+j,l=(i-1)*n+(j+1)%n;idx.push(k,l,k+n,l,l+n,k+n);}
  }
 });
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 g.setIndex(idx);g.computeVertexNormals();
 const body=part(g,swimmerBody,0,0,0,root);body.renderOrder=-8;body.castShadow=false;
 const flukes=new THREE.Group();root.add(flukes);flukes.position.x=-1.1;
 for(const s of [-1,1]){
  foil(flukes,back,[[0,0,0,.074,.041],[-.043,.01,.135*s,.134,.043],[-.118,.022,.304*s,.099,.032],[-.24,.025,.483*s,.003,.004]]);
  foil(root,back,[[.405,-.087,.156*s,.128,.055],[.352,-.119,.263*s,.144,.046],[.237,-.158,.382*s,.096,.036],[.015,-.2,.539*s,.003,.004]]);
  marineOval(root,ink,.812,.045,.174*s,.037,.031,.022);
  marineOval(root,'#fbfeff',.825,.059,.19*s,.01,.01,.008);
  marineOval(root,'#2c526b',1.071,-.046,.071*s,.155,.009,.009).rotation.z=.102;
 }
 foil(root,back,[[-.136,.16,0,.215,.057],[-.145,.27,0,.174,.042],[-.162,.361,0,.108,.035],[-.216,.46,0,.059,.02],[-.312,.551,0,.004,.003]],true);
 marineOval(root,'#2c526b',.547,.295,0,.04,.012,.04);
 return beat=>{
  // Bend the skin continuously toward the flukes in the vertical plane.
  for(let k=0;k<6*n;k++){
   const weight=Math.max(0,(-pos[3*k]-.13)/.97);
   g.attributes.position.setY(k,pos[3*k+1]+weight*weight*.175*beat);
  }
  g.attributes.position.needsUpdate=true;g.computeVertexNormals();
  flukes.position.y=.175*beat-.01;flukes.rotation.z=-.37*beat;
 };
}
// Two long, meandering passes through the southern water. Turn well before
// the patrol route at x=39.9 and stay offshore of the fishing launches.
const dolphinRoute=new THREE.CatmullRomCurve3([
 [-10,86],[7,81.8],[19,82.2],[26,86],[27,93],[21,98.5],[10,99],
 [-10,95.4],[-32,100],[-51,97.2],[-61,93.3],[-63,87],[-58,81.8],
 [-48,80.8],[-29,84.2]
].map(([x,z])=>new THREE.Vector3(x,0,z)),true,'centripetal');
dolphinRoute.arcLengthDivisions=1200;
const dolphinDistance=dolphinRoute.getLength(),podTangent=new THREE.Vector3();
function podPosition(target,t,lane=0){
 // Sample by distance so the family glides through the long spans and the bends.
 const travelled=2.52*t+1.16*Math.sin(.31*t)+.58*Math.sin(.62*t);
 const u=THREE.MathUtils.euclideanModulo(travelled,dolphinDistance)/dolphinDistance;
 dolphinRoute.getPointAt(u,target);
 if(lane){
  dolphinRoute.getTangentAt(u,podTangent);
  target.x-=lane*podTangent.z;target.z+=lane*podTangent.x;
 }
 return target;
}
const pod=[];
function addDolphin(name,size,lane,delay,phase){
 const dolphin=new THREE.Group();dolphin.name=name;dolphin.scale.setScalar(size);
 shoreLife.add(dolphin);
 const stroke=dolphinModel(dolphin),seaSpray=new THREE.Group();
 seaSpray.name=name+' ripples';seaSpray.scale.setScalar(size);shoreLife.add(seaSpray);
 const foam=new THREE.MeshBasicMaterial({color:'#eeffff',transparent:true,opacity:.77,depthWrite:false});
 const droplets=new THREE.InstancedMesh(new THREE.SphereGeometry(.032,6,4),foam,14);
 droplets.frustumCulled=false;seaSpray.add(droplets);
 const rings=[0,1].map(i=>{
  const m=part(new THREE.RingGeometry(.935,1,42),foam,0,.002*i,0,seaSpray);
  m.rotation.x=-Math.PI*.5;m.castShadow=false;return m;
 });
 const sprayPose=new THREE.Object3D(),previous=new THREE.Vector3(),next=new THREE.Vector3();
 const airTime=Math.sqrt(size),stride=.16,breachPeriod=8.9;
 function swim(t){
  const clock=t-delay;
  const beat=Math.sin(t*(5.47/airTime)+phase);
  const tau=(clock-breachPeriod*Math.round(clock/breachPeriod))/airTime;
  // A ballistic leap blends into a shallow recovery and then a full dive.
  // The slower submerged stroke keeps the entire fin below the water at depth.
  const angle=clock*(Math.PI*2/breachPeriod);
  const glide=-.51+.119*Math.cos(angle*2+.18*phase)+.098*Math.cos(angle);
  const glideSpeed=-(.238*Math.sin(angle*2+.18*phase)+.098*Math.sin(angle))*Math.PI*2/breachPeriod;
  const arc=1.12-2.36*tau*tau;
  const gap=arc-glide,transition=Math.sqrt(gap*gap+.072);
  const airborne=.5*(1+gap/transition);
  const lift=.5*(arc+glide+transition);
  const vertical=-4.72*tau*airTime*airborne+size*glideSpeed*(1-airborne);
  // Face the actual path of each swimmer, including the offset on either side of the calf.
  const p=podPosition(dolphin.position,clock,lane);
  podPosition(previous,clock-stride,lane);podPosition(next,clock+stride,lane);
  const vx=(next.x-previous.x)/(2*stride),vz=(next.z-previous.z)/(2*stride);
  const bank=THREE.MathUtils.clamp(((p.x-previous.x)*(next.z-p.z)-(p.z-previous.z)*(next.x-p.x))*7,-.21,.21);
  const y=.08+size*(lift+.024*beat);
  const pitch=Math.atan2(vertical,Math.hypot(vx,vz))*.82+.05*beat;
  const reach=Math.asin(THREE.MathUtils.clamp((y+.894)/(1.56*size),0,1));
  p.y=y;
  dolphin.rotation.set(bank+.022*beat,Math.atan2(-vz,vx),THREE.MathUtils.clamp(pitch,-reach,reach),'YXZ');
  stroke(beat);
  const age=tau<.53?tau+.78:tau-.53;
  seaSpray.visible=age>=0&&age<.81;
  if(!seaSpray.visible)return;
  podPosition(seaSpray.position,clock-(age-(tau<.53?.09:.16))*airTime,lane).y=.096;
  foam.opacity=.8*(1-age/.81);
  rings[0].scale.setScalar(.222+age*1.22);rings[1].scale.setScalar(.16+age*.876);
  for(let i=0;i<droplets.count;i++){
   const r=.115+age*(.55+.24*(i%4)),height=age*(1.63+.24*(i%5)-3.61*age);
   sprayPose.position.set(Math.sin(2.4*i)*r,Math.max(0,height),Math.cos(2.4*i)*r);
   sprayPose.scale.set(1,1+Math.max(0,1-2*age),1);
   sprayPose.updateMatrix();droplets.setMatrixAt(i,sprayPose.matrix);
  }
  droplets.instanceMatrix.needsUpdate=true;
 }
 pod.push({dolphin,swim,seaSpray,rings,droplets});
}
addDolphin('Lead dolphin',1.09,1.64,0,0);
addDolphin('Dolphin calf',.63,0,.82,1.8);
addDolphin('Companion dolphin',.985,-1.64,1.25,3.3);
function updateShoreLife(t){
 swimCoast(t);for(const lift of fishingRigs)lift(t);
 for(const member of pod)member.swim(t);
}
updateShoreLife(0);
const shoreWaves=[]; // Decorative shoreline strokes removed.
function updateSea(now){updateFishingBoats(now);updateBirds(now*.001);updateShoreLife(now*.001);updateHullWater();}
for(const [x,z] of[[73,57],[85,60],[102,56],[-10,59],[27,62]]){const rock=part(new THREE.IcosahedronGeometry(.55,0),'#c6c6b1',x,.1,z);rock.scale.set(1.5,.6,1);}
// Smooth every active driving circuit once; keep each vehicle at its existing relative position.
const drivingRouteCache=new Map();function smoothCachedRoute(route){if(route.userData?.stationFlow)return route;if(!drivingRouteCache.has(route))drivingRouteCache.set(route,smoothDrivingRoute(route));return drivingRouteCache.get(route);}
for(const vehicle of cars){const fraction=vehicle.distance/vehicle.route.getLength();vehicle.route=smoothCachedRoute(vehicle.route);vehicle.distance=vehicle.route.getLength()*fraction;}
for(const visit of refuellingVisits){const fraction=visit.distance/visit.length;visit.route=smoothCachedRoute(visit.route);visit.length=visit.route.getLength();visit.distance=visit.length*fraction;}
// East industrial avenue: three aligned sites, each facing West onto the road.
function industrialSign(text,maxWidth=8,{maxHeight=maxWidth*.12,background='#ffffff',ink=background==='#ffffff'?'#000000':'#ffffff'}={}){
  const buildingPlate=background==='#ffffff'&&ink==='#000000';
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const lines=text.split('\n').map((value,i)=>{
    const font='700 '+(i===0?96:64)+'px Manrope, sans-serif';
    ctx.font=font;
    const metrics=ctx.measureText(value);
    return {value,font,left:metrics.actualBoundingBoxLeft,right:metrics.actualBoundingBoxRight,
      ascent:metrics.actualBoundingBoxAscent,descent:metrics.actualBoundingBoxDescent};
  });
  const gap=16,inkWidth=Math.max(...lines.map(l=>l.left+l.right));
  const inkHeight=lines.reduce((h,l)=>h+l.ascent+l.descent,0)+gap*(lines.length-1);
  // Retain the original lettering scale while increasing vertical breathing room.
  canvas.width=Math.ceil(inkWidth*1.2);canvas.height=Math.ceil(inkHeight*1.65);
  if(background){
    const w=canvas.width,h=canvas.height,c=Math.min(w,h)*.085;
    ctx.fillStyle=background;ctx.beginPath();ctx.moveTo(c,0);
    for(const [x,y] of [[w-c,0],[w,c],[w,h-c],[w-c,h],[c,h],[0,h-c],[0,c]])ctx.lineTo(x,y);
    ctx.closePath();ctx.fill();
  }
  if(buildingPlate){ctx.strokeStyle='#bfccd2';ctx.lineWidth=3;ctx.stroke();}
  ctx.fillStyle=ink;
  let top=(canvas.height-inkHeight)/2;
  for(const l of lines){
    ctx.font=l.font;
    ctx.fillText(l.value,(canvas.width-l.left-l.right)/2+l.left,top+l.ascent);
    top+=l.ascent+l.descent+gap;
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=renderer.capabilities.getMaxAnisotropy();
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
  const drawing=document.createElement('canvas');drawing.width=canvas.width;drawing.height=canvas.height;
  const pen=drawing.getContext('2d');pen.strokeStyle='#38475b';pen.fillStyle='#38475b';
  pen.lineWidth=2.5;if(background)pen.strokeRect(2,2,drawing.width-4,drawing.height-4);
  let baseline=(canvas.height-inkHeight)/2;
  for(const line of lines){pen.font=line.font.replace('700 ','500 ');pen.textAlign='center';pen.fillText(line.value,canvas.width/2,baseline+line.ascent);baseline+=line.ascent+line.descent+gap;}
  const drawingMap=new THREE.CanvasTexture(drawing);drawingMap.colorSpace=THREE.SRGBColorSpace;drawingMap.anisotropy=map.anisotropy;signLineMaps.set(map,drawingMap);
  const scale=Math.min(maxWidth*.85/canvas.width,maxHeight/Math.ceil(inkHeight*1.2),buildingPlate?.32/72:Infinity);
  const geometry=new THREE.PlaneGeometry(canvas.width*scale,canvas.height*scale);
  const material=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,toneMapped:false,
    alphaTest:background?.4:0,transparent:!background,depthWrite:!!background,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  if(buildingPlate)material.userData.plateText=text;
  return {geometry,material};
}
// Coordinates are on the supporting wall or canopy. Map the artwork directly
// onto the outward cap of a solid housing so no separate text plane can float.
function mountedNameboard(asset,parent,x,y,z,yaw=0,depth=.125){
 const {width:w,height:h}=asset.geometry.parameters;
 const a=w/2,b=h/2,cut=Math.min(w,h)*.085,bevel=Math.min(.024,h*.055,depth*.2);
 const shape=new THREE.Shape();
 shape.moveTo(-a+cut,-b);
 for(const [px,py]of[[a-cut,-b],[a,-b+cut],[a,b-cut],[a-cut,b],[-a+cut,b],[-a,b-cut],[-a,-b+cut]])shape.lineTo(px,py);
 shape.closePath();
 const g=new THREE.ExtrudeGeometry(shape,{depth:depth-2*bevel,bevelEnabled:true,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel,steps:1});
 g.translate(0,0,bevel-.008);
 const {position,uv}=g.attributes;
 const rear=g.groups[0].count/2;
 for(let i=rear;i<2*rear;i++)uv.setXY(i,.5+position.getX(i)/w,.5+position.getY(i)/h);
 g.clearGroups();g.addGroup(0,rear,0);g.addGroup(rear,rear,1);g.addGroup(2*rear,position.count-2*rear,0);
 const rim=material('#becdd9');
 Object.assign(asset.material,{side:THREE.FrontSide,polygonOffset:false});
 const panel=part(g,[rim,asset.material],x,y,z,parent);
 panel.name='Mounted '+asset.material.userData.plateText;
 panel.userData.nameboard=asset.material.userData.plateText;
 panel.rotation.y=yaw;
 return panel;
}
function westSign(parent,text,x,y,z,width=8){return mountedNameboard(industrialSign(text,width),parent,x,y,z,-Math.PI/2);}
// The north edge of Steel Works ends at the edge of the map, including the caps.
function factoryCompound(parent,z,west=102.85){
 const edgeLot=parent===groups.steel;
 const north=parent.userData.compoundNorth??z-12.5,south=parent.userData.compoundSouth??z+12.5;
 const depth=south-north,centre=(north+south)/2;
 function wall(w,d,x,pz){
  boundaryBox(w,1.35,d,'#eff8fb',x,.8,pz,parent);
  const cap=box(w+.04,.1,d+.04,'#ff718a',x,1.525,pz,parent);
  if(parent===groups.welding&&pz===south){cap.name='Welding south wall cap at coastal grass';cap.userData.southCompoundCap=true;}
 }
 wall(.2,depth,156,centre);
 for(const pz of[north,south])wall(+(156-west).toFixed(4),.2,(156+west)/2,pz);
 for(const [lo,hi]of[[north,z-4],[z+4,south]]){
  wall(.2,hi-lo,west,(lo+hi)/2);
  box(1.8,.04,hi-lo,'#85cd93',104.9,-.02,(lo+hi)/2,parent);
 }
 const eastStart=edgeLot?northDistrictEdge:north-1;
 box(1.8,.04,south+1-eastStart,'#85cd93',157,-.02,(eastStart+south+1)/2,parent);
 for(const pz of edgeLot?[south+1]:[north-1,south+1])box(52,.04,1.8,'#85cd93',131,-.02,pz,parent);
 for(const pz of[north,south])for(const x of[west,118.5,131,143.5,156])boundaryPost(.35,1.65,.35,'#f8faff',x,.92,pz,parent);
 for(let x=108.5;x<156;x+=5){if(!edgeLot)tree(x,north-.65,.72);tree(x,south+.65,.72);}
 for(let pz=north+2.5;pz<=south-2.5;pz+=5){tree(157,pz,.7);if(Math.abs(pz-z)>5)tree(104.9,pz,.7);}
}

await bootStep(73,'Building the station and industrial districts');
const chimneySources=[],factorySmoke=[];
const hollowChimneys=[];
function hollowChimney(r,height,color,x,y,z,parent){const inner=r*.77,top=y+height/2,depth=Math.min(height*.72,.85);const shell=part(new THREE.CylinderGeometry(r,r,height,24,1,true),color,x,y,z,parent);part(new THREE.CylinderGeometry(inner,inner,depth,24,1,true),new THREE.MeshStandardMaterial({color:'#365260',roughness:1,side:THREE.BackSide}),x,top-depth/2,z,parent);const lip=part(new THREE.RingGeometry(inner,r,24),new THREE.MeshStandardMaterial({color:'#b0cbd7',roughness:.9,side:THREE.DoubleSide}),x,top,z,parent);lip.rotation.x=-Math.PI/2;cyl(inner,.025,'#1d3541',x,top-depth,z,parent);hollowChimneys.push({shell,top,depth});return shell;}
function roofChimney(parent,x,z,height,roofY){hollowChimney(.5,height,'#edf7fb',x,height/2+.15,z,parent);cyl(.66,.2,'#b5d5e3',x,roofY+.18,z,parent);part(new THREE.CylinderGeometry(.53,.53,.35,24,1,true),'#96bfd1',x,height-.55,z,parent);chimneySources.push({parent,x,z,y:height+.15});}
const factoryBuildings=[];
function factoryRoofHeight(z,center,d,h){return h+.15+1.4*(1-Math.min(1,Math.abs(z-center)/(d/2)));}
const shutterCanvas=document.createElement('canvas');shutterCanvas.width=128;shutterCanvas.height=256;const shutterCtx=shutterCanvas.getContext('2d');shutterCtx.fillStyle='#91acbd';shutterCtx.fillRect(0,0,128,256);for(let y=8;y<256;y+=24){shutterCtx.fillStyle='#b5cbd7';shutterCtx.fillRect(0,y,128,2);}const shutterMaterial=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(shutterCanvas),color:'#ffffff',roughness:.7,side:THREE.FrontSide});
function westFactory(parent,z,w,d,h,title){const buildingX=116+w/2,west=102.85,south=parent===groups.welding?43.43:z+12.5,north=parent===groups.steel?northDistrictEdge+.175:z-12.5,compoundDepth=south-north,compoundZ=(north+south)/2,compoundWidth=+(156-west).toFixed(4),compoundCentre=(156+west)/2;Object.assign(parent.userData,{compoundWest:west,compoundNorth:north,compoundSouth:south});box(compoundWidth,.2,compoundDepth,'#f5fbfe',compoundCentre,.02,compoundZ,parent);pavedBox(compoundWidth-.6,.025,compoundDepth-.6,'#dfedf3',compoundCentre,.135,compoundZ,parent);masonryBox(w,h,d,'#f8faff',buildingX,h/2+.15,z,parent);
// Low-pitch gable roof with solid ends and fine standing seams.
const roofShape=new THREE.Shape();roofShape.moveTo(-d/2-.2,h+.15);roofShape.lineTo(0,h+1.55);roofShape.lineTo(d/2+.2,h+.15);roofShape.closePath();const roofGeo=new THREE.ExtrudeGeometry(roofShape,{depth:w+.4,bevelEnabled:false,steps:1});roofGeo.rotateY(-Math.PI/2);roofGeo.translate(116+w+.2,0,z);const roof=part(roofGeo,architecturalWhite,0,0,0,parent);roof.userData.factoryRoof=true;factoryBuildings.push({parent,center:buildingX,z,w,d,h,roof});
for(let x=116;x<=116+w;x+=3.5){beam([x,h+.2,z-d/2-.2],[x,h+1.6,z],.025,'#eff8fb',parent);beam([x,h+1.6,z],[x,h+.2,z+d/2+.2],.025,'#eff8fb',parent);}
beam([115.8,h+1.59,z],[116+w+.2,h+1.59,z],.045,'#f0f9fc',parent);
for(const side of[-1,1]){box(w,.15,.13,'#b9d0dc',buildingX,h+.14,z+side*(d/2+.05),parent);for(let x=118;x<116+w;x+=3.5)box(.1,h,.07,'#cbdce5',x,h/2+.15,z+side*(d/2+.045),parent);if(parent===groups.warehouse)continue;const skylight=box(w*.34,.045,1.05,'#badde9',buildingX+.5,factoryRoofHeight(z+side*d*.25,z,d,h)+.065,z+side*d*.25,parent);skylight.rotation.x=side*Math.atan(1.4/(d/2+.2));}
// Three framed loading shutters face the West road.
for(const pz of[z-d*.32,z,z+d*.32]){box(.09,3.45,3.3,'#c2d5df',115.92,1.875,pz,parent);const shutter=part(new THREE.PlaneGeometry(2.95,3.1),shutterMaterial,115.8,1.7,pz,parent);shutter.rotation.y=-Math.PI/2;shutter.name='Single surface loading shutter';for(const side of[-1,1])box(.16,3.55,.13,'#eef8fb',115.8,1.9,pz+side*1.66,parent);box(.22,.16,3.5,'#eaf5fa',115.75,3.67,pz,parent);box(1.6,.25,3.5,'#c8dce6',115.15,.275,pz,parent);for(const side of[-1,1])cyl(.06,.65,'#d0ba69',114.2,.5,pz+side*1.7,parent);}
const facadeSign=westSign(parent,title,116,h-1.05,z,9);facadeSign.name='Uniform steel district facade sign';Object.assign(facadeSign.userData,{uniformIndustrialSign:true,width:9,height:1.5,naturalTextAspect:true});factoryCompound(parent,z,west);box(5.8,.06,6.8,'#38445c',109.1,.01,z);for(const q of[z-4,z+4])boundaryPost(.4,1.6,.4,'#f7fcff',west,.85,q,parent);
// Loading apron: painted bay guides and compact palletised steel stock.
for(const side of[-1,1]){const pz=z+side*d*.32;for(const edge of[-1,1])box(5.9,.015,.045,'#d3be72',111.1,.16,pz+edge*1.7,parent);const stackZ=z+side*(d/2+.9);box(2.5,.18,1.2,'#b9a07d',110.5,.25,stackZ,parent);for(let row=0;row<3;row++)for(let col=0;col<3;col++)box(.75,.4,1.1,'#d9c5a5',109.65+col*.82,.54+row*.42,stackZ,parent);for(const x of[109.5,111.4])box(.045,1.28,1.13,'#a9b9c0',x,.96,stackZ,parent);}}
// Rotate the whole fan around its footprint. The rotor still spins on its own local axis.
function metalRoofFan(parent,x,top,z,height,district,pitch=0){
 const phase=(x+z)*.47,speed=.69+Math.abs(Math.sin(x*.5+z))*.51;
 if(pitch){
  const mount=new THREE.Group();mount.name=district+' sloped fan mount';
  mount.position.set(x,top-height,z);mount.rotation.x=pitch;parent.add(mount);
  parent=mount;x=0;z=0;top=height;
 }
 const casing=chromeHousing(fanCaseWidth,height,fanCaseWidth,x,top-height/2,z,parent);
 casing.name=district+' square fan housing';
 exhaustUnit(parent,x,top,z,true,district,phase,speed);
}
for(let i=0;i<4;i++)metalRoofFan(hydrogen,34.6+i*2.25,3.97,-10,.5,'Hydrogen Plant');
// Two rows of four on the main Power Station roof, centred on its tiled deck.
for(const z of [11.5,14.5]){
 for(const x of [36.1,38.7,41.3,43.9])metalRoofFan(power,x,4.03,z,.5,'Power Station');
}
const steel=groups.steel;steel.position.x=6;westFactory(steel,-35,22,15,7.2,'STEEL WORKS');
// Revolve a quarter-round at the shoulder; the lid shares its perimeter with the shell.
const steelTankRadius=1.2,shoulderRadius=.115,steelLidRadius=steelTankRadius-shoulderRadius;
const shoulderProfile=[new THREE.Vector2(steelTankRadius,-4.5)];
for(let i=0;i<=8;i++){
 const angle=i*Math.PI/16;
 shoulderProfile.push(new THREE.Vector2(steelLidRadius+shoulderRadius*Math.cos(angle),4.5-shoulderRadius+shoulderRadius*Math.sin(angle)));
}
const towerShell=new THREE.LatheGeometry(shoulderProfile,64);
const towerUV=towerShell.attributes.uv;
for(let i=0;i<towerUV.count;i++)towerUV.setY(i,(towerShell.attributes.position.getY(i)+4.5)/9);
const towerTop=new THREE.CircleGeometry(steelLidRadius,64);
towerTop.rotateX(-Math.PI/2);
const towerBase=new THREE.CircleGeometry(steelTankRadius,64);
towerBase.rotateX(Math.PI/2);
for(const z of[-41,-35,-29]){
 part(towerShell,storageSilver,146,4.7,z,steel);
 part(towerTop,steelTankLid,146,9.2,z,steel);
 part(towerBase,storageSilver,146,.2,z,steel);for(const dx of[-1.5,1.5])box(.14,9.5,.14,'#87a9b9',146+dx,4.9,z,steel);cyl(1.24,.4,cyan,146,7,z,steel);}for(const z of[-39,-31])roofChimney(steel,135,z,15,factoryRoofHeight(z,-35,15,7.2));
for(let i=0;i<6;i++)metalRoofFan(steel,118+3.6*i,9.24,-35,.61,'Steel Works');
for(const z of[-40,-30]){bentProcessPipe([[138,4,z],[146,4,z],[146,7,z]],.2,'#73bdcf',steel);}
const warehouse=groups.warehouse;warehouse.position.x=6;warehouse.name='Steel processing';westFactory(warehouse,-5,28,20,6.2,'STEEL PROCESSING');
// Keep the rear bay for the two stacks. Take the actual overhang into
// account when placing the four rows of fans between the standing seams.
{
 const {center,z:ridge,w,d,h}=factoryBuildings.find(b=>b.parent===warehouse);
 const slope=1.4/(d/2+.2),pitch=Math.atan(slope);
 const surface=z=>h+1.55-slope*Math.abs(z-ridge);
 for(const side of [-1,1])for(const offset of [2.4,7.2]){
  const z=ridge+side*offset;
  for(let col=0;col<5;col++){
   const x=center-w/2+2.625+5.25*col;
   metalRoofFan(warehouse,x,surface(z)+.455,z,.465,'Steel Processing',side*pitch);
  }
 }
 for(const z of [ridge-4,ridge+4])roofChimney(warehouse,center+w/2-2,z,13,surface(z)-.10);
}
for(const x of[146,151])for(const z of[-12,-6,1]){box(3.2,.15,3,'#f3faff',x,.3,z,warehouse);const coilGroup=new THREE.Group();coilGroup.name='Rolled steel sheet coil';coilGroup.position.set(x,1.53,z);coilGroup.userData.rolledSteelSheet=true;warehouse.add(coilGroup);
const coilSection=new THREE.Shape();coilSection.absarc(0,0,1.05,0,Math.PI*2,false);const bore=new THREE.Path();bore.absarc(0,0,.32,0,Math.PI*2,true);coilSection.holes.push(bore);const coilGeometry=new THREE.ExtrudeGeometry(coilSection,{depth:1.7,steps:1,bevelEnabled:false,curveSegments:48});coilGeometry.rotateY(Math.PI/2);coilGeometry.translate(-.85,0,0);// Unwrap each curved face about the roll axis; keep planar cut ends and their spiral windings.
const {position,normal,uv}=coilGeometry.attributes;
for(let i=0;i<position.count;i+=3){
 if(Math.abs(normal.getX(i))>.95)continue;
 const turns=[0,1,2].map(k=>Math.atan2(position.getZ(i+k),position.getY(i+k))/(2*Math.PI)+.5);
 const wraps=Math.max(...turns)-Math.min(...turns)>.5;
 for(let k=0;k<3;k++){
  const v=i+k,y=position.getY(v),z=position.getZ(v),r=Math.hypot(y,z),outward=r>.7?1:-1;
  normal.setXYZ(v,0,outward*y/r,outward*z/r);
  uv.setXY(v,turns[k]+(wraps&&turns[k]<.5?1:0),position.getX(v)/1.7+.5);
 }
}
const coil=part(coilGeometry,storageSilver,0,0,0,coilGroup);coil.name='Wide steel roll with hollow core';
for(const side of[-1,1]){const points=[];for(let j=0;j<=960;j++){const t=j/960,angle=t*Math.PI*2*9,r=.325+t*.716;points.push(new THREE.Vector3(side*.853,Math.cos(angle)*r,Math.sin(angle)*r));}const winding=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#63899d'}));winding.name='Spiral sheet winding';coilGroup.add(winding);}
for(const side of[-1,1]){const support=box(2,.5,.32,'#789bad',x,.625,z+side*.81,warehouse);support.name='Steel coil cradle support';}for(let j=0;j<3;j++)box(4,.22,.3,'#7fa6ba',x,.5+j*.24,z+1.7,warehouse);}
const steelVehicleWindowMaterial=new THREE.MeshStandardMaterial({toneMapped:false,color:'#293f4e',roughness:.35,emissive:'#ffe3a6',emissiveIntensity:.02});
const industrialDeliveryTrucks=[];
function steelTruck(x,z,parent){const g=new THREE.Group();g.name='Steel district delivery truck';g.userData.industrialDeliveryTruck=true;g.scale.x=.9;g.position.set(x,.1475,z);g.rotation.y=-Math.PI/2;parent.add(g);const chassis=box(1.1,.18,4.6,'#7594a3',0,.48,0,g);chassis.name='Inset non-overlapping truck chassis';chassis.userData.truckChassis=true;box(1.25,.95,1.1,'#ff718a',0,.98,1.65,g).userData.carPaint=true;const windshield=part(new THREE.PlaneGeometry(.98,.4),steelVehicleWindowMaterial,0,1.16,2.28,g);windshield.name='Separated truck windshield';windshield.castShadow=false;for(const side of[-1,1]){const window=part(new THREE.PlaneGeometry(.65,.36),steelVehicleWindowMaterial,side*.695,1.16,1.65,g);window.rotation.y=side*Math.PI/2;window.name='Separated truck side window';window.castShadow=false;}box(.6,.22,.025,'#3a5363',0,.75,2.26,g);for(const side of[-1,1])box(.2,.1,.035,'#fff2c3',side*.43,.75,2.30,g);box(1.25,1.55,2.8,'#edf6fa',0,1.26,-.55,g).userData.carPaint=true;box(1.28,.09,2.85,'#c8dde7',0,2.07,-.55,g).userData.carPaint=true;for(const dx of[-.64,.64])for(const dz of[-1.55,-.2,1.55]){const wheel=cyl(.25,.14,'#4f6c7b',dx,.25,dz,g);wheel.rotation.z=Math.PI/2;}for(const side of[-1,1])box(.025,.08,2.7,'#b5cdd9',side*.70,.7,-.55,g);g.traverse(m=>{if(m.isMesh)m.receiveShadow=false;});industrialDeliveryTrucks.push(g);return g;}
steelTruck(111,-11.4,warehouse);steelTruck(111,1.4,warehouse);steelTruck(111,-39.8,steel);
// Steel Works goods yard. All placements use the factory's local coordinates.
function steelGoodsYard(){
 const ground=.1475, back=steel.userData.compoundNorth, dock=back+6.55;
 const yard=new THREE.Group();yard.name='Steel Works north yard';
 yard.position.y=ground;steel.add(yard);
 // Batch the repeated frames, cartons, tape and small fittings by finish.
 const batches=new Map(),matrix=new THREE.Matrix4();
 function block(w,h,d,color,x,y,z,angle=0){
  if(!batches.has(color))batches.set(color,[]);
  matrix.makeRotationZ(angle).scale(new THREE.Vector3(w,h,d)).setPosition(x,y,z);
  batches.get(color).push(matrix.clone());
 }
 const trim='#e6eef4',slate='#49667a',beamOrange='#ec9754',wood='#b38961';
 const kraft=['#d5aa76','#e1bf91','#c89561','#eaca98'];
 function carton(x,y,z,w,h,d,variant){
  block(w,h,d,kraft[variant%4],x,y+h/2,z);
  block(.078,h+.008,d+.012,'#f6d59f',x,y+h/2,z);
  if(variant%3!==1)block(.18,.115,.015,'#fff4da',x+w*.26,y+h*.58,z+d/2+.004);
 }
 function pallet(x,z,rows){
  for(const dx of[-1,0,1])block(.15,.12,1.16,wood,x+dx,.06,z);
  block(2.48,.075,1.18,'#c59a6c',x,.1575,z);
  for(let j=0;j<rows;j++)for(let k=0;k<3;k++)carton(x+(k-1)*.803,.195+j*.46,z,.77,.455,1.08,j+k+rows);
 }
 function rack(x,z,offset){
  const pitch=2.62;
  for(let i=-2;i<=2;i++)for(const side of[-1,1]){
   const xx=x+pitch*i,zz=z+side*.735;
   block(.098,3.45,.10,slate,xx,1.725,zz);
   block(.17,.29,.17,'#f6bc52',xx,.145,zz);
  }
  for(let j=0;j<3;j++){
   const y=.18+j*1.095;
   block(pitch*4,.085,1.41,'#8798a2',x,y,z);
   for(const side of[-1,1])block(pitch*4+.1,.12,.065,beamOrange,x,y,z+side*.808);
   for(let i=0;i<4;i++){
    const xx=x+(i-1.5)*pitch,v=i+offset+j*3;
    if(v%8===3)continue;
    block(2.33,.10,1.27,wood,xx,y+.094,z);
    const count=v%2?3:2,step=2.28/count;
    for(let k=0;k<count;k++)carton(xx+(k-(count-1)/2)*step,y+.144,z,step-.044,.57+.092*(v%3),1.17,v+k);
   }
  }
  for(let i=-2;i<2;i++)for(const s of[-1,1]){
   const xx=x+(i+.5)*pitch;
   block(Math.hypot(pitch,1.98),.05,.05,slate,xx,1.42,z-.753,s*Math.atan2(1.98,pitch));
  }
 }
 // Two open-front loading sheds, with a recessed bay beside each roller door.
 for(const [cx,label,side] of [[119.2,'WAREHOUSE 01',-1],[133.8,'WAREHOUSE 02',1]]){
  const shed=new THREE.Group();shed.name=label;shed.position.set(cx,0,dock);yard.add(shed);
  const wall='#cb8091',half=6,depth=5.8,h=3.8;
  masonryBox(12,h,.16,wall,0,h/2,-depth+.08,shed);
  for(const s of[-1,1]){
   masonryBox(.16,h,depth-.16,wall,s*(half-.08),h/2,(-depth+.16)/2,shed);
   for(let k=0;k<=4;k++)block(.11,h,.10,trim,cx+s*6,h/2,dock-.06-k*1.41);
  }
  // Project the roof seams down each slope, including the overhanging eaves.
  const slope=Math.atan2(1.08,6.25);
  for(const s of[-1,1]){
   const sheet=box(Math.hypot(6.25,1.08),.115,depth+.55,architecturalWhite,s*3.125,h+.54,-depth/2,shed);
   sheet.rotation.z=-s*slope;sheet.userData.factoryRoof=true;
   block(.12,.17,depth+.55,trim,cx+s*6.25,h-.04,dock-depth/2);
  }
  block(.16,.105,depth+.6,trim,cx,h+1.1,dock-depth/2);
  const triangle=new THREE.Shape();triangle.moveTo(-6,h);triangle.lineTo(0,h+1.04);triangle.lineTo(6,h);triangle.closePath();
  for(const z of[-depth,0])part(new THREE.ExtrudeGeometry(triangle,{depth:.12,bevelEnabled:false}),wall,0,0,z-.08,shed);
  for(const x of[-5.3,0,5.3])masonryBox(x===0?2.8:1.4,3.0,.16,wall,x,1.5,-.08,shed);
  masonryBox(12,.8,.16,wall,0,3.4,-.08,shed);
  mountedNameboard(industrialSign(label,4.3,{maxHeight:.55}),shed,0,3.53,.04,0);
  for(const s of[-1,1]){
   const x=cx+s*3;
   for(const edge of[-1,1]){
    block(.14,3.10,.17,trim,x+edge*1.62,1.55,dock+.035);
    block(.135,.68,.135,'#efb444',x+edge*1.56,.34,dock+.51);
    block(.14,.105,.14,slate,x+edge*1.56,.46,dock+.51);
    block(.055,.013,5.23,'#d8b453',x+edge*1.41,.009,dock+3.21);
   }
   block(3.52,.12,.68,slate,x,3.09,dock+.23);
   block(2.96,.09,.56,trim,x,3.18,dock+.23);
   const open=s!==side,drop=open?.65:3;
   part(new THREE.PlaneGeometry(3.2,drop),shutterMaterial,s*3,3-drop/2,-.09,shed);
   block(3.23,.072,.16,slate,x,3-drop+.036,dock-.045);
   if(open){
    block(3.35,3,.11,'#54697b',x,1.5,dock-2.36);
    pallet(x,dock-1.19,3);
    pallet(x,dock+1.05,2);
   }else{
    block(3,.19,.44,slate,x,.095,dock+.215);
    const truck=steelTruck(x,dock+2.61,steel);truck.rotation.y=0;
   }
  }
 }
 rack(148,back+1.73,0);rack(148,back+6.4,4);
 pallet(152.43,-47.6,3);pallet(149.41,-47.6,2);
 pallet(105.26,back+1.76,3);pallet(108.26,back+1.76,2);
 for(const x of[105.45,108.65]){
  steelTruck(x,back+6.16,steel).rotation.y=0;
  for(const s of[-1,1])block(.055,.013,5.55,'#d8b453',x+s*1.29,.009,back+6.16);
  block(2.62,.014,.055,'#d8b453',x,.009,back+3.38);
 }
 const unit=new THREE.BoxGeometry(1,1,1);
 for(const [color,poses] of batches){
  const batch=new THREE.InstancedMesh(unit,material(color),poses.length);
  poses.forEach((pose,i)=>batch.setMatrixAt(i,pose));
  batch.name='Steel yard fittings';batch.userData.rigidInstances=true;
  batch.castShadow=batch.receiveShadow=true;yard.add(batch);
 }
}
steelGoodsYard();
// Checkpoint six: a compact oil refinery, contained by the original compound.
const welding=groups.welding;welding.name='Oil refinery';welding.position.x=6;
Object.assign(welding.userData,{industrialRole:'oilRefinery',compoundWest:102.85,compoundSouth:43.43});
const refineryGroundDepth=43.43-12.5,refineryGroundZ=(43.43+12.5)/2;
box(53.15,.2,refineryGroundDepth,'#f5fbfe',129.425,.02,refineryGroundZ,welding);pavedBox(52.55,.025,refineryGroundDepth-.6,'#dfedf3',129.425,.135,refineryGroundZ,welding);factoryCompound(welding,25,102.85);
const refineryEquipment=new THREE.Group();refineryEquipment.name='Oil refinery process equipment';welding.add(refineryEquipment);
const refineryUnits={tanks:[],columns:[],pipes:[],racks:[],loading:[],ports:[]};
const refineryPipeMaterial=new THREE.MeshStandardMaterial({color:'#68bccd',roughness:.38,metalness:.3});
function refineryPipe(points,radius=.11){
 const vectors=[];for(const point of points){const next=new THREE.Vector3(...point);if(!vectors.length){vectors.push(next);continue;}let cursor=vectors.at(-1);for(const axis of['x','z','y'])if(Math.abs(next[axis]-cursor[axis])>1e-8){cursor=cursor.clone();cursor[axis]=next[axis];vectors.push(cursor);}}
 const route=roundedPipeCentreline(vectors.map(p=>p.toArray()),Math.max(.42,radius*3));const pipe=part(smoothPipeGeometry(route,radius),refineryPipeMaterial,0,0,0,refineryEquipment);pipe.name='Refinery rounded process pipe';pipe.userData.orthogonalRoute=true;pipe.userData.routePoints=vectors.map(p=>p.toArray());refineryUnits.pipes.push(pipe);return pipe;}
// Brushed caps with circumferential grain. The same shell coordinates locate the deck, rails and ladder opening.
function tankCrown(parent,x,y,z,r,rise,segments=48){
 const shape=new THREE.SphereGeometry(r,segments,segments/2,0,Math.PI*2,0,Math.PI/2);
 const lid=part(shape,crownSilver,x,y,z,parent);
 lid.scale.y=rise/r;lid.name='Brushed vessel dome';
 const lip=part(new THREE.TorusGeometry(r,.032,8,segments),coilSteel,x,y,z,parent);
 lip.rotation.x=Math.PI/2;
 return lid;
}
function deckRail(parent,x,y,z,r,angle,height=.58){
 const gap=Math.asin(.33/r),sweep=2*(Math.PI-gap),start=angle+gap;
 for(const rise of [.12,height]){
  const rail=new THREE.TorusGeometry(r,.025,6,60,sweep);
  rail.rotateZ(start);rail.rotateX(Math.PI/2);
  part(rail,'#84a7b7',x,y+rise,z,parent);
 }
 const n=Math.max(9,Math.ceil(r*sweep/1.35));
 for(let i=0;i<=n;i++){
  const a=start+sweep*i/n;
  box(.044,height+.04,.044,'#9ebecd',x+Math.cos(a)*r,y+height/2-.02,z+Math.sin(a)*r,parent);
 }
}
function accessLadder(parent,x,z,angle,wall,reach,base,top){
 const ladder=new THREE.Group();ladder.name='Ground to landing ladder';
 ladder.position.set(x,base,z);ladder.rotation.y=-angle;parent.add(ladder);
 const h=top-base,n=Math.ceil(h/.32);
 box(.35,.08,.75,'#b2c8d4',reach,.04,0,ladder);
 for(const side of[-1,1]){
  const dz=side*.245;
  box(.055,h+.6,.055,'#7292a4',reach,(h+.6)/2,dz,ladder);
  for(let y=.48;y<h-.15;y+=1.95)box(reach-wall+.04,.054,.047,'#88a8b9',(reach+wall)/2,y,dz,ladder);
  box(reach-wall+.04,.055,.06,'#90aebc',(reach+wall)/2,h-.06,dz,ladder);
 }
 for(let i=1;i<=n;i++)box(.07,.05,.49,'#a4c4d0',reach,i*h/n,0,ladder);
}
function towerWalk(parent,x,y,z,r,angle){
 const deck=part(new THREE.RingGeometry(r-.025,r+.54,48),'#cfdee6',x,y,z,parent);
 deck.rotation.x=-Math.PI/2;
 const trim=part(new THREE.TorusGeometry(r+.51,.045,6,48),coilSteel,x,y-.03,z,parent);
 trim.rotation.x=Math.PI/2;
 deckRail(parent,x,y,z,r+.5,angle);
}
function storageRoof(parent,x,y,z,r,angle,base){
 const rise=.105*r;
 tankCrown(parent,x,y,z,r,rise);
 const landing=y+rise*.28;
 deckRail(parent,x,landing,z,r*.96,angle,.46);
 accessLadder(parent,x,z,angle,r,r+.23,base,landing);
 for(let i=0;i<8;i++){
  const a=angle+Math.PI*(i+.5)/4;
  cyl(.052,.112,'#89acbd',x+Math.cos(a)*r*.84,y+rise*.54+.046,z+Math.sin(a)*r*.84,parent);
 }
}
// A short socket overlaps the vessel wall and pipe stub, leaving the full bore connected.
function vesselSocket(parent,x,y,z,dx,dz,r=.12){
 const axis=new THREE.Vector3(dx,0,dz);
 for(const [d,radius,len,mat]of[[.065,1.36*r,.23,coilSteel],[.17,1.9*r,.075,'#a8c5ce']]){
  const m=cyl(radius,len,mat,x+dx*d,y,z+dz*d,parent);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
 }
}
function refineryTank(x,z,radius,height){
 const tank=new THREE.Group();tank.name='Refinery bunded storage tank';tank.position.set(x,.16,z);refineryEquipment.add(tank);
 cyl(radius+.18,.14,'#d0e2ea',0,.07,0,tank);
 part(new THREE.CylinderGeometry(radius,radius,height,48),storageSilver,0,.14+height/2,0,tank);
 part(new THREE.CylinderGeometry(radius+.018,radius+.018,.22,48),'#8ad2de',0,.92,0,tank);
 const angle=z<20?-Math.PI*.33:(z<37?-Math.PI*.25:Math.PI*.25);
 storageRoof(tank,0,height+.14,0,radius,angle,0);
 refineryUnits.tanks.push(tank);
}
for(const [x,z,r,h]of[[120.3,18.6,3.15,3.6],[127.2,18.6,3.15,4.2],[141.8,34.8,1.8,3.0],[146.1,34.8,1.8,3.7],[141.8,39.1,1.8,3.6],[146.1,39.1,1.8,3.0]])refineryTank(x,z,r,h);
function refineryColumn(x,z,r,height,platforms,rack=false){
 const column=new THREE.Group();column.name='Refinery distillation and process column';
 column.position.set(x,.16,z);refineryEquipment.add(column);
 cyl(r+.18,.2,'#bad2df',0,.1,0,column);
 part(new THREE.CylinderGeometry(r,r,height,48),storageSilver,0,.2+height/2,0,column);
 for(const y of[height*.28,height*.58,height*.85])part(new THREE.CylinderGeometry(r+.02,r+.02,.085,48),'#b5d7e4',0,.2+y,0,column);
 tankCrown(column,0,height+.2,0,r,r*.6);
 for(const y of platforms)towerWalk(refineryEquipment,x,y,z,r,Math.PI/2);
 if(!rack)accessLadder(refineryEquipment,x,z,Math.PI/2,r,r+.63,.15,platforms.at(-1));
 // Run each riser outside its service deck and enter the vessel normal to its wall.
 const dx=r>1?-1:0,dz=r>1?0:-1,reach=r+(rack?2.08:.92);
 const px=x+dx*reach,pz=z+dz*reach,py=height+.36-.78;
 const inlet=box(.42,.5,.48,'#d3e7ef',px,.48,pz,refineryEquipment);
 inlet.name='Refinery column inlet manifold';refineryUnits.ports.push(inlet);
 box(.54,.08,.6,'#a8c8d8',px,.19,pz,refineryEquipment);
 refineryPipe([[px,.55,pz],[px,py,pz],[x+dx*(r-.05),py,z+dz*(r-.05)]],.085);
 vesselSocket(refineryEquipment,x+dx*r,py,z+dz*r,dx,dz,.085);
 refineryUnits.columns.push(column);
}
refineryColumn(128.5,27.6,1.15,8.6,[3.3,6.8]);
refineryColumn(134.6,19.2,1.5,9.2,[7.5],true);
for(const [x,h]of[[140.4,6.4],[143,8.0],[145.6,6.4]])refineryColumn(x,21.1,.72,h,[h*.67]);
// Four braced faces and a perimeter rail with a clear landing at the ladder.
const refineryRack=new THREE.Group();refineryRack.name='Refinery braced process tower';
refineryRack.position.set(134.6,0,19.2);refineryEquipment.add(refineryRack);
box(6.3,.14,6.3,'#dcebf2',0,7.42,0,refineryRack);
for(let i=0;i<4;i++){
 const face=new THREE.Group();face.rotation.y=i*Math.PI/2;refineryRack.add(face);
 box(.16,7.21,.16,'#8eafbf',-2.9,3.755,2.9,face);
 for(const [low,high]of[[.15,3.75],[3.75,7.35]]){
  for(const dir of[-1,1])beam([dir*2.9,low,2.9],[-dir*2.9,high,2.9],.045,'#a2bdcb',face);
 }
 for(const [lo,hi]of(i===0?[[-3.08,-.33],[.33,3.08]]:[[-3.08,3.08]])){
  for(const y of[7.84,8.2])beam([lo,y,3.08],[hi,y,3.08],.032,'#89acbd',face);
  for(const x of[lo,(lo+hi)/2,...(hi===3.08?[]:[hi])])box(.052,.72,.052,'#96b7c9',x,7.85,3.08,face);
 }
}
accessLadder(refineryRack,0,0,Math.PI/2,2.9,3.23,.15,7.49);
box(5.8,.12,.14,'#98b7c6',0,3.75,2.9,refineryRack);
refineryUnits.racks.push(refineryRack);
// Furnace, twin process stacks and horizontal heat-exchanger skids.
const refineryProcessHall=masonryBox(7.8,4.2,6,'#edf7fb',136.4,2.26,28.3,refineryEquipment);refineryProcessHall.name='Expanded refinery process building';refineryProcessHall.userData.refineryProcessHall=true;roofBox(8.1,.2,6.3,architecturalWhite,136.4,4.46,28.3,refineryEquipment);for(const x of[135,138]){box(.9,1.6,.06,'#8bb8cb',x,1.8,31.33,refineryEquipment);roofChimney(refineryEquipment,x,28.2,x===135?8.5:10.0,4.56);}
for(const z of[25.8,27.4]){
 const exchanger=part(new THREE.CylinderGeometry(.48,.48,5.5,40),storageSilver,143.9,1.55,z,refineryEquipment);
 exchanger.rotation.z=Math.PI/2;
 for(const x of[141.9,145.9])box(.28,.95,1.05,'#a7c4d4',x,.635,z,refineryEquipment);
 for(const side of[-1,1]){
  const end=part(new THREE.SphereGeometry(.48,32,12,0,Math.PI*2,0,Math.PI/2),crownSilver,143.9+side*2.75,1.55,z,refineryEquipment);
  end.scale.y=.42;end.rotation.z=-side*Math.PI/2;
 }
}
refineryPipe([[146.78,1.55,25.8],[147.55,1.55,25.8],[147.55,1.55,27.4],[146.78,1.55,27.4]],.085);
for(const z of[25.8,27.4]){
 vesselSocket(refineryEquipment,146.85,1.55,z,1,0,.085);
 vesselSocket(refineryEquipment,140.95,1.55,z,-1,0,.085);
 refineryPipe([[141.03,1.55,z],[140.26,1.55,z]],.085);
}
for(const x of[128.6,131.4,134.2]){box(2.3,.16,2.6,'#bed5e0',x,.24,33.8,refineryEquipment);box(1.8,1.3,2.1,'#f6fbfe',x,.97,33.8,refineryEquipment);for(let i=0;i<5;i++)box(.04,1,.9,'#99c4d4',x-.6+i*.3,1.05,34.87,refineryEquipment);}
// A narrow flare stack and inspection frame use the city's existing accent colours.
const flare=new THREE.Group();flare.name='Refinery flare stack';refineryEquipment.add(flare);cyl(.3,12.6,'#c2dbe7',148.3,6.46,16.2,flare);cyl(.34,.35,'#759caf',148.3,12.79,16.2,flare);
// The hot base stays seated in the nozzle. Only the upper plume bends in the wind.
const flareProfile=[[.13,0],[.19,.11],[.215,.24],[.18,.41],[.11,.59],[.058,.76],[.026,.88],[0,1]];
const flameGeo=new THREE.LatheGeometry(flareProfile.map(([r,t])=>new THREE.Vector2(r,t)),16);
const flamePositions=flameGeo.attributes.position,flameRest=flamePositions.array.slice(),flameColors=[];
for(let i=0;i<flamePositions.count;i++){
 const f=flamePositions.getY(i),c=new THREE.Color('#fff15b').lerp(new THREE.Color('#ff6718'),Math.min(1,1.5*f));
 flameColors.push(c.r,c.g,c.b);
}
flameGeo.setAttribute('color',new THREE.Float32BufferAttribute(flameColors,3));
flamePositions.setUsage(THREE.DynamicDrawUsage);
const flame=part(flameGeo,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:THREE.DoubleSide}),148.3,12.95,16.2,flare);
flame.name='Animated refinery flare';flame.castShadow=false;flame.receiveShadow=false;
function animateFlare(t){
 const height=.84+.074*Math.sin(t*6.8)+.045*Math.sin(t*12.3);
 for(let i=0;i<flamePositions.count;i++){
  const j=3*i,u=flameRest[j+1],pulse=1+.09*u*Math.sin(11*t-7*u);
  const bend=u*u*(.12+.085*Math.sin(5.7*t-4*u))+.042*u*Math.sin(9*t-7*u);
  flamePositions.setXYZ(i,flameRest[j]*pulse+bend,u*height,flameRest[j+2]*pulse+.055*u*u*Math.sin(5*t-6*u));
 }
 flamePositions.needsUpdate=true;
}
// Supported access platform at the high-level crossover on the tall stack.
const refineryStackPlatform=new THREE.Group();refineryStackPlatform.name='Refinery stack service platform';refineryStackPlatform.position.set(148.3,11.4,16.2);refineryEquipment.add(refineryStackPlatform);
const stackDeckShape=new THREE.Shape();stackDeckShape.moveTo(-1.5,-1.5);stackDeckShape.lineTo(1.5,-1.5);stackDeckShape.lineTo(1.5,1.5);stackDeckShape.lineTo(-1.5,1.5);stackDeckShape.closePath();for(const [x,r]of[[0,.43],[.95,.17]]){const opening=new THREE.Path();opening.absarc(x,0,r,0,Math.PI*2,true);stackDeckShape.holes.push(opening);}const stackDeckGeometry=new THREE.ExtrudeGeometry(stackDeckShape,{depth:.12,steps:1,bevelEnabled:false});stackDeckGeometry.rotateX(-Math.PI/2);const stackDeck=part(stackDeckGeometry,'#d6e8f0',0,0,0,refineryStackPlatform);stackDeck.name='Stack crossover access deck';stackDeck.userData.stackAccessDeck=true;
for(const x of[-1.5,1.5])for(const [a,b]of(x<0?[[-1.5,-.3],[.3,1.5]]:[[-1.5,1.5]])){beam([x,.82,a],[x,.82,b],.025,'#96bacb',refineryStackPlatform);beam([x,.47,a],[x,.47,b],.022,'#b4d0dd',refineryStackPlatform);for(const z of[a,b])box(.04,.7,.04,'#a5c5d4',x,.47,z,refineryStackPlatform);}for(const z of[-1.5,1.5]){beam([-1.5,.82,z],[1.5,.82,z],.025,'#96bacb',refineryStackPlatform);beam([-1.5,.47,z],[1.5,.47,z],.022,'#b4d0dd',refineryStackPlatform);box(.04,.7,.04,'#a5c5d4',0,.47,z,refineryStackPlatform);}for(const x of[-1.18,1.18])for(const z of[-1.18,1.18])beam([x,0,z],[0,-.9,0],.045,'#92b5c7',refineryStackPlatform);
accessLadder(refineryEquipment,148.3,16.2,Math.PI,.3,1.57,.15,11.52);
const refineryStackCrossover=refineryPipe([[148.5,3.45,23.5],[149.25,3.45,23.5],[149.25,3.45,16.2],[149.25,11.95,16.2],[148.02,11.95,16.2]],.1);refineryStackCrossover.name='Connected high-level stack crossover';refineryStackCrossover.userData.stackConnection=true;
for(const y of[3.9,5.9,7.9,9.9,11.1])beam([148.3,y,16.2],[149.25,y,16.2],.035,'#a5c4d3',refineryEquipment);const stackFlange=cyl(.19,.09,'#b4d4e1',148.75,11.95,16.2,refineryEquipment);stackFlange.rotation.z=Math.PI/2;for(let i=0;i<6;i++){const a=i*Math.PI/3;part(new THREE.SphereGeometry(.025,6,4),'#779eaf',148.8,11.95+Math.cos(a)*.145,16.2+Math.sin(a)*.145,refineryEquipment);}refineryUnits.platforms=[refineryStackPlatform];
// Overhead pipe rack and connected low-level process lines.
for(const x of[115.4,149]){const terminal=box(.7,1.1,1.25,'#d5e9f1',x,.8,23.75,refineryEquipment);terminal.name='Refinery header terminal manifold';refineryUnits.ports.push(terminal);box(.9,.12,1.45,'#abcbd9',x,.2075,23.75,refineryEquipment);}

for(const x of[115.4,124,132.5,141,149]){for(const z of[23.3,24.3])box(.1,3.2,.1,'#a9c7d6',x,1.76,z,refineryEquipment);box(.12,.1,1.3,'#bcd5e1',x,3.38,23.8,refineryEquipment);}for(const z of[23.5,24.0])refineryPipe([[115.4,1.0,z],[115.4,3.45,z],[149,3.45,z],[149,1.0,z]],.095);
// Normal-facing takeoffs with collars. Keep process lines below landings and off the access ladders.
refineryPipe([[120.3,.75,21.65],[120.3,.75,23.5],[128.5,.75,23.5],[128.5,2,23.5],[128.5,2,26.55]],.12);
refineryPipe([[127.2,.75,21.65],[127.2,.75,23.5]],.12);
for(const x of[120.3,127.2])vesselSocket(refineryEquipment,x,.75,21.75,0,1);
vesselSocket(refineryEquipment,128.5,2,26.45,0,-1);
refineryPipe([[129.55,2.6,27.6],[131,2.6,27.6],[131,1.2,27.6],[131,1.2,32],[138.8,1.2,32],[138.8,1.2,39.1],[140.1,1.2,39.1]],.13);
vesselSocket(refineryEquipment,129.65,2.6,27.6,1,0,.13);
vesselSocket(refineryEquipment,140,1.2,39.1,-1,0,.13);
refineryPipe([[140.1,.75,34.8],[139.5,.75,34.8],[139.5,.75,41.35],[148.65,.75,41.35],[148.65,.75,34.8],[147.8,.75,34.8]],.1);
refineryPipe([[140.1,.75,39.1],[139.5,.75,39.1]],.1);
refineryPipe([[147.8,.75,39.1],[148.65,.75,39.1]],.1);
for(const z of[34.8,39.1]){
 vesselSocket(refineryEquipment,140,.75,z,-1,0,.1);
 vesselSocket(refineryEquipment,147.9,.75,z,1,0,.1);
}
refineryPipe([[136.02,8.64,19.2],[138.7,8.64,19.2],[138.7,5.82,19.2],[138.7,5.82,21.1],[139.76,5.82,21.1]],.1);
vesselSocket(refineryEquipment,136.1,8.64,19.2,1,0,.1);
vesselSocket(refineryEquipment,139.68,5.82,21.1,-1,0,.1);
for(const x of [140.4,143]){
 refineryPipe([[x+.65,3.32,21.1],[x+1.95,3.32,21.1]],.09);
 vesselSocket(refineryEquipment,x+.72,3.32,21.1,1,0,.09);
 vesselSocket(refineryEquipment,x+1.88,3.32,21.1,-1,0,.09);
}
refineryPipe([[131.4,1,37.3],[131.4,1,32],[136.4,1,32],[136.4,2.6,32],[136.4,2.6,31.25]],.12);
// Control room, matching industrial sign, and a tanker loading canopy.
const refineryOperationsBuilding=masonryBox(11.6,4.2,14.2,'#f8faff',120,2.26,34,refineryEquipment);refineryOperationsBuilding.name='Expanded refinery operations building';refineryOperationsBuilding.userData.refineryOperationsBuilding=true;const refineryControlRoof=box(12,.18,14.6,architecturalWhite,120,4.45,34,refineryEquipment);refineryControlRoof.userData.factoryRoof=true;box(.08,.15,14.2,'#8acbdc',114.15,4.25,34,refineryEquipment);
for(const x of[116.5,120,123.5])for(const z of[30,34,38]){
 metalRoofFan(refineryEquipment,x,4.89,z,.37,'Oil Refinery');
}
for(const z of[28.5,30.8,33.1,35.4,37.7,40])box(.035,1.5,1.15,'#9acbdc',114.18,1.7,z,refineryEquipment);const refinerySign=westSign(refineryEquipment,'OIL REFINERY',114.2,3.4,34,9);refinerySign.name='Uniform industrial oil refinery sign';Object.assign(refinerySign.userData,{uniformIndustrialSign:true,width:9,height:1.5,naturalTextAspect:true});
const loading=new THREE.Group();loading.name='Refinery tanker loading bay';refineryEquipment.add(loading);for(const x of[126.9,136.9])for(const z of[36.3,40.3])box(.14,3.1,.14,'#b0cedc',x,1.71,z,loading);roofBox(10.7,.16,4.8,'#e9f5fa',131.9,3.34,38.3,loading);box(10.7,.18,.14,'#6bc2d2',131.9,3.27,40.67,loading);refineryUnits.loading.push(loading);
const loadingMeter=box(.6,1.65,.6,'#d2e7f0',131.4,.9975,37.3,refineryEquipment);loadingMeter.name='Refinery loading metering connection';refineryUnits.ports.push(loadingMeter);box(.8,.06,.8,'#a8c9d8',131.4,.1775,37.3,refineryEquipment);
function refineryTanker(x,z){const truck=new THREE.Group();truck.name='Refinery product tanker';truck.position.set(x,.16,z);truck.rotation.y=Math.PI/2;refineryEquipment.add(truck);box(1.1,.18,4.3,'#7e9eae',0,.45,0,truck);box(1.2,1.0,1.0,'#f7fcff',0,1.0,1.6,truck).userData.carPaint=true;box(.95,.4,.025,'#3b6b82',0,1.14,2.13,truck);const oilShell=storageSilver;const tank=part(new THREE.CylinderGeometry(.56,.56,2.8,40),oilShell,0,1.2,-.55,truck);tank.rotation.x=Math.PI/2;for(const dz of[-1.95,.85]){const end=part(new THREE.SphereGeometry(.56,32,16),crownSilver,0,1.2,dz,truck);end.scale.z=.2;}for(const dz of[-1.4,.3]){const band=cyl(.57,.1,'#8dcbdc',0,1.2,dz,truck);band.rotation.x=Math.PI/2;}for(const dx of[-.62,.62])for(const dz of[-1.4,0,1.5]){const wheel=cyl(.23,.13,'#496c7e',dx,.23,dz,truck);wheel.rotation.z=Math.PI/2;}return truck;}refineryTanker(131.4,38.3);
for(const x of[126.9,136.9])box(.055,.012,4.6,'#ddcc88',x,.19,38.3,welding);
// One continuous paved network: entrance, west access, south lane and loading apron.
const refineryRoadOutline=[[105.2,13.8],[113.5,13.8],[113.5,41.7],[126.4,41.7],[126.4,35.9],[137.4,35.9],[137.4,41.7],[154.8,41.7],[154.8,43.1],[105.2,43.1],[105.2,28.2],[102.95,28.2],[102.95,21.8],[105.2,21.8]],refineryRoadShape=new THREE.Shape();refineryRoadOutline.forEach(([x,z],i)=>i?refineryRoadShape.lineTo(x,-z):refineryRoadShape.moveTo(x,-z));refineryRoadShape.closePath();const refineryRoadGeometry=new THREE.ExtrudeGeometry(refineryRoadShape,{depth:.025,bevelEnabled:false,steps:1});refineryRoadGeometry.rotateX(-Math.PI/2);const refinerySouthRoad=part(refineryRoadGeometry,'#38445c',0,.1475,0,welding);refinerySouthRoad.name='Oil refinery south service road';Object.assign(refinerySouthRoad.userData,{connectedToWestAccess:true,southServiceRoad:true,continuousRoadNetwork:true,connectedLoadingApron:true});
// Sloped gate apron shares exact endpoint heights with the public and internal roads.
const refineryGateProfile=new THREE.Shape();refineryGateProfile.moveTo(100.17,-.11);refineryGateProfile.lineTo(102.95,.0925);refineryGateProfile.lineTo(102.95,.1725);refineryGateProfile.lineTo(100.17,-.03);refineryGateProfile.closePath();const refineryGateGeometry=new THREE.ExtrudeGeometry(refineryGateProfile,{depth:6.4,bevelEnabled:false,steps:1});refineryGateGeometry.translate(0,0,21.8);const refineryGateRoad=part(refineryGateGeometry,'#38445c',0,0,0,welding);refineryGateRoad.name='Continuous refinery public-road entrance ramp';
const refineryRoadGuide=new THREE.CurvePath();refineryRoadGuide.add(new THREE.LineCurve3(new THREE.Vector3(108.8,.1785,15.8),new THREE.Vector3(108.8,.1785,41.7)));refineryRoadGuide.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(108.8,.1785,41.7),new THREE.Vector3(108.8,.1785,42.4),new THREE.Vector3(109.5,.1785,42.4)));refineryRoadGuide.add(new THREE.LineCurve3(new THREE.Vector3(109.5,.1785,42.4),new THREE.Vector3(154.1,.1785,42.4)));const refineryGuideLength=refineryRoadGuide.getLength();for(let distance=0;distance<refineryGuideLength;distance+=2){const t=distance/refineryGuideLength,point=refineryRoadGuide.getPointAt(t);if(point.x<110&&point.z>20.8&&point.z<29.2||point.z>41&&point.x>125.4&&point.x<138.4)continue;const tangent=refineryRoadGuide.getTangentAt(t),stripe=box(.055,.008,.65,'#f5fbfe',point.x,point.y,point.z,welding);stripe.rotation.y=Math.atan2(tangent.x,tangent.z);}box(49.6,.12,.08,'#ecf7fb',130,.2075,43.15,welding);
Object.assign(welding.userData,{compactProcessLayout:true,operationsBuildingWidth:11.6,operationsBuildingLength:14.2,processBuildingWidth:7.8,processBuildingLength:6});
steelTruck(111,30.76,welding);for(const z of[-48,-21,10,40])for(const x of[108,153])tree(x,z,.9);
// South harbour occupies a quay projecting into the existing blue sea.
const harbour=groups.harbour;const harbourGround=box(76,.7,23.5,'#c3d8df',38,-.28,64.25,harbour);pavedBox(76,.12,23.5,'#e3eef2',38,.13,64.25,harbour);for(const [lo,hi]of[[0,4.4],[11.6,68.4],[75.6,76]]){box(hi-lo,.7,3.3,'#c3d8df',(lo+hi)/2,-.28,50.85,harbour);pavedBox(hi-lo,.12,3.3,'#e3eef2',(lo+hi)/2,.13,50.85,harbour);}
// The harbour boundary meets the coastal road, covering the former sand gap.
function harbourTree(x,z,size=.8){const first=scene.children.length;tree(x,z,size);for(const child of scene.children.slice(first)){child.position.y+=.23;harbour.add(child);}}
for(const [lo,hi] of[[0,4.4],[11.6,68.4],[75.6,76]]){boundaryBox(hi-lo,1.35,.22,'#eef7fa',(lo+hi)/2,.86,51.1,harbour);box(hi-lo,.1,.3,'#c4dfe9',(lo+hi)/2,1.585,51.1,harbour);for(let x=lo+1.3;x<hi-1;x+=4.5){harbourTree(x,50.2,.72);}}
for(const x of[0,76]){boundaryBox(.22,1.35,24.9,'#eef7fa',x,.86,63.55,harbour);}
for(const x of[4.4,11.6,68.4,75.6])boundaryPost(.45,1.8,.45,'#f8faff',x,1.1,51.1,harbour);
// Illustrative ammonia-production hall, reactor skids and shore tank farm.
const ammoniaEquipmentStart=harbour.children.length;
masonryBox(16,5,10,architecturalWhite,23,2.7,76,harbour);roofBox(16.4,.2,10.4,'#7665ed',23,5.3,76,harbour);for(let x=16.5;x<31;x+=2.3)box(1.4,2,.025,glass,x,2.30,81.04,harbour);const ammoniaSign=industrialSign('AMMONIA · NH₃',10,{maxHeight:.88});mountedNameboard(ammoniaSign,harbour,23,4.33,81);
const harbourPipeRuns=[];
for(const x of[36,41]){
 const tower=new THREE.Group();tower.name='Ammonia process tower';tower.position.set(x,0,74);harbour.add(tower);
 part(new THREE.CylinderGeometry(1.25,1.25,7,48),storageSilver,0,3.7,0,tower);
 cyl(1.27,.35,cyan,0,5.7,0,tower);
 tankCrown(tower,0,7.2,0,1.25,.6);
 towerWalk(tower,0,5.23,0,1.25,Math.PI*.25);
 // Keep the ladder clear of the front-facing outlet on the second vessel.
 accessLadder(tower,0,0,Math.PI*.25,1.25,1.88,.19,5.23);
}
for(const x of[53,65])for(const z of[74,84]){
 const tank=new THREE.Group();tank.name='Ammonia bulk storage tank';tank.position.set(x,0,z);harbour.add(tank);
 part(new THREE.CylinderGeometry(3.3,3.3,4.61,48),storageSilver,0,2.505,0,tank);
 storageRoof(tank,0,4.81,0,3.3,Math.PI*.25,.19);
}
for(const z of[74,84]){
 harbourPipe([[56.2,1.62,z],[61.8,1.62,z]],'#82ced8');
 vesselSocket(harbour,56.3,1.62,z,1,0,.13);vesselSocket(harbour,61.7,1.62,z,-1,0,.13);
}
harbourPipe([[65,1.62,77.22],[65,1.62,80.78]],'#82ced8');
vesselSocket(harbour,65,1.62,77.3,0,1,.13);vesselSocket(harbour,65,1.62,80.7,0,-1,.13);
// Five parallel silver buffers share a header on each side of the skid.
for(let i=0;i<5;i++){
 const x=32+2.5*i;
 const buffer=softEndedTank(.7,5,storageSilver,x,1.1,84,harbour);
 buffer.name='Ammonia horizontal buffer';buffer.rotation.x=Math.PI/2;
 for(const z of[82.4,85.6])box(.65,.42,.36,'#a5bcc9',x,.4,z,harbour);
 for(const side of[-1,1]){
  const endZ=84+2.5*side;
  vesselSocket(harbour,x,1.1,endZ,0,side,.1);
  harbourPipe([[x,1.1,endZ],[x,1.1,84+3.22*side]],'#68bccd',.1);
 }
}
for(const z of[80.78,87.22]){
 harbourPipe([[32,1.1,z],[42,1.1,z]],'#68bccd',.12);
 for(const x of[32,42])part(new THREE.SphereGeometry(.12,12,8),'#68bccd',x,1.1,z,harbour);
}
// Feed the inlet and return headers from the two bends of the blue process line.
harbourPipe([[32,1.1,80.78],[32,1.1,79]],'#68bccd',.1);
harbourPipe([[42,1.1,87.22],[42,1.1,88]],'#68bccd',.1);
// One tube follows each centreline: tangent elbows replace intersecting capped rods.
function roundedPipeCentreline(points, bendRadius=.48){
 const vertices=points.map(p=>new THREE.Vector3(...p)),curve=new THREE.CurvePath();let cursor=vertices[0].clone();
 for(let i=1;i<vertices.length-1;i++){
  const corner=vertices[i],incoming=corner.clone().sub(vertices[i-1]).normalize(),outgoing=vertices[i+1].clone().sub(corner).normalize();
  if(incoming.dot(outgoing)>.999999)continue;
  const trim=Math.min(bendRadius,corner.distanceTo(vertices[i-1])*(i===1?.98:.48),corner.distanceTo(vertices[i+1])*(i===vertices.length-2?.98:.48)),entry=corner.clone().addScaledVector(incoming,-trim),exit=corner.clone().addScaledVector(outgoing,trim);
  if(cursor.distanceTo(entry)>1e-6)curve.add(new THREE.LineCurve3(cursor.clone(),entry));
  const angle=incoming.angleTo(outgoing);
  const handle=trim*(4/3)*Math.tan(angle/4)/Math.tan(angle/2);
  curve.add(new THREE.CubicBezierCurve3(entry,entry.clone().addScaledVector(incoming,handle),exit.clone().addScaledVector(outgoing,-handle),exit));cursor=exit;
 }
 if(cursor.distanceTo(vertices.at(-1))>1e-6)curve.add(new THREE.LineCurve3(cursor,vertices.at(-1).clone()));
 return curve;
}
function harbourPipe(points,color='#68bccd',radius=.13,parent=harbour){
 const vertices=points.map(p=>new THREE.Vector3(...p)),curve=roundedPipeCentreline(points);
 const mesh=part(smoothPipeGeometry(curve,radius),color,0,0,0,parent);
 mesh.name='Continuous harbour pipeline with tangent elbows';mesh.userData.harbourPipe=true;
 harbourPipeRuns.push({mesh,curve,vertices,radius,parent});return mesh;
}
harbourPipe([[31,1.1,79],[46,1.1,79],[46,1.1,88],[47.46,1.1,88]]);
// Only the milky jacket is drawn. Soft round pools of light travel just below its surface.
const transferClock={value:0};
function transferJacket(){
 const mat=new THREE.MeshPhysicalMaterial({name:'Frosted golden ammonia line',color:'#edc84c',transparent:true,opacity:.9,depthWrite:false,roughness:.55,clearcoat:.63,clearcoatRoughness:.31});
 mat.customProgramCacheKey=()=> 'nova-frosted-gold-transfer';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.travelTime=transferClock;
  shader.uniforms.sketchMix=sketchBlend;
  shader.uniforms.runLength={value:transferOutlet.getLength()};
  const vars='varying float vRun; varying vec3 vFlowAxis;\n';
  shader.vertexShader=vars+'attribute vec3 flowAxis; uniform float runLength;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vRun=uv.x*runLength;
   vFlowAxis=normalMatrix*flowAxis;
  `);
  shader.fragmentShader=vars+`
   uniform float travelTime,sketchMix;
   float roundPool(float s,float across,float projection,float speed,float pitch,float phase){
    float q=(s-travelTime*speed)/pitch+phase;
    float id=floor(q)+phase;
    float jitter=.13*sin(id*23.41);
    float radius=.069+.018*sin(id*9.31+2.4);
    float dx=(fract(q)-.5+jitter)*pitch*projection;
    return radius-length(vec2(dx,across));
   }
   float blendDrops(float a,float b){
    float mixDepth=max(.065-abs(a-b),0.);
    return max(a,b)+mixDepth*mixDepth/.26;
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 axis=normalize(vFlowAxis),eye=normalize(vViewPosition),outward=normalize(vNormal);
   float along=dot(eye,axis);
   float projection=sqrt(max(.04,1.-along*along));
   float across=.13*dot(outward,cross(eye,axis))/projection;
   float s=vRun-.13*dot(eye,outward)*along/(projection*projection);
   float pool=blendDrops(roundPool(s,across,projection,.37,1.31,1.2),roundPool(s,across,projection,.62,1.19,4.6));
   pool=blendDrops(pool,roundPool(s,across,projection,.48,1.75,7.1));
   float blur=.066+min(.13,.55*fwidth(s)*projection);
   float glimmer=smoothstep(-blur,blur,pool)*smoothstep(.31,.66,projection)*(1.-sketchMix);
   // Deep gold seen through the frosted transfer line.
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.398,.004),glimmer*.96);
   diffuseColor.a+=glimmer*.07;
  `);
 };
 return mat;
}
harbourPipe([[66,1.1,84],[66,1.1,88],[48.54,1.1,88]]);
harbourPipe([[37.22,4.2,74],[39.78,4.2,74]],'#82ced8');
harbourPipe([[41,4.2,75.2],[41,4.2,79],[53,4.2,79],[53,4.2,80.8]],'#82ced8');
for(const [x,z,dx,dz]of[[37.25,74,1,0],[39.75,74,-1,0],[41,75.25,0,1],[53,80.7,0,-1]])vesselSocket(harbour,x,4.2,z,dx,dz,.13);
// Place the process equipment over the former sand area, beside the coastal road.
const ammoniaProcess=new THREE.Group();for(const child of harbour.children.slice(ammoniaEquipmentStart))ammoniaProcess.add(child);ammoniaProcess.position.z=-18;harbour.add(ammoniaProcess);
// One internal access road enters at the West gate and exits through the opposite East gate.
function connectedPlantPath(points,closed=true,radius=1.2){const p=points.map(([x,z])=>new THREE.Vector3(x,0,z)),path=new THREE.CurvePath(),count=p.length,joins=[];for(let i=0;i<count;i++){if(!closed&&(i===0||i===count-1)){joins.push({before:p[i],after:p[i]});continue;}const previous=p[(i-1+count)%count],next=p[(i+1)%count],d=Math.min(radius,p[i].distanceTo(previous)*.3,p[i].distanceTo(next)*.3);joins.push({before:p[i].clone().addScaledVector(previous.clone().sub(p[i]).normalize(),d),after:p[i].clone().addScaledVector(next.clone().sub(p[i]).normalize(),d)});}if(closed){for(let i=0;i<count;i++){const next=(i+1)%count;path.add(new THREE.QuadraticBezierCurve3(joins[i].before,p[i],joins[i].after));path.add(new THREE.LineCurve3(joins[i].after,joins[next].before));}}else{for(let i=0;i<count-1;i++){path.add(new THREE.LineCurve3(joins[i].after,joins[i+1].before));if(i+1<count-1)path.add(new THREE.QuadraticBezierCurve3(joins[i+1].before,p[i+1],joins[i+1].after));}}path.arcLengthDivisions=1600;path.updateArcLengths();return path;}
const harbourTrafficRoute=connectedPlantPath([[8,52],[8,72.8],[72,72.8],[72,47.5],[8,47.5]],true,3.5);
// A single constant-width ribbon replaces the oversized square corner pads.
const ammoniaRoadCentre=connectedPlantPath([[8,49.2],[8,72.8],[72,72.8],[72,49.2]],false,3.5),harbourRoadVertices=[],harbourRoadIndices=[],plantRoadSteps=640;
for(let i=0;i<=plantRoadSteps;i++){const t=i/plantRoadSteps,p=ammoniaRoadCentre.getPointAt(t),direction=ammoniaRoadCentre.getTangentAt(t).normalize(),normal=new THREE.Vector3(-direction.z,0,direction.x);for(const side of[-1,1]){const edge=p.clone().addScaledVector(normal,side*1.5);harbourRoadVertices.push(edge.x,harbourDrivingSurface(edge),edge.z);}if(i<plantRoadSteps){const k=i*2;harbourRoadIndices.push(k,k+2,k+1,k+1,k+2,k+3);}}
const harbourRoadGeometry=new THREE.BufferGeometry();harbourRoadGeometry.setAttribute('position',new THREE.Float32BufferAttribute(harbourRoadVertices,3));harbourRoadGeometry.setIndex(harbourRoadIndices);harbourRoadGeometry.computeVertexNormals();const plantRoadSurface=part(harbourRoadGeometry,new THREE.MeshStandardMaterial({color:'#38445c',roughness:.9,side:THREE.DoubleSide}),0,0,0,harbour);plantRoadSurface.name='Smooth connected ammonia plant roads';plantRoadSurface.userData.continuousRoundedCorners=true;
for(let distance=4;distance<ammoniaRoadCentre.getLength()-3;distance+=2.1){const t=distance/ammoniaRoadCentre.getLength(),p=ammoniaRoadCentre.getPointAt(t),direction=ammoniaRoadCentre.getTangentAt(t),marking=box(.65,.015,.06,'#faffff',p.x,harbourDrivingSurface(p)+.02,p.z,harbour);marking.rotation.y=-Math.atan2(direction.z,direction.x);}
// Solid, graded shoulders close the exposed strips beside both gate ramps.
const ammoniaGateShoulders=[];
for(const centre of[8,72])for(const side of[-1,1]){const vertices=[],indices=[],steps=48;for(let i=0;i<=steps;i++){const z=49.2+3.3*i/steps,inner=centre+side*1.5,outer=centre+side*3.6,innerY=Math.min(.19,harbourDrivingSurface({z})+.025);vertices.push(inner,innerY,z,outer,.19,z,inner+side*.06,-.63,z,outer,-.63,z);if(i<steps){const k=i*4;indices.push(k,k+4,k+1,k+1,k+4,k+5,k+2,k+6,k,k,k+6,k+4,k+1,k+5,k+3,k+3,k+5,k+7);}}for(const k of[0,steps*4])indices.push(k,k+1,k+2,k+2,k+1,k+3);const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();const shoulder=part(geometry,new THREE.MeshStandardMaterial({color:'#e3eef2',roughness:.9,side:THREE.DoubleSide}),0,0,0,harbour);shoulder.name='Continuous ammonia gate concrete shoulder';shoulder.userData.gateShoulder={centre,side};ammoniaGateShoulders.push(shoulder);}
// Cars visit the existing station drop-off before returning to the ammonia entrance.
const stationVisitPoints=[[8,52],[8,72.8],[72,72.8],[72,47.5],[52.05,47.5],[48.05,46.3]].map(([x,z])=>new THREE.Vector3(x,0,z));for(let i=0;i<=30;i++){const p=stationDropoff.getPointAt(1-i/30);stationVisitPoints.push(new THREE.Vector3(p.x+rail.position.x-43.5,0,p.z));}for(const [x,z]of[[28.55,46.3],[25.05,47.5],[12,47.5],[8,49]])stationVisitPoints.push(new THREE.Vector3(x,0,z));const harbourCarRoute=connectedPlantPath(stationVisitPoints.map(p=>[p.x,p.z]),true,3.5);
// Gentle approach ramps meet the drop-off road without floating wheels.
for(const x of[72.05,91.55]){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([x-1.4,.205,45.8,x+1.4,.205,45.8,x-1.4,-.03,46.4,x+1.4,-.03,46.4],3));geo.setIndex([0,2,1,1,2,3]);geo.computeVertexNormals();geo.translate(-rail.position.x,0,0);part(geo,stationDropoffSurface.material,0,0,0,rail).castShadow=false;}
function harbourDrivingSurface(p){if(p.z>=49.2)return THREE.MathUtils.lerp(-.03,.25,THREE.MathUtils.smoothstep(p.z,49.2,52.5));if(p.z<=45.8)return .205;if(p.z<46.4)return THREE.MathUtils.lerp(.205,-.03,(p.z-45.8)/.6);return -.03;}
// Two passenger cars use the eastern road beyond the port. Return through
// the entrance lane to the station without turning a tanker in a narrow lane.
const eastExcursion=[[8,52],[8,72.8],[72,72.8],[72,50],[72,46.74],[76,46.74],[118,46.74]];
for(let i=1;i<=18;i++){
 const a=Math.PI*i/18;
 eastExcursion.push([118+.76*Math.sin(a),47.5-.76*Math.cos(a)]);
}
eastExcursion.push([82,48.26],[78,48.26],[73,47.5],...stationVisitPoints.slice(4).map(p=>[p.x,p.z]));
const eastCoastRoute=smoothDrivingRoute(connectedPlantPath(eastExcursion,true,3.5));
const harbourVehicles=[];
for(let i=0;i<6;i++){
 const truck=i%3===2,g=truck?fuellingTruck.clone(true):cars[i%3].group.clone(true);
 const route=truck?harbourTrafficRoute:i%3===1?eastCoastRoute:harbourCarRoute;
 g.rotation.set(0,0,0);g.userData.steeringReady=false;harbour.add(g);
 const distance=route.getLength()*[.02,.47,.29,.52,.97,.79][i];
 harbourVehicles.push({group:g,truck,route,distance,baseSpeed:1.23,motionSpeed:0,completedLaps:0});
}
function updateHarbourTraffic(dt){trafficSnapshot=null;for(const vehicle of harbourVehicles){const length=vehicle.route.getLength();let step=safeRoadStep(vehicle,cruisingSpeed(vehicle,harbourVehicles)*dt);vehicle.motionSpeed=THREE.MathUtils.damp(vehicle.motionSpeed,dt>0?step/dt:vehicle.baseSpeed,3,dt);step=Math.min(step,vehicle.motionSpeed*dt);vehicle.distance+=step;if(vehicle.distance>=length){vehicle.distance%=length;vehicle.completedLaps++;}const p=vehicle.route.getPointAt(vehicle.distance/length),v=drivingDirection(vehicle.route,vehicle.distance,vehicle.truck?1.6:1);vehicle.group.position.set(p.x,harbourDrivingSurface(p)-(vehicle.truck?.0255:.06),p.z);smoothVehicleYaw(vehicle.group,vehicle.truck?Math.atan2(v.x,v.z):Math.atan2(-v.z,v.x),dt);vehicle.group.visible=true;}}
updateHarbourTraffic(0);
// Two stationary tanker trucks at loading bays beside the ammonia hall.
const harbourParkedTrucks=[];for(const x of[20,26]){box(3.1,.025,5.1,'#cadce4',x,.205,66.5,harbour);for(const dx of[-1.45,1.45])box(.06,.012,5,'#faffff',x+dx,.225,66.5,harbour);const truck=fuellingTruck.clone(true);truck.position.set(x,.2175-.0255,66.5);truck.rotation.set(0,Math.PI,0);harbour.add(truck);harbourParkedTrucks.push(truck);}
// A loading jetty carries pipes out to the ship in the water.
// The side flight stays on the quay, between the road and the water.
{
 const stairs=new THREE.Group();stairs.name='Jetty access from the quay';harbour.add(stairs);
 const step='#d5e4ef',side='#6e92ad',rail='#acccdc',trim='#ffcb56';
 const x=45,z=75.12,ground=.19,deck=3.4,risers=18,rise=(deck-ground)/risers,going=.274,width=1.16;
 const edge=x+(risers-1)*going;
 box(1.34,.23,1.08,side,x-.67,deck-.185,74.96,stairs);
 box(1.34,.07,1.08,step,x-.67,deck-.035,74.96,stairs);
 for(let i=1;i<risers;i++){
  const xx=edge-(i-.5)*going,top=ground+rise*i;
  box(going,.075,width,step,xx,top-.0375,z,stairs);
  box(.036,.011,width-.08,trim,xx+going*.5-.033,top+.0055,z,stairs);
 }
 function rails(a,b,sections){
  const interpolate=(i,h)=>[a[0]+(b[0]-a[0])*i/sections,a[1]+(b[1]-a[1])*i/sections+h,a[2]+(b[2]-a[2])*i/sections];
  for(let i=0;i<sections;i++)beam(interpolate(i,a[1]===b[1]?0:-.12),interpolate(i,.74),.03,side,stairs);
  for(const h of [.36,.74])beam(interpolate(0,h),interpolate(sections,h),h>.5?.036:.021,rail,stairs);
 }
 for(const sign of [-1,1]){
  const zz=z+sign*(width/2-.04);
  const support=box(Math.hypot(edge-x+.07,deck-ground-rise),.135,.09,side,(edge+x-.07)/2,(ground+rise+deck)/2-.16,zz,stairs);
  support.rotation.z=-Math.atan2(deck-ground-rise,edge-x+.07);
  box(.18,.14,.17,side,edge-.04,ground+.07,zz,stairs);
  rails([edge,ground+rise,zz],[x,deck,zz],5);
 }
 
 rails([x,deck,z-.54],[43.72,deck,z-.54],1);
 rails([43.72,deck,z-.54],[43.72,deck,75.58],1);
 // Leave a clear opening for the amber pipe in the shore-end rail.
 rails([43.72,deck,75.58],[43.22,deck,75.58],1);
 beam([43.22,deck,75.58],[43.22,deck+.74,75.58],.03,side,stairs);
 rails([42.78,deck,75.58],[41.07,deck,75.58],2);
 beam([x,deck,z+.54],[44.93,deck,z+.54],.038,side,stairs);
 for(const h of [.36,.74])beam([x,deck+h,z+.54],[44.93,deck+h,z+.54],h>.5?.036:.021,rail,stairs);
 for(const xx of [41.07,44.93])rails([xx,deck,xx>43?75.66:75.58],[xx,deck,86.79],10);
 for(const xx of [41.07,44.93])beam([xx,deck,86.79],[xx,deck+.74,86.79],.03,side,stairs);
 for(const xx of [43.82,44.82]){
  cyl(.072,deck-.30-ground,side,xx,(deck-.30+ground)/2,74.78,stairs);
  cyl(.135,.08,rail,xx,ground+.04,74.78,stairs);
 }
}
// End above the gunwale, clear of the rolling tank. Keep the navigation channel open.
box(4,.3,11.4,'#cfdee5',43,3.25,81.2,harbour);for(const z of[77.5,84])for(const x of[41.5,44.5])cyl(.22,4.05,'#9bb9c9',x,1.25,z,harbour);
// The shore line tees into the low process header, rises above the jetty and
// drops vertically into the carrier's swivel socket. No diagonal loose arm.
harbourPipe([[48,1.1,70.45],[48,1.1,71.16],[43,1.1,71.16],[43,3.8,71.16],[43,3.8,87.5],[39,3.8,87.5],[39,2.6,87.5]],transferJacket());
const transferOutlet=harbourPipeRuns.at(-1).curve;
const transferBox=new THREE.Group();transferBox.name='Ammonia marine transfer junction';transferBox.position.set(48,1.1,70);harbour.add(transferBox);
box(1.02,.74,.84,'#6557f5',0,0,0,transferBox);
box(1.10,.08,.91,'#ced5dd',0,.41,0,transferBox);
for(const side of [-1,1]){const flange=cyl(.21,.15,'#55e8cf',side*.54,0,0,transferBox);flange.rotation.z=Math.PI/2;}
const shipPort=cyl(.21,.15,'#ffd95a',0,0,.45,transferBox);shipPort.rotation.x=Math.PI/2;
const transferPlate=industrialSign('NH₃',.56,{maxHeight:.22,background:null});part(transferPlate.geometry,transferPlate.material,0,.265,.426,transferBox);
for(const x of [-.34,.34])box(.10,.72,.14,'#bec7d4',x,-.72,0,transferBox);
// Arc length and a local tangent keep the blurred circles round as the line bends.
const transferGlass=harbourPipeRuns.at(-1).mesh;
transferGlass.renderOrder=1;
{
 const g=transferGlass.geometry;
 const axis=new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
 const stride=g.parameters.radialSegments+1;
 g.tangents.forEach((t,i)=>{
  for(let j=0;j<stride;j++)axis.setXYZ(i*stride+j,t.x,t.y,t.z);
 });
 g.setAttribute('flowAxis',axis);
}
function updateTransferFlow(time){transferClock.value=time;}

for(const z of[77.5,84,86.43]){box(.12,.35,.12,'#89afbf',43,3.575,z,harbour);box(.65,.08,.35,'#b6d2df',43,3.43,z,harbour);}
for(let x=2;x<75;x+=5){box(.8,.7,.35,'#58798b',x,-.1,76.1,harbour);cyl(.12,.3,'#668c9e',x===47?50.8:x,.34,75,harbour);}
// Tank-carrying ship: full hull, bridge, deck and large rounded ammonia cargo tanks.
const shipWindowMaterial=new THREE.MeshStandardMaterial({color:'#4d95ad',roughness:.35,emissive:'#8dd7ed',emissiveIntensity:0});const ammoniaShip=new THREE.Group();ammoniaShip.position.set(28,-.14,90);harbour.add(ammoniaShip);ammoniaShip.name='NOVA ammonia carrier';
const carrierStacks=[-1.68,1.68].map(z=>({x:-17.59,z,base:7.56,top:10.88}));
const shipSign=industrialSign('AMMONIA CARRIER',10.8,{maxHeight:.82,background:null,ink:'#ffffff'});
{
 const navy='#273553',red='#e4516a',deck='#315375',ivory='#f4f9ff',steel='#91b1c3',railMetal='#cee4ed',mint='#65e2ca';
 // Both hull skins, the deck and guardrails use one continuous curved perimeter.
 const section=(x,z)=>new THREE.Vector3(x,0,z);
 const profile=[];
 function sweepSide(points,steps){
  const curve=new THREE.CubicBezierCurve3(...points.map(p=>section(...p)));
  for(let i=profile.length?1:0;i<=steps;i++)profile.push(curve.getPoint(i/steps));
 }
 sweepSide([[-23.3,0],[-23.3,3.45],[-22.43,4.48],[-20,4.48]],48);
 profile.push(section(16.8,4.48));
 sweepSide([[16.8,4.48],[20.5,4.48],[24.21,2.25],[25.56,.80]],54);
 sweepSide([[25.56,.80],[25.84,.50],[26,.28],[26,0]],20);
 const perimeter=profile.concat(profile.slice(1,-1).reverse().map(p=>section(p.x,-p.z)));
 const outline=perimeter.map(p=>[p.x,p.z]);
 function loft(levels,color,label){
  const p=[],index=[],n=outline.length;
  levels.forEach(([y,s],i)=>outline.forEach(([x,z],j)=>{
   p.push(x*s,y,z*s);
   if(!i)return;
   const k=(i-1)*n+j,l=(i-1)*n+(j+1)%n;
   index.push(k,l,k+n,k+n,l,l+n);
  }));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();
  const shell=part(g,new THREE.MeshStandardMaterial({color,metalness:.17,roughness:.48,side:THREE.DoubleSide}),0,0,0,ammoniaShip);shell.name=label;
 }
 loft([[-1.15,.86],[-.51,.917],[.07,.963],[.81,.995]],red,'Coral antifouling hull');
 loft([[.81,.995],[.94,1],[2.04,1]],navy,'Deep navy carrier bulwark');
 loft([[2.04,1],[2.11,1]],mint,'Mint gunwale');
 const shape=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x,-z)));
 const mainDeck=part(new THREE.ShapeGeometry(shape),deck,0,2.11,0,ammoniaShip);mainDeck.rotation.x=-Math.PI/2;mainDeck.name='Slate blue working deck';
 for(const s of [-1,1]){
  const nameplate=part(shipSign.geometry,shipSign.material,.5,1.46,4.492*s,ammoniaShip);
  nameplate.rotation.y=s<0?Math.PI:0;
 }
 // Batch the repeated fittings in local space to keep them rigid during pitch and roll.
 const fittings=new THREE.Group();
 const B=(x,y,z,w,h,d,m)=>box(w,h,d,m,x,y,z,fittings);
 const C=(x,y,z,r,h,m)=>cyl(r,h,m,x,y,z,fittings);
 const R=(a,b,r=.035,m=railMetal)=>beam(a,b,r,m,fittings);
 function fence(a,b,y,z,h=.48,spacing=1.7){
  const n=Math.ceil((b-a)/spacing);
  for(let i=0;i<=n;i++)B(a+(b-a)*i/n,y+h/2,z,.052,h,.052,railMetal);
  for(const f of [.48,1])B((a+b)/2,y+h*f,z,b-a+.05,.042,.042,railMetal);
 }
 // Offset along the inward normal, so the stanchions follow the deck even at the ends.
 const inset=perimeter.map((p,i)=>{
   const last=perimeter[(i+perimeter.length-1)%perimeter.length],next=perimeter[(i+1)%perimeter.length];
   const tangent=p.clone().sub(last).normalize().add(next.clone().sub(p).normalize()).normalize();
   return section(p.x+.225*tangent.z,p.z-.225*tangent.x);
 });
 // Keep the straight runs exactly straight between the two bends.
 const railPoints=[];
 for(let i=0;i<inset.length;i++){
   const a=inset[i],b=inset[(i+1)%inset.length],n=Math.ceil(a.distanceTo(b)/.26);
   for(let j=0;j<n;j++)railPoints.push(a.clone().lerp(b,j/n));
 }
 function guardrails(path,base,closed,spacing=1.27){
  path.arcLengthDivisions=2400;
  const length=path.getLength(),count=Math.round(length/spacing);
  for(let i=0;i<(closed?count:count+1);i++){
   const p=path.getPointAt(i/count);C(p.x,base+.26,p.z,.031,.52,railMetal);
  }
  for(const height of [.25,.52]){
   const tube=new THREE.TubeGeometry(path,Math.ceil(length*11),height===.52?.036:.023,12,closed);
   const rail=part(tube,railMetal,0,base+height,0,ammoniaShip);
   rail.name=closed?'Continuous carrier guardrail':'Bridge access guardrail';
  }
 }
 guardrails(new THREE.CatmullRomCurve3(railPoints,true),2.11,true);
 for(const s of [-1,1]){
  for(const x of [-19,-13,-6,6,12,16]){
   B(x,1.39,s*4.494,.064,.35,.019,ivory);
   B(x,1.58,s*4.494,.23,.048,.019,ivory);
   for(let i=0;i<3;i++)B(x+.07,.98+.085*i,s*4.494,.12,.025,.018,ivory);
  }
 }
 // The wheelhouse sets a common facade line for all three occupied decks.
 const cabX=-16.1,cabW=4.25,cabD=5.82,frontX=cabX+cabW/2;
 function gallery(y,open){
   const path=new THREE.CurvePath();
   const x0=cabX-2.66,x1=cabX+2.66,z=3.48,r=.24;
   let p=section(x1,open?.60:0);
   function line(x,d){const q=section(x,d);path.add(new THREE.LineCurve3(p,q));p=q;}
   function bend(x,d,xx,dd){const q=section(xx,dd);path.add(new THREE.QuadraticBezierCurve3(p,section(x,d),q));p=q;}
   line(x1,z-r);bend(x1,z,x1-r,z);
   line(x0+r,z);bend(x0,z,x0,z-r);
   line(x0,-z+r);bend(x0,-z,x0+r,-z);
   line(x1-r,-z);bend(x1,-z,x1,-z+r);
   line(x1,open?-.60:0);
   guardrails(path,y,!open,1.20);
 }
 const floors=[2.11,4.205,6.30,7.56];
 for(let level=0;level<3;level++){
   const bottom=floors[level],top=floors[level+1],h=top-bottom-.16;
   B(cabX,bottom+h/2,0,cabW,h,cabD,ivory);
   B(cabX,top-.11,0,5.56,.10,7.22,ivory);
   B(cabX,top-.03,0,5.56,.06,7.22,deck);
   gallery(top,level===1);
   const bridge=level===2,wy=bottom+h*.57;
   for(const s of [-1,1]){
    for(let i=0;i<5;i++)B(cabX+(i-2)*.78,wy,2.925*s,bridge?.69:.48,bridge?.59:.53,.05,shipWindowMaterial);
    for(let i=-3;i<=3;i++){
     if(!i&&s===1)continue;
     B(cabX+s*(cabW*.5+.015),wy,i*.78,.05,bridge?.68:.51,bridge?.69:.47,shipWindowMaterial);
    }
   }
   const doorH=bridge?.96:1.50;
   B(frontX+.035,bottom+doorH/2,0,.07,doorH,.72,bridge?shipWindowMaterial:steel);
   B(frontX+.076,bottom+doorH*.68,0,.02,.34,.48,shipWindowMaterial);
 }
 for(const s of [-1,1]){
  // Tie the aft rescue equipment to its cradles inside the perimeter rail.
  for(const x of [-21.04,-19.66]){
   B(x,2.42,s*3.32,.14,.62,.50,steel);
   B(x,2.75,s*3.32,.18,.09,.64,navy);
  }
  B(-20.35,2.98,s*3.32,1.9,.38,.49,'#ffd95a');
 }
 for(const stack of carrierStacks){
  const {x,z,base,top}=stack;
  C(x,base+.10,z,.594,.20,steel);
  hollowChimney(.445,top-base,navy,x,(base+top)*.5,z,ammoniaShip);
  for(const [offset,h,c]of[[.54,.31,red],[.22,.08,ivory],[.048,.08,steel]]){
   part(new THREE.CylinderGeometry(.459,.459,h,48,1,true),c,x,top-offset,z,ammoniaShip);
  }
 }
 for(const z of [-1.24,1.24]){
  R([-16.4,7.55,z],[-16.4,9.73,z],.05,navy);
  R([-17.1,7.55,z],[-16.4,8.91,z],.038,steel);
  C(-16.4,9.75,z,.105,.19,ivory);
 }
 B(-16.4,8.98,0,.5,.115,3.34,navy);C(-16.4,9.44,0,.073,.84,steel);B(-16.4,9.91,0,.18,.13,1.35,ivory);
 // Brushed cargo domes, equator bands, access ladders and hatch manifolds.
 for(const x of [-8,0,8,16]){
  const barrel=part(new THREE.CylinderGeometry(3.12,3.12,.89,96,1,true),storageSilver,x,2.555,0,ammoniaShip);
  barrel.name='Carrier brushed cargo tank';
  const dome=tankCrown(ammoniaShip,x,3,0,3.12,2.96,96);
  // A sparse subset of the real mesh rings and ribs describes each rounded tank.
  const ribs=[],positions=dome.geometry.attributes.position;
  const edge=(a,b)=>ribs.push(positions.getX(a),positions.getY(a),positions.getZ(a),positions.getX(b),positions.getY(b),positions.getZ(b));
  for(let j=0;j<96;j+=12)for(let i=0;i<48;i++)edge(i*97+j,(i+1)*97+j);
  for(const i of [16,32])for(let j=0;j<96;j++)edge(i*97+j,i*97+j+1);
  dome.geometry.userData.outlineProfile=ribs;
  part(new THREE.CylinderGeometry(3.158,3.18,.16,96,1,true),steel,x,2.19,0,ammoniaShip);C(x,5.985,0,.62,.17,steel);C(x,6.12,0,.515,.11,deck);
  for(const s of [-1,1]){
   const z=s*3.25;
   for(const side of [-1,1])R([x+.24*side,2.11,z],[x+.24*side,3,z],.033,steel);
   for(const h of [2.31,2.6,2.89])R([x-.24,h,z],[x+.24,h,z],.031,steel);
   for(let j=0;j<13;j++){
    const coords=(u,dx)=>[x+dx,3+3.08*Math.sin(u*.106),s*3.25*Math.cos(u*.106)];
    for(const dx of [-.24,.24])R(coords(j,dx),coords(j+1,dx),.031,steel);
    R(coords(j,-.24),coords(j,.24),.028,steel);
   }
   C(x,6.88,.53*s,.054,1.32,steel);C(x,7.56,.53*s,.118,.08,navy);
  }
 }
 // Raised service spine and open triangular trusses between the tanks.
 B(2.08,6.24,0,31.08,.12,1.26,deck);
 for(const s of [-1,1]){
  fence(-13.44,17.61,6.3,.601*s,.52,1.25);
  R([-13.32,6.0,.415*s],[17.62,6.0,.415*s],.085,steel);
  for(const x of [-12,-4,4,12]){
   const z=.54*s;
   B(x,4.15,z,.12,4.08,.12,steel);
   R([x-3,5.3,z],[x+3,5.3,z],.048,steel);
   for(let j=-3;j<3;j++)R([x+j,Math.abs(j)%2?6.16:5.3,z],[x+j+1,Math.abs(j)%2?5.3:6.16,z],.042,steel);
   for(const dx of [-1,1])R([x,4.2,z],[x+dx*1.27,5.3,z],.055,steel);
  }
 }
 // Foredeck winches, navigation light, anchor eyes and bollards.
 for(const s of [-1,1]){
  const winch=C(21.15,2.48,s*1.43,.32,1.33,navy);winch.rotation.x=Math.PI/2;
  for(const k of [-1,1]){const rim=C(21.15,2.48,s*1.43+k*.48,.395,.115,steel);rim.rotation.x=Math.PI/2;}
  B(21.15,2.19,s*1.43,.93,.16,1.66,steel);
  for(const x of [19.4,20.1]){C(x,2.32,s*3.06,.136,.42,navy);C(x,2.55,s*3.06,.19,.06,navy);}
  const eye=C(21.45,1.48,3.556*s,.255,.125,navy);eye.rotation.x=Math.PI/2;eye.rotation.z=-.39*s;
  R([21.46,1.48,s*3.6],[21.46,.99,s*3.6],.082,steel);
 }
 C(22.9,3.55,0,.09,2.88,steel);C(22.9,5.05,0,.18,.18,ivory);
 for(const s of [-1,1])R([22.9,4.65,0],[24.18,2.13,s*1.21],.022,navy);
 const parts=new Map();
 for(const m of fittings.children){
  const k=m.geometry.type+m.material.uuid;
  if(!parts.has(k))parts.set(k,[]);parts.get(k).push(m);
 }
 for(const list of parts.values()){
  const first=list[0],round=first.geometry.type==='CylinderGeometry';
  const g=round?new THREE.CylinderGeometry(1,1,1,list.some(obj=>obj.geometry.parameters.radiusTop>.11)?36:12):new THREE.BoxGeometry(1,1,1);
  const batch=new THREE.InstancedMesh(g,first.material,list.length);
  list.forEach((obj,j)=>{
   const p=obj.geometry.parameters;
   obj.scale.set(round?p.radiusTop:p.width,p.height,round?p.radiusBottom:p.depth);
   obj.updateMatrix();batch.setMatrixAt(j,obj.matrix);obj.geometry.dispose();
  });
  batch.name='Carrier deck fittings';batch.userData.rigidInstances=true;batch.castShadow=batch.receiveShadow=true;ammoniaShip.add(batch);
 }
}
// A generous swivel socket retains overlap through the carrier's gentle roll/bob.
const shipLoadingSocket=part(new THREE.SphereGeometry(.55,20,16),'#d3ba5a',11,2.7,-2.5,ammoniaShip);
shipLoadingSocket.name='Marine loading swivel coupling';
harbourPipe([[11,2.7,-2.5],[10.5,2.7,-2.5],[10.5,2.7,-3.47],[8,2.7,-3.47],[8,2.7,-3.06]],'#d3ba5a',.13,ammoniaShip);
box(.8,.6,.8,'#bdd6e0',11,2.2,-2.5,ammoniaShip);
// Quay lamps remain; the two mooring ropes have been removed.
const quayLamps=[];
for(const x of[2,13,68,74]){
 cyl(.065,4.4,'#a0bdcb',x,2.4,74.5,harbour);
 quayLamps.push(box(.5,.12,.3,'#f7fcff',x,4.65,74.5,harbour));
}
// Four support tugs sit in the sea around the carrier, gently moving with it.
const harbourTugs=[];
function supportTug(x,z,angle){
 const tug=launch.clone();tug.name='Harbor tug '+(harbourTugs.length+1);
 tug.position.set(x,.11,z);tug.rotation.y=angle;harbour.add(tug);
 harbourTugs.push({group:tug,x,z,angle,phase:harbourTugs.length*1.7});
}
supportTug(7,84.8,.12);supportTug(16,99.8,-.08);supportTug(50,100.2,.15);supportTug(57,87,-.35);
harbour.position.x=43.5;
function updateHarbour(now){const t=now*.001;updateTransferFlow(t);ammoniaShip.position.y=-.14+Math.sin(t*.65)*.12;ammoniaShip.rotation.x=Math.sin(t*.46)*.045;ammoniaShip.rotation.z=Math.sin(t*.53)*.009;for(let i=0;i<harbourTugs.length;i++){const tug=harbourTugs[i],angle=t*.075+i*Math.PI/2,rx=31+i*.2,rz=10.2+i*.1,x=28+Math.cos(angle)*rx,z=90+Math.sin(angle)*rz;const dx=-Math.sin(angle)*rx,dz=Math.cos(angle)*rz;tug.group.userData.speed=.075*Math.hypot(dx,dz);tug.group.position.set(x,.11+Math.sin(t*.9+tug.phase)*.06,z);tug.group.rotation.set(Math.sin(t*.7+tug.phase)*.01,Math.atan2(-dz,dx),Math.sin(t*.8+tug.phase)*.009);}}// Chunky bubble smoke on every requested factory chimney and vessel funnel.
const smokeEmitters=[...chimneySources.map(source=>({...source,kind:'factory',count:12,size:1.6,rise:10,rate:.1})),...carrierStacks.map(({x,top,z})=>({parent:ammoniaShip,x,y:top,z,kind:'ship',count:9,size:.81,rise:5.6,rate:.12})),...harbourTugs.map(tug=>({parent:tug.group,x:-.85,y:2.25,z:0,kind:'tug',count:10,size:.38,rise:2.6,rate:.16})),...fishingBoats.map(boat=>({parent:boat.group,x:-.85,y:2.25,z:0,kind:'riverboat',count:10,size:.32,rise:2.2,rate:.16}))];const smokeBubbleGeometry=new THREE.SphereGeometry(1,12,10);
function smokeRandom(seed){const value=Math.sin(seed*127.1+311.7)*43758.5453;return value-Math.floor(value);}
for(const source of smokeEmitters){await bootStep(73+smokeEmitters.indexOf(source)/smokeEmitters.length*2,'Shaping vessel and factory effects');source.world=new THREE.Vector3();source.parent.updateWorldMatrix(true,false);source.world.set(source.x,source.y,source.z);source.parent.localToWorld(source.world);const emitterSeed=smokeEmitters.indexOf(source)*97;for(let i=0;i<source.count;i++){const seed=emitterSeed+i*13+1,color=new THREE.Color('#97acb8').lerp(new THREE.Color('#c0ced5'),smokeRandom(seed));const material=new THREE.MeshStandardMaterial({color,roughness:1,metalness:0,transparent:true,opacity:.7,depthWrite:false});const puff=new THREE.Group(),lobes=[],instances=new THREE.InstancedMesh(smokeBubbleGeometry,material,4+(i%3));instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);instances.boundingSphere=new THREE.Sphere(new THREE.Vector3(),4);instances.castShadow=false;instances.renderOrder=2;puff.add(instances);puff.userData.instancedSmoke=true;for(let j=0;j<4+(i%3);j++){const r=seed+j*19,base=new THREE.Vector3((smokeRandom(r+1)-.5)*1.5,(smokeRandom(r+2)-.5)*.9,(smokeRandom(r+3)-.5)*1.2),radius=.48+smokeRandom(r+4)*.6,shape=new THREE.Vector3(radius,radius,radius);const bubble=new THREE.Object3D();bubble.position.copy(base);bubble.scale.copy(shape);bubble.rotation.set(smokeRandom(r+7)*2,smokeRandom(r+8)*3,smokeRandom(r+9)*2);bubble.updateMatrix();instances.setMatrixAt(j,bubble.matrix);lobes.push({bubble,base,shape,seed:r});}puff.position.copy(source.world);puff.scale.setScalar(0);scene.add(puff);factorySmoke.push({source,puff,material,instances,lobes,seed,sizeVariation:.7+smokeRandom(seed+11)*.6,phase:i/source.count,lastAge:undefined,origin:source.world.clone()});}}
function updateFactorySmoke(now){const time=now*.001;animateFlare(time);for(const source of smokeEmitters){source.parent.updateWorldMatrix(true,false);source.world.set(source.x,source.y,source.z);source.parent.localToWorld(source.world);}for(const smoke of factorySmoke){const age=(time*smoke.source.rate+smoke.phase)%1;if(smoke.lastAge===undefined||age<smoke.lastAge)smoke.origin.copy(smoke.source.world);smoke.lastAge=age;const leafProfile=Math.sin(Math.PI*age)**1.8,leafWidth=age<.5?.1+.9*leafProfile:leafProfile,scale=.5*smoke.source.size*smoke.sizeVariation*leafWidth,turbulence=Math.sin(Math.PI*age)**2;if((smoke.source.kind==='tug'||smoke.source.kind==='riverboat')&&age<.1)smoke.origin.copy(smoke.source.world);const swirlX=Math.sin(time*.85+smoke.seed*.7+age*7)*turbulence*.3,swirlZ=Math.cos(time*.67+smoke.seed*.9+age*8)*turbulence*.25;const lift=age;smoke.puff.position.copy(smoke.origin).add(new THREE.Vector3(lift*(.45+smokeRandom(smoke.seed)*.3)+swirlX,lift*smoke.source.rise*.55+Math.sin(time+smoke.seed)*turbulence*.3,lift*.2+swirlZ));smoke.puff.scale.setScalar(scale);smoke.puff.rotation.y=Math.sin(time*.3+smoke.seed)*age*.45;for(const lobe of smoke.lobes){const phase=time*(.65+smokeRandom(lobe.seed)*.4)+lobe.seed;const spread=.08+Math.sin(Math.PI*age)*.12;lobe.bubble.position.set(lobe.base.x+Math.sin(phase+age*8)*spread,lobe.base.y+Math.cos(phase*.8+age*5)*spread*.45,lobe.base.z+Math.cos(phase*.7+age*7)*spread);lobe.bubble.scale.setScalar(lobe.shape.x);lobe.bubble.updateMatrix();smoke.instances.setMatrixAt(smoke.lobes.indexOf(lobe),lobe.bubble.matrix);}smoke.instances.instanceMatrix.needsUpdate=true;smoke.material.opacity=((smoke.source.kind==='tug'||smoke.source.kind==='riverboat')?.32:.62)*(1-THREE.MathUtils.smoothstep(age,.75,1));smoke.puff.visible=scale>.005;}}// South coast -> West boundary -> mountain pass -> existing middle road beside the dam.
const pass=groups.pass;const westernPassRoute=new THREE.CurvePath();westernPassRoute.add(new THREE.CatmullRomCurve3([[-42,47.5],[-70,47.5],[-82.5,47.5],[-89.57,44.57],[-92.5,37.5],[-92.5,28],[-88,21],[-80,18],[-73,16],[-69.5,14],[-67,11],[-64.5,7]].map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal'));westernPassRoute.add(new THREE.CubicBezierCurve3(new THREE.Vector3(-64.5,0,7),new THREE.Vector3(-61.75,0,2.6),new THREE.Vector3(-57,0,3+roadShift(-54)-3*roadShiftSlope(-54)),new THREE.Vector3(-54,0,3+roadShift(-54))));westernPassRoute.updateArcLengths();
function westernPassSurface(point){const t=THREE.MathUtils.clamp((point.z-3.5)/22.5,0,1);const join=THREE.MathUtils.smoothstep(point.x,-64.5,-54);const westApproach=1-THREE.MathUtils.smoothstep(-point.x,84,90);return -.03+.005*join+2.2*Math.sin(Math.PI*t)**2*(1-join)*westApproach;}
const passTop=[],passSides=[],passIndices=[],passSideIndices=[],passSamples=260;
for(let i=0;i<=passSamples;i++){
 const t=i/passSamples,p=westernPassRoute.getPointAt(t),v=westernPassRoute.getTangentAt(t);
 const side=new THREE.Vector3(-v.z,0,v.x).normalize(),y=westernPassSurface(p);
 for(const sign of [-1,1]){
  const x=p.x+side.x*sign*1.7,z=p.z+side.z*sign*1.7;
  passTop.push(x,y,z);
  // Embed the toe of the elevated bank below the terrain, never along its top.
  passSides.push(p.x+side.x*sign*2.1,-.13,p.z+side.z*sign*2.1,x,y-.08,z);
 }
 if(!i)continue;
 const a=(i-1)*2;
 passIndices.push(a,a+2,a+1,a+1,a+2,a+3);
 // At grade the old bank was entirely hidden except for a coplanar edge.
 if(Math.max(passTop[a*3+1],y)-.08<=-.105)continue;
 for(let j=0;j<2;j++){
  const b=(i-1)*4+j*2,c=b+4;
  passSideIndices.push(b,c,b+1,b+1,c,c+1);
 }
}
function passMesh(vertices,indices,color){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();return part(geometry,new THREE.MeshStandardMaterial({color,roughness:.9,side:THREE.DoubleSide}),0,0,0,pass);}
// Match the bridge approach exactly, including the terminal tangent.
passTop.splice(passSamples*6,6,...approachVertices.slice(0,6));
const passDeck=passMesh(passTop,passIndices,'#38445c');
// Carry the same matte road finish across the straight approach and the bridge.
bridgeDeck.castShadow=passApproach.castShadow=false;
passApproach.material=eastAvenue.material=coastalRoad.material=passDeck.material;
// Retain the shadows of traffic, lights and buildings without self-shadow stripes at grazing angles.
for(const surface of [eastAvenue,coastalRoad,plantRoadSurface,stationDropoffSurface])surface.castShadow=false;
coastalBridgeDeck.material=passDeck.material;
passMesh(passSides,passSideIndices,'#b8cbbf');// Planting along the pass is generated by the joined verge mesh.
for(let dist=1.1;dist<westernPassRoute.getLength();dist+=2.1){const i=dist*passSamples/westernPassRoute.getLength(),p=westernPassRoute.getPointAt(i/passSamples),v=westernPassRoute.getTangentAt(i/passSamples),dash=box(.85,.02,.07,'#ffffff',p.x,westernPassSurface(p)+.025,p.z,pass);const front=westernPassRoute.getPointAt(Math.min(1,(i+.5)/passSamples)),back=westernPassRoute.getPointAt(Math.max(0,(i-.5)/passSamples));dash.rotation.order='YXZ';dash.rotation.y=Math.atan2(-v.z,v.x);dash.rotation.z=Math.atan2(westernPassSurface(front)-westernPassSurface(back),Math.hypot(front.x-back.x,front.z-back.z));if(Math.hypot(p.x+92.5,p.z-28)<6.5)dash.removeFromParent();}
for(const sign of[-1,1])for(let i=100;i<passSamples;i+=3){const t=i/passSamples,t2=Math.min(1,(i+3)/passSamples),p=westernPassRoute.getPointAt(t),q=westernPassRoute.getPointAt(t2),v=westernPassRoute.getTangentAt(t),w=westernPassRoute.getTangentAt(t2),s=new THREE.Vector3(-v.z,0,v.x).normalize(),r=new THREE.Vector3(-w.z,0,w.x).normalize();if(westernPassSurface(p)<.3)continue;beam([p.x+s.x*sign*1.85,westernPassSurface(p)+.65,p.z+s.z*sign*1.85],[q.x+r.x*sign*1.85,westernPassSurface(q)+.65,q.z+r.z*sign*1.85],.04,'#e9f6fb',pass);box(.07,.65,.07,'#d1e5ef',p.x+s.x*sign*1.85,westernPassSurface(p)+.32,p.z+s.z*sign*1.85,pass);
 if(westernPassSurface(q)<.3||t2===1)box(.07,.65,.07,'#d1e5ef',q.x+r.x*sign*1.85,westernPassSurface(q)+.32,q.z+r.z*sign*1.85,pass);
}
for(let i=10;i<150;i+=14){const p=westernPassRoute.getPointAt(i/passSamples),v=westernPassRoute.getTangentAt(i/passSamples),s=new THREE.Vector3(-v.z,0,v.x).normalize();if(westernPassSurface(p)>.1)continue;for(const sign of[-1,1]){const x=p.x+s.x*sign*2.5,z=p.z+s.z*sign*2.5;if(x> -96&&Math.hypot(x+75,z-6)>9&&Math.hypot(x+64,z-22)>10)tree(x,z,.74);}}
// Rebuild the electrical network as directed source -> station -> grid -> hydrogen links.
// Existing station and tower positions are preserved; old bypass conduits and cables are replaced.
const electricalEdges=[],electricalSources=[];
function rebuildElectricalNetwork(){
 for(const route of flowRoutes)for(const pulse of route.pulses){grid.remove(pulse);pulse.userData.ring.material.dispose();}flowRoutes.length=0;conduitSegments.clear();mergedConduitCount=0;
 for(const child of [...grid.children])if(child.isMesh&&child.geometry.type==='TubeGeometry'&&(child.material===material('#648394')||child.material===ropeSteel)){grid.remove(child);child.geometry.dispose();}
 rebuildingEnergy=true;
 function feed(id,from,to,points){conduit(points);flowingRoute(points);electricalEdges.push({id,from,to,kind:'conduit',route:flowRoutes.at(-1)});}
 function span(id,from,to,start,end,sag,phase){const points=[];for(let i=0;i<=64;i++){const t=i/64;points.push(new THREE.Vector3(THREE.MathUtils.lerp(start[0],end[0],t),THREE.MathUtils.lerp(start[1],end[1],t)-Math.sin(Math.PI*t)*sag,THREE.MathUtils.lerp(start[2],end[2],t)));}const curve=new THREE.CatmullRomCurve3(points);const cable=overheadCable(curve);flowingRoute(curve.getPoints(192).map(p=>p.toArray()));electricalEdges.push({id,from,to,kind:'conductor',phase,curve,cable,route:flowRoutes.at(-1)});}
 // Each solar array and turbine joins its local station through a junction box and row bus.
 for(const side of[-1,1]){const region=side<0?'north':'south',stationZ=side<0?-12:18;
  for(let row=0;row<3;row++){const rz=roadCenter+side*(9+row*6),tz=roadCenter+side*(11.5+row*6),bus=region+'-row-'+row;
   for(const [kind,x] of[['solar',-21],['solar',-13],['solar',-5],['wind',-17],['wind',-9]]){const nx=x+(kind==='solar'?1.5:1.2),nz=rz+side*.65,id=kind+'-'+region+'-'+row+'-'+x;electricalSources.push({id,kind,station:region+'-station'});const inlet=nz-side*.44,outlet=nz+side*.44;
    const approach=[[x,.12,rz],[nx,.12,rz],[nx,.12,inlet],[nx,.22,inlet],[nx,.22,nz-side*.30]];
    const exit=[[nx,.22,nz+side*.30],[nx,.22,outlet],[nx,.12,outlet],[nx,.12,tz],[-.5,.12,tz]];
    // A fine conductor remains visible inside the transparent cable jacket.
    for(const points of [approach,exit.slice(0,-1)])for(let j=1;j<points.length;j++)beam(points[j-1],points[j],.014,gridSteel.column,grid);
    conduit(approach);conduit(exit);flowingRoute([...approach,...exit]);
    const route=flowRoutes.at(-1);route.fieldBox={x:nx,z:nz};
    electricalEdges.push({id,from:id,to:bus,kind:'conduit',route});}
   feed(bus,bus,region+'-station',[[-.5,.12,tz],[-.5,.12,stationZ],[3.5,.12,stationZ],[3.5,2.22,stationZ]]);
  }
 }
 // The hydro powerhouse first feeds its dedicated dam tower.
 electricalSources.push({id:'dam-powerhouse',kind:'hydro',station:'dam-powerhouse'});
 feed('dam-export','dam-powerhouse','dam-tower',[[-47,1.3,-18],[-44.2,1.3,-18],[-44.2,.32,-18],[-42,.32,-18],[-42,.12,-18],[-42,.12,-23],[-44,.12,-23],[-44,8.7,-23]]);
 for(let phase=0;phase<3;phase++){const offset=[-1.45,0,1.45][phase],terminal=[-.65,0,.65][phase],rowOffset=[-.53,0,.53][phase];
  span('south-station-export-'+phase,'south-station','south-tower',[3.5+terminal,2.22,17.47],[3.5+offset,8.7,13],.25,phase);
  span('south-to-north-grid-'+phase,'south-tower','north-tower',[3.5+offset,8.7,13],[3.5+offset,8.7,-7],1.1,phase);
  span('north-grid-intake-'+phase,'north-tower','north-station',[3.5+offset,8.7,-7],[3.5+terminal,2.22,-11.47],.25,phase);
  span('dam-to-collector-'+phase,'dam-tower','hydro-collector',[-44,8.7,-23+offset],[-22.5,8.7,-23+offset],.7,phase);
  span('collector-to-approach-'+phase,'hydro-collector','station-approach',[-22.5,8.7,-23+offset],[-4.5,8.7,-23+offset],.65,phase);
  span('hydro-station-intake-'+phase,'station-approach','hydro-station',[-4.5,8.7,-23+offset],[2.85,2.22,-23+rowOffset],.5,phase);
  span('hydro-to-north-station-'+phase,'hydro-station','north-station',[3.5+terminal,2.22,-22.47],[3.5+terminal,2.22,-12.53],0,phase);
  span('north-station-export-'+phase,'north-station','east-tower',[4.15,2.22,-12+rowOffset],[10.5,8.7,-12+offset],.65,phase);
  span('east-grid-'+phase,'east-tower','hydrogen-tower',[10.5,8.7,-12+offset],[24,8.7,-12+offset],.75,phase);
  span('hydrogen-station-intake-'+phase,'hydrogen-tower','hydrogen-station',[24,8.7,-12+offset],[28.85,2.22,-12+rowOffset],.22,phase);
 }
 feed('hydrogen-plant-intake','hydrogen-station','hydrogen-plant',[[29.5,2.22,-12],[30.6,2.22,-12],[30.6,.18,-12],...hydrogenEntry]);
}
roadTrafficReady=true;
rebuildElectricalNetwork();
finalizeConduits();
await bootStep(76,'Connecting the complete energy network');
// Geographic reference: north is the far edge (-Z), east is the building side (+X).
// Soft environmental reflections on opaque architectural walls only.
// Regular road lighting and factory floodlights; light pools share one instanced draw call.
const streetLampMaterial=new THREE.MeshStandardMaterial({color:'#f2f5e9',emissive:'#ffefc5',emissiveIntensity:.05,roughness:.4}),floodLampMaterial=new THREE.MeshStandardMaterial({color:'#f3f8ef',emissive:'#fff0c9',emissiveIntensity:.05,roughness:.4});const streetLampPositions=[],factoryFloodlights=[],lightPoolPlacements=[];
// Polished steel standards and head castings use the power-grid reflection environment.
const lampProfile=(pairs,sides)=>new THREE.LatheGeometry(pairs.map(([r,y])=>new THREE.Vector2(r,y)),sides);
const lampChrome=new THREE.MeshStandardMaterial({name:'Streetlight polished chrome',color:'#dae5ef',metalness:.975,roughness:.155,envMapIntensity:1.18});
const streetHeadMetal=new THREE.MeshStandardMaterial({name:'Streetlight cast chrome',color:'#b4c7da',metalness:.96,roughness:.195,envMapIntensity:1.16});
const lampFittings=new THREE.MeshStandardMaterial({name:'Streetlight gunmetal fittings',color:'#75889e',metalness:.93,roughness:.24,envMapIntensity:1.07});
// Turned flange, reinforced foot, tapered shaft and clamp below the top cap.
const streetPoleShape=lampProfile([
 [0,0],[.143,0],[.143,.036],[.135,.049],[.105,.049],[.096,.061],
 [.093,.10],[.082,.119],[.078,.146],[.071,.598],[.075,.607],[.075,.64],[.069,.654],[.055,.671],
 [.034,4.011],[.048,4.026],[.048,4.173],[.034,4.187],
 [.034,4.24],[.042,4.249],[.042,4.268],[.033,4.282],[0,4.29]
],24);
const lampBoltShape=new THREE.CylinderGeometry(.013,.014,.017,6);
const lampArmLength=Math.hypot(1.11,.268);
const lampArmShape=lampProfile([
 [0,0],[.042,0],[.042,.118],[.038,.132],[.029,.142],
 [.027,.892],[.036,.905],[.04,.917],[.04,.975],[.047,.99],[.047,lampArmLength],[0,lampArmLength]
],20);
// Fixed microfacets sparkle under changing reflections. Mipmaps average them
// out when the chrome is farther than a few metres from the camera.
function lampFlakeNormals(){
 const n=128,pixels=new Uint8Array(n*n*4);
 let seed=55439;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 for(let i=0;i<pixels.length;i+=4){
  const a=random()*Math.PI*2,r=random()<.065?.13+random()*.23:random()*.032;
  pixels[i]=Math.round(127.5+127.5*r*Math.cos(a));
  pixels[i+1]=Math.round(127.5+127.5*r*Math.sin(a));
  pixels[i+2]=Math.round(127.5+127.5*Math.sqrt(1-r*r));pixels[i+3]=255;
 }
 const texture=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat);
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;
 texture.magFilter=THREE.LinearFilter;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 texture.needsUpdate=true;return texture;
}
const chromeFlakes=lampFlakeNormals();
for(const finish of [lampChrome,streetHeadMetal,lampFittings])finish.normalMap=chromeFlakes;
for(const shape of [streetPoleShape,lampArmShape]){
 const {position,uv}=shape.attributes;
 for(let i=0;i<uv.count;i++)uv.setY(i,position.getY(i)/.36);
}
// Rounded castings on the original outreach arm. The lens centre is the beam origin.
function lampCasting(w,d,h,r,b,x,y,lens=false){
 const a=w/2-b,k=d/2-b,s=r-b,shape=new THREE.Shape();
 shape.moveTo(-a+s,-k);shape.lineTo(a-s,-k);shape.quadraticCurveTo(a,-k,a,-k+s);
 shape.lineTo(a,k-s);shape.quadraticCurveTo(a,k,a-s,k);
 shape.lineTo(-a+s,k);shape.quadraticCurveTo(-a,k,-a,k-s);
 shape.lineTo(-a,-k+s);shape.quadraticCurveTo(-a,-k,-a+s,-k);shape.closePath();
 const g=new THREE.ExtrudeGeometry(shape,{depth:h-2*b,steps:1,curveSegments:4,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2});
 g.rotateX(-Math.PI/2);g.translate(x,y-(h-2*b)/2,0);
 const {position,uv}=g.attributes;
 for(let i=0;i<uv.count;i++){
  if(lens)uv.setXY(i,.5+(position.getX(i)-x)/w,.5-position.getZ(i)/d);
  else uv.setXY(i,uv.getX(i)/.52,uv.getY(i)/.52);
 }
 return g;
}
const streetHeadShape=lampCasting(.702,.333,.111,.082,.025,-.042,.022);
const streetSocket=lampCasting(.244,.189,.131,.037,.015,-.419,-.003);
const streetBezelShape=lampCasting(.57,.291,.026,.057,.008,0,-.039);
const streetReflector=lampCasting(.505,.248,.018,.045,.005,0,-.058);
const streetLensShape=lampCasting(.465,.206,.018,.036,.006,0,-.066,true);
const streetSocketBolt=new THREE.CylinderGeometry(.017,.017,.012,8).rotateX(Math.PI/2);
function prismaticStreetLens(){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=112;
 const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,0,112);
 for(const [p,v] of [[0,'#897968'],[.08,'#f6ddbe'],[.27,'#fff8e8'],[.5,'#ffffff'],[.73,'#fff8e8'],[.92,'#f6ddbe'],[1,'#897968']])g.addColorStop(p,v);
 c.fillStyle=g;c.fillRect(0,0,256,112);
 for(let x=8;x<250;x+=12){
  c.fillStyle='rgba(132,99,62,.18)';c.fillRect(x,4,1.7,104);
  c.fillStyle='rgba(255,255,255,.7)';c.fillRect(x+2,5,2,102);
 }
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
 map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 return new THREE.MeshStandardMaterial({name:'Recessed warm street LED',color:'#e1ebf0',map,emissive:'#ffe2ac',emissiveMap:map,roughness:.25});
}
const streetLED=prismaticStreetLens();
const streetPoolRadius=3.04;
function streetLamp(x,z,ground,dx,dz,profile=null,mask=null,reach=.46,passDistance=null){
 const hx=x+dx*1.3,hz=z+dz*1.3,yaw=Math.atan2(-dz,dx);
 part(streetPoleShape,lampChrome,x,ground,z).name='Tapered streetlight standard';
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const fastener=part(lampBoltShape,lampFittings,x+sx*.084,ground+.057,z+sz*.084);
  fastener.castShadow=false;
 }
 const arm=part(lampArmShape,lampChrome,x,ground+4.10,z);
 const armVector=new THREE.Vector3(dx*.885,.25,dz*.885);
 arm.scale.y=armVector.length()/lampArmLength;
 arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),armVector.normalize());
 for(const [shape,finish] of [[streetHeadShape,streetHeadMetal],[streetSocket,lampFittings],[streetBezelShape,lampFittings],[streetReflector,lampChrome],[streetLensShape,streetLED]]){
   const head=part(shape,finish,hx,ground+4.39,hz);
   head.rotation.set(0,yaw,.095,'YXZ');
   if(finish===streetLED)head.castShadow=false;
 }
 for(const sx of [-.477,-.365])for(const sz of [-.096,.096]){
  const bolt=part(streetSocketBolt,lampChrome,hx+dx*sx-dz*sz,ground+4.39+sx*.095,hz+dz*sx+dx*sz);
  bolt.rotation.y=yaw;bolt.castShadow=false;
 }
 streetLampPositions.push({x,z,ground,hx,hz,dx,dz,reach});
 lightPoolPlacements.push({x:hx+dx*reach,y:ground+.018,z:hz+dz*reach,profile,mask,passDistance,street:true});
}
for(let x=-50;x<=58;x+=12){
 if(Math.abs(x-61)<4)continue;
 const onBridge=x>=damSpan.start&&x<damSpan.end;
 for(const sign of[-1,1]){
  const poleX=onBridge?Math.max(x,damSpan.start+.4):sign>0&&x===10?7:sign>0&&x===22?29.5:x;
  const z=damSpan.center(poleX)+sign*(onBridge?damSpan.halfWidth+.28:2.38);
  const ground=roadSurfaceHeight(poleX);
  streetLamp(poleX,z,onBridge?bridgeLampSeat(poleX,z,ground):ground+.018,0,-sign,roadSurfaceHeight,
   (px,pz)=>1-THREE.MathUtils.smoothstep(Math.abs(pz-damSpan.center(px)),1.56,1.81),onBridge?.66:.46);
 }
}
for(const roadX of[61,104.5])for(let z=-53;z<=43;z+=12){if(Math.abs(z-3)<4||roadX===61&&[-46,-32,31,38].some(gate=>Math.abs(z-gate)<3.2)||roadX===104.5&&[-35,-5,25,31].some(gate=>Math.abs(z-gate)<4))continue;for(const sign of[-1,1]){
 const west=roadX===61&&sign===-1;
 const poleZ=west&&z===-53?-55.4:west&&z===-41?-43:roadX===61&&sign===1&&z===-5?-6.4:z;
 const offset=roadX===61?2.47:2.52,offsetWidth=roadX===61?avenueHalfWidth:1.7;
 streetLamp(roadX+sign*offset,poleZ,-.012,-sign,0,()=>-.03,(px)=>1-THREE.MathUtils.smoothstep(Math.abs(px-roadX),offsetWidth-.15,offsetWidth+.08));
}}
for(let x=-38;x<=164;x+=12){if([9,23,42,51.5,61,69.5,78.5,89,104.5,115.5].some(gate=>Math.abs(x-gate)<3.8))continue;const ground=southBridgeSurface(x),onBridge=x>-34&&x<-9,offset=onBridge?coastalSpan.halfWidth+.28:coastLampInset;
 for(const sign of [-1,1]){
  const z=47.5+sign*offset;
  const baseHeight=onBridge?bridgeLampSeat(x,z,ground):
   sign>0&&x>=43.5&&x<=119.5 ? .2025 : ground+.018;
  streetLamp(x,z,baseHeight,0,-sign,(px)=>southBridgeSurface(px),(px,pz)=>1-THREE.MathUtils.smoothstep(Math.abs(pz-47.5),1.52,1.74), .46);
 }
}
// Space the last two pairs along the bend, not the old straight avenue.
const passLength=westernPassRoute.getLength();
for(let d=8;d<=passLength-3;d+=d===92?10:d===102?8:12){
 const t=d/passLength,p=westernPassRoute.getPointAt(t),v=westernPassRoute.getTangentAt(t);
 if(Math.hypot(p.x+92.5,p.z-28)<9)continue;
 const side=new THREE.Vector3(-v.z,0,v.x).normalize();
 for(const sign of[-1,1]){
  const x=p.x+side.x*sign*coastLampInset,z=p.z+side.z*sign*coastLampInset;
  streetLamp(x,z,westernPassSurface(p)+.018,-side.x*sign,-side.z*sign,null,null,.46,d);
 }
}
// Paired northwest peaks form a clear mountain pass around the airport connector.
const northwestPassPeaks=[{x:-94,z:-16,r:3.4,h:7.8,turn:.3},{x:-78,z:-11,r:4.5,h:10,turn:.65}];
for(const peak of northwestPassPeaks)mountain(peak.x-hydro.position.x,peak.z,peak.r,peak.h,peak.turn);
// Airport approach follows the north side of the mountains into the existing western bend.
const airportRoad=new THREE.Group();airportRoad.name='Airport to western mountain road';groups.airportRoad=airportRoad;scene.add(airportRoad);
const airportRoadRoute=new THREE.CatmullRomCurve3([[59.4,-29.5],[48,-29.5],[12,-29.5],[-34,-29.5],[-77,-29.5],[-83,-26],[-86.5,-18],[-86.8,-10],[-89,0],[-91.5,12],[-92.5,28]].map(([x,z])=>new THREE.Vector3(x,-.03,z)),false,'centripetal');airportRoadRoute.arcLengthDivisions=1000;airportRoadRoute.updateArcLengths();
// End the airport asphalt exactly at the swept pass edge. Both use the same deck elevation here.
const junctionMasks=[];
for(let i=0;i<passSamples;i++){
 const points=[i*2,i*2+1,i*2+3,i*2+2].map(k=>new THREE.Vector3().fromArray(passTop,k*3));
 if(points[0].x>-82||points[0].z<12||points[0].z>34)continue;
 if(landscapeArea(points)<0)points.reverse();
 junctionMasks.push({points,bounds:landscapeBounds(points)});
}
function airportEdge(t,offset){
 const p=airportRoadRoute.getPointAt(t),v=airportRoadRoute.getTangentAt(t);
 const approach=THREE.MathUtils.smoothstep(p.x,-52,-35);
 p.addScaledVector(new THREE.Vector3(-v.z,0,v.x).normalize(),offset*(1+approach*.15/1.7));
 // Remap only the end of the rendered ribbon; vehicle splines retain their original length.
 if(p.x>54)p.x=54+(p.x-54)*(avenueWestEdge-54)/(59.4-54);
 return p;
}
const westPlantingMasks=junctionMasks.slice();
const airportAsphalt=[],airportIndices=[];
for(let i=0;i<320;i++){
 let cells=[[airportEdge(i/320,-1.7),airportEdge(i/320,1.7),airportEdge((i+1)/320,1.7),airportEdge((i+1)/320,-1.7)]];
 const bounds=landscapeBounds(cells[0]);
 if(bounds.minZ>12 && bounds.maxX < -82){
  const points=cells[0].slice();if(landscapeArea(points)<0)points.reverse();
  westPlantingMasks.push({points,bounds});
 }
 for(const mask of junctionMasks){
  const b=mask.bounds;
  if(b.maxX<=bounds.minX||b.minX>=bounds.maxX||b.maxZ<=bounds.minZ||b.minZ>=bounds.maxZ)continue;
  cells=cells.flatMap(poly=>landscapeSubtract(poly,mask.points));
 }
 for(const poly of cells){
  if(landscapeArea(poly)<0)poly.reverse();
  const k=airportAsphalt.length/3;
  for(const p of poly)airportAsphalt.push(p.x,-.03,p.z);
  for(let j=1;j+1<poly.length;j++)airportIndices.push(k,k+j+1,k+j);
 }
}

// Render both branches as one asphalt surface with consistent winding and finish.
const mergedDeck=new THREE.BufferGeometry(),deckIndices=[];
for(let i=0;i<passIndices.length;i+=3)deckIndices.push(passIndices[i],passIndices[i+2],passIndices[i+1]);
// Join the flat bridge approach to the western strip with shared vertices.
const approachEnd=passTop.length/3;
passTop.push(-34,-.03,49.2,-34,-.03,45.8);
deckIndices.push(approachEnd,approachEnd+1,0,approachEnd+1,1,0);
const vertexOffset=passTop.length/3;
for(const i of airportIndices)deckIndices.push(i+vertexOffset);
mergedDeck.setAttribute('position',new THREE.Float32BufferAttribute(passTop.concat(airportAsphalt),3));
mergedDeck.setIndex(deckIndices);mergedDeck.computeVertexNormals();passDeck.geometry.dispose();passDeck.geometry=mergedDeck;passDeck.castShadow=false;
for(let d=4;d<airportRoadRoute.getLength()-5;d+=3){const t=d/airportRoadRoute.getLength(),p=airportRoadRoute.getPointAt(t),v=airportRoadRoute.getTangentAt(t),mark=box(1,.016,.07,'#ffffff',p.x,-.014,p.z,airportRoad);mark.rotation.y=Math.atan2(-v.z,v.x);}
for(const tree of treeModels){if(!tree.group.parent)continue;const p=tree.group.position;let close=false;for(let i=0;i<=180;i++){const q=airportRoadRoute.getPointAt(i/180);if(Math.hypot(q.x-p.x,q.z-p.z)<2.8){close=true;break;}}if(close)tree.group.removeFromParent();}

const northRoadVehicles=[];
for(let d=8;d<airportRoadRoute.getLength()-8;d+=12){const t=d/airportRoadRoute.getLength(),p=airportRoadRoute.getPointAt(t),v=airportRoadRoute.getTangentAt(t),side=new THREE.Vector3(-v.z,0,v.x).normalize(),sign=Math.floor(d/12)%2?1:-1;const inset=p.x>-50?2.28:2.05;streetLamp(p.x+side.x*sign*inset,p.z+side.z*sign*inset,p.x>-50?-.012:-.03,-side.x*sign,-side.z*sign,()=>-.03,(px,pz)=>1-THREE.MathUtils.smoothstep(Math.abs((px-p.x)*side.x+(pz-p.z)*side.z),1.35,1.75));}
for(let d=7;d<airportRoadRoute.getLength()-10;d+=10){const p=airportRoadRoute.getPointAt(d/airportRoadRoute.getLength()),v=airportRoadRoute.getTangentAt(d/airportRoadRoute.getLength()),side=new THREE.Vector3(-v.z,0,v.x).normalize();for(const sign of[-1,1]){const x=p.x+side.x*sign*3.2,z=p.z+side.z*sign*3.2;if(x< -97||x>57.5||northwestPassPeaks.some(peak=>Math.hypot(x-peak.x,z-peak.z)<peak.r*1.12+.8))continue;tree(x,z,.62);}}

// Face the two drop-off lanterns into the bus lane from the terminal sidewalk.
for(const z of [-51.2,-38.5])streetLamp(50.15,z,.13,1,0,()=>-.03,
 (x,z)=>(1-THREE.MathUtils.smoothstep(Math.abs(x-53.35),2.43,2.70))*
         (1-THREE.MathUtils.smoothstep(Math.abs(z+44),9.7,10)),.92);

// The two quay towers face the service lanes. Their light footprints sit
// above the asphalt, which is raised above the surrounding concrete apron.
const dockOptics=[],dockLens=new THREE.MeshStandardMaterial({color:'#f1f6ef',emissive:'#fff3d5',emissiveIntensity:0,toneMapped:false});
const dockHaze=new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 uniforms:{power:{value:0}},
 vertexShader:`varying float along;varying float angle;
 void main(){
  vec4 view=modelViewMatrix*vec4(position,1.);
  along=uv.y;
  angle=abs(dot(normalize(normalMatrix*normal),normalize(view.xyz)));
  gl_Position=projectionMatrix*view;
 }`,
 fragmentShader:`varying float along;varying float angle;uniform float power;
 void main(){
  float softness=smoothstep(0.,.85,angle);
  float alpha=(.052+.22*pow(along,6.))*softness*smoothstep(.01,.32,along);
  gl_FragColor=vec4(1.,.91,.71,power*alpha);
 }`
});
const dockGlowCanvas=document.createElement('canvas');dockGlowCanvas.width=dockGlowCanvas.height=96;
const dockGlowCtx=dockGlowCanvas.getContext('2d'),dockGradient=dockGlowCtx.createRadialGradient(48,48,0,48,48,48);
for(const [t,a] of [[0,1],[.18,.63],[.43,.19],[1,0]])dockGradient.addColorStop(t,'rgba(255,242,202,'+a+')');
dockGlowCtx.fillStyle=dockGradient;dockGlowCtx.fillRect(0,0,96,96);
const dockHalo=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(dockGlowCanvas),opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,transparent:true});
// Keep the glow attached to the painted bands, including on rotating blades.
// The material is shared across the field and completely hidden in daylight.
const windGlow=dockHalo.clone();
windGlow.color.set('#ff386d');windGlow.toneMapped=false;
function windHalo(parent,x,y,z,size){
 const sprite=new THREE.Sprite(windGlow);
 sprite.position.set(x,y,z);sprite.scale.set(size,size,1);sprite.renderOrder=4;
 sprite.userData.outlineExcluded=true;parent.add(sprite);
}
for(const rotor of rotors){
 windHalo(rotor.parent,0,.304+(rotor.position.y-.58)*.138,0,1.62);
 for(let i=0;i<3;i++){
  const angle=i*2*Math.PI/3;
  windHalo(rotor,-.86*Math.sin(angle)-.04*Math.cos(angle),.86*Math.cos(angle)-.04*Math.sin(angle),.005,1.03);
 }
}
function lightDockRoad(x,y,z,tx,tz,small=false){
 const top=new THREE.Vector3(x,y,z),target=new THREE.Vector3(tx,.25,tz),toward=top.clone().sub(target);
 const haze=new THREE.Mesh(new THREE.CylinderGeometry(small?.17:.34,small?2.52:3.92,toward.length(),40,1,true),dockHaze);
 haze.position.lerpVectors(top,target,.5);haze.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),toward.normalize());
 haze.name='Quay floodlight glow';haze.userData.outlineExcluded=true;haze.renderOrder=2;
 scene.add(haze);dockOptics.push(haze);
 for(const sign of small?[0]:[-1,1]){
  const halo=new THREE.Sprite(dockHalo);halo.position.set(x+sign*.43,y-.03,z);halo.scale.set(1.7,1.7,1);
  halo.renderOrder=3;scene.add(halo);dockOptics.push(halo);
 }
 if(small){
  lightPoolPlacements.push({x:tx,y:.265,z:tz,size:6.7,strength:1,alpha:.55});
  return;
 }
 const lamp=new THREE.SpotLight('#fff1ce',0,18,.61,.76,2);
 lamp.position.copy(top);lamp.target.position.copy(target);lamp.userData.site='Quay service lane';lamp.userData.intensityScale=.8;
 scene.add(lamp,lamp.target);factoryFloodlights.push(lamp);
 lightPoolPlacements.push({x:tx,y:.263,z:tz,size:9.2,strength:1,alpha:.45});
}
for(const [i,fixture] of quayLamps.entries()){
 fixture.material=dockLens;
 const x=harbour.position.x+fixture.position.x;
 lightDockRoad(x,4.59,74.5,[50.65,56.5,111.5,114.85][i],i===0||i===3?71:72.8,true);
}
const factoryLightSites=[{name:'Hydrogen plant',x1:33.5,z1:-21.75,x2:54.5,z2:-4.75,tx:44,tz:-13.25},{name:'Power plant',x1:33,z1:8,x2:51,z2:23,tx:42,tz:15.5},{name:'Carbon capture',x1:32.7,z1:28.6,x2:51.3,z2:42.3,tx:42,tz:35.5},{name:'Steel plant',x1:111.5,z1:-44.15,x2:160,z2:-24.5,tx:137,tz:-35},{name:'Steel processing',x1:114,z1:-15.5,x2:160,z2:5.5,tx:137,tz:-5},{name:'Oil refinery',x1:114,z1:14.5,x2:160,z2:35.5,tx:137,tz:25},{name:'Ammonia plant',x1:45.5,z1:53,x2:117.5,z2:74,tx:81.5,tz:62},{name:'Hydro powerhouse',x1:-51,z1:-20,x2:-43,z2:-16,tx:-47,tz:-18}];
factoryLightSites.push({name:'Hydrogen refuelling',tx:16,tz:34.5});const threeSidedLighting={'Hydrogen plant':[[33.5,-21.75],[54.5,-13.25],[53.2,-4.25]],'Power plant':[[33,8],[51,18.2],[42,23.5]],'Carbon capture':[[32.7,28.6],[51.3,35.2],[48.5,42.6]],'Hydrogen refuelling':[[27.2,34.5],[16,26],[2.5,34.5]]};
// Use the forecourt's twin-head fixture on the right side of the office entrance.
factoryLightSites.push({name:'Energy Operations',positions:[[-3.35,40.88]],tx:-7.35,tz:39.35,ty:.96,ground:-.03,height:5.12,poolSize:5.75,poolY:.078,intensityScale:.29});
factoryLightSites.push({name:'Energy Operations rear parking',positions:[[-12.48,30.42]],tx:-8.2,tz:31.47,ty:.45,ground:-.03,height:4.85,poolSize:6.55,poolY:.082,intensityScale:.30});
// Point the two yard lights along the clear lane in front of the docks.
factoryLightSites.push({name:'Steel Works loading lane',positions:[[116.85,-44.1],[160.8,-51.35]],tx:137,tz:-46.55,ground:.1475,height:5.75,poolSize:9.4,poolY:.17,intensityScale:.51});
for(const x of [119.2,133.8])for(const side of [-1,1])
 box(1.75,.05,.11,floodLampMaterial,x+side*3,3.19,steel.userData.compoundNorth+6.95,steel);
for(const site of factoryLightSites){
 const threeSides=threeSidedLighting[site.name],positions=site.positions??threeSides??[[site.x1,site.z1],[site.x2,site.z2]];
 const ground=site.ground??(site.name==='Ammonia plant'?.19:.16),height=site.height??(site.name==='Hydro powerhouse'?5.5:7);
 for(let i=0;i<positions.length;i++){
  const [x,z]=positions[i];
  cyl(.085,height,'#8caebf',x,ground+height/2,z);
  box(1.3,.15,.45,'#b5d2df',x,ground+height,z);
  const dock=site.name==='Ammonia plant';
  for(const dx of[-.43,.43])box(.44,.12,.36,dock?dockLens:floodLampMaterial,x+dx,ground+height-.1,z);
  if(dock){
   lightDockRoad(x,ground+height-.16,z,i?115.5:51.5,i?66.9:55.5);
   continue;
  }
  const vx=site.tx-x,vz=site.tz-z,length=Math.hypot(vx,vz);
  lightPoolPlacements.push({x:x+vx/length*3,y:site.poolY??ground+.024,z:z+vz/length*3,size:site.poolSize??12,strength:threeSides?.43:.65});
  if(threeSides||i===positions.length-1){
   const spot=new THREE.SpotLight('#fff0cd',0,60,Math.PI*.29,1,2);
   spot.position.set(x,ground+height-.2,z);spot.target.position.set(site.tx,site.ty??.5,site.tz);
   spot.castShadow=false;spot.userData.site=site.name;spot.userData.intensityScale=site.intensityScale??(threeSides?1/3:1);
   scene.add(spot,spot.target);factoryFloodlights.push(spot);
  }
 }
}
// Two softly focused entrance lamps illuminate the facade from opposite corners.
const stationEntranceLights=[];for(const x of[69.6,94.1]){cyl(.065,4.5,'#8caebf',x,2.43,41.8);box(.65,.15,.4,'#b5d2df',x,4.7,41.8);box(.5,.09,.3,floodLampMaterial,x,4.61,41.8);const spot=new THREE.SpotLight('#e2f4ff',0,24,Math.PI*.28,1,2);spot.position.set(x,4.6,41.8);spot.target.position.set(81.05,2.9,35.9);spot.userData.site='Train station entrance';spot.userData.intensityScale=.45;spot.castShadow=false;scene.add(spot,spot.target);factoryFloodlights.push(spot);stationEntranceLights.push(spot);}
// Covered platform lighting: ceiling strips and softly lit waiting surfaces.
const platformLightFixtures=[];for(const [x,width]of[[72.2,3],[78.5,2.4],[84.8,3]]){for(const z of[-27,-21,-15,8.8,12,18,23]){platformLightFixtures.push(box(2.1,.065,.16,streetLampMaterial,x,3.8425,z,rail));lightPoolPlacements.push({x,y:.59,z,size:5,strength:.6,mask:(px)=>1-THREE.MathUtils.smoothstep(Math.abs(px-x),width/2-.5,width/2-.18)});}for(const sign of[-1,1])box(.05,.05,54.8,platformAccentMaterial,x+sign*(width/2+.005),.12,-2.5,rail);}
const engineCabMaterials=new Set();for(const train of freightTrains)train.traverse(mesh=>{if(mesh.isMesh&&mesh.material.userData.engineCabWindow)engineCabMaterials.add(mesh.material);});
// Soft radial light footprints are tessellated onto the actual road, including both bridge curves.
const lightPoolCanvas=document.createElement('canvas');lightPoolCanvas.width=128;lightPoolCanvas.height=128;const poolCtx=lightPoolCanvas.getContext('2d'),poolGradient=poolCtx.createRadialGradient(64,64,0,64,64,64);poolGradient.addColorStop(0,'rgba(255,238,185,.6)');poolGradient.addColorStop(.22,'rgba(255,237,183,.46)');poolGradient.addColorStop(.5,'rgba(255,235,180,.2)');poolGradient.addColorStop(.78,'rgba(255,235,180,.035)');poolGradient.addColorStop(1,'rgba(255,235,180,0)');poolCtx.fillStyle=poolGradient;poolCtx.fillRect(0,0,128,128);const lightPoolMaterial=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(lightPoolCanvas),transparent:true,opacity:0,depthWrite:false,vertexColors:true,side:THREE.DoubleSide,toneMapped:false,blending:THREE.AdditiveBlending}),lightPoolVertices=[],lightPoolUvs=[],lightPoolColors=[],lightPoolIndices=[];const poolSegments=16;
// The pass rises along the curve. Drape each pool over its actual deck
// cross sections so a light never cuts through an uphill or banked triangle.
function passFootprint(pool){
 const step=passLength/passSamples;
 const start=Math.max(0,Math.floor((pool.passDistance-streetPoolRadius-2)/step));
 const end=Math.min(passSamples,Math.ceil((pool.passDistance+streetPoolRadius+2)/step));
 // Preserve the deck diagonal on every cross section. Only subdivide near
 // the curb, where the intensity fades. Bilinear quads clip on the bends.
 function vertex(a,b,t){
  const sample=i=>THREE.MathUtils.lerp(passTop[a+i],passTop[b+i],t);
  const x=sample(0),z=sample(2);
  lightPoolVertices.push(x,sample(1)+.009,z);
  lightPoolUvs.push(.5+(x-pool.x)/(2*streetPoolRadius),.5+(z-pool.z)/(2*streetPoolRadius));
  lightPoolColors.push(1,.91,.68,.82*(1-THREE.MathUtils.smoothstep(Math.abs(t-.5)*3.4,1.36,1.7)));
 }
 for(let i=start;i<end;i++){
  const k=i*6;
  for(const t of [0,.05,.1,.9,.95,1]){
   const n=lightPoolVertices.length/3;
   vertex(k,k+3,t);vertex(k+6,k+3,t);vertex(k+6,k+9,t);
   if(t>0)lightPoolIndices.push(n-3,n-2,n,n,n-2,n+1,n-2,n-1,n+1,n+1,n-1,n+2);
  }
 }
}

// Round footprints follow the pavement in concentric rings. Match the beam's
// bottom radius, including on the bridges. Keep the separate site lighting unchanged.
function streetFootprint(pool){
 // Keep the radial step small as the wider light crosses curbs and bridge slopes.
 const rings=16,sides=48,start=pool.vertexStart;
 function sample(a,b){
  const x=pool.x+a,z=pool.z+b,y=pool.profile?pool.profile(x,z)+.025:pool.y;
  lightPoolVertices.push(x,y,z);
  lightPoolUvs.push(.5+a/(2*streetPoolRadius),.5+b/(2*streetPoolRadius));
  lightPoolColors.push(1,.91,.68,.82*(pool.mask?pool.mask(x,z):1));
 }
 sample(0,0);
 for(let ring=1;ring<=rings;ring++){
  const radius=streetPoolRadius*ring/rings,base=start+1+(ring-1)*sides;
  for(let i=0;i<sides;i++){
   const theta=2*Math.PI*i/sides;
   sample(radius*Math.cos(theta),radius*Math.sin(theta));
   const a=base+i,b=base+(i+1)%sides;
   if(ring===1)lightPoolIndices.push(start,b,a);
   else lightPoolIndices.push(a-sides,b,a,a-sides,b-sides,b);
  }
 }
}
for(const pool of lightPoolPlacements){
 pool.vertexStart=lightPoolVertices.length/3;
 if(pool.passDistance!=null){passFootprint(pool);continue;}
 if(pool.street){streetFootprint(pool);continue;}
 for(let row=0;row<=poolSegments;row++)for(let col=0;col<=poolSegments;col++){
  const u=col/poolSegments,v=row/poolSegments,x=pool.x+(u-.5)*pool.size,z=pool.z+(v-.5)*pool.size,
   y=pool.profile?pool.profile(x,z)+.025:pool.y,mask=(pool.mask?pool.mask(x,z):1)*(pool.strength??1);
  lightPoolVertices.push(x,y,z);lightPoolUvs.push(u,v);lightPoolColors.push(mask,mask,mask,pool.alpha??.12);
  if(row<poolSegments&&col<poolSegments){
   const n=pool.vertexStart+row*(poolSegments+1)+col;
   lightPoolIndices.push(n,n+poolSegments+1,n+1,n+1,n+poolSegments+1,n+poolSegments+2);
  }
 }
}
const lightPoolGeometry=new THREE.BufferGeometry();lightPoolGeometry.setAttribute('position',new THREE.Float32BufferAttribute(lightPoolVertices,3));lightPoolGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(lightPoolUvs,2));lightPoolGeometry.setAttribute('color',new THREE.Float32BufferAttribute(lightPoolColors,4));lightPoolGeometry.setIndex(lightPoolIndices);lightPoolGeometry.computeVertexNormals();const lightPools=new THREE.Mesh(lightPoolGeometry,lightPoolMaterial);lightPools.castShadow=false;lightPools.renderOrder=1;lightPools.name='Road and site light pools';scene.add(lightPools);

// One batched volume for the whole street network, including the sloped roads.
// Each vertex carries its position relative to the lamp's tilted beam axis.
function makeStreetRays(){
 const vertices=[],local=[],aim=[],indices=[],steps=48,height=4.315,aperture=.1,spread=(streetPoolRadius-aperture)/height;
 for(const {hx,hz,ground,dx,dz,reach} of streetLampPositions){
  const start=vertices.length/3;
  function vertex(a,b,t){
   vertices.push(hx+dx*(a+reach*t)-dz*b,ground+height*(1-t),hz+dz*(a+reach*t)+dx*b);
   local.push(a,height*t,b);aim.push(dx,dz,reach/height);
  }
  // Close the aperture so a downward look through the lamp has no hole.
  vertex(0,0,0);
  for(let i=0;i<steps;i++){
   const theta=i*2*Math.PI/steps,c=Math.cos(theta),s=Math.sin(theta);
   vertex(aperture*c,aperture*s,0);
   vertex(streetPoolRadius*c,streetPoolRadius*s,1);
   const u=start+1+i*2,v=start+1+((i+1)%steps)*2;
   indices.push(u,v,u+1,u+1,v,v+1,start,v,u);
   if(i>0&&i<steps-1)indices.push(start+2,u+1,v+1);
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 g.setAttribute('beamPos',new THREE.Float32BufferAttribute(local,3));
 g.setAttribute('beamAim',new THREE.Float32BufferAttribute(aim,3));
 g.setIndex(indices);
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
  uniforms:{strength:{value:0}},
  vertexShader:`
   attribute vec3 beamPos,beamAim;
   varying vec3 vBeam,vRay;
   void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    mat3 basis=mat3(modelViewMatrix);
    vec3 ray=mv.xyz*basis/max(1.e-8,dot(basis[0],basis[0]));
    vRay=vec3(dot(ray.xz,beamAim.xy)+beamAim.z*ray.y,-ray.y,dot(ray.xz,vec2(-beamAim.y,beamAim.x)));
    vBeam=beamPos;
    // Inside the cone the eye is the entry point. Mirror the circular section
    // to draw its exit surface with the same winding in a single pass.
    vec3 eye=beamPos-vRay;
    bool within=eye.y>=0. && eye.y<=${height} && length(eye.xz)<${aperture}+${spread}*eye.y;
    if(within){
     vec3 delta=vec3(beamAim.y,0.,-beamAim.x)*(2.*beamPos.z);
     mv.xyz+=basis*delta;
     vRay.z-=2.*beamPos.z;
     vBeam=eye;
    }
    gl_Position=projectionMatrix*mv;
    // Preserve the entry surface as the viewer passes close to the light.
    gl_Position.z=within ? -gl_Position.w : max(gl_Position.z,-gl_Position.w);
   }`,
  fragmentShader:`
   varying vec3 vBeam,vRay;
   uniform float strength;
   const float spread=${spread},aperture=${aperture},height=${height};
   void main(){
    // Intersect the eye ray with the far side of this cone and its end planes.
    vec3 d=normalize(vRay),p=vBeam;
    float r=aperture+spread*p.y,k=spread*d.y;
    float a=dot(d.xz,d.xz)-k*k,b=dot(p.xz,d.xz)-r*k;
    float len=d.y>0.?(height-p.y)/max(.0001,d.y):-p.y/min(-.0001,d.y);
    float c=min(0.,dot(p.xz,p.xz)-r*r),disc=b*b-a*c;
    if(a>.0001)len=min(len,(sqrt(max(0.,disc))-b)/a);
    else if(b>.0001 && disc>0.)len=min(len,-c/(b+sqrt(disc)));
    len=clamp(len,0.,6.);
    float light=0.;
    for(int i=0;i<8;i++){
     vec3 q=p+d*(len*(float(i)+.5)/8.);
     float radius=aperture+spread*q.y;
     float edge=max(0.,1.-dot(q.xz,q.xz)/(radius*radius));
     float fade=1.-smoothstep(3.28,height,q.y);
     // Offset the longer path through the widened cone without dimming the lens.
     float density=.5+.5*aperture/radius;
     light+=density*edge*edge*fade*(1.+1.6*exp(-1.7*q.y))/(.23+q.y);
    }
    // Keep stacked shafts down a long avenue from washing out the background.
    float haze=1.-.7*smoothstep(18.,65.,length(vRay));
    gl_FragColor=vec4(1.,.91,.70,strength*haze*min(.68,.34*light*len/8.));
   }`
 });
 const rays=new THREE.Mesh(g,material);
 rays.name='Streetlight rays';
 rays.userData.outlineExcluded=true;
 rays.renderOrder=2;
 rays.visible=false;
 return rays;
}
const streetRays=makeStreetRays();
scene.add(streetRays);
await bootStep(78,'Building the harbor, ships and energy effects');
// East-West airport on the original rectangular floor, terminal beside the hydrogen-plant road.
const airport=new THREE.Group();groups.airport=airport;airport.position.z=-1;scene.add(airport);
for(const entry of treeModels){const p=entry.group.position;if(p.x>=-97&&p.x<=59.6&&p.z<=-33.5&&p.z>=-57.5)entry.group.removeFromParent();}
// The airfield uses the existing city floor; redundant rectangular floor overlays removed.
const airportRunway={west:-96.5,east:32.25,takeoffZ:-48,landingZ:-37.5,offsetZ:-1,top:.19};
const airfieldGlow=new THREE.MeshStandardMaterial({color:'#ffffff',emissive:'#ffffff',emissiveIntensity:.08,roughness:.5});
const runwayLength=airportRunway.east-airportRunway.west,runwayCentre=(airportRunway.east+airportRunway.west)/2;
const runwayLightBulbs=[],runwayCenterDashes=[];let runwayLightClock=0;
for(const z of[airportRunway.takeoffZ,airportRunway.landingZ]){box(runwayLength,.22,5.6,'#38445c',runwayCentre,.08,z,airport);for(const side of[-1,1]){const joining=z===airportRunway.takeoffZ?side===1:side===-1,length=joining?28.75-(airportRunway.west+.5):runwayLength-1;box(length,.018,.065,'#f3fbff',airportRunway.west+.5+length/2,.202,z+side*2.65,airport);}for(let x=airportRunway.west+4;x<airportRunway.east-3;x+=4){if(Math.abs(x-(airportRunway.west+3.5))<2.5||Math.abs(x-30.5)<2.5)continue;runwayCenterDashes.push(box(1.8,.018,.12,'#f8faff',x,.203,z,airport));}for(const dz of[-1.8,-1.2,-.6,.6,1.2,1.8])box(2.3,.018,.25,'#f5fcff',airportRunway.west+3.5,.203,z+dz,airport);const count=Math.ceil((runwayLength-3)/5);for(let x=airportRunway.west+2;x<airportRunway.east-1;x+=5)for(const side of[-1,1]){cyl(.09,.18,'#a8bfcd',x,.25,z+side*3,airport);const bulb=part(new THREE.SphereGeometry(.09,8,6),airfieldGlow.clone(),x,.37,z+side*3,airport),index=Math.round((x-airportRunway.west-2)/5);runwayLightBulbs.push({mesh:bulb,order:z===airportRunway.takeoffZ?count-1-index:index,count});}}
// A dim blue lens stays visible between night pulses. The glow follows the
// same order as the bulb, including at the wrap between runway ends.
const runwayBlue=new THREE.Color('#125dff');
const runwayHaloMap=(()=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(48,48,0,48,48,48);
 fade.addColorStop(0,'#a9ebff');fade.addColorStop(.14,'#509fffee');
 fade.addColorStop(.31,'#226cff95');fade.addColorStop(.58,'#1455ff37');fade.addColorStop(1,'#0741ff00');
 ctx.fillStyle=fade;ctx.fillRect(0,0,96,96);
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return map;
})();
for(const bulb of runwayLightBulbs){
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:runwayHaloMap,transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending}));
 halo.name='Runway beacon glow';halo.userData.outlineExcluded=true;halo.visible=false;
 halo.renderOrder=3;bulb.mesh.add(halo);bulb.halo=halo;
}
function updateRunwayLights(dt){
 runwayLightClock+=Math.max(0,dt);
 const night=dayNightState.night*(1-sceneSketchMix),step=runwayLightClock*3.5;
 for(const {mesh,halo,order,count} of runwayLightBulbs){
  const distance=(step%count-order+count)%count;
  const dayPulse=Math.exp(-distance*distance/.65);
  const offset=distance>count/2?distance-count:distance;
  const pulse=Math.exp(-offset*offset/(offset<0 ? .26 : 1.15));
  mesh.material.color.copy(airfieldGlow.color).lerp(runwayBlue,night);
  mesh.material.emissive.copy(airfieldGlow.emissive).lerp(runwayBlue,night);
  mesh.material.emissiveIntensity=THREE.MathUtils.lerp(.08+1.8*dayPulse,.23+2.25*pulse,night);
  halo.visible=night*pulse>.015;
  if(halo.visible){halo.material.opacity=night*pulse;halo.scale.setScalar(.88+.74*pulse);}
 }
}
// Passenger terminal and apron sit at the road-facing East end of the airfield.
const airportTerminal=new THREE.Group();airportTerminal.name="West-shifted airport terminal";airportTerminal.position.x=-6.75;airport.add(airportTerminal);const terminalFirstChild=airport.children.length;
// North wing extends to the west-wall passenger bridge entrance.
for(const [z,depth]of[[-50.3,10.6],[-35.5,5]]){masonryBox(10,4.4,depth,'#f6fcff',49,2.4,z,airport);roofBox(10.6,.23,depth+.25,'#c7e2ee',49,4.715,z+(z< -45?-.125:.125),airport);}for(const z of[-51,-48.5])for(const x of[43.965,54.035])box(.035,2.5,1.7,'#76afc7',x,2.3,z,airport);for(const z of[-47,-35.5])for(const x of(z===-35.5?[43.965]:[43.965,54.035]))box(.035,2.5,2.6,'#76afc7',x,2.3,z,airport);
// Road-facing terminal sign above the public entrance.
const airportFrontSignAsset=industrialSign('AVIATION HUB',6.8,{maxHeight:.66});const airportFrontSign=mountedNameboard(airportFrontSignAsset,airport,54,4.18,-41.5,Math.PI/2);airportFrontSign.name='East-facing airport entrance sign';airportFrontSign.userData.roadFacing=true;

// The control tower is seated on the North wing's roof, entirely inside the terminal footprint.
const airportControlTower=new THREE.Group();airportControlTower.name='Rooftop control tower';airportControlTower.position.set(49,0,-47);airport.add(airportControlTower);
const tower=airportControlTower,trim='#bac8d4';
box(4.55,.32,4.55,trim,0,4.96,0,tower);
box(3.85,.18,3.85,'#dde5ed',0,5.20,0,tower);
masonryBox(3.1,2.72,3.1,'#edf8fc',0,6.65,0,tower);
box(3.75,.18,3.75,trim,0,8.10,0,tower);
box(4.7,.18,4.7,'#747f96',0,8.28,0,tower);
box(4.58,.06,4.58,'#bfcbd6',0,8.40,0,tower);
roofBox(4.9,.2,4.9,'#d4eaf3',0,9.9,0,tower);
// Diffuse silhouettes baked into the frost keep the control room private in every view.
function frostedCabGlass(side){
 const sheet=document.createElement('canvas');sheet.width=512;sheet.height=160;
 const c=sheet.getContext('2d'),g=c.createLinearGradient(0,0,15,160);
 g.addColorStop(0,'#80aec8');g.addColorStop(.48,'#ade4e8');g.addColorStop(1,'#7aa0bb');
 c.fillStyle=g;c.fillRect(0,0,512,160);
 c.save();c.filter='blur(11px)';
 c.fillStyle='rgba(69,110,141,.36)';c.fillRect(-10,104,532,62);
 for(const x of side%2?[114,256,398]:[side===0?127:385]){
  c.fillStyle='rgba(35,70,103,.56)';c.fillRect(x-45,61,90,53);c.fillRect(x-54,109,108,27);
  c.fillStyle='rgba(102,239,221,.62)';c.fillRect(x-34,66,68,34);
 }
 c.restore();
 const sheen=c.createLinearGradient(0,0,480,160);sheen.addColorStop(0,'#ffffff08');sheen.addColorStop(.42,'#ffffff3d');sheen.addColorStop(.56,'#ffffff09');sheen.addColorStop(1,'#ffffff1a');
 c.fillStyle=sheen;c.fillRect(0,0,512,160);
 const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;
 return new THREE.MeshPhysicalMaterial({map,metalness:.03,roughness:.58,clearcoat:.48,clearcoatRoughness:.32,emissiveMap:map,emissive:'#6699ab',emissiveIntensity:.22,transparent:true,opacity:.975,depthWrite:true});
}
const paneGeometry=new THREE.PlaneGeometry(4.42,1.35);
for(let i=0;i<4;i++){
 const angle=i*Math.PI/2,side=new THREE.Group();side.rotation.y=angle;tower.add(side);
 const pane=part(paneGeometry,frostedCabGlass(i),0,9.11,2.24,side);pane.name='Frosted control cab glazing';
 for(const x of [-1.12,0,1.12])box(.048,1.37,.055,trim,x,9.11,2.24,side);
 box(.08,1.37,.08,trim,2.24,9.11,2.24,side);
}
const radarCanvas=document.createElement('canvas');radarCanvas.width=160;radarCanvas.height=96;
const ctx=radarCanvas.getContext('2d');ctx.fillStyle='#162c40';ctx.fillRect(0,0,160,96);
ctx.strokeStyle='#418b87';ctx.lineWidth=1.7;
for(const r of [12,25,39]){ctx.beginPath();ctx.arc(58,49,r,0,2*Math.PI);ctx.stroke();}
ctx.beginPath();ctx.moveTo(58,49);ctx.lineTo(86,23);ctx.stroke();
ctx.fillStyle='#72f7da';for(const [x,y]of [[43,39],[69,60],[77,32]]){ctx.fillRect(x,y,4,4);ctx.fillRect(x+5,y-2,6,1);}
for(let i=0;i<5;i++)ctx.fillRect(108,21+i*10,15+(i*7)%18,2);
const screenMap=new THREE.CanvasTexture(radarCanvas);screenMap.colorSpace=THREE.SRGBColorSpace;
const screen=new THREE.MeshStandardMaterial({map:screenMap,emissiveMap:screenMap,emissive:'#ffffff',emissiveIntensity:.7,roughness:.58});
for(const z of [-1.22,0,1.22]){
 const desk=new THREE.Group();desk.position.set(-1.12,8.43,z);desk.rotation.y=-Math.PI/2;tower.add(desk);
 box(.99,.4,.45,'#596782',0,.21,0,desk);box(1.04,.08,.59,'#cedde1',0,.45,0,desk);
 const monitor=new THREE.Group();monitor.position.set(0,.68,.11);monitor.rotation.x=.13;desk.add(monitor);
 box(.79,.43,.07,'#303b55',0,0,0,monitor);const display=part(new THREE.PlaneGeometry(.74,.37),screen,0,0,-.036,monitor);display.rotation.y=Math.PI;
 box(.47,.025,.13,'#48536b',0,.51,-.14,desk);
 cyl(.085,.24,trim,0,.12,-.64,desk);box(.43,.09,.37,'#6557F5',0,.28,-.64,desk);box(.43,.33,.07,'#53547c',0,.45,-.84,desk);
}
box(.55,.68,.7,'#66728a',1.45,8.77,-1.35,tower);
beam([0,10,0],[0,11.3,0],.045,'#bed9e5',airportControlTower);
part(new THREE.ConeGeometry(.095,.21,24),coilSteel,0,11.395,0,tower).name='Aviation mast finial';
// Raised departure hall with a shallow arched roof and full-height glazed frontage.
// The hall fills exactly the space between the wings. Its facade, fascia
// and arched eaves use the same edge lines as the adjacent roofs.
{
 const centre=-41.5,half=3.5,segments=64;
 masonryBox(10,5.4,half*2,'#eaf5fa',49,2.9,centre,airport);
 for(const dz of [-2.56,-.85,.85,2.56]){
  box(.035,3.8,1.57,'#82b7ce',43.98,2.7,centre+dz,airport);
  box(.09,4.2,.08,'#f1f9fc',43.95,2.8,centre+dz-.81,airport);
 }
 const pos=[],indices=[],end=new THREE.Shape();
 end.moveTo(-half,5.6);
 for(let i=0;i<=segments;i++){
  const t=i*Math.PI/segments,z=-half*Math.cos(t),y=5.6+.85*Math.sin(t);
  pos.push(43.7,y,centre+z,54.3,y,centre+z);
  if(i)end.lineTo(z,y);
  if(i<segments){const n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setIndex(indices);g.computeVertexNormals();
 const arch=part(g,new THREE.MeshStandardMaterial({color:'#cae4ef',roughness:.5,side:THREE.DoubleSide}),0,0,0,airport);
 arch.userData.roofTiles=true;
 end.closePath();
 for(const x of [44,54]){
  const face=new THREE.ShapeGeometry(end);
  face.rotateY(-Math.PI/2);
  part(face,new THREE.MeshStandardMaterial({color:'#9bcadd',side:THREE.DoubleSide}),x,0,centre,airport);
 }
 for(const offset of [-2.625,-.875,.875,2.625]){
  const y=5.6+.85*Math.sqrt(1-(offset/half)**2);
  beam([43.7,y+.016,centre+offset],[54.3,y+.016,centre+offset],.02,'#edf8fc',airport);
 }
}
for(const child of airport.children.slice(terminalFirstChild))airportTerminal.add(child);
// Enclosed passenger boarding bridge, with a telescoping cabin that meets the parked jet's door.
const boardingBridges=new THREE.Group();boardingBridges.name='Northern passenger boarding bridge';boardingBridges.scale.y=.75;boardingBridges.position.y=.1;airport.add(boardingBridges);
// The complete bridge folds at the terminal doorway; its two-stage deployment is visible.
function boardingBridgeSection(name){const g=new THREE.Group();g.name=name;boardingBridges.add(g);box(1.12,.12,1,'#6557F5',0,1.02,0,g);box(1.22,.13,1,'#F8FAFF',0,2.33,0,g);for(const side of[-1,1])box(.04,1.16,1,'#55E8CF',side*.54,1.67,0,g);return g;}
const bridgeTerminalStub=boardingBridgeSection('Terminal doorway telescoping section'),bridgeTerminalArm=boardingBridgeSection('Terminal to runway telescoping section');
box(.06,1.6,1.5,'#6557F5',37.215,1.8,-53.5,boardingBridges);
const bridgeJoints=[];for(const [x,z]of[[35.75,-53.5],[22.45,-53.5]]){const joint=boardingBridgeSection('Sealed bridge corner collar');joint.position.set(x,0,z);joint.scale.z=1.3;bridgeJoints.push(joint);}
const jetBridgeArm=new THREE.Group();boardingBridges.add(jetBridgeArm);box(1.12,.12,1,'#6557F5',0,1.02,0,jetBridgeArm);box(1.22,.13,1,'#F8FAFF',0,2.33,0,jetBridgeArm);for(const side of[-1,1])box(.04,1.16,1,'#55E8CF',side*.54,1.67,0,jetBridgeArm);const jetBridgeCab=new THREE.Group();boardingBridges.add(jetBridgeCab);box(1.25,.12,.55,'#6557F5',0,1.02,0,jetBridgeCab);box(1.32,.13,.65,'#F8FAFF',0,2.33,0,jetBridgeCab);for(const side of[-1,1])box(.07,1.2,.58,'#55E8CF',side*.6,1.67,0,jetBridgeCab);box(1.2,1.18,.075,'#18243A',0,1.67,.29,jetBridgeCab);box(.9,.95,.09,'#6557F5',0,1.65,.34,jetBridgeCab);cyl(.065,.85,'#bec7d0',0,.52,0,jetBridgeCab);for(const x of[-.3,.3]){const wheel=cyl(.12,.08,'#18243A',x,.23,0,jetBridgeCab);wheel.rotation.z=Math.PI/2;}let boardingBridgeExtension=0;
function updateBoardingBridge(dt){const parked=airportService.planes.find(p=>p.phase==='parked'),time=parked?.time??-1;boardingBridgeExtension=time<0?0:THREE.MathUtils.smoothstep(time,.5,6.5)*(1-THREE.MathUtils.smoothstep(time,14,21.5));bridgeJoints[0].visible=boardingBridgeExtension>=.15;bridgeJoints[1].visible=boardingBridgeExtension>=.65;const extension=boardingBridgeExtension,stub=1.5*THREE.MathUtils.smoothstep(extension,0,.15),terminal=13.3*THREE.MathUtils.smoothstep(extension,.15,.65),dock=4.574*THREE.MathUtils.smoothstep(extension,.65,1);bridgeTerminalStub.visible=stub>.015;bridgeTerminalStub.scale.z=Math.max(.015,stub+.3);bridgeTerminalStub.rotation.y=-Math.PI/2;bridgeTerminalStub.position.set(37.25-stub/2,0,-53.5);bridgeTerminalArm.visible=terminal>.015;bridgeTerminalArm.scale.z=Math.max(.015,terminal+.3);bridgeTerminalArm.rotation.y=-Math.PI/2;bridgeTerminalArm.position.set(35.75-terminal/2,0,-53.5);jetBridgeArm.visible=dock>.015;jetBridgeArm.scale.z=Math.max(.015,dock+.3);jetBridgeArm.position.set(22.45,0,-53.5+dock/2);if(extension<.15){jetBridgeCab.position.set(37.25-stub,0,-53.5);jetBridgeCab.rotation.y=Math.PI;}else if(extension<.65){jetBridgeCab.position.set(35.75-terminal,0,-53.5);jetBridgeCab.rotation.y=-Math.PI/2;}else{jetBridgeCab.position.set(22.45,0,-53.5+dock);jetBridgeCab.rotation.y=0;}jetBridgeCab.rotation.y=-Math.PI/2+Math.PI/2*THREE.MathUtils.smoothstep(extension,.6,.7);jetBridgeCab.visible=extension>.005;jetBridgeCab.userData.extension=extension;jetBridgeCab.userData.terminalStage=terminal/13.3;jetBridgeCab.userData.dockingStage=dock/5;}

for(const z of[-56.45,-32.5])boundaryPost(56.85-(airportRunway.west-.8),1.25,.18,'#e9f5fa',(56.85+airportRunway.west-.8)/2,.595,z,airport);boundaryPost(.18,1.25,23.95,'#e9f5fa',airportRunway.west-.8,.595,-44.475,airport);for(const [lo,hi]of[[-56.45,-53],[-47,-39],[-33,-32.5]])boundaryPost(.18,1.25,hi-lo,'#e9f5fa',56.85,.595,(lo+hi)/2,airport);for(const z of[-53,-47,-39,-33])boundaryPost(.35,1.6,.35,'#eff9fc',56.85,.77,z,airport);
const entranceFirstChild=airport.children.length;
// Road-facing entrance and a slim canopy complete the passenger terminal.
const entryZ=-35.5;
roofBox(3.38,.16,4.6,'#f4faff',55.69,2.8,entryZ,airport);
box(3.38,.055,4.6,'#bde6e2',55.69,2.6925,entryZ,airport);
for(const side of [-1,1])cyl(.07,2.535,'#d4deed',56.98,1.3975,entryZ+side*2.06,airport);
box(.05,2.2,1.8,'#7caac1',54.025,1.30,entryZ,airport);
for(const dz of [-.95,0,.95])box(.08,2.25,.05,'#f6faff',54.09,1.3,entryZ+dz,airport);
for(const dz of [-.12,.12])box(.10,.4,.03,'#e8edf8',54.14,1.25,entryZ+dz,airport);
box(.75,.07,2.12,'#e2e6f3',54.375,.165,entryZ,airport);
for(const child of airport.children.slice(entranceFirstChild))airportTerminal.add(child);
// Dedicated road-side car and bus drop-off, separated from the aircraft apron.
const airportDropoff=new THREE.Group();airportDropoff.name='East airport car and bus drop-off';airportDropoff.position.x=-2.75;airport.add(airportDropoff);
box(1,.16,22.6,'#e5eff3',52.9,.05,-44.3,airportDropoff);box(.6,.16,22.6,'#e5eff3',50.3,.05,-44.3,airportDropoff);box(1.8,.16,1,'#e5eff3',51.5,.05,-48.5,airportDropoff);box(1.8,.16,7.4,'#e5eff3',51.5,.05,-36.7,airportDropoff);
box(.71,.16,8,'#e5eff3',59.155,.05,-43,airportDropoff);
const airportDropoffRoad=box(5.4,.08,20,'#38445c',56.1,-.07,-43,airportDropoff);airportDropoffRoad.name='Car and bus drop-off lane';
const gateStart=58.8,gateEnd=avenueWestEdge-airportDropoff.position.x;
for(const z of[-50,-36])box(gateEnd-gateStart,.08,6,'#38445c',(gateStart+gateEnd)/2,-.07,z,airportDropoff);
for(const z of[-51,-48,-45,-42,-39,-36])box(.08,.014,1.1,'#f8faff',56.1,-.023,z,airportDropoff);
for(const z of[-47.4,-40.6,-38.2,-33.8])box(2.25,.015,.07,'#f2d472',54.7,-.022,z,airportDropoff);
const dropoffSign=industrialSign('DROP OFF',2.6);const dropoffPanel=mountedNameboard(dropoffSign,airportDropoff,53.228,2,-44,Math.PI/2,.075);cyl(.045,1.9,'#b6ced9',53.2,1,-44,airportDropoff);
const busGlazing=new THREE.MeshStandardMaterial({color:'#456b7c',emissive:'#ffe1ae',emissiveIntensity:0});
const airportBus=new THREE.Group();
airportBus.name='Hydrogen airport passenger bus';
airportBus.position.set(54.7,0,-44);
airportDropoff.add(airportBus);
// Side profile runs from the rear bumper to the forward-raked windshield.
const coachProfile=new THREE.Shape();
coachProfile.moveTo(-2.5,.34);
for(const axle of [-1.65,1.52]){
 coachProfile.lineTo(axle-.37,.34);
 coachProfile.absarc(axle,.34,.37,Math.PI,0,true);
}
coachProfile.lineTo(2.49,.34);
coachProfile.quadraticCurveTo(2.7,.36,2.7,.58);
coachProfile.lineTo(2.7,.91);
coachProfile.lineTo(2.46,1.62);
coachProfile.quadraticCurveTo(2.39,1.8,2.14,1.8);
coachProfile.lineTo(-2.32,1.8);
coachProfile.quadraticCurveTo(-2.6,1.8,-2.6,1.53);
coachProfile.lineTo(-2.6,.49);
coachProfile.quadraticCurveTo(-2.6,.34,-2.5,.34);
const coachBody=new THREE.ExtrudeGeometry(coachProfile,{depth:1.54,bevelEnabled:true,bevelThickness:.06,bevelSize:.045,bevelSegments:4,curveSegments:14});
coachBody.translate(0,0,-.77);coachBody.rotateY(-Math.PI/2);
part(coachBody,'#8577eb',0,0,0,airportBus).userData.carPaint=true;
const windshield=box(1.51,.78,.042,busGlazing,0,1.27,2.633,airportBus);
windshield.rotation.x=-.326;
for(const side of [-1,1]){
 const x=side*.84;
 box(.026,.075,4.84,'#55e8cf',x,.81,-.04,airportBus);
 for(const [z,width] of [[-1.91,.86],[-.94,.94],[.1,.97],[1.13,.94],[2.02,.61]]){
  box(.033,.66,width,busGlazing,x,1.27,z,airportBus);
 }
 if(side===1){
  for(const z of [-.21,.19]){
   box(.035,1.16,.38,'#294959',.867,.99,z,airportBus);
   box(.018,.68,.30,busGlazing,.893,1.22,z,airportBus);
  }
  box(.07,.055,.86,'#81b8c6',.86,.39,-.01,airportBus);
 }
 for(const axle of [-1.65,1.52]){
  const wheel=cyl(.313,.17,'#263a48',side*.765,.313,axle,airportBus);
  wheel.rotation.z=Math.PI/2;
  const hub=cyl(.175,.022,'#a8bec7',side*.858,.313,axle,airportBus);
  hub.rotation.z=Math.PI/2;
 }
 beam([x,1.51,2.08],[side*.99,1.48,2.22],.024,'#385567',airportBus);
 box(.095,.19,.09,'#355365',side*.99,1.41,2.22,airportBus);
 box(.28,.09,.04,'#fff5ce',side*.56,.74,2.748,airportBus);
 box(.14,.18,.04,'#be645b',side*.62,.7,-2.65,airportBus);
}
box(1.45,.66,.035,busGlazing,0,1.24,-2.657,airportBus);
box(1.38,.095,.08,'#405765',0,.51,2.73,airportBus);
box(1.08,.14,1.93,'#64b6c5',0,1.92,-.39,airportBus);
for(const z of [-.91,-.72,-.53,-.34,-.15,.04])box(.78,.012,.05,'#406777',0,1.998,z,airportBus);

const airportDropoffCar=cars[0].group.clone(true);airportDropoffCar.name='Airport passenger drop-off car';airportDropoffCar.position.set(54.7,-.09,-36);airportDropoffCar.rotation.set(0,Math.PI/2,0);airportDropoff.add(airportDropoffCar);
for(const [gateZ,label] of [[-50,'ENTRY'],[-36,'EXIT']]){
  box(.34,.22,6.5,'#5193a6',56.85,3.47,gateZ,airport);
  for(const offset of[-3,3])boundaryPost(.30,3.4,.30,'#c0d4da',56.85,1.69,gateZ+offset,airport);
  const sign=industrialSign(label,2.3,{maxHeight:.40});sign.material.side=THREE.FrontSide;
  for(const side of[-1,1])mountedNameboard(sign,airport,56.85+side*.17,3.48,gateZ,side*Math.PI/2,.075);
}
const airportGateRoute=roundedPipeCentreline([[63.4,0,-45],[63.4,0,-50],[55.9,0,-50],[55.9,0,-36],[63.4,0,-36],[63.4,0,-45]],2.2);
const airportLoopLength=airportGateRoute.getLength();
function updateAirportRoadTraffic(time){
  for(const [vehicle,offset] of [[airportDropoffCar,.04],[airportBus,.54]]){
    const phase=(time*1.12/airportLoopLength+offset)%1;
    const point=airportGateRoute.getPointAt(phase),direction=airportGateRoute.getTangentAt(phase);
    vehicle.position.set(point.x,vehicle===airportBus?0:-.09,point.z);
    vehicle.rotation.y=Math.atan2(direction.x,direction.z)-(vehicle===airportBus?0:Math.PI/2);
  }
}

// A small fabric flag hangs from the control tower's existing pole.
const airportFlagVertices=[],airportFlagIndices=[];for(let row=0;row<=3;row++)for(let col=0;col<=12;col++){const u=col/12,v=row/3;airportFlagVertices.push(u*1.35,11.17-v*.55,0);if(row<3&&col<12){const n=row*13+col;airportFlagIndices.push(n,n+13,n+1,n+1,n+13,n+14);}}const airportFlagGeometry=new THREE.BufferGeometry();airportFlagGeometry.setAttribute('position',new THREE.Float32BufferAttribute(airportFlagVertices,3));airportFlagGeometry.setIndex(airportFlagIndices);airportFlagGeometry.computeVertexNormals();const airportFlag=part(airportFlagGeometry,plainFlagCloth,0,0,0,airportControlTower);
airportFlag.name='Aviation landmark flag';
function updateAirportFlag(now){const t=now*.001,vertices=airportFlagGeometry.attributes.position;for(let i=0;i<vertices.count;i++){const u=(i%13)/12,v=Math.floor(i/13)/3;vertices.setXYZ(i,u*1.35,11.17-v*.55-u*.06+Math.sin(u*7-t*1.7)*u*.02,Math.sin(u*8-t*2)*u*.1);}vertices.needsUpdate=true;airportFlagGeometry.computeVertexNormals();}updateAirportFlag(0);
// Ground the essential runway/apron pads on the city floor after removing the broad overlay slab.
for(const pad of [...airport.children]){if(!pad.isMesh||pad.geometry.type!=='BoxGeometry')continue;const d=pad.geometry.parameters;if(Math.abs(d.height-.22)<.00001&&d.width>=10)box(d.width,.08,d.depth,pad.material,pad.position.x,-.07,pad.position.z,airport);}
// The two shuttles use one rounded, +X-facing model and independent landing gear.
const airportPlane=new THREE.Group();scene.add(airportPlane);airportPlane.userData.aircraft=true;
const jetPalette={shell:'#fbfdff',coral:'#ff718a',mint:'#55e8cf',navy:'#263347',inlet:'#192536'};
const jetBodyY=1.065;
// Smooth radius and centreline shared by the outer shell, glazing, and door.
const jetProfile=new THREE.CatmullRomCurve3([
 [-5.13,0,.211],[-5.03,.116,.206],[-4.55,.213,.176],[-3.86,.345,.13],[-3.12,.488,.057],[-2.38,.573,.008],[-1.62,.59,0],[1.88,.59,0],
 [2.8,.553,0],[3.43,.539,-.008],[3.79,.502,-.038],[4.01,.422,-.084],[4.17,.343,-.141],[4.39,.263,-.173],[4.59,.168,-.211],[4.692,.079,-.235],[4.72,0,-.242]
].map(v=>new THREE.Vector3(...v)),false,'centripetal');
const jetRings=jetProfile.getPoints(196);
function jetSection(x){
 let lo=0,hi=jetRings.length-1;
 while(hi-lo>1){const m=(lo+hi)>>1;if(jetRings[m].x<x)lo=m;else hi=m;}
 const a=jetRings[lo],b=jetRings[hi];return a.clone().lerp(b,(x-a.x)/(b.x-a.x));
}
function jetPoint(x,a,side,elevation=0){
 const section=jetSection(x),r=section.y+elevation;
 return [x,jetBodyY+section.z+r*Math.sin(a),side*r*Math.cos(a)];
}
function jetGeometry(vertices,indices){
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
// Both aircraft share one set of geometry. Only their lacquer and two UV maps differ.
function jetCoating(canvas){
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 return new THREE.MeshStandardMaterial({map,roughness:.28,metalness:.11,envMapIntensity:.62});
}
function aircraftLivery(accent){
 // UVs run tail to nose. Mirror the stripe about the crown so the two halves
 // meet smoothly at the belly seam and sweep up into the solid-colour fin.
 const skin=document.createElement('canvas');skin.width=1536;skin.height=576;
 const ctx=skin.getContext('2d');
 ctx.fillStyle=accent;ctx.fillRect(0,0,1536,576);
 ctx.fillStyle=jetPalette.shell;ctx.beginPath();
 ctx.moveTo(149,288);ctx.bezierCurveTo(174,219,281,108,447,108);
 ctx.lineTo(1290,108);ctx.bezierCurveTo(1438,108,1516,115,1536,157);
 ctx.lineTo(1536,419);ctx.bezierCurveTo(1516,461,1438,468,1290,468);
 ctx.lineTo(447,468);ctx.bezierCurveTo(281,468,174,357,149,288);ctx.fill();
 const wing=document.createElement('canvas');wing.width=512;wing.height=1024;
 const w=wing.getContext('2d');
 w.fillStyle=jetPalette.shell;w.fillRect(0,0,512,1024);
 w.strokeStyle='#dae3eb';w.lineWidth=2;
 w.beginPath();w.moveTo(382,138);w.lineTo(382,940);
 for(const y of [322,449,630,826]){w.moveTo(382,y);w.lineTo(512,y);}
 w.stroke();
 w.fillStyle=accent;w.beginPath();w.moveTo(0,0);w.lineTo(512,0);w.lineTo(512,126);
 w.bezierCurveTo(290,117,140,89,0,87);w.closePath();w.fill();
 const paint=new THREE.MeshPhysicalMaterial({color:accent,roughness:.245,metalness:.15,clearcoat:.65,clearcoatRoughness:.18});
 return {skin:jetCoating(skin),wing:jetCoating(wing),paint};
}
const coralJet=aircraftLivery(jetPalette.coral),mintJet=aircraftLivery(jetPalette.mint);
{
  const v=[],uv=[],idx=[],steps=72,first=jetRings[0].x,length=jetRings[jetRings.length-1].x-first;
jetRings.forEach((p,j)=>{
  for(let k=0;k<=steps;k++){
   const a=(k/steps-.25)*Math.PI*2;
   v.push(p.x,jetBodyY+p.z+p.y*Math.sin(a),p.y*Math.cos(a));uv.push((p.x-first)/length,k/steps);
   if(j&&k){const n=(j-1)*(steps+1)+k-1,m=n+steps+1;idx.push(n,m,n+1,n+1,m,m+1);}
  }
 });
 const g=jetGeometry(v,idx);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 const normal=g.attributes.normal;
 for(let j=0;j<jetRings.length;j++){
  const i=j*(steps+1),n=new THREE.Vector3().fromBufferAttribute(normal,i).add(new THREE.Vector3().fromBufferAttribute(normal,i+steps)).normalize();
  normal.setXYZ(i,n.x,n.y,n.z);normal.setXYZ(i+steps,n.x,n.y,n.z);
 }
 part(g,coralJet.skin,0,0,0,airportPlane).name='NOVA long-haul fuselage';
}
// Loft a thin, cambered profile along a swept planform. The tip curls up as the chord closes.
const wingFinish=coralJet.wing,tailFinish=new THREE.MeshStandardMaterial({color:jetPalette.shell,roughness:.31,metalness:.12});
function jetWingStation(t,tail){
 const lift=tail?0:Math.pow(Math.max(0,(t-.89)/.11),2);
 const round=Math.sqrt(Math.max(0,1-Math.pow(t,tail?32:47)));
 const leading=tail?-3.22-1.13*t:1.35-2.96*t-.145*lift;
 const width=tail?1.48-1.02*t:2.99-2.60*t-.64*Math.sin(Math.PI*t)*(.6+.4*(1-t));
 return {leading:leading-.44*width*(1-round),width:width*round,y:tail?1.22+.105*t:.926+.23*t+.345*lift,z:t*(tail?1.85:4.58)-.117*lift};
}
function jetWing(side,tail){
 const v=[],idx=[],uv=[],rows=64,steps=32;
 for(let i=0;i<=rows;i++){
  const t=Math.sin(i*Math.PI/(2*rows)),s=jetWingStation(t,tail);
  for(let k=0;k<steps;k++){
   const a=k*Math.PI*2/steps,u=.5-.5*Math.cos(a);
   const dy=s.width*(.047*Math.sin(a)*(1.27-.77*u)+.012*Math.sin(u*Math.PI));
   v.push(s.leading-s.width*u,s.y+dy,side*s.z);uv.push(u,t);
   if(i){const n=(i-1)*steps+k,m=(i-1)*steps+(k+1)%steps;
    if(side===1)idx.push(n,m,n+steps,m,m+steps,n+steps);else idx.push(n,n+steps,m,m,n+steps,m+steps);
   }
  }
 }
 const g=jetGeometry(v,idx);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 part(g,tail?tailFinish:wingFinish,0,0,0,airportPlane).name=tail?'Swept stabilizer':'Swept airfoil';
 if(!tail)for(const t of [.248,.427,.612,.793]){
  const s=jetWingStation(t,false),pod=part(new THREE.SphereGeometry(.044,16,10),jetPalette.shell,s.leading-s.width+.012,s.y-.024,side*s.z,airportPlane);
  pod.scale.set(4.7-1.4*t,1.17,1);
 }
}
for(const side of [-1,1]){jetWing(side,false);jetWing(side,true);}
{
 const s=new THREE.Shape();s.moveTo(-4.65,1.246);s.lineTo(-5.015,2.846);
 s.quadraticCurveTo(-5.04,2.925,-4.947,2.925);s.lineTo(-4.777,2.925);
 s.bezierCurveTo(-4.53,2.925,-3.65,1.71,-2.754,1.536);s.lineTo(-3.073,1.24);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:.064,bevelThickness:.034,bevelSize:.032,bevelSegments:5,curveSegments:24});
 part(g,coralJet.paint,0,0,-.032,airportPlane).name='NOVA tail fin';
}
// Projected glazing follows the cabin profile on both sides.
// Project the oval window rims and wraparound windshield directly onto the curved body.
const aircraftWindows=new THREE.MeshStandardMaterial({color:'#23355a',roughness:.22,metalness:.21,side:THREE.DoubleSide,emissive:'#ffe3a6',emissiveIntensity:.02});
const cabinRows={v:[],idx:[[],[],[]]};
const jetTrim=[aircraftWindows,material(jetPalette.shell),material('#8ba2b6')];
// Angular limits on each half of the nose. Leave a slim pillar between
// panes and a matching gap between the two mirrored front windshields.
const cockpitPanes=[
 {from:.318,to:.688,height:.80},
 {from:.742,to:Math.PI/2-.033,height:1}
];
function jetPane(side,x,cockpit){
 const v=[],idx=[],segments=cockpit?40:24,steps=cockpit?12:3;
 const at=(u,w,raise)=>{
  if(cockpit){
    const pane=cockpitPanes[x],a=THREE.MathUtils.lerp(pane.from,pane.to,(u+1)*.5);
    const v=w*pane.height;
    return jetPoint(3.474+.662*Math.sin(a)**1.66+.128*v,a-.167*v*Math.cos(a),side,raise);
   }
   const px=x+.052*u,section=jetSection(px);
   return jetPoint(px,Math.asin((.135+.081*w-section.z)/section.y),side,raise*.48);
  };
  const rings=cockpit?[[1,.012]]:[[.78,.014],[.82,.034],[.94,.034],[1.02,.012],[1.055,.003]];
 v.push(...at(0,0,.012));
 for(let j=1;j<=steps+rings.length-1;j++){
  const [r,h]=j<=steps?[j*rings[0][0]/steps,.012]:rings[j-steps];
  for(let k=0;k<segments;k++){
   const t=k*2*Math.PI/segments,p=cockpit?.47:1,f=a=>Math.sign(a)*Math.abs(a)**p;
   v.push(...at(f(Math.cos(t))*r,f(Math.sin(t))*r,h));
   const n=1+(j-1)*segments+k,m=1+(j-1)*segments+(k+1)%segments;
   if(j===1)idx.push(0,n,m);else idx.push(n-segments,n,m,m,m-segments,n-segments);
  }
 }
 // Cockpit coordinates reverse the two surface axes.
 if((side===1)===cockpit)for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];
 if(cockpit){
  part(jetGeometry(v,idx),aircraftWindows,0,0,0,airportPlane).name='Flight deck glass';
  return;
 }
 const base=cabinRows.v.length/3,split=segments*(steps*2-1)*3;
 cabinRows.v.push(...v);
 for(let i=0;i<idx.length;i++)cabinRows.idx[i<split?0:i<split+segments*18?1:2].push(base+idx[i]);
}
const windowsPerSide=27;
const nacellePaint=coralJet.paint;
const jetAlloy=new THREE.MeshStandardMaterial({color:'#c9deeb',metalness:.77,roughness:.26,envMapIntensity:.92});
const nacelleSkin=new THREE.LatheGeometry([[.16,-.52],[.19,-.48],[.265,-.22],[.296,.03],[.3,.36],[.295,.47],[.282,.522],[.254,.535],[.228,.527],[.217,.485],[.21,.32]].map(([r,x])=>new THREE.Vector2(r,x)),48);
const intakeLip=new THREE.TorusGeometry(.253,.027,10,44),exhaustLip=new THREE.TorusGeometry(.154,.015,8,32);
const intakeDuct=new THREE.CylinderGeometry(.22,.209,.18,48,1,true);
const darkDuct=new THREE.MeshStandardMaterial({color:'#21283a',side:THREE.BackSide,roughness:.58});
const fanDisc=new THREE.CylinderGeometry(.219,.219,.049,40);
const rotorV=[],rotorI=[];
for(let j=0;j<14;j++){
 const base=rotorV.length/3;
 for(const [r,off]of[[.054,0],[.21,.24],[.21,.38],[.054,.38]]){
  const a=j*2*Math.PI/14+off;rotorV.push(0,r*Math.cos(a),r*Math.sin(a));
 }
 rotorI.push(base,base+1,base+2,base,base+2,base+3);
}
const rotorFace=jetGeometry(rotorV,rotorI);
for(const side of [-1,1]){
 for(let i=0;i<windowsPerSide;i++)jetPane(side,2.365-.191*i-(i>=8?.15:0)-(i>=12?.15:0),false);
 for(let pane=0;pane<cockpitPanes.length;pane++)jetPane(side,pane,true);
 for(const t of [.282,.497]){
  const st=jetWingStation(t,false),cx=st.leading+.09,centre=st.y-.423,z=side*st.z;
  const pod=new THREE.Group();pod.name='Turbofan nacelle';pod.position.set(cx,centre,z);pod.scale.set(1.055,1.13,1.13);airportPlane.add(pod);
  part(nacelleSkin,nacellePaint,0,0,0,pod).rotation.z=-Math.PI/2;
  part(intakeLip,nacellePaint,.522,0,0,pod).rotation.y=Math.PI/2;
  part(intakeDuct,darkDuct,.429,0,0,pod).rotation.z=-Math.PI/2;
  part(fanDisc,jetPalette.inlet,.325,0,0,pod).rotation.z=-Math.PI/2;
  part(rotorFace,'#455467',.352,0,0,pod);
  const spinner=part(new THREE.SphereGeometry(.066,24,12),jetAlloy,.361,0,0,pod);spinner.scale.x=1.58;
  const exhaust=cyl(.15,.08,jetPalette.navy,-.509,0,0,pod);exhaust.rotation.z=-Math.PI/2;
  part(exhaustLip,jetAlloy,-.54,0,0,pod).rotation.y=Math.PI/2;
  const strut=part(new THREE.SphereGeometry(.078,24,12),jetPalette.shell,-.24,.296,0,pod);
  strut.scale.set(4.72,1.4,1);strut.rotation.z=-.158;
 }
}
// The two continuous rows share three material groups across all the windows.
{
 const g=jetGeometry(cabinRows.v,cabinRows.idx.flat());
 let start=0;
 cabinRows.idx.forEach((indices,i)=>{g.addGroup(start,indices.length,i);start+=indices.length;});
 const row=part(g,jetTrim,0,0,0,airportPlane);
 row.name='Passenger window rows';row.userData.windowsPerSide=windowsPerSide;
}
// Keep the boarding sill on the bridge axis, independent of fuselage curvature.
const aircraftDoorVertices=[],aircraftDoorBuckets=[[],[],[]],doorColumns=14,doorRows=18;
for(let row=0;row<=doorRows;row++)for(let col=0;col<=doorColumns;col++){
 const v=row/doorRows,u=col/doorColumns,inset=.058*Math.max(0,1-Math.sin(Math.PI*v)*3.3)**2;
 const x=2.8+THREE.MathUtils.lerp(-.207+inset,.207-inset,u);
 aircraftDoorVertices.push(...jetPoint(x,THREE.MathUtils.lerp(-.415,.875,v),1,.012));
 if(row<doorRows&&col<doorColumns){
  const n=row*(doorColumns+1)+col,edge=row===0||row===doorRows-1||col===0||col===doorColumns-1;
  const pane=row>=11&&row<=14&&col>=5&&col<=8;
  aircraftDoorBuckets[edge?0:pane?2:1].push(n,n+1,n+doorColumns+1,n+1,n+doorColumns+2,n+doorColumns+1);
 }
}
const aircraftDoorGeometry=jetGeometry(aircraftDoorVertices,aircraftDoorBuckets.flat());
let doorIndex=0;for(let i=0;i<3;i++){aircraftDoorGeometry.addGroup(doorIndex,aircraftDoorBuckets[i].length,i);doorIndex+=aircraftDoorBuckets[i].length;}
const aircraftDoor=part(aircraftDoorGeometry,['#46546a',jetPalette.shell,'#23355a'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.4})),0,0,0,airportPlane);aircraftDoor.name='Flush curved aircraft entry door';
const serviceDoor=aircraftDoor.clone();serviceDoor.scale.z=-1;
serviceDoor.name='Starboard service door';airportPlane.add(serviceDoor);
const aircraftGear=new THREE.Group();aircraftGear.name="aircraft-landing-gear";airportPlane.add(aircraftGear);
// Paired wheels share an axle and meet the same .04 apron datum in local space.
const jetTyre=new THREE.CylinderGeometry(.17,.17,.097,32),jetHub=new THREE.CylinderGeometry(.087,.087,.104,24);
for(const [x,z] of [[3.266,0],[-.57,-.48],[-.57,.48]]){
 const scale=z===0?.77:1,axleY=.04+.17*scale;
 beam([x,axleY,z],[x,.955,z],.04,jetAlloy,aircraftGear);
 beam([x,axleY+.125,z],[x,.66,z],.056,'#637484',aircraftGear);
 if(!z)box(.305,.11,.202,coralJet.paint,x,.488,0,aircraftGear);
 for(const side of [-1,1]){
  const wheelZ=z+side*.064*scale;
  for(const [geometry,coat] of [[jetTyre,'#203044'],[jetHub,jetAlloy]]){
   const mesh=part(geometry,coat,x,axleY,wheelZ,aircraftGear);
   mesh.rotation.x=Math.PI/2;mesh.scale.setScalar(scale);
  }
 }
}
const airportPlanes=[airportPlane,airportPlane.clone(true)];airportPlanes[1].userData={aircraft:true};scene.add(airportPlanes[1]);
airportPlane.name='NOVA coral airliner';airportPlanes[1].name='NOVA mint airliner';
const mintCoats=new Map(Object.keys(coralJet).map(k=>[coralJet[k],mintJet[k]]));
airportPlanes[1].traverse(mesh=>{
 const coat=mintCoats.get(mesh.material);
 if(coat)mesh.material=coat;
});
function airportPath(points){const c=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,.15,z)),false,'centripetal');c.arcLengthDivisions=600;c.updateArcLengths();return c;}
const airportTaxiOut=airportPath([[25.25,-48],[21,-48],[18,-48],[15,-48]]),airportTaxiIn=new THREE.CurvePath();
const taxiPoint=(x,z)=>new THREE.Vector3(x,.15,z);airportTaxiIn.add(new THREE.LineCurve3(taxiPoint(-15,-37.5),taxiPoint(25.25,-37.5)));airportTaxiIn.add(new THREE.QuadraticBezierCurve3(taxiPoint(25.25,-37.5),taxiPoint(30.5,-37.5),taxiPoint(30.5,-40.3)));airportTaxiIn.add(new THREE.LineCurve3(taxiPoint(30.5,-40.3),taxiPoint(30.5,-45.2)));airportTaxiIn.add(new THREE.QuadraticBezierCurve3(taxiPoint(30.5,-45.2),taxiPoint(30.5,-48),taxiPoint(25.25,-48)));airportTaxiIn.arcLengthDivisions=1000;airportTaxiIn.updateArcLengths();
// A narrow cross-link connects the two runways.
function airfieldSurface(points,name,color='#38445c'){const shape=new THREE.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();const g=new THREE.ShapeGeometry(shape);g.rotateX(-Math.PI/2);const surface=part(g,color,0,.19,0,airport);surface.name=name;return surface;}
const airportTaxiway=airfieldSurface([[26.25,-45.2],[36.25,-45.2],[36.25,-40.3],[26.25,-40.3]],'Widened runway turning connection');
// Adjacent end pads widen the turn without layering a second surface over either runway.
const runwayTurnPads=[airfieldSurface([[32.25,-50.8],[36.25,-50.8],[36.25,-45.2],[32.25,-45.2]],'Departure runway widened turning pad'),airfieldSurface([[32.25,-40.3],[36.25,-40.3],[36.25,-34.7],[32.25,-34.7]],'Arrival runway widened turning pad')];

const runwayLinkStripes=[];for(let i=0;i<11;i++){const z=-49.75+i*1.4;const stripe=box(3.2,.012,.24,'#f8faff',30.5,.214,z,airport);stripe.name='Even runway connector stripe';runwayLinkStripes.push(stripe);}
// Runway extensions now meet the terminal apron without extra taxiway floor strips.
const flightRoute=new THREE.CatmullRomCurve3([[-18,.15,-48],[-32,1,-48],[-49,5,-48],[-72,14,-43],[-87,22,-36],[-89,22,10],[-86,22,62],[-65,22,93],[-20,22,95],[60,22,95],[120,22,93],[148,22,65],[148,22,5],[132,22,-35],[85,22,-49],[10,22,-49],[-60,22,-49],[-83,20,-47],[-90,14,-37.5],[-76,9,-37.5],[-60,4.1,-37.5],[-45,.15,-37.5]].map(p=>new THREE.Vector3(...p)),false,'centripetal');flightRoute.arcLengthDivisions=1800;flightRoute.updateArcLengths();
function sampleFlightPoint(q){const p=flightRoute.getPointAt(THREE.MathUtils.clamp(q,0,1));p.x=THREE.MathUtils.clamp(p.x,-91,151);p.z=THREE.MathUtils.clamp(p.z,-51,102.4);if(p.y>21.5)p.y=21.5+.8*(1-Math.exp(-(p.y-21.5)/.8));const lift=THREE.MathUtils.smoothstep(q,0,.06)*THREE.MathUtils.smoothstep(1-q,0,.06);p.y=.15+Math.max(0,p.y-.15)*lift;return p;}
const takeoffJoinSpeed=sampleFlightPoint(.0001).distanceTo(sampleFlightPoint(0))/.0001*.6/56,landingJoinSpeed=sampleFlightPoint(1).distanceTo(sampleFlightPoint(.9999))/.0001*.6/56;
const airportService={clock:0,cycle:128,phase:'parked',completedLoops:0,planes:[]};
function updateAircraftLandingGear(plane,phase,height,time,dt){const gear=plane.getObjectByName('aircraft-landing-gear'),target=phase==='city flight'?(time<68?1-THREE.MathUtils.smoothstep(height,.8,3.5):1-THREE.MathUtils.smoothstep(height,3,8)):1;let extension=gear.userData.extension??target;extension=THREE.MathUtils.damp(extension,target,3.2,Math.max(0,dt));if(extension<.001)extension=0;if(extension>.999)extension=1;gear.userData.extension=extension;gear.userData.target=target;gear.position.y=(1-extension)*.68;for(const child of gear.children){child.userData.gearRestZ??=child.position.z;child.position.z=child.userData.gearRestZ*(.5+.5*extension);}gear.visible=extension>.005;}
function updateAirport(dt){airportService.clock+=Math.max(0,dt);updateAirportRoadTraffic(airportService.clock);airportService.completedLoops=Math.floor(airportService.clock/airportService.cycle);airportService.planes=[];for(let index=0;index<2;index++){const plane=airportPlanes[index],t=(airportService.clock+index*64)%128;let p,heading,pitch=0,bank=0,phase,taxiProgress=0;function along(curve,u,airborne=false){const q=THREE.MathUtils.clamp(u,0,1);let v;if(airborne){p=sampleFlightPoint(q);v=sampleFlightPoint(Math.min(1,q+.001)).sub(sampleFlightPoint(Math.max(0,q-.001))).normalize();}else{p=curve.getPointAt(q);v=curve.getTangentAt(q).normalize();}heading=Math.atan2(-v.z,v.x);if(airborne){pitch=THREE.MathUtils.clamp(Math.atan2(v.y,Math.hypot(v.x,v.z)),-Math.PI/9,Math.PI/9);const next=sampleFlightPoint(Math.min(1,q+.006)).sub(p).normalize(),turn=Math.atan2(v.x*next.z-v.z*next.x,v.x*next.x+v.z*next.z);bank=THREE.MathUtils.clamp(turn*1.6,-.045,.045);}}
if(t<22){phase='parked';p=new THREE.Vector3(25.25,.15,-48);heading=Math.PI;}else if(t<32){phase='taxi out';along(airportTaxiOut,THREE.MathUtils.smoothstep(t,22,32));}else if(t<40){phase='takeoff';const u=(t-32)/8;p=new THREE.Vector3(15-33*((3-takeoffJoinSpeed*8/33)*u*u+(takeoffJoinSpeed*8/33-2)*u*u*u),.15,airportRunway.takeoffZ);heading=Math.PI;}else if(t<96){phase='city flight';const u=(t-40)/56;along(flightRoute,.6*u+1.2*u*u-.8*u*u*u,true);}else if(t<104){phase='landing';const u=(t-96)/8;p=new THREE.Vector3(-45+30*((-2*u*u*u+3*u*u)+(landingJoinSpeed*8/30)*(u*u*u-2*u*u+u)+(2*8/30)*(u*u*u-u*u)),.15,airportRunway.landingZ);heading=0;}else{phase='taxi in';const u=(t-104)/24;taxiProgress=(-2*u*u*u+3*u*u)+(2*24/airportTaxiIn.getLength())*(u*u*u-2*u*u+u);along(airportTaxiIn,taxiProgress);}
p.z+=airport.position.z;plane.position.copy(p);const pose=plane.userData.pose??{yaw:heading,pitch,bank};pose.yaw+=Math.atan2(Math.sin(heading-pose.yaw),Math.cos(heading-pose.yaw))*(1-Math.exp(-2.5*Math.max(0,dt)));pose.pitch=THREE.MathUtils.damp(pose.pitch,pitch,1.8,Math.max(0,dt));pose.bank=THREE.MathUtils.damp(pose.bank,bank,1.5,Math.max(0,dt));plane.userData.pose=pose;plane.rotation.set(0,pose.yaw,0);plane.rotateZ(pose.pitch);plane.rotateX(pose.bank);updateAircraftLandingGear(plane,phase,p.y,t,dt);plane.userData.flightPhase=phase;airportService.planes.push({phase,time:t,taxiProgress,runway:phase==='takeoff'?'takeoff':phase==='landing'?'landing':null});if(index===0)airportService.phase=phase;}updateBoardingBridge(dt);}
updateAirport(0);
const aircraftDoorLightMaterial=aircraftDoor.material[2];
// A cool studio environment gives the glass, lacquer and pipework broad reflections.
function makeGlacierStudio() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [offset, color] of [[0,'#5876b5'], [.35,'#d7edff'], [.51,'#839fda'], [.59,'#284b98'], [1,'#bdd9fe']]) {
    gradient.addColorStop(offset, color);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(38, 35, 112, 31);
  ctx.fillRect(335, 56, 12, 88);
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const nightPanels=[solarGlass,...['#6f9fb8','#517f97','#88c5db','#8bb8cb','#9acbdc','#88bed2','#76afc7'].map(material)];
for(const panel of nightPanels)panel.emissive.set('#79d6ff');
const automotivePaints=new Set(),paintReflectivity=1.38;
const dayNightState={daylight:1,night:0},nightSky=new THREE.Color('#18243a'),daySky=new THREE.Color('#e5e7fa');let lastDayNightUpdate=-Infinity,lightingOverride='day',lightingBlend=null,sceneView='day',sceneViewSwitching=false,sceneSketchMix=0;
function updateDayNight(date=new Date()){const minutes=date.getHours()*60+date.getMinutes()+date.getSeconds()/60,daylight=lightingBlend??(lightingOverride===null?Math.min(THREE.MathUtils.smoothstep(minutes,330,420),1-THREE.MathUtils.smoothstep(minutes,1020,1110)):lightingOverride==='day'?1:0),night=1-daylight;dayNightState.daylight=daylight;dayNightState.night=night;pinkNight.value=night*(1-sceneSketchMix);beachSunlight.value=daylight*(1-sceneSketchMix);tintedDeck.emissiveIntensity=.095+.43*night;document.body?.style?.setProperty('--glass-night',String(night));scene.environmentIntensity=.12+.2*daylight;scene.background.copy(nightSky).lerp(daySky,daylight);scene.background.lerp(new THREE.Color('#f5f5f5'),sceneSketchMix);skyLight.groundColor.set('#8781a7');skyLight.intensity=.38+1.22*daylight;sun.intensity=THREE.MathUtils.lerp(.08+2.25*daylight,.7,sceneSketchMix);renderer.toneMappingExposure=1.05+.2*daylight;streetLampMaterial.emissiveIntensity=.05+3*night;
streetLED.emissiveIntensity=.015+2.5*night;
// The reflector environment has its own illumination, independent of the city's sky.
const chromeLight=.24+.76*daylight;
for(const paint of automotivePaints)paint.envMapIntensity=paintReflectivity*chromeLight;
fanGlitter.value=chromeLight*(1-sceneSketchMix);
// Keep the broad cabinet panels primarily brushed, especially after dark.
cabinetGlitter.value=fanGlitter.value*(.105+.105*daylight);
cabinetShell.envMapIntensity=cabinetPanel.envMapIntensity=lampChrome.envMapIntensity=fanChrome.envMapIntensity=1.18*chromeLight;
streetHeadMetal.envMapIntensity=1.16*chromeLight;
lampFittings.envMapIntensity=1.07*chromeLight;
stationOpaqueGlass.emissiveIntensity=1.8*night;airfieldGlow.emissiveIntensity=.3+2*night;clockDialMaterial.emissiveIntensity=0;clockTickMaterial.emissiveIntensity=0;for(const material of Object.values(clockHandMaterials))material.emissiveIntensity=0;platformAccentMaterial.emissiveIntensity=.06+1.1*night;shipWindowMaterial.emissiveIntensity=1.2*night;for(const material of[aircraftWindows,vehicleWindows,steelVehicleWindowMaterial,marineCabWindowMaterial])material.emissiveIntensity=.02+2.2*night;aircraftDoorLightMaterial.emissive.set('#ffe3a6');aircraftDoorLightMaterial.emissiveIntensity=1.35*night;floodLampMaterial.emissiveIntensity=.04+1.1*night;
const lampLevel=night*(1-sceneSketchMix);
stationPathLED.emissiveIntensity=1.82*lampLevel;
skirtGlow.emissiveIntensity=.86*lampLevel;
escalatorMaterial.emissiveIntensity=.15*lampLevel;
escalatorGlassMaterial.emissiveIntensity=.075+.24*lampLevel;
roofSkin.emissiveIntensity=1.06*lampLevel;
trainMaterials.get(fanSatin.uuid).emissiveIntensity=.055+.12*lampLevel;
trainMaterials.get(railCap.uuid).emissiveIntensity=.035+.16*lampLevel;
windGlow.visible=lampLevel>.001;windGlow.opacity=lampLevel*.54;
dockLens.emissiveIntensity=lampLevel*3.2;
dockHalo.opacity=lampLevel*.9;dockHaze.uniforms.power.value=lampLevel;
for(const o of dockOptics)o.visible=lampLevel>.01;
lightPoolMaterial.opacity=streetRays.material.uniforms.strength.value=lampLevel;
lightPools.visible=streetRays.visible=lampLevel>.01;
for(const light of factoryFloodlights)light.intensity=220*(light.userData.intensityScale??1)*night;busGlazing.emissiveIntensity=.98*night;tankerLamp.emissiveIntensity=.94*night;trainMaterials.get(tankerLamp.uuid).emissiveIntensity=.94*night;for(const material of engineCabMaterials)material.emissiveIntensity=.035+1.15*night;for(const finish of reflectiveWallMaterials)finish.envMapIntensity=.08+(finish.userData.factoryReflection?.42:.24)*daylight;glass.emissive.set('#72d9ff');glass.emissiveIntensity=.85*night;cyan.emissiveIntensity=.4+1.55*night;
for(const panel of nightPanels)panel.emissiveIntensity=(panel===solarGlass?.045:1.05)*night;document.body?.classList.toggle('night-mode',night>.5);if(globalThis.atlas?.setView)updateSceneViewButton();}
function toggleDayNight(){lightingOverride=dayNightState.night>=.5?'day':'night';updateDayNight();}
// Reference-inspired low-poly vehicles; preserve the established wheel contacts and traffic envelopes.
const vehicleWindows=new THREE.MeshStandardMaterial({toneMapped:false,color:'#243746',roughness:.32,metalness:.12,emissive:'#ffe3a6',emissiveIntensity:.02});
const vehicleTyres=new THREE.MeshStandardMaterial({color:'#25313b',roughness:.95});
const vehicleHubs=new THREE.MeshStandardMaterial({color:'#b7c8d4',roughness:.4,metalness:.45});
const vehicleRoundedGeometry=new Map();
function vehicleBlock(w,h,d,color,x,y,z,parent,r=.035){const key=[w,h,d,r].join(':');if(!vehicleRoundedGeometry.has(key)){const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(w-2*r,0);shape.lineTo(w-2*r,h-2*r);shape.lineTo(0,h-2*r);shape.closePath();const geometry=new THREE.ExtrudeGeometry(shape,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2,steps:1});geometry.translate(-w/2+r,-h/2+r,-d/2+r);vehicleRoundedGeometry.set(key,geometry);}return part(vehicleRoundedGeometry.get(key),color,x,y,z,parent);}
function referenceCar(group,index,zForward=false,paint=null){group.clear();const model=new THREE.Group();model.scale.set(.92,1,.9);if(zForward)model.rotation.y=-Math.PI/2;group.add(model);
const styles=['short pickup','police SUV','taxi','compact','striped hatch','long pickup','sedan'];
const style=styles[index%styles.length],color=paint??['#45cdaa','#304c60','#f0bd51','#75c7ae','#65bce5','#527fa3','#49aa93'][index%styles.length];
const pickup=style.endsWith('pickup'),van=style==='police SUV',sedan=style==='sedan',top=style==='compact'?1.19:van?1.08:.98;
vehicleBlock(1.6,.37,.77,color,0,.415,0,model).userData.carPaint=true;vehicleBlock(1.49,.075,.74,'#344650',0,.24,0,model,.02);
// A sloped glass cabin, coloured roof, and body pillars define the silhouette.
const rear=pickup?(style==='long pickup'?-.04:-.19):van?-.70:sedan?-.48:-.59;
const roofRear=rear+(pickup||van?.04:.13),roofFront=van||pickup?.36:.19;
const profile=new THREE.Shape();profile.moveTo(rear,.59);profile.lineTo(.48,.59);profile.lineTo(roofFront,top-.055);profile.lineTo(roofRear,top-.055);profile.closePath();const cabinGeometry=new THREE.ExtrudeGeometry(profile,{depth:.63,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1,steps:1});cabinGeometry.translate(0,0,-.315);part(cabinGeometry,vehicleWindows,0,0,0,model);
vehicleBlock(roofFront-roofRear+.04,.065,.68,van?'#eff8fa':color,(roofRear+roofFront)/2,top-.025,0,model,.02).userData.carPaint=true;
if(pickup){
  box(rear+.73,.018,.62,'#36555c',(rear-.77)/2,.609,0,model);
  for(const side of[-1,1])box(rear+.79,.17,.05,color,(rear-.79)/2,.675,side*.35,model);
  for(const x of[-.766,rear])box(.05,.17,.73,color,x,.675,0,model);
}
if(van)for(const side of[-1,1]){
  box(.68,.23,.016,'#edf6f8',.04,.465,side*.389,model);
  box(.13,.08,.23,side<0?'#5bbad9':'#eea34e',-.08,top+.05,side*.12,model);
}
if(style==='taxi')vehicleBlock(.24,.12,.27,'#ffe59c',-.04,top+.065,0,model,.015);
if(style==='striped hatch')for(const z of[-.075,.075]){
  box(roofFront-roofRear,.008,.065,'#f2fbfa',(roofFront+roofRear)/2,top+.01,z,model);
  box(.24,.008,.065,'#f2fbfa',.64,.605,z,model);
}
group.name=style;
for(const side of[-1,1]){box(.046,top-.61,.025,color,-.12,(top+.59)/2,side*.333,model);box(.78,.035,.027,color,-.1,.605,side*.338,model);box(.13,.022,.022,'#d7e5ec',-.27,.56,side*.392,model);box(.035,.035,.025,'#d0dde4',.29,.66,side*.414,model);}
for(const dx of[-.5,.5])for(const dz of[-.39,.39]){const wheel=cyl(.19,.1,vehicleTyres,dx,.25,dz,model);wheel.rotation.x=Math.PI/2;const hub=cyl(.108,.105,vehicleHubs,dx,.25,dz,model);hub.rotation.x=Math.PI/2;}
vehicleBlock(.035,.075,.4,'#263c48',.804,.39,0,model,.018);for(const side of[-1,1]){vehicleBlock(.035,.105,.14,'#fff1be',.803,.47,side*.245,model,.012);vehicleBlock(.035,.09,.15,'#d96e6b',-.803,.47,side*.245,model,.012);}box(.02,.065,.2,'#e6eef1',.82,.32,0,model);box(.02,.06,.2,'#e6eef1',-.82,.32,0,model);group.userData.referenceVehicleStyle=style;
 const painted=new Set([material(color),material('#edf6f8'),material('#f2fbfa')]);
 model.traverse(o=>{if(o.isMesh&&painted.has(o.material))o.userData.carPaint=true;});
}
cars.forEach((c,i)=>referenceCar(c.group,i));parkedFuelCars.forEach((g,i)=>referenceCar(g,i+5,true));harbourVehicles.filter(v=>!v.truck).forEach((v,i)=>referenceCar(v.group,i+5));
// A short, cab-over delivery truck for the outer lane. Match the car tyre contact height.
function campusTruck(group,paint){
 group.name='Campus delivery truck';
 group.userData.referenceVehicleStyle='delivery truck';
 const base='#34465a',panel='#edf5ff';
 const block=(w,h,d,c,x,y,z,r=.016)=>{
  const part=vehicleBlock(w,h,d,c,x,y,z,group,r);
  if(c===paint||c===panel)part.userData.carPaint=true;
  return part;
 };
 block(1.71,.125,.59,base,0,.295,0);
 block(1.08,.11,.585,base,-.345,.399,0);
 block(.095,.105,.735,base,-.812,.402,0);
 block(1.06,.77,.744,paint,-.345,.828,0,.034);
 block(1.075,.058,.757,panel,-.345,1.221,0,.017);
 block(.599,.339,.728,paint,.525,.533,0,.035);
 block(.535,.322,.684,vehicleWindows,.499,.839,0,.045);
 block(.602,.081,.743,paint,.50,1.018,0,.028);
 block(.071,.10,.731,vehicleHubs,.84,.358,0);
 block(.026,.118,.36,base,.825,.535,0,.008);
 block(.027,.613,.622,panel,-.879,.825,0,.009);
 box(.012,.575,.014,base,-.897,.825,0,group);
 for(const s of [-1,1]){
  block(.052,.365,.044,paint,.266,.828,s*.337);
  block(.036,.337,.040,paint,.709,.83,s*.328);
  block(.941,.052,.014,panel,-.345,.718,s*.373,.005);
  block(.078,.024,.022,vehicleHubs,.361,.652,s*.367,.007);
  block(.034,.093,.12,'#fff2c6',.822,.529,s*.263,.01);
  block(.027,.069,.112,'#ff718a',-.867,.405,s*.285,.01);
  for(const x of [-.589,.535]){
   cyl(.202,.088,vehicleTyres,x,.262,s*.347,group).rotation.x=Math.PI/2;
   cyl(.115,.096,vehicleHubs,x,.262,s*.347,group).rotation.x=Math.PI/2;
  }
 }
}
// Each driver plans one junction at a time, from the midpoint of the
// incoming street to the midpoint of the outgoing one. Keep right on both.
const officeCars=new THREE.Group();officeCars.name='Office campus traffic';scene.add(officeCars);
const officeFleet=[];
const officeJunctions=officeZs.flatMap(z=>officeXs.map(x=>({x,z,queue:[]})));
const officePerimeter=[0,3,6,7,8,5,2,1];
const officeLane=officeHalf/2,officeBend=1.32;
function officeLeg(v,from,via,to){
 const a=officeJunctions[from],b=officeJunctions[via],c=officeJunctions[to];
 const dx=Math.sign(b.x-a.x),dz=Math.sign(b.z-a.z),ox=Math.sign(c.x-b.x),oz=Math.sign(c.z-b.z);
 const turn=dx*oz-dz*ox;
 // Concentric turns keep opposing traffic in separate lanes.
 const radius=turn?officeBend-turn*officeLane:0;
 const entry=Math.hypot(b.x-a.x,b.z-a.z)/2,exit=Math.hypot(c.x-b.x,c.z-b.z)/2;
 const start=entry-officeBend,end=start+radius*Math.PI/2;
 const length=turn?end+exit-officeBend:entry+exit;
 Object.assign(v,{from,via,to,dx,dz,ox,oz,radius,start,end,entry,exit,length,
   cruise:v.baseSpeed*(.81+Math.random()*.38),corner:.72+Math.random()*.26});
}
function nextOfficeTurn(v){
 const {via,to}=v;
 if(v.truck)return officePerimeter[(officePerimeter.indexOf(to)+1)%officePerimeter.length];
 // Prefer quieter streets. Drivers can cross the centre or circle another
 // block, but never reverse in a lane or make a U-turn at a junction.
 const choices=officeJunctions.map((_,i)=>i).filter(i=>i!==via&&
   Math.abs(i%3-to%3)+Math.abs(Math.floor(i/3)-Math.floor(to/3))===1);
 const weights=choices.map(i=>{
   const busy=officeFleet.some(o=>o!==v&&((o.from===to&&o.via===i)||(o.via===to&&o.to===i)));
   return (busy ? .12 : 1)*(i-to===to-via?1.35:1);
 });
 let pick=Math.random()*weights.reduce((a,b)=>a+b,0);
 return choices.find((_,i)=>(pick-=weights[i])<=0)??choices[0];
}
function officeCar(index,paint,speed,from,via,to,phase,truck=false){
 const car=new THREE.Group();
 if(truck)campusTruck(car,paint);else referenceCar(car,index,false,paint);
 car.userData.campusPaint=paint;car.scale.setScalar(.86);officeCars.add(car);
 const v={car,truck,baseSpeed:speed,speed};
 officeLeg(v,from,via,to);
 v.travel=phase*v.length;
 officeFleet.push(v);
}
officeCar(2,'#ffd95a',1.48,3,0,1,.32);
officeCar(3,'#ff718a',1.2,2,5,4,.13);
officeCar(4,'#6557f5',1.62,5,4,7,.68);
officeCar(6,'#f7fbff',1.34,4,3,6,.45);
officeCar(0,'#119c99',1.25,6,7,8,.64,true);
function updateOfficeTraffic(dt){
 for(const v of officeFleet){
   const junction=officeJunctions[v.via],ahead=v.entry-v.travel;
   let gap=Infinity,target=v.cruise;
   // Reserve the intersection, yielding before the cross street. Keep a
   // following gap even when the leader has just crossed a segment midpoint.
   if(ahead<3.35&&v.length-v.travel>v.exit-2.25){
     if(!junction.queue.includes(v))junction.queue.push(v);
     if(junction.queue[0]!==v)gap=ahead-2.28;
   }
   for(const o of officeFleet){
     if(o===v)continue;
     if(o.from===v.from&&o.via===v.via&&o.travel>v.travel)gap=Math.min(gap,o.travel-v.travel-2.34);
     if(o.from===v.via&&o.via===v.to)gap=Math.min(gap,v.length-v.travel+o.travel-2.34);
   }
   if(v.radius){
     const bend=Math.max(0,v.start-v.travel,v.travel-v.end);
     target=THREE.MathUtils.lerp(v.corner,v.cruise,THREE.MathUtils.smoothstep(bend,0,1.55));
   }
   const limit=Math.max(0,gap);
   target=Math.min(target,Math.sqrt(2.4*limit));
   v.speed=THREE.MathUtils.damp(v.speed,target,target<v.speed?5:2.1,dt);
   v.travel+=Math.min(limit,v.speed*dt);
   if(junction.queue[0]===v&&v.length-v.travel<=v.exit-2.25)junction.queue.shift();
   if(v.travel>=v.length){
     v.travel-=v.length;
     officeLeg(v,v.via,v.to,nextOfficeTurn(v));
   }
   const {dx,dz,ox,oz,travel,start,end,radius}=v,b=officeJunctions[v.via];
   let hx=dx,hz=dz,x=b.x-dz*officeLane,z=b.z+dx*officeLane;
   if(!radius||travel<=start){
     x+=(travel-v.entry)*dx;z+=(travel-v.entry)*dz;
   }else{
     const angle=(Math.min(travel,end)-start)/radius,s=Math.sin(angle),c=Math.cos(angle);
     const forward=s*radius-officeBend,across=(1-c)*radius+Math.max(0,travel-end);
     x+=dx*forward+ox*across;z+=dz*forward+oz*across;
     hx=dx*c+ox*s;hz=dz*c+oz*s;
   }
   v.car.position.set(x,-.03-.06*v.car.scale.y,z);
   v.car.rotation.y=Math.atan2(-hz,hx);
 }
}
updateOfficeTraffic(0);
// Rear staff parking uses the office paving and the same vehicles as the city.
{
 const spacing=1.48,slots=4;
 const bayZ=-5.54,padDepth=3.32,surface=.062;
 pavedBox(7.08,.16,padDepth,'#dceaf0',0,surface-.08,-3.125-padDepth/2,energyOffice);
 for(let i=0;i<=slots;i++){
  box(.042,.012,2.22,drivePaint,(i-2)*spacing,surface+.006,bayZ+.35,energyOffice);
 }
 for(const [i,style] of [5,3,null,4].entries()){
  const x=(i-1.5)*spacing;
  box(.85,.092,.13,'#849bad',x,surface+.046,bayZ-.54,energyOffice);
  if(style===null)continue;
  const g=new THREE.Group();
  referenceCar(g,style,true);
  g.name='Operations parking · '+g.userData.referenceVehicleStyle;
  g.position.set(x,surface-.06,bayZ+.31);
  if(i===1)g.rotation.y=Math.PI;
  energyOffice.add(g);
 }
}
// The northern cars follow the airport connector, mountain pass and existing middle avenue in one continuous circuit.
const northLanePoints=[];for(let i=0;i<=295;i++){const p=airportRoadRoute.getPointAt(i/300),v=airportRoadRoute.getTangentAt(i/300),side=new THREE.Vector3(-v.z,0,v.x).normalize();northLanePoints.push(p.clone().addScaledVector(side,.75));}
let passJoin=0,passJoinDistance=Infinity;for(let i=0;i<=1000;i++){const p=westernPassRoute.getPointAt(i/1000),d=Math.hypot(p.x+92.5,p.z-28);if(d<passJoinDistance){passJoinDistance=d;passJoin=i/1000;}}
const branchStart=northLanePoints.at(-1),departureT=passJoin+(1-passJoin)*4/120;
const passDirection=westernPassRoute.getTangentAt(departureT),arrivalDirection=airportRoadRoute.getTangentAt(295/300);
const branchEnd=westernPassRoute.getPointAt(departureT).addScaledVector(new THREE.Vector3(-passDirection.z,0,passDirection.x).normalize(),-.75);
branchEnd.y=westernPassSurface(branchEnd);
const junctionTurn=new THREE.CubicBezierCurve3(branchStart,branchStart.clone().addScaledVector(arrivalDirection,3.1),branchEnd.clone().addScaledVector(passDirection,-2.8),branchEnd);
northLanePoints.push(...junctionTurn.getPoints(14).slice(1));
for(let i=5;i<=120;i++){const t=passJoin+(1-passJoin)*i/120,p=westernPassRoute.getPointAt(t),v=westernPassRoute.getTangentAt(t),side=new THREE.Vector3(-v.z,0,v.x).normalize();p.addScaledVector(side,-.75);p.y=westernPassSurface(p);northLanePoints.push(p);}
for(let x=-52;x<=56;x+=2)northLanePoints.push(new THREE.Vector3(x,roadSurfaceHeight(x),2.1+roadShift(x)));
for(const [x,z]of[[58,2.1],[60.1,1.8],[61.5,.6],[61.8,-1],[61.8,-8],[61.8,-18],[61.8,-26.5],[61.5,-28.6],[60,-30.2]])northLanePoints.push(new THREE.Vector3(x,-.03,z));
const northTrafficRoute=new THREE.CatmullRomCurve3(northLanePoints,true,'centripetal');northTrafficRoute.arcLengthDivisions=3000;northTrafficRoute.updateArcLengths();
// Two lanes on the previously empty west coast and bridge. Offset along the
// bend normal and round both ends inside the asphalt, before the next merge.
function coastCircuit(){
 const lane=.78,points=[],end=5.1;
 const passLength=westernPassRoute.getLength(),beforeFork=passJoin*passLength-4;
 const stations=[];
 for(let x=end;x>-42;x-=.55)stations.push({x,z:47.5,nx:0,nz:1});
 for(let i=0;i<=150;i++){
  const u=i*beforeFork/(150*passLength),p=westernPassRoute.getPointAt(u),v=westernPassRoute.getTangentAt(u);
  stations.push({x:p.x,z:p.z,nx:v.z,nz:-v.x});
 }
 function point(x,z){points.push(new THREE.Vector3(x,southBridgeSurface(x),z));}
 function roundEnd(p,sign){
  for(let i=1;i<16;i++){
   const a=i*Math.PI/16,c=Math.cos(a)*lane*sign,s=Math.sin(a)*lane*sign;
   point(p.x+p.nx*c-p.nz*s,p.z+p.nz*c+p.nx*s);
  }
 }
 for(const p of stations)point(p.x+p.nx*lane,p.z+p.nz*lane);
 roundEnd(stations.at(-1),1);
 for(const p of stations.slice().reverse())point(p.x-p.nx*lane,p.z-p.nz*lane);
 roundEnd(stations[0],-1);
 const loop=new THREE.CatmullRomCurve3(points,true,'centripetal');
 loop.arcLengthDivisions=2000;loop.updateArcLengths();return loop;
}
const westCoastRoute=coastCircuit();
function scenicCar(route,fraction,index,speed,paint){
 const group=new THREE.Group();referenceCar(group,index,false,paint);scene.add(group);
 northRoadVehicles.push({group,route,distance:fraction*route.getLength(),baseSpeed:speed,motionSpeed:speed,completedLaps:0});
}
for(const [i,model] of [0,1,2,6].entries())scenicCar(northTrafficRoute,.025+i/4,model,1.41,i===3?'#ff8298':null);
for(const [i,model] of [3,5,6].entries())scenicCar(westCoastRoute,.094+i/3,model,1.37,['#ff8298','#5872ad','#4ccfb7'][i]);
// Stagger both directions on the through roads without adding to the forecourt queue.
const extraCommuter=new THREE.Group();
referenceCar(extraCommuter,4,false,'#9179e9');scene.add(extraCommuter);
cars.push({group:extraCommuter,route:cars[2].route,direction:-1,speed:1.32,baseSpeed:1.32});
for(const [i,c] of cars.entries()){
 c.distance=c.route.getLength()*[.064,.564,.165,.075,.575,.665][i];
 c.speed=c.baseSpeed=[1.37,1.37,1.32,1.31,1.31,1.32][i];
 c.group.userData.steeringReady=false;
}
function updateNorthernTraffic(dt){updateOfficeTraffic(dt);trafficSnapshot=null;for(const vehicle of northRoadVehicles){const length=vehicle.route.getLength();let step=safeRoadStep(vehicle,cruisingSpeed(vehicle,northRoadVehicles)*dt);vehicle.motionSpeed=THREE.MathUtils.damp(vehicle.motionSpeed,dt>0?step/dt:vehicle.baseSpeed,3,dt);step=Math.min(step,vehicle.motionSpeed*dt);vehicle.distance+=step;if(vehicle.distance>=length){vehicle.distance%=length;vehicle.completedLaps++;}const p=vehicle.route.getPointAt(vehicle.distance/length),v=drivingDirection(vehicle.route,vehicle.distance,1);vehicle.group.position.set(p.x,0,p.z);smoothVehicleYaw(vehicle.group,Math.atan2(-v.z,v.x),dt);const pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));vehicle.group.rotation.z=THREE.MathUtils.damp(vehicle.group.rotation.z,pitch,8,dt);let y=-Infinity;for(const point of carWheelContacts){wheelContact.set(...point).applyEuler(vehicle.group.rotation);y=Math.max(y,p.y+v.y/Math.max(.001,Math.hypot(v.x,v.z))*(wheelContact.x*v.x+wheelContact.z*v.z)/Math.max(.001,Math.hypot(v.x,v.z))-wheelContact.y);}vehicle.group.position.y=y;}}
updateNorthernTraffic(0);
const referenceTankers=[...hydrogenTrucks,fuellingTruck,...harbourVehicles.filter(v=>v.truck).map(v=>v.group),...harbourParkedTrucks];
for(const truck of[...harbourVehicles.map(v=>v.group),...harbourParkedTrucks])truck.traverse(mesh=>{if(mesh.isMesh&&mesh.material===glass)mesh.material=vehicleWindows;});
referenceTankers.forEach((truck,i)=>{truck.scale.x*=.9;truck.userData.laneFitted=true;truck.traverse(mesh=>{if(mesh.isMesh&&mesh.material===glass)mesh.material=vehicleWindows;});const front=hydrogenTrucks.includes(truck)?2.35:2.1,cabZ=hydrogenTrucks.includes(truck)?1.72:1.5;for(const side of[-1,1]){vehicleBlock(.032,.76,.87,'#536f80',side*.754,1.08,cabZ,truck,.012);vehicleBlock(.032,.72,.83,'#b7d4dd',side*.77,1.08,cabZ,truck,.012).userData.carPaint=true;box(.025,.04,.16,'#314958',side*.799,1.04,cabZ-.23,truck);vehicleBlock(.025,.36,.63,vehicleWindows,side*.796,1.31,cabZ,truck,.008);box(.025,.035,.19,'#859eac',side*.75,1.04,cabZ-.15,truck);vehicleBlock(.025,.13,.17,'#ecf4f7',side*.79,1.18,cabZ+.41,truck,.012).userData.carPaint=true;}vehicleBlock(1.38,.13,.08,'#3c5360',0,.66,front+.015,truck,.02);box(.56,.15,.027,'#344b58',0,.89,front+.025,truck);for(const side of[-1,1])box(.22,.12,.03,'#fff0be',side*.48,.9,front+.03,truck);truck.userData.referenceVehicleStyle='hydrogen tanker';});
// Large opaque architectural surfaces carry district colors; glazing, moving
// parts, signage and the original landmark geometry keep their own materials.
const districtPaint={
  hydro:'#43ac99', solar:'#c8ac53', wind:'#66b99f', hydrogen:'#51bcaa',
  power:'#d9a74b', steel:'#cc7d90', warehouse:'#9b89dd', welding:'#e38b87',
  capture:'#6cb5a1', harbour:'#9988dd', rail:'#a798e4', refuel:'#70baac'
};
for(const [name,color] of Object.entries(districtPaint)){
  const painted=new THREE.MeshStandardMaterial({color,roughness:.46,metalness:.09});
  groups[name].traverse(mesh=>{
    if(mesh.material===architecturalWhite||mesh.geometry?.type!=='BoxGeometry'||mesh.material.transparent||!mesh.material.color)return;
    const {width,height,depth}=mesh.geometry.parameters;
    const tint=mesh.material.color;
    if(width<4||depth<3||height<.14||Math.min(tint.r,tint.g,tint.b)<.52)return;
    mesh.material=painted;
  });
}
const reflectiveWallMaterials=[];function applySoftWallReflections(){const finishes=new Map();scene.traverse(mesh=>{if(!mesh.isMesh||mesh.material===fanSteel||mesh.material===fanChrome||mesh.material===cabinetShell||mesh.material===cabinetPanel||mesh.material===gridSteel.housing)return;for(let p=mesh;p;p=p.parent)if(p.userData.industrialDeliveryTruck)return;let factoryFinish=false;for(let p=mesh.parent;p;p=p.parent)if(p===steel||p===warehouse||p===welding){factoryFinish=true;break;}const roof=factoryFinish&&mesh.userData.factoryRoof;if((!roof&&(mesh.geometry.type!=='BoxGeometry'||mesh.geometry.parameters.height<.65))||mesh.material.transparent||!mesh.material.color)return;const color=mesh.material.color;if(color.r<.62||color.g<.68||color.b<.7)return;const original=mesh.material,finishKey=original.uuid+(factoryFinish?':factory':':standard');if(!finishes.has(finishKey)){const finish=new THREE.MeshPhysicalMaterial({color:original.color.clone(),roughness:factoryFinish?.52:.44,metalness:factoryFinish?.12:.035,clearcoat:factoryFinish?.22:.16,clearcoatRoughness:.55,envMapIntensity:factoryFinish?.5:.32});finish.userData.factoryReflection=factoryFinish;finish.clippingPlanes=original.clippingPlanes;finish.clipIntersection=original.clipIntersection;finish.clipShadows=original.clipShadows;finish.side=original.side;finishes.set(finishKey,finish);reflectiveWallMaterials.push(finish);}mesh.material=finishes.get(finishKey);});if(!renderer.isWebGLRenderer)return;const studio=new THREE.Scene();studio.background=new THREE.Color('#d9e8ee');function reflectionBox(w,h,d,color,x,y,z){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color}));mesh.position.set(x,y,z);studio.add(mesh);}reflectionBox(180,.4,180,'#b4c8d1',0,-8,0);reflectionBox(65,.3,65,'#f9feff',0,28,0);reflectionBox(5,20,35,'#eefaff',-22,9,3);reflectionBox(30,16,4,'#c1dde8',8,5,-24);for(let i=0;i<6;i++)reflectionBox(4+i%2,5+(i%3)*4,5,i%2?'#9cbfce':'#d0e4ed',-18+i*7,-3+(i%3)*2,18);const pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(studio,.08,.1,120);scene.environment=environment.texture;// Reflection cards give the vertical metal a broad highlight even under diffuse daylight.
studio.background.set('#667888');
reflectionBox(8,52,12,'#ffffff',26,6,14);
reflectionBox(5,42,16,'#485769',22,5,-8);
reflectionBox(10,48,5,'#edf5fb',-10,7,-21);
reflectionBox(7,46,6,'#516375',-12,6,14);
const storageEnvironment=pmrem.fromScene(studio,.035,.1,120);
crownSilver.envMap=storageEnvironment.texture;crownSilver.envMapIntensity=.82;crownSilver.needsUpdate=true;
steelTankLid.envMap=storageEnvironment.texture;steelTankLid.needsUpdate=true;storageSilver.envMap=storageEnvironment.texture;storageSilver.envMapIntensity=.94;storageSilver.needsUpdate=true;
// Keep the ammonia vessels satin at close range. Texture copies keep the
// surrounding factories and fan casings independent of this finer brush.
function fineBrush(source,centre,contrast){
 const pixels=source.image.data.slice();
 for(let i=0;i<pixels.length;i+=4){
  const v=Math.round(centre+(pixels[i]-centre)*contrast);
  pixels[i]=pixels[i+1]=pixels[i+2]=v;
 }
 const map=source.clone();
 map.source=new THREE.Source({data:pixels,width:source.image.width,height:source.image.height});
 map.repeat.multiplyScalar(1.65);
 map.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);map.needsUpdate=true;
 return map;
}
const fineSilver=fineBrush(finishMap,235,.58),fineSatin=fineBrush(brushedRoughness,183,.48);
for(const metal of [cabinetShell,cabinetPanel]){
 metal.map=fineSilver;metal.roughnessMap=fineSatin;metal.envMap=storageEnvironment.texture;
}
const harbourFinishes=new Map();
for(const source of [storageSilver,crownSilver,steelTankLid]){
 const satin=source.clone();satin.name='Ammonia satin '+(source===storageSilver?'shell':source===crownSilver?'dome':'end plate');
 satin.map=source===steelTankLid?fineBrush(lidGrain,242,.58):fineSilver;
 if(source.roughnessMap)satin.roughnessMap=fineSatin;
 satin.roughness+=.025;
 harbourFinishes.set(source,satin);
}
harbour.traverse(mesh=>{
 const finish=harbourFinishes.get(mesh.material);
 if(finish)mesh.material=finish;
});
for(const source of [railCap,fanSatin]){
 const finish=trainMaterials.get(source.uuid);finish.envMap=storageEnvironment.texture;finish.envMapIntensity=source===fanSatin?.48:.97;finish.needsUpdate=true;
}
const railFinish=trainMaterials.get(storageSilver.uuid);if(railFinish){railFinish.envMap=storageEnvironment.texture;railFinish.envMapIntensity=storageSilver.envMapIntensity;railFinish.needsUpdate=true;}
for(const finish of [...Object.values(gridSteel),ropeSteel,fanChrome,lampChrome,streetHeadMetal,lampFittings])finish.envMap=storageEnvironment.texture;
for(const finish of [coilSteel,fanSteel,solarGlass,solarAluminium,rotorAluminium,trainMaterials.get(handwheelMetal.uuid)])finish.envMap=environment.texture;scene.environmentIntensity=.32;for(const surface of [waterMaterial,seaMaterial,glass,cyan]){surface.envMap=environment.texture;surface.envMapIntensity=surface===waterMaterial||surface===seaMaterial?.88:.65;}for(const finish of reflectiveWallMaterials){finish.envMap=environment.texture;finish.needsUpdate=true;}pmrem.dispose();studio.traverse(mesh=>{if(mesh.isMesh){mesh.geometry.dispose();mesh.material.dispose();}});}applySoftWallReflections();
updateDayNight();
// Trim mountain-side planting against the actual road footprints and finish it with clear curb dividers.
scene.updateMatrixWorld(true);const mountainRoadObstacles=[];
function roadObstacle(route,width,height,shift=false){const points=[];for(let i=0;i<=500;i++){const p=route.getPointAt(i/500);if(shift)p.z+=roadShift(p.x);p.y=height(p);points.push(p);}const obstacle={points,width};mountainRoadObstacles.push(obstacle);return obstacle;}
roadObstacle(airportRoadRoute,1.75,()=>-.03);roadObstacle(westernPassRoute,1.75,westernPassSurface);
const mountainMiddleRoute=new THREE.CatmullRomCurve3(Array.from({length:70},(_,i)=>{const x=-54+i*4/69;return new THREE.Vector3(x,0,3+roadShift(x));}));roadObstacle(mountainMiddleRoute,1.75,p=>p.x>=-50?bridgeHeight(p.x)+.035:-.025);
function obstacleClearance(p,obstacle){let best=Infinity;const points=obstacle.points;for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],dx=b.x-a.x,dz=b.z-a.z,t=THREE.MathUtils.clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/Math.max(.000001,dx*dx+dz*dz),0,1),y=THREE.MathUtils.lerp(a.y,b.y,t);if(Math.abs(p.y-y)>.3)continue;best=Math.min(best,Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)-obstacle.width);}return best;}
function mountainRoadClearance(p){return Math.min(...mountainRoadObstacles.map(obstacle=>obstacleClearance(p,obstacle)));}
// The legacy verges are discarded below; do not clip geometry that will never be shown.
const grassRoadTrimStats={meshes:0,removedTriangles:0},trimmedGrassMeshes=[];
const mountainCurbs=new THREE.Group();mountainCurbs.name='Mountain road curb dividers';scene.add(mountainCurbs);
// Road and garden boundaries are built once by the joined-landscape pass below.

// Rebuild landscaping from the road network only; discard every legacy grass patch and tree.
for(const entry of treeModels)entry.group.removeFromParent();treeModels.length=0;treeIndex=0;
const oldGrass=[];scene.traverse(mesh=>{if(mesh.isMesh&&mesh.material?.color&&(['b4e884','a2cc79'].includes(mesh.material.color.getHexString())||(mesh.parent===scene&&mesh.material===materials.get('#85cd93')&&!coastalPlanting.includes(mesh))))oldGrass.push(mesh);});for(const mesh of oldGrass)mesh.removeFromParent();
const freshRoadsideLandscaping=new THREE.Group();freshRoadsideLandscaping.name='Fresh road verges and evenly spaced trees';scene.add(freshRoadsideLandscaping);const roadsideRoads=[],freshRoadsideMeshes=[],roadsideTreeCandidates=[];
function roadsideLine(points){const curve=new THREE.CurvePath();for(let i=1;i<points.length;i++)curve.add(new THREE.LineCurve3(new THREE.Vector3(...points[i-1]),new THREE.Vector3(...points[i])));curve.updateArcLengths();return curve;}
function roadsideRoad(name,route,halfWidth,height,gap=.2,allow=()=>true){const road={name,route,halfWidth,height,gap,allow,index:roadsideRoads.length,length:route.getLength()};roadsideRoads.push(road);return road;}
const mainRoad=roadsideLine(Array.from({length:130},(_,i)=>{const x=-54+i*115/129;return [x,0,3+roadShift(x)];}));
roadsideRoad('Central avenue',mainRoad,1.9,p=>roadSurfaceHeight(p.x),.15,p=>!(p.x>-50&&p.x<-20));
roadsideRoad('North south avenue',roadsideLine([[61,0,northDistrictEdge],[61,0,47.5]]),1.6,()=>-.03,avenueHalfWidth-1.6);
roadsideRoad('East avenue',roadsideLine([[104.5,0,northDistrictEdge],[104.5,0,47.5]]),1.7,()=>-.03,.5);
roadsideRoad('Coastal avenue',roadsideLine([[-42,0,47.5],[164,0,47.5]]),1.7,p=>southBridgeSurface(p.x),coastWalk,p=>!(p.x>-34&&p.x<-9));
roadsideRoad('Western mountain road',westernPassRoute,1.7,westernPassSurface,coastWalk);
roadsideRoad('Northwest airport road',airportRoadRoute,1.7,()=>-.03,.15);
const stationDropoffWorld=stationDropoff.clone();stationDropoffWorld.curves.forEach(c=>{c.v1.x+=rail.position.x;c.v2.x+=rail.position.x;});stationDropoffWorld.updateArcLengths();roadsideRoad('Station drop off',stationDropoffWorld,1.4,()=>.205,0);
const harbourWorldRoad=connectedPlantPath([[51.5,52],[51.5,72.8],[115.5,72.8],[115.5,47.5],[51.5,47.5]]);roadsideRoad('Ammonia service road',harbourWorldRoad,1.5,p=>harbourDrivingSurface(p),.1,p=>p.z>=52.8&&p.z<=69.5);
// Access drives cut breaks in the verges at their actual road openings.
const roadsideCutouts=[{x1:-7.15,x2:-5.55,z1:42.32,z2:45.85},{x1:8.59,x2:28.21,z1:5.04,z2:7.06},{x1:74.5,x2:87.6,z1:36.2,z2:38.65},{x1:79.65,x2:82.45,z1:38.65,z2:46},{x1:70.65,x2:73.45,z1:45.75,z2:46.42},{x1:90.15,x2:92.95,z1:45.75,z2:46.42},{x1:38.2,x2:41.8,z1:4.5,z2:9.5},{x1:16.48,x2:18.92,z1:4.5,z2:7.07},{x1:-34,x2:-9,z1:43,z2:52},{x1:37,x2:42,z1:-2.9,z2:1.15},{x1:-97.3,x2:56.98,z1:-57.6,z2:-33.3},{x1:56,x2:62,z1:-54,z2:-48},{x1:56,x2:62,z1:-40,z2:-34},{x1:62.5,x2:68.6,z1:-4.26,z2:-.74},{x1:92.8,x2:102.8,z1:-4.26,z2:-.74},{x1:62.5,x2:71.3,z1:stationSideEntranceZ-1.4,z2:stationSideEntranceZ+1.4},{x1:93.3,x2:103,z1:stationSideEntranceZ-1.4,z2:stationSideEntranceZ+1.4},...[...refuelGateCuts,captureGateCut].map(([x1,x2])=>({x1,x2,z1:42.8,z2:coastalNorthEdge})),{x1:55.8,x2:60,z1:36.2,z2:39.8},{x1:50,x2:53,z1:48,z2:54},{x1:114,x2:117,z1:48,z2:54}];for(const z of[-35,-5,25]){
 const half=z===25?3.2:3.4;
 roadsideCutouts.push({x1:105.9,x2:113,z1:z-half,z2:z+half});
}
const roadsideGrid=new Map(),gridSize=8;for(const road of roadsideRoads){road.points=[];const n=Math.ceil(road.length/.7);for(let i=0;i<=n;i++){const p=road.route.getPointAt(i/n);p.y=road.height(p);road.points.push(p);}for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],margin=road.halfWidth+3;for(let gx=Math.floor((Math.min(a.x,b.x)-margin)/gridSize);gx<=Math.floor((Math.max(a.x,b.x)+margin)/gridSize);gx++)for(let gz=Math.floor((Math.min(a.z,b.z)-margin)/gridSize);gz<=Math.floor((Math.max(a.z,b.z)+margin)/gridSize);gz++){const key=gx+':'+gz;if(!roadsideGrid.has(key))roadsideGrid.set(key,[]);roadsideGrid.get(key).push({a,b,road});}}}
const roadsideIgnore=new Set([shoreLife,officeCars,...cars.map(c=>c.group),...northRoadVehicles.map(v=>v.group),...hydrogenTrucks,...refuellingVisits.map(v=>v.car),...freightTrains,...harbourVehicles.map(v=>v.group),...harbourParkedTrucks,...airportPlanes,ammoniaShip,...harbourTugs.map(t=>t.group),...fishingBoats.map(t=>t.group),...factorySmoke.map(t=>t.puff),...rotors,...captureFans]);scene.updateMatrixWorld(true);const roadsideObstacles=[];
scene.traverse(mesh=>{if(!mesh.isMesh||mesh.material?.transparent||(!['BoxGeometry','CylinderGeometry','ConeGeometry','ExtrudeGeometry'].includes(mesh.geometry.type)&&!mesh.userData.mountain))return;for(let p=mesh;p;p=p.parent)if(roadsideIgnore.has(p))return;const b=new THREE.Box3().setFromObject(mesh);if(b.max.y-b.min.y<.22||b.max.y<.35||b.min.y>4||b.max.x-b.min.x<.12||b.max.z-b.min.z<.12)return;const round=mesh.userData.mountain||['ConeGeometry','CylinderGeometry'].includes(mesh.geometry.type);roadsideObstacles.push({b,round,cx:(b.min.x+b.max.x)/2,cz:(b.min.z+b.max.z)/2,rx:(b.max.x-b.min.x)/2,rz:(b.max.z-b.min.z)/2});});
function roadsideEdges(p){const edges=new Map();for(const {a,b,road}of roadsideGrid.get(Math.floor(p.x/gridSize)+':'+Math.floor(p.z/gridSize))??[]){const dx=b.x-a.x,dz=b.z-a.z,t=THREE.MathUtils.clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/Math.max(.000001,dx*dx+dz*dz),0,1),y=THREE.MathUtils.lerp(a.y,b.y,t);if(Math.abs(p.y-y)>.45)continue;const distance=Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)-road.halfWidth;if(distance<(edges.get(road.index)??Infinity))edges.set(road.index,distance);}return edges;}
function roadsideClear(p,road){if(p.x<-97.8||p.x>163.8||p.z<northDistrictEdge+.1||(p.z>63.8&&!(p.x>43.6&&p.x<119.4&&p.z<75.9))||!road.allow(p))return false;if(roadsideCutouts.some(b=>p.x>b.x1&&p.x<b.x2&&p.z>b.z1&&p.z<b.z2))return false;const edges=roadsideEdges(p),own=edges.get(road.index)??Infinity;for(const [i,d]of edges){if(d<.06)return false;if(i!==road.index&&d<2.2&&(d<own-.06||Math.abs(d-own)<=.06&&i<road.index))return false;}for(const o of roadsideObstacles){const b=o.b;if(b.min.y>p.y+2.2||b.max.y<p.y+.4||p.x<b.min.x-.08||p.x>b.max.x+.08||p.z<b.min.z-.08||p.z>b.max.z+.08)continue;if(!o.round||((p.x-o.cx)/(o.rx+.08))**2+((p.z-o.cz)/(o.rz+.08))**2<1)return false;}return true;}
// Cut planting polygons at exact road and driveway edges instead of dropping whole samples.
function landscapeArea(poly){let area=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=a.x*b.z-b.x*a.z;}return area/2;}
function landscapeRect(x1,x2,z1,z2,y=0){return [[x1,z1],[x2,z1],[x2,z2],[x1,z2]].map(([x,z])=>new THREE.Vector3(x,y,z));}
function landscapeHalf(poly,a,b,inside=true){const out=[],cross=p=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x),ok=d=>inside?d>=-1e-8:d<=1e-8;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],d=cross(p),e=cross(q),pIn=ok(d),qIn=ok(e);if(pIn)out.push(p);if(pIn!==qIn)out.push(p.clone().lerp(q,d/(d-e)));}return out;}
function landscapeSubtract(poly,mask){let rest=poly;const out=[];for(let i=0;i<mask.length&&rest.length>=3;i++){const a=mask[i],b=mask[(i+1)%mask.length],piece=landscapeHalf(rest,a,b,false);if(piece.length>=3&&Math.abs(landscapeArea(piece))>1e-7)out.push(piece);rest=landscapeHalf(rest,a,b,true);}return out;}
function landscapeBounds(poly){return {minX:Math.min(...poly.map(p=>p.x)),maxX:Math.max(...poly.map(p=>p.x)),minZ:Math.min(...poly.map(p=>p.z)),maxZ:Math.max(...poly.map(p=>p.z))};}
function landscapeKeys(b){const keys=[];for(let x=Math.floor(b.minX/6);x<=Math.floor(b.maxX/6);x++)for(let z=Math.floor(b.minZ/6);z<=Math.floor(b.maxZ/6);z++)keys.push(x+':'+z);return keys;}
const landscapeMasks=[],landscapeMaskGrid=new Map();
function addLandscapeMask(poly,road=null,height=0){const item={poly,road,height,bounds:landscapeBounds(poly)};landscapeMasks.push(item);for(const key of landscapeKeys(item.bounds)){if(!landscapeMaskGrid.has(key))landscapeMaskGrid.set(key,[]);landscapeMaskGrid.get(key).push(item);}}
for(const road of roadsideRoads){const points=road.route.curves?.every(c=>c.type==='LineCurve3')?road.route.curves.flatMap((c,i)=>i?[c.v2]:[c.v1,c.v2]):road.points;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);if(length<1e-6)continue;const nx=-dz/length,nz=dx/length,w=road.halfWidth+road.gap,ex=dx/length*.015,ez=dz/length*.015;const poly=[[a.x-ex+nx*w,a.z-ez+nz*w],[a.x-ex-nx*w,a.z-ez-nz*w],[b.x+ex-nx*w,b.z+ez-nz*w],[b.x+ex+nx*w,b.z+ez+nz*w]].map(([x,z])=>new THREE.Vector3(x,0,z));if(landscapeArea(poly)<0)poly.reverse();addLandscapeMask(poly,road,(road.height(a)+road.height(b))/2);}}
for(const b of roadsideCutouts)addLandscapeMask(landscapeRect(b.x1,b.x2,b.z1,b.z2));
function clipLandscapeCell(poly,road){const bounds=landscapeBounds(poly),masks=new Set(landscapeKeys(bounds).flatMap(key=>landscapeMaskGrid.get(key)??[]));let pieces=[poly];
 if(bounds.minX< -82&&bounds.maxZ>12&&bounds.minZ<34){
  // The generic verge masks use coarse chords. At this merge trim against
  // the actual sampled deck edges so no grass wedges protrude onto asphalt.
  for(const mask of westPlantingMasks){
   const b=mask.bounds;
   if(b.maxX<=bounds.minX||b.minX>=bounds.maxX||b.maxZ<=bounds.minZ||b.minZ>=bounds.maxZ)continue;
   pieces=pieces.flatMap(p=>landscapeSubtract(p,mask.points));
   if(!pieces.length)return pieces;
  }
 }
 for(const mask of masks){if(mask.road===road&&["Western mountain road","Northwest airport road"].includes(road.name))continue;if(mask.road&&Math.abs(poly[0].y-mask.height)>.45)continue;const b=mask.bounds;if(b.maxX<=bounds.minX||b.minX>=bounds.maxX||b.maxZ<=bounds.minZ||b.minZ>=bounds.maxZ)continue;pieces=pieces.flatMap(p=>landscapeSubtract(p,mask.poly));if(!pieces.length)break;}for(const o of roadsideObstacles){const b=o.b;if(o.round&&o.cx< -50&&['Western mountain road','Northwest airport road'].includes(road.name))continue;if(b.max.x<=bounds.minX||b.min.x>=bounds.maxX||b.max.z<=bounds.minZ||b.min.z>=bounds.maxZ||b.min.y>poly[0].y+2.2||b.max.y<poly[0].y+.4||b.max.x-b.min.x<.65&&b.max.z-b.min.z<.65)continue;pieces=pieces.flatMap(p=>landscapeSubtract(p,landscapeRect(b.min.x-.04,b.max.x+.04,b.min.z-.04,b.max.z+.04)));}return pieces;}
const vergeWidth=1.8,roadsideMaterial=new THREE.MeshStandardMaterial({color:'#85cd93',roughness:1,side:THREE.DoubleSide});trimmedGrassMeshes.length=0;grassRoadTrimStats.meshes=0;grassRoadTrimStats.removedTriangles=0;
// Match the pass and bridge exactly at both abutments. The same sections
// carry the paved shoulder, turf and both curb lines all the way to the bridge.
const passVergeRows=[];
for(let i=0;i<=passSamples+70;i++){
 const data=i<=passSamples?passTop:approachVertices;
 const k=6*(i<=passSamples?i:i-passSamples);
 const a=new THREE.Vector3().fromArray(data,k),b=new THREE.Vector3().fromArray(data,k+3);
 const side=b.clone().sub(a).normalize();
 const walk=i<=passSamples?coastWalk:THREE.MathUtils.lerp(coastWalk,.15,(i-passSamples)/70);
 passVergeRows.push({a,b,side,walk});
}
function passVergePoint(row,sign,distance,rise=.018){
 const {a,b,walk,side}=passVergeRows[row];
 const p=(sign<0?a:b).clone().addScaledVector(side,sign*(walk+distance));
 p.y+=rise;
 return p;
}
// The railway apron is raised. Run the lawns at drop-off height all
// the way back to the inside of the wall, including the trees by the gates.
function coastalFrontageCells(){
 const west=stationWallLines.west+rail.position.x,east=stationWallLines.east+rail.position.x;
 const near=coastalNorthEdge-coastWalk,far=near-vergeWidth;
 return [
  landscapeRect(-42,west,far,near,-.012),
  landscapeRect(west+.12,east-.12,far,45.29,stationDropoffSurface.position.y+.018),
  landscapeRect(east,164,far,near,-.012)
 ];
}
function passVergeCells(sign){
 const cells=[];
 for(let i=0;i<passVergeRows.length-1;i++)cells.push([
  passVergePoint(i,sign,0),passVergePoint(i,sign,vergeWidth),
  passVergePoint(i+1,sign,vergeWidth),passVergePoint(i+1,sign,0)
 ]);
 return cells;
}

for(const road of roadsideRoads)for(const sign of[-1,1]){await bootStep(78,'Joining roadside green areas');const vertices=[],indices=[],n=Math.ceil(road.length/.65),inner=road.halfWidth+road.gap,outer=inner+vergeWidth;function edge(t,offset){const p=road.route.getPointAt(t),v=road.route.getTangentAt(t),normal=new THREE.Vector3(-v.z,0,v.x).normalize();const centreHeight=road.height(p);p.addScaledVector(normal,sign*offset);p.y=(road.name==='Western mountain road'?centreHeight:road.height(p))+.018;return p;}const cells=road.name==='Coastal avenue'&&sign<0?coastalFrontageCells():road.route===westernPassRoute?passVergeCells(sign):road.route.curves?.every(c=>c.type==='LineCurve3')?road.route.curves.map(c=>{const v=c.v2.clone().sub(c.v1).normalize(),normal=new THREE.Vector3(-v.z,0,v.x);return [[c.v1,inner],[c.v1,outer],[c.v2,outer],[c.v2,inner]].map(([p,d])=>{const q=p.clone().addScaledVector(normal,sign*d);q.y=road.height(q)+.018;return q;});}):Array.from({length:n},(_,i)=>[edge(i/n,inner),edge(i/n,outer),edge((i+1)/n,outer),edge((i+1)/n,inner)]);for(let poly of cells){const center=poly.reduce((p,q)=>p.add(q),new THREE.Vector3()).multiplyScalar(.25);if(road.name==="Central avenue"&&center.x< -50)continue;if(!road.allow(center)||center.x<-97.8||center.x>163.8||center.z<northDistrictEdge+.1||center.z>63.8&&!(center.x>43.6&&center.x<119.4&&center.z<75.9))continue;if(landscapeArea(poly)<0)poly.reverse();const pieces=road.route===westernPassRoute&&center.x> -76&&center.z<20?[poly]:clipLandscapeCell(poly,road);if(pieces.length!==1||pieces[0].length!==4)grassRoadTrimStats.removedTriangles+=2;for(const piece of pieces){const k=vertices.length/3;for(const p of piece)vertices.push(p.x,p.y,p.z);for(let j=1;j<piece.length-1;j++)indices.push(k,k+j+1,k+j);}}if(!indices.length)continue;const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();const mesh=part(geometry,roadsideMaterial,0,0,0,freshRoadsideLandscaping);mesh.castShadow=false;mesh.name=road.name+(sign===1?' left green verge':' right green verge');Object.assign(mesh.userData,{freshRoadside:true,roadName:road.name,side:sign});freshRoadsideMeshes.push(mesh);trimmedGrassMeshes.push(mesh);grassRoadTrimStats.meshes++;const count=Math.round(road.length/4.8);for(let i=0;i<count;i++){const p=edge((i+.5)/count,inner+vergeWidth/2);if(roadsideClear(p,road))roadsideTreeCandidates.push({x:p.x,z:p.z,road:road.name});}}
scene.updateMatrixWorld(true);const plantingSurfaces=freshRoadsideMeshes.map(mesh=>({mesh,bounds:new THREE.Box3().setFromObject(mesh)}));const plantingRay=new THREE.Raycaster(),plantingDown=new THREE.Vector3(0,-1,0);function plantingHeight(x,z){let top=-Infinity;for(const surface of plantingSurfaces){if(x<surface.bounds.min.x-.001||x>surface.bounds.max.x+.001||z<surface.bounds.min.z-.001||z>surface.bounds.max.z+.001)continue;plantingRay.set(new THREE.Vector3(x,20,z),plantingDown);let hit=plantingRay.intersectObject(surface.mesh,false)[0];if(!hit){plantingRay.set(new THREE.Vector3(x+.000001,20,z+.000001),plantingDown);hit=plantingRay.intersectObject(surface.mesh,false)[0];}if(hit)top=Math.max(top,hit.point.y);}return Number.isFinite(top)?top:null;}
const treeSpacing=4.8,treePlacementStats={kept:0,repositioned:0,removed:0,grounded:0,spacing:treeSpacing,height:2.1},acceptedPlantings=[];let plantingProcessed=0;
roadsideTreeCandidates.push(...[75.5,86.5].map(x=>({x,z:43.05,road:'Station drop off'})));
for(const candidate of roadsideTreeCandidates){const {x,z}=candidate;if(x>=31.5&&x<=56.85&&z>4.7&&z<7.3)continue;if(++plantingProcessed%24===0){await bootStep(79+3*plantingProcessed/roadsideTreeCandidates.length,'Planting evenly along the fresh roadside verges');}if(acceptedPlantings.some(p=>Math.hypot(p.x-x,p.z-z)<3.8)||streetLampPositions.some(p=>Math.hypot(p.x-x,p.z-z)<.9)||factoryFloodlights.some(p=>Math.hypot(p.position.x-x,p.position.z-z)<.9))continue;const ground=plantingHeight(x,z);if(ground===null)continue;const g=tree(x,z,1);g.updateWorldMatrix(true,true);let bounds=new THREE.Box3().setFromObject(g),size=bounds.getSize(new THREE.Vector3());g.scale.setScalar(2.1/size.y);g.updateWorldMatrix(true,true);bounds=new THREE.Box3().setFromObject(g);let supported=true;for(const u of[0,.5,1])for(const v of[0,.5,1]){const h=plantingHeight(THREE.MathUtils.lerp(bounds.min.x,bounds.max.x,u),THREE.MathUtils.lerp(bounds.min.z,bounds.max.z,v));if(h===null||Math.abs(h-ground)>.4)supported=false;}if(!supported){g.removeFromParent();treeModels.pop();treePlacementStats.removed++;continue;}g.position.y+=ground-bounds.min.y-.006;g.userData.greenFootprint=true;g.userData.plantingGround=ground;g.userData.roadsideRoad=candidate.road;g.updateWorldMatrix(true,true);acceptedPlantings.push({x,z});treePlacementStats.kept++;treePlacementStats.grounded++;}
// Use the continuous verge here, without a second elevated grass strip.
for(const x of [32.8,35.9,43.45,46.55,49.65,52.75]){
 const planted=tree(x,5.73,.68);
 planted.updateWorldMatrix(true,true);
 planted.position.y+=-.012-new THREE.Box3().setFromObject(planted).min.y;
 Object.assign(planted.userData,{greenFootprint:true,plantingGround:-.012});
}
// Continuous grass between the north-side road and the airport compound wall.
const airportWallVerge=part(new THREE.BoxGeometry(avenueWestEdge+96.4,.04,1.95),roadsideMaterial,(avenueWestEdge-96.4)/2,-.032,-32.325);airportWallVerge.name='Airport compound wall green verge';airportWallVerge.castShadow=false;airportWallVerge.receiveShadow=true;airportWallVerge.updateWorldMatrix(true,true);plantingSurfaces.push({mesh:airportWallVerge,bounds:new THREE.Box3().setFromObject(airportWallVerge)});
const airportWallTrees=[];for(const entry of treeModels){const g=entry.group,p=g.position;if(p.x>=-102.4&&p.x<=58&&p.z>=-33.3&&p.z<=-31.35){g.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(g);g.position.y+=.018-bounds.min.y;g.userData.plantingGround=-.012;g.userData.airportWall=true;airportWallTrees.push(g);}}
for(let x=-94.8;x<=55.6;x+=4.8){const z=-32.275;if(acceptedPlantings.some(p=>Math.hypot(p.x-x,p.z-z)<4.0)||streetLampPositions.some(p=>Math.hypot(p.x-x,p.z-z)<.95))continue;const g=tree(x,z,1);g.updateWorldMatrix(true,true);let bounds=new THREE.Box3().setFromObject(g),size=bounds.getSize(new THREE.Vector3());g.scale.setScalar(2.1/size.y);g.updateWorldMatrix(true,true);bounds=new THREE.Box3().setFromObject(g);let supported=true;for(const u of[0,.5,1])for(const v of[0,.5,1])if(plantingHeight(THREE.MathUtils.lerp(bounds.min.x,bounds.max.x,u),THREE.MathUtils.lerp(bounds.min.z,bounds.max.z,v))===null)supported=false;if(!supported){g.removeFromParent();treeModels.pop();continue;}g.position.y+=.018-bounds.min.y;Object.assign(g.userData,{greenFootprint:true,plantingGround:-.012,roadsideRoad:'Airport wall verge',airportWall:true});g.updateWorldMatrix(true,true);acceptedPlantings.push({x,z});airportWallTrees.push(g);}
// Complete the hydrogen compound south verge, with a clear entry/exit corridor.
const hydrogenSouthGrass=[],hydrogenSouthTrees=[];
for(const [lo,hi]of[[31.7,37],[42,avenueWestEdge]]){const patch=part(new THREE.BoxGeometry(hi-lo,.04,3.4),roadsideMaterial,(lo+hi)/2,-.032,-.75);patch.name='Hydrogen south wall continuous green verge';patch.castShadow=false;patch.receiveShadow=true;patch.updateWorldMatrix(true,true);plantingSurfaces.push({mesh:patch,bounds:new THREE.Box3().setFromObject(patch)});hydrogenSouthGrass.push(patch);}
for(const entry of treeModels){const g=entry.group,p=g.position;if(p.z< -2.45||p.z>.8||!((p.x>=32.2&&p.x<=37)||(p.x>=42&&p.x<=55.8)))continue;g.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(g);g.position.y+=-.012-b.min.y;g.userData.plantingGround=-.012;g.userData.hydrogenSouth=true;hydrogenSouthTrees.push(g);}
for(const x of[34.6,44.2,49,53.8]){const z=-.825;if(acceptedPlantings.some(p=>Math.hypot(p.x-x,p.z-z)<3.9)||streetLampPositions.some(p=>Math.hypot(p.x-x,p.z-z)<.95))continue;const g=tree(x,z,1);g.updateWorldMatrix(true,true);let b=new THREE.Box3().setFromObject(g);g.scale.setScalar(2.1/b.getSize(new THREE.Vector3()).y);g.updateWorldMatrix(true,true);b=new THREE.Box3().setFromObject(g);let supported=true;for(const u of[0,.5,1])for(const v of[0,.5,1])if(plantingHeight(THREE.MathUtils.lerp(b.min.x,b.max.x,u),THREE.MathUtils.lerp(b.min.z,b.max.z,v))===null)supported=false;if(!supported){g.removeFromParent();treeModels.pop();continue;}g.position.y+=-.012-b.min.y;Object.assign(g.userData,{greenFootprint:true,plantingGround:-.012,hydrogenSouth:true,roadsideRoad:'Hydrogen south wall'});g.updateWorldMatrix(true,true);hydrogenSouthTrees.push(g);acceptedPlantings.push({x,z});}
// Ammonia frontage meets the main coastal road; both gate approaches remain open.
// Let the divider wrap over the slab and ramp ends. Coincident faces at
// z=49.2 produced alternating purple and white stripes at grazing angles.
const ammoniaFrontGrass=[],frontLip=.04,frontStart=49.2-frontLip,frontEnd=50.99;
for(const [lo,hi]of[[-frontLip,6.5],[9.5,70.5],[73.5,76+frontLip]]){
 const x0=lo+harbour.position.x,x1=hi+harbour.position.x,patch=part(new THREE.BoxGeometry(x1-x0,.025,frontEnd-frontStart),roadsideMaterial,(x0+x1)/2,.2025-.0125,(frontStart+frontEnd)/2);patch.name='Ammonia main-road frontage green floor';patch.castShadow=false;patch.receiveShadow=true;patch.updateWorldMatrix(true,true);plantingSurfaces.push({mesh:patch,bounds:new THREE.Box3().setFromObject(patch)});ammoniaFrontGrass.push(patch);}
for(const entry of treeModels){const g=entry.group;g.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(g);if(!ammoniaFrontGrass.some(p=>{const bounds=new THREE.Box3().setFromObject(p);return b.min.x>=bounds.min.x&&b.max.x<=bounds.max.x&&b.min.z>=bounds.min.z&&b.max.z<=bounds.max.z;}))continue;g.position.y+=.2025-b.min.y;g.userData.plantingGround=.2025;g.userData.ammoniaFront=true;}
// Landscaped airport east frontage, clear of the drop-off road, bus bay and entrance canopy.
const airportEastGrass=[],airportEastTrees=[];
for(const [lo,hi]of[[-55.6,-49],[-48,-40.4]]){const patch=part(new THREE.BoxGeometry(1.8,.04,hi-lo),roadsideMaterial,48.75,.11,(lo+hi)/2-1);patch.name='Airport east-side green floor';patch.castShadow=false;patch.receiveShadow=true;patch.updateWorldMatrix(true,true);plantingSurfaces.push({mesh:patch,bounds:new THREE.Box3().setFromObject(patch)});airportEastGrass.push(patch);}
for(const z of[-53,-47.5,-43]){const g=tree(48.75,z,1);g.updateWorldMatrix(true,true);let b=new THREE.Box3().setFromObject(g);g.scale.setScalar(2.1/b.getSize(new THREE.Vector3()).y);g.updateWorldMatrix(true,true);b=new THREE.Box3().setFromObject(g);const fits=airportEastGrass.some(p=>{const area=new THREE.Box3().setFromObject(p);return b.min.x>=area.min.x&&b.max.x<=area.max.x&&b.min.z>=area.min.z&&b.max.z<=area.max.z;});if(!fits||acceptedPlantings.some(p=>Math.hypot(p.x-48.75,p.z-z)<3.8)){g.removeFromParent();treeModels.pop();continue;}g.position.y+=.13-b.min.y;Object.assign(g.userData,{greenFootprint:true,plantingGround:.13,airportEast:true,roadsideRoad:'Airport east gardens'});g.updateWorldMatrix(true,true);acceptedPlantings.push({x:48.75,z});airportEastTrees.push(g);}
// Merge overlapping planting into a single surface and derive the divider from its boundary.
const landscapeJointStats={legacyCurbsRemoved:0,overlapCuts:0,boundarySegments:0,curbLoops:0,openBoundaryEnds:0},joinedLandscape=new THREE.Group();joinedLandscape.name='Joined green areas and continuous road dividers';scene.add(joinedLandscape);
for(const mesh of [...scene.children]){const p=mesh.geometry?.parameters;if(mesh.isMesh&&mesh.geometry.type==='BoxGeometry'&&Math.abs(p.height-.18)<1e-6&&Math.min(p.width,p.depth)<=.3&&Math.max(p.width,p.depth)>1&&['ffffff','fcffff','f8fdff'].includes(mesh.material?.color?.getHexString())){mesh.removeFromParent();landscapeJointStats.legacyCurbsRemoved++;}}
const jointSources=[...airportEastGrass,...hydrogenSouthGrass,airportWallVerge,...ammoniaFrontGrass,...freshRoadsideMeshes,...coastalPlanting],joinedPolygons=[],jointGrid=new Map();scene.updateMatrixWorld(true);
for(const mesh of jointSources){const geometry=mesh.geometry,positions=geometry.attributes.position,index=geometry.index,polys=[];if(geometry.type==='BoxGeometry'){const b=new THREE.Box3().setFromObject(mesh);polys.push(landscapeRect(b.min.x,b.max.x,b.min.z,b.max.z,b.max.y));}else for(let i=0;i<(index?.count??positions.count);i+=3){const poly=[];for(let j=0;j<3;j++)poly.push(new THREE.Vector3().fromBufferAttribute(positions,index?index.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld));if(landscapeArea(poly)<0)poly.reverse();polys.push(poly);}mesh.visible=false;mesh.userData.replacedByJoinedLandscape=true;for(const poly of polys){const bounds=landscapeBounds(poly),neighbors=new Set(landscapeKeys(bounds).flatMap(key=>jointGrid.get(key)??[]));let pieces=[poly];
 // Cut actual driveway mouths out of hand-placed frontage patches before merging their borders.
 if(!freshRoadsideMeshes.includes(mesh)){
  for(const cut of roadsideCutouts){
   if(cut.x1===-34&&cut.x2===-9||cut.x1===-97.3||cut.x2<=bounds.minX||cut.x1>=bounds.maxX||cut.z2<=bounds.minZ||cut.z1>=bounds.maxZ)continue;
   const mask=landscapeRect(cut.x1,cut.x2,cut.z1,cut.z2);
   pieces=pieces.flatMap(piece=>landscapeSubtract(piece,mask));
  }
 }
 for(const other of neighbors){if(other.source===mesh&&polys.length>100)continue;const b=other.bounds;if(b.maxX<=bounds.minX+1e-7||b.minX>=bounds.maxX-1e-7||b.maxZ<=bounds.minZ+1e-7||b.minZ>=bounds.maxZ-1e-7)continue;const before=pieces.reduce((a,p)=>a+Math.abs(landscapeArea(p)),0);pieces=pieces.flatMap(p=>landscapeSubtract(p,other.poly));if(before-pieces.reduce((a,p)=>a+Math.abs(landscapeArea(p)),0)>1e-6)landscapeJointStats.overlapCuts++;if(!pieces.length)break;}for(const piece of pieces){if(Math.abs(landscapeArea(piece))<1e-6)continue;const item={poly:piece,bounds:landscapeBounds(piece),source:mesh};joinedPolygons.push(item);for(const key of landscapeKeys(item.bounds)){if(!jointGrid.has(key))jointGrid.set(key,[]);jointGrid.get(key).push(item);}}}}
const joinedVertices=[],joinedIndices=[],boundaryLines=new Map();
for(const {poly} of joinedPolygons){const start=joinedVertices.length/3;for(const p of poly)joinedVertices.push(p.x,p.y,p.z);for(let j=1;j<poly.length-1;j++)joinedIndices.push(start,start+j+1,start+j);for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<1e-5)continue;let ux=dx/len,uz=dz/len;if(ux< -1e-6||Math.abs(ux)<1e-6&&uz<0){ux=-ux;uz=-uz;}const nx=-uz,nz=ux,offset=nx*a.x+nz*a.z,key=[ux,uz,offset].map(v=>Math.round(v*1000000)).join(':');if(!boundaryLines.has(key))boundaryLines.set(key,{ux,uz,nx,nz,offset,events:[]});const line=boundaryLines.get(key),ta=line.ux*a.x+line.uz*a.z,tb=line.ux*b.x+line.uz*b.z,sign=tb>ta?1:-1;line.events.push({t:Math.min(ta,tb),delta:sign,y:(a.y+b.y)/2},{t:Math.max(ta,tb),delta:-sign,y:(a.y+b.y)/2});}}
const joinedGeometry=new THREE.BufferGeometry();joinedGeometry.setAttribute('position',new THREE.Float32BufferAttribute(joinedVertices,3));joinedGeometry.setIndex(joinedIndices);joinedGeometry.computeVertexNormals();
// Clipping duplicates the triangle corners. Share the lighting normals along
// the rising bend without welding the curb, retaining walls or other beds.
{
 const {normal,position}=joinedGeometry.attributes,samples=new Map();
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),z=position.getZ(i);
  if(x< -81||x> -50||z<0||z>23)continue;
  const key=[x,position.getY(i),z].map(n=>Math.round(n*10000)).join(',');
  if(!samples.has(key))samples.set(key,{n:new THREE.Vector3(),corners:[]});
  const entry=samples.get(key);
  entry.n.add(new THREE.Vector3().fromBufferAttribute(normal,i));entry.corners.push(i);
 }
 for(const {n,corners} of samples.values()){
  n.normalize();
  for(const i of corners)normal.setXYZ(i,n.x,n.y,n.z);
 }
}
const joinedGreen=part(joinedGeometry,roadsideMaterial,0,0,0,joinedLandscape);joinedGreen.name='Seamless joined roadside planting';joinedGreen.castShadow=false;
const jointEdges=[];for(const line of boundaryLines.values()){line.events.sort((a,b)=>a.t-b.t);let winding=0,last=null,height=0;for(let i=0;i<line.events.length;){const t=line.events[i].t;if(last!==null&&t-last>1e-4&&winding!==0){const make=(d)=>new THREE.Vector3(line.ux*d+line.nx*line.offset,height,line.uz*d+line.nz*line.offset),a=make(last),b=make(t);jointEdges.push(winding>0?[a,b]:[b,a]);}let delta=0,y=0,count=0;while(i<line.events.length&&Math.abs(line.events[i].t-t)<1e-5){delta+=line.events[i].delta;y+=line.events[i].y;count++;i++;}winding+=delta;last=t;height=y/count;}}
// Reject internal triangulation and clipping seams, keeping only the outside grass border.
function joinedGrassContains(x,z,y){const neighbors=jointGrid.get(Math.floor(x/6)+':'+Math.floor(z/6))??[];return neighbors.some(({poly,bounds})=>{if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ||Math.abs(poly.reduce((sum,p)=>sum+p.y,0)/poly.length-y)>.45)return false;let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;}return inside;});}
let boundaryWrite=0,internalGrassSeamsRemoved=0;for(const edge of jointEdges){const [a,b]=edge,dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=(a.y+b.y)/2,nx=-dz/length*.03,nz=dx/length*.03;if(joinedGrassContains(x+nx,z+nz,y)&&joinedGrassContains(x-nx,z-nz,y)){internalGrassSeamsRemoved++;continue;}jointEdges[boundaryWrite++]=edge;}jointEdges.length=boundaryWrite;landscapeJointStats.internalGrassSeamsRemoved=internalGrassSeamsRemoved;
// Boundary edges share endpoints even where one strip meets several smaller polygons.
const jointPointKey=p=>Math.round(p.x*1000)+':'+Math.round(p.z*1000),outgoing=new Map();for(const edge of jointEdges){const key=jointPointKey(edge[0]);if(!outgoing.has(key))outgoing.set(key,[]);outgoing.get(key).push(edge);}const visited=new Set(),curbVertices=[],curbIndices=[];
function curbQuad(a,b,c,d){const x=(a.x+b.x+c.x+d.x)/4,z=(a.z+b.z+c.z+d.z)/4;if(x< -50&&z> -33&&z<40||x< -30&&z>6&&z<40)return;
 // The irregular river-facing grass boundary has a natural edge, with no curb across the channel.
 if(z>=43&&z<=52&&x>=-34&&x<=-9&&(Math.abs(x-bridgeBankX(z,true))<.28||Math.abs(x-bridgeBankX(z,false))<.28))return;
 const n=curbVertices.length/3;for(const p of[a,b,c,d])curbVertices.push(p.x,p.y,p.z);curbIndices.push(n,n+1,n+2,n,n+2,n+3);}
for(const first of jointEdges){if(visited.has(first))continue;const loop=[];let edge=first,end=null;while(edge&&!visited.has(edge)){visited.add(edge);loop.push(edge[0]);end=edge[1];if(jointPointKey(end)===jointPointKey(loop[0]))break;edge=(outgoing.get(jointPointKey(end))??[]).find(e=>!visited.has(e));}if(!loop.length)continue;const closed=loop.length>=3&&!!end&&jointPointKey(end)===jointPointKey(loop[0]);if(!closed){landscapeJointStats.openBoundaryEnds++;if(end)loop.push(end);}let changed=true;while(closed&&changed&&loop.length>3){changed=false;for(let i=0;i<loop.length;i++){const a=loop[(i+loop.length-1)%loop.length],b=loop[i],c=loop[(i+1)%loop.length];if(Math.abs((b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x))<1e-5&&Math.abs(a.y-c.y)<.01){loop.splice(i,1);changed=true;break;}}}const inside=loop.map((p,i)=>{const a=!closed&&i===0?p.clone().multiplyScalar(2).sub(loop[1]):loop[(i+loop.length-1)%loop.length],b=!closed&&i===loop.length-1?p.clone().multiplyScalar(2).sub(loop[i-1]):loop[(i+1)%loop.length],u=new THREE.Vector3(p.x-a.x,0,p.z-a.z).normalize(),v=new THREE.Vector3(b.x-p.x,0,b.z-p.z).normalize(),normal=new THREE.Vector3(-u.z-v.z,0,u.x+v.x),den=1+u.dot(v);normal.multiplyScalar(.10/Math.max(.15,den));normal.clampLength(0,.105);return p.clone().add(normal);});for(let i=0;i<loop.length-(closed?0:1);i++){const j=(i+1)%loop.length,a=loop[i].clone(),b=loop[j].clone(),c=inside[j].clone(),d=inside[i].clone();a.y+=.09;b.y+=.09;c.y=b.y;d.y=a.y;curbQuad(a,b,c,d);const lowerA=a.clone(),lowerB=b.clone();const depth=(a.y>.17||b.y>.17) ? .37 : .13;lowerA.y-=depth;lowerB.y-=depth;curbQuad(lowerA,lowerB,b,a);landscapeJointStats.boundarySegments++;}landscapeJointStats.curbLoops++;}
const dividerGeometry=new THREE.BufferGeometry();dividerGeometry.setAttribute('position',new THREE.Float32BufferAttribute(curbVertices,3));dividerGeometry.setIndex(curbIndices);dividerGeometry.computeVertexNormals();const joinedDividers=part(dividerGeometry,new THREE.MeshStandardMaterial({color:'#f4fafc',roughness:.85,side:THREE.DoubleSide}),0,0,0,joinedLandscape);joinedDividers.name='Continuous mitred road and garden dividers';joinedDividers.castShadow=false;
// Smooth, longitudinal-only borders replace per-cell curb pieces along the western curves.
const smoothWestBorders=[];
function smoothRoadGrassBorder(road,offset){const vertices=[],indices=[],count=Math.ceil(road.length/.35);for(let i=0;i<=count;i++){const p=road.route.getPointAt(i/count),t=road.route.getTangentAt(i/count),normal=new THREE.Vector3(-t.z,0,t.x).normalize(),q=p.clone().addScaledVector(normal,offset),height=(road.name==='Western mountain road'?road.height(p):road.height(q))+.018;for(const [w,y]of[[-.05,height+.09],[.05,height+.09],[.05,height-.04]]){const v=q.clone().addScaledVector(normal,w);vertices.push(v.x,y,v.z);}if(i<count){const next=road.route.getPointAt((i+.5)/count).addScaledVector(normal,offset),edges=roadsideEdges(next),blocked=[...edges].some(([index,d])=>index!==road.index&&d<.16);if(p.x>=-50||p.z>=40||blocked)continue;if(road.route===westernPassRoute&&!(q.x< -82&&q.z>12&&q.z<34))continue;if(Math.hypot(q.x+92.5,q.z-28)<10)continue;
if(Math.hypot(q.x+92.5,q.z-28)<18){
 const other=road.route===westernPassRoute?airportRoadRoute:westernPassRoute;
 const setback=Math.abs(offset)>3?(other===airportRoadRoute?3.65:1.7+coastWalk+vergeWidth):(other===airportRoadRoute?1.85:1.7+coastWalk);
 const blockedByOther=mountainRoadObstacles[other===airportRoadRoute?0:1].points.some(point=>Math.hypot(point.x-q.x,point.z-q.z)<setback+.08);
 if(blockedByOther)continue;
 const a=joinedGrassContains(q.x+normal.x*.16,q.z+normal.z*.16,height),b=joinedGrassContains(q.x-normal.x*.16,q.z-normal.z*.16,height);if(a===b)continue;}const n=i*3;indices.push(n,n+3,n+1,n+1,n+3,n+4,n+1,n+4,n+2,n+2,n+4,n+5);}}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();const border=part(geometry,new THREE.MeshStandardMaterial({color:'#f4fafc',roughness:.85,side:THREE.DoubleSide}),0,0,0,joinedLandscape);border.castShadow=false;border.name='Smooth continuous western grass border';smoothWestBorders.push(border);}
for(const road of roadsideRoads){if(road.name==='Western mountain road'){const inner=road.halfWidth+road.gap,outer=inner+vergeWidth;for(const offset of[-outer,-inner,inner,outer])smoothRoadGrassBorder(road,offset);}if(road.name==='Northwest airport road')for(const offset of[-3.65,-1.85,1.85,3.65])smoothRoadGrassBorder(road,offset);}
// Build the sloping shoulders as one continuous ribbon, including sides
// under the turf. Finish the two curb runs flush against the bridge.
function addPassBorders(){
 const positions=[],indices=[];
 function quad(a,b,c,d){
  const k=positions.length/3;
  for(const p of [a,b,c,d])positions.push(p.x,p.y,p.z);
  indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 for(const sign of [-1,1]){
  // Connect the flat coastal approach to the first row of the bend.
  const p=passVergePoint(0,sign,-coastWalk,0),q=passVergePoint(0,sign,0,.018);
  quad(p,q,new THREE.Vector3(-34,q.y,q.z),new THREE.Vector3(-34,p.y,p.z));
  for(let i=0;i<passVergeRows.length-1;i++){
   const row=passVergeRows[i],next=passVergeRows[i+1];
   const a=(d,h)=>passVergePoint(i,sign,d,h),b=(d,h)=>passVergePoint(i+1,sign,d,h);
   const mid=a(0).lerp(b(0),.5);
   if(Math.hypot(mid.x+92.5,mid.z-28)<10)continue;
   if(mid.x < -82 && mid.z>12 && mid.z<34)continue;
   // A single paved surface shares both the asphalt edge and the lawn edge.
   quad(a(-row.walk,0),b(-next.walk,0),b(0,.018),a(0,.018));
   if(mid.z>=40)continue; // The coastal lawns already have a continuous curb.
   for(const edge of [0,vergeWidth]){
    const lo=edge-.05,hi=edge+.05;
    quad(a(lo,.095),a(hi,.095),b(hi,.095),b(lo,.095));
    quad(a(lo,-.012),a(lo,.095),b(lo,.095),b(lo,-.012));
    quad(a(hi,.095),a(hi,-.012),b(hi,-.012),b(hi,.095));
   }
   if(i===passVergeRows.length-2){
    // Return the end curb across the planting bed at the bridge abutment.
    quad(b(0,.095),b(vergeWidth,.095),b(vergeWidth,-.15),b(0,-.15));
    quad(b(-next.walk,0),b(0,.018),b(0,-.15),b(-next.walk,-.15));
    for(const e of [0,vergeWidth])quad(b(e-.05,.095),b(e+.05,.095),b(e+.05,-.15),b(e-.05,-.15));
   }
   if(mid.y>-.04){
    const u=a(vergeWidth,-.01),v=b(vergeWidth,-.01);
    quad(u,v,new THREE.Vector3(v.x,-.11,v.z),new THREE.Vector3(u.x,-.11,u.z));
   }
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const trim=part(geometry,new THREE.MeshStandardMaterial({color:'#dbe7eb',roughness:.92,side:THREE.DoubleSide}),0,0,0,joinedLandscape);
 trim.name='Western pass shoulders and bridge curbs';trim.castShadow=false;smoothWestBorders.push(trim);
}
addPassBorders();

// Riverbank planting is added after the roadside rebuild so it is retained.
// A static world-space mask follows both sampled water edges, including the irregular outfall basin.
// World-scaled seamless grass. The mip chain softens individual blades for distant views.
const lawnTexture=(()=>{
 const tile=document.createElement('canvas');tile.width=tile.height=512;
 const c=tile.getContext('2d');let seed=9127;
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
 c.fillStyle='#abb2a5';c.fillRect(0,0,512,512);
 for(let i=0;i<12600;i++){
  const x=rand()*512,y=rand()*512,l=4+rand()*10,u=(rand()-.5)*l;
  c.strokeStyle=['#476644','#759956','#e6e9ac','#b2cc95','#8ca67a','#618064','#d4eab4'][i%7];
  c.lineWidth=.75+rand()*1.75;
  c.beginPath();
  for(const dx of (x<14?[0,512]:x>498?[0,-512]:[0]))for(const dy of (y<14?[0,512]:[0])){
   c.moveTo(x+dx,y+dy);c.quadraticCurveTo(x+dx+u*.25,y+dy-l*.65,x+dx+u,y+dy-l);
  }
  c.stroke();
 }
 const map=new THREE.CanvasTexture(tile);map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy());return map;
})();
const mask=document.createElement('canvas');mask.width=512;mask.height=768;
const pen=mask.getContext('2d');pen.fillStyle='black';pen.fillRect(0,0,512,768);
const minX=-66,minZ=-20,sx=8,sz=8;pen.lineJoin='round';pen.lineCap='round';
for(let pass=21;pass>=1;pass--){const value=Math.round(255*(1-pass/22)**.85);pen.strokeStyle='rgb('+value+','+value+','+value+')';pen.lineWidth=pass*2;
 for(const points of riverEdges){pen.beginPath();points.forEach(([x,z],i)=>i?pen.lineTo((x-minX)*sx,(z-minZ)*sz):pen.moveTo((x-minX)*sx,(z-minZ)*sz));pen.stroke();}
 pen.strokeRect((-42.3+hydro.position.x-6.3-minX)*sx,(-9-4.6-minZ)*sz,12.6*sx,9.2*sz);
}
const dampTexture=new THREE.CanvasTexture(mask);dampTexture.flipY=false;
function dampGround(mat){
 const grassy=mat!==riverGround.material&&mat!==lakeGround.material&&mat!==beachFinish;
 const original=mat.onBeforeCompile,oldKey=mat.customProgramCacheKey();
 mat.onBeforeCompile=function(shader,renderer){original.call(this,shader,renderer);
 bindCitySpace(shader);shader.uniforms.dampBanks={value:dampTexture};
 shader.uniforms.grassBlades={value:lawnTexture};shader.uniforms.isLawn={value:grassy?1:0};
 shader.vertexShader='varying vec2 bankWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n bankWorld=(cityFromStage*modelMatrix*vec4(transformed,1.)).xz;');
 shader.fragmentShader='uniform sampler2D dampBanks,grassBlades;uniform float isLawn;varying vec2 bankWorld;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 vec2 shoreUV=(bankWorld+vec2(66.,20.))/vec2(64.,96.);
 float damp=texture2D(dampBanks,shoreUV).r*(.86+.14*sin(bankWorld.x*2.2+sin(bankWorld.y*2.)));
 vec3 blade=texture2D(grassBlades,bankWorld/3.65).rgb;
 float patchTone=.5+.28*sin(bankWorld.x*1.82+sin(bankWorld.y*2.6))+.22*sin(2.2*bankWorld.y-bankWorld.x*.46);
 vec3 textureTone=mix(vec3(.26,.29,.32),vec3(1.25,1.21,1.34),blade)*(.85+.17*patchTone);
 float bankGrass=smoothstep(.02,.75,damp*(.76+.37*blade.g))*(1.-smoothstep(51.,60.,bankWorld.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.51,.216)*(.68+.45*patchTone),bankGrass*.94);
 diffuseColor.rgb*=mix(vec3(1.),textureTone,max(isLawn,bankGrass));
 diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.78,.69),damp*.70);
 roughnessFactor=mix(roughnessFactor,.36,damp);`);
 };mat.customProgramCacheKey=()=>oldKey+'-grassy-banks';mat.needsUpdate=true;
}
riverGround.material=riverGround.material.clone();lakeGround.material=lakeGround.material.clone();
for(const mat of new Set([riverGround.material,lakeGround.material,beachFinish,roadsideMaterial,material('#89cb9e'),material('#b4d69a'),...coastalPlanting.map(o=>o.material)]))dampGround(mat);
// Bake the lamps' circular falloff once in city coordinates. Raised grass,
// flowers and curbs can then receive the same light on their own surfaces.
const vergeLightMap=(()=>{
 const canvas=document.createElement('canvas'),scale=4;
 canvas.width=268*scale;canvas.height=112*scale;
 const ctx=canvas.getContext('2d');
 ctx.globalCompositeOperation='lighter';
 for(const pool of lightPoolPlacements){
  if(!pool.street)continue;
  // No ground projection from the raised bridge spans onto the river below.
  if((pool.x> -50&&pool.x< -20&&Math.abs(pool.z-3)<3)||(pool.x> -34&&pool.x< -9&&Math.abs(pool.z-47.5)<2))continue;
  const r=streetPoolRadius*scale*1.10;
  ctx.drawImage(lightPoolCanvas,(pool.x+100)*scale-r,(pool.z+60)*scale-r,2*r,2*r);
 }
 const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 const levels=new Uint8Array(canvas.width*canvas.height);
 for(let i=0;i<levels.length;i++)levels[i]=data[4*i+3];
 const map=new THREE.DataTexture(levels,canvas.width,canvas.height,THREE.RedFormat);
 map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map;
})();
function receiveStreetLight(mat,amount=1,moving=true){
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);
  bindCitySpace(shader);
  if(moving)illuminateRoad(shader);
  shader.uniforms.vergeLight={value:vergeLightMap};
  shader.uniforms.vergeStrength=streetRays.material.uniforms.strength;
  shader.vertexShader='varying vec2 vergeCoord;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
   vergeCoord=((cityFromStage*modelMatrix*vec4(transformed,1.)).xz+vec2(100.,60.))/vec2(268.,112.);`);
  shader.fragmentShader='uniform sampler2D vergeLight;uniform float vergeStrength;varying vec2 vergeCoord;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float lampSpill=texture2D(vergeLight,vergeCoord).r*vergeStrength;
   outgoingLight+=lampSpill*${amount.toFixed(2)}*(vec3(.22,.12,.038)+diffuseColor.rgb*vec3(1.5,1.1,.63));
   #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>key+'-street-spill';
 mat.needsUpdate=true;
}
for(const mat of new Set([roadsideMaterial,riverGround.material,joinedDividers.material,...smoothWestBorders.map(o=>o.material),material('#e5eff3'),material('#89cb9e'),material('#85cd93'),material('#edf5f9')]))receiveStreetLight(mat);
// Raised walkway edges receive headlights without projecting overhead lamps through the deck.
for(const mat of new Set([bridgeWalk,...ammoniaGateShoulders.map(o=>o.material)])){
 mat.onBeforeCompile=illuminateRoad;mat.customProgramCacheKey=()=>'nova-lit-shoulder';mat.needsUpdate=true;
}
// Short planted borders inside each paved island leave the lobby and turning lanes clear.
for(const {x0,x1,z0,z1,x} of officeIslands){
 for(const side of [-1,1]){
   const tx=x+side*1.59,tz=z1-.445;
   box(1.33,.057,.573,'#89cb9e',tx,.062,tz,grid);
   const sapling=tree(tx,tz,.44);sapling.position.y=.091;
   sapling.userData.plantingGround=.091;
 }
}
const riverbankTrees=[],riverbankRocks=new THREE.Group();riverbankRocks.name='Natural riverbank rocks';hydro.add(riverbankRocks);
function riverHalfWidth(p){
  const mouth=THREE.MathUtils.clamp((p.z-54)/10,0,1);
  const pool=Math.exp(-(((p.x+29.4)/5.1)**2)-(((p.z+9)/5.4)**2));
  return 1.9+3.55*pool+4*(1-Math.sqrt(1-mouth*mouth));
}
function riverbankPosition(t,side,extra){const p=river.getPointAt(t),v=river.getTangentAt(t),normal=new THREE.Vector3(-v.z,0,v.x).normalize();return p.clone().addScaledVector(normal,side*(riverHalfWidth(p)+extra));}
function riverbankCrossing(z){return z>-.8&&z<7.5||z>43&&z<52;}
function riverbankTreeClear(p){if(p.z>59||riverbankCrossing(p.z))return false;const world=new THREE.Vector3(p.x+hydro.position.x,.105,p.z);if(acceptedPlantings.some(q=>Math.hypot(q.x-world.x,q.z-world.z)<4.1))return false;for(const d of roadsideEdges(world).values())if(d<2.3)return false;for(const {b}of roadsideObstacles){if(b.min.y>2.35||b.max.y<.35)continue;if(world.x>b.min.x-1.15&&world.x<b.max.x+1.15&&world.z>b.min.z-1.15&&world.z<b.max.z+1.15)return false;}return true;}
for(let i=0;i<39;i++){if(i%12===0){await bootStep(82,'Planting the riverbanks');}const t=.035+i*.023;for(const side of[-1,1]){const p=riverbankPosition(t,side,2.25+(i%4)*.75);if(!riverbankTreeClear(p))continue;const wx=p.x+hydro.position.x,g=tree(wx,p.z,1);g.updateWorldMatrix(true,true);let bounds=new THREE.Box3().setFromObject(g),size=bounds.getSize(new THREE.Vector3());g.scale.setScalar(2.1/size.y);g.updateWorldMatrix(true,true);bounds=new THREE.Box3().setFromObject(g);size=bounds.getSize(new THREE.Vector3());const ground=.105,patch=new THREE.Mesh(new THREE.CircleGeometry(1,20),roadsideMaterial);patch.name='Riverbank grass planting bed';patch.rotation.x=-Math.PI/2;patch.scale.set(Math.max(1.18,size.x*.62+.35),Math.max(1.18,size.z*.62+.35),1);patch.position.set(wx,ground,p.z);patch.receiveShadow=true;scene.add(patch);patch.updateWorldMatrix(true,true);plantingSurfaces.push({mesh:patch,bounds:new THREE.Box3().setFromObject(patch)});g.position.y+=ground-bounds.min.y;Object.assign(g.userData,{greenFootprint:true,plantingGround:ground,riverbank:true});g.updateWorldMatrix(true,true);riverbankTrees.push(g);acceptedPlantings.push({x:wx,z:p.z});}}
const riverStoneMaterials=['#806354','#936a51','#736661'].map(color=>new THREE.MeshStandardMaterial({color,roughness:1,metalness:0,flatShading:true}));
for(const stone of riverStoneMaterials)finishMountainStone(stone,false);
for(let i=0;i<34;i++){const t=.035+i*.025,side=i%2?1:-1,p=riverbankPosition(t,side,.28+(i%3)*.20);if(p.z>59||riverbankCrossing(p.z))continue;const world=new THREE.Vector3(p.x+hydro.position.x,.1,p.z);if([...roadsideEdges(world).values()].some(d=>d<.5))continue;const count=i%4===0?2:1;for(let j=0;j<count;j++){const radius=.22+(i%4)*.07-j*.06,rock=part(new THREE.IcosahedronGeometry(radius,1),riverStoneMaterials[i%3],p.x+j*.36,.1-j*.035,p.z+j*.24,riverbankRocks);rock.scale.set(1.35,.65,.9);rock.rotation.set((i%3)*.11,i*.71,j*.18);rock.name='Riverbank stone';}}
// Straight runs and mitred corners keep the three courses flush at each bend.
{
 const corners=[[-7.53,42.6],[-12.18,42.6],[-18.12,34.68],[-18.12,31.45],[-15.9,29.23],[-1.24,29.23],[.78,31.25],[.78,40.58],[-1.24,42.6],[-5.17,42.6]]
   .map(([x,z])=>new THREE.Vector3(x,0,z));
 const spans=corners.length-1,lengths=[0],normals=[];
 for(let i=0;i<spans;i++){
  const delta=corners[i+1].clone().sub(corners[i]);
  lengths.push(lengths[i]+delta.length());
  normals.push(new THREE.Vector3(-delta.z,0,delta.x).normalize());
 }
 const mitres=corners.map((_,i)=>{
  const a=normals[Math.max(0,i-1)],b=normals[Math.min(i,spans-1)];
  return a.clone().add(b).divideScalar(1+a.dot(b));
 });
 function straightCourse(y0,y1,thickness,color,tiled=false){
  const source=new THREE.BoxGeometry(spans,y1-y0,thickness,spans,1,1);
  const {position:v,uv}=source.attributes;
  for(let i=0;i<v.count;i++){
   const k=Math.round(v.getX(i)+spans/2),off=v.getZ(i),y=v.getY(i)+(y0+y1)*.5;
   v.setXYZ(i,corners[k].x+mitres[k].x*off,y,corners[k].z+mitres[k].z*off);
   uv.setXY(i,lengths[k]/1.8,(y+.04)/.56);
  }
  const g=source.toNonIndexed();source.dispose();g.computeVertexNormals();
  const m=part(g,color,0,0,0);m.name='Energy Operations straight compound';
  m.userData.wallPathUV=true;m.userData.boundaryTile=tiled;
 }
 straightCourse(-.105,.12,.24,'#8477d6');
 straightCourse(.12,1.01,.20,'#eff8fb',true);
 straightCourse(1.01,1.105,.255,'#ff718a');
 for(const p of [corners[0],corners[spans]]){
  boundaryPost(.37,1.36,.37,'#f6fbff',p.x,.575,p.z);
  box(.42,.095,.42,'#6557f5',p.x,1.3025,p.z);
 }
}
// Single static mesh for grass and small flower clusters. Only plant inside
// the final clipped lawns, after paths and driveways have been removed.
{
 const verts=[],colors=[];let seed=4193,tufts=0,blooms=0;
 function next(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
 const shades=['#3c8853','#509d59','#68b574','#90be56','#49a876'].map(s=>new THREE.Color(s));
 const petals=['#fffdf3','#ff708a','#ffcc43','#ae87ff'].map(s=>new THREE.Color(s));
 const pollen=new THREE.Color('#ffbd2b');
 function tri(a,b,c,m,gain=1){
  verts.push(...a,...b,...c);
  for(const f of [.81,.98,1.08])colors.push(m.r*f*gain,m.g*f*gain,m.b*f*gain);
 }
 function flower(x,y,z,h,col){
  const r=.044+next()*.026,angle=next()*6.283;
  const top=[x+.026,y+h,z+.014];
  tri([x-.014,y,z],[x+.014,y,z],top,shades[0]);
  tri([x,y,z-.014],[x,y,z+.014],top,shades[0]);
  function ring(t,d,up){return [top[0]+d*Math.cos(t),top[1]+up,top[2]+d*Math.sin(t)];}
  for(let i=0;i<5;i++){
   const a=angle+i*2*Math.PI/5,tip=ring(a,r,.023);
   const l=ring(a-.57,r*.7,.01),b=ring(a+.57,r*.7,.01);
   tri(top,l,tip,col,1.12);tri(top,tip,b,col,1.14);
  }
  tri(ring(angle,r*.39,.012),ring(angle+2.094,r*.39,.012),ring(angle+4.189,r*.39,.012),pollen);
  blooms++;
 }
 function patch(x,y,z,flowers,bank=false){
  if(!bank&&(!joinedGrassContains(x,z,y)||!joinedGrassContains(x-.12,z-.12,y)||!joinedGrassContains(x+.12,z+.12,y)||!joinedGrassContains(x-.12,z+.12,y)||!joinedGrassContains(x+.12,z-.12,y)))return;
  const height=.105+next()*.106,shade=Math.floor(next()*5);
  for(let j=0;j<7;j++){
    const a=next()*Math.PI*2,dx=Math.sin(a),dz=Math.cos(a),h=height*(.5+next()*.56),w=.014+next()*.017;
    const bx=x+.043*dx,bz=z+.043*dz;
    tri([bx-w*dz,y-.006,bz+w*dx],[bx+w*dz,y-.006,bz-w*dx],[bx+h*.48*dx,y+h,bz+h*.48*dz],shades[(shade+j%3)%5]);
  }
  tufts++;
  if(!flowers)return;
  const tint=petals[Math.floor(next()*petals.length)];
  for(let j=0;j<3;j++){
   const a=j*2.094+z;
   flower(x+.075*Math.cos(a),y,z+.075*Math.sin(a),height+.048+.09*next(),tint);
  }
 }
 for(const {group} of treeModels){
  const {x,z}=group.position,y=group.userData.plantingGround;
  if(!group.parent||!Number.isFinite(y))continue;
  for(let k=0;k<19;k++){
   const angle=k*2.4+next()*.66,r=.20+next()*(group.userData.riverbank?.43:.68);
   patch(x+r*Math.sin(angle),y,z+r*Math.cos(angle),k===1||k===8||k===15&&next()<.45,group.userData.riverbank);
  }
 }
 // A sparse scatter between the trees, sampled by actual triangle area.
 for(let i=0;i<joinedIndices.length;i+=3){
   const a=3*joinedIndices[i],b=3*joinedIndices[i+1],c=3*joinedIndices[i+2],v=joinedVertices;
   const area=.5*Math.abs((v[b]-v[a])*(v[c+2]-v[a+2])-(v[c]-v[a])*(v[b+2]-v[a+2]));
   for(let j=Math.floor(area*1.62+next());j>0;j--){
     const u=Math.sqrt(next()),t=next();
     const at=k=>(1-u)*v[a+k]+u*((1-t)*v[b+k]+t*v[c+k]);
     patch(at(0),at(1),at(2),next()<.045);
   }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const turf=part(g,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,roughness:1}),0,0,0);
 receiveStreetLight(turf.material);
  turf.name='Tufts beneath roadside and river trees';turf.material.userData.inkStyle='grass';turf.castShadow=false;
 Object.assign(turf.userData,{tufts,blooms,outlineExcluded:true});
}
// Batch static opaque geometry by district and material, retaining hidden originals for bounds.
// Animated groups and transparent surfaces keep their independent transforms and draw order.
const staticBatchStats={sourceMeshes:0,renderBatches:0,drawCallsSaved:0};
function batchStaticArchitecture(){scene.updateMatrixWorld(true);const dynamic=new Set([shoreLife,officeCars,flame,airportBus,airportDropoffCar,...stationEntranceSigns.map(s=>s.pivot),...stationEscalators.map(e=>e.treads),...rotors,...captureFans,...cars.map(c=>c.group),...northRoadVehicles.map(v=>v.group),...fishingBoats.map(b=>b.group),...hydrogenTrucks,...refuellingVisits.map(v=>v.car),...freightTrains,...harbourVehicles.map(v=>v.group),...harbourParkedTrucks,...airportPlanes,...bridgeJoints,...runwayLightBulbs.map(b=>b.mesh),bridgeTerminalStub,bridgeTerminalArm,jetBridgeArm,jetBridgeCab,ammoniaShip,...harbourTugs.map(t=>t.group),...factorySmoke.map(s=>s.puff),...flowRoutes.flatMap(r=>r.pulses),...waterBubbles.map(b=>b.mesh),...waterStreaks.map(s=>s.mesh),...shoreWaves.map(w=>w.mesh),airportFlag,stationFlag,...stationClockFaces.flatMap(f=>[f.userData.hour,f.userData.minute,f.userData.second])]);const roots=new Set(Object.values(groups)),buckets=new Map();scene.traverse(mesh=>{if(!mesh.isMesh||!mesh.visible)return;let animated=false;for(let p=mesh;p;p=p.parent)if(dynamic.has(p)){animated=true;break;}if(animated){mesh.castShadow=false;return;}if(Array.isArray(mesh.material)||mesh.material.transparent||mesh.geometry.morphAttributes.position)return;const names=Object.keys(mesh.geometry.attributes).sort();if(names.some(name=>mesh.geometry.attributes[name].isInterleavedBufferAttribute))return;let owner=mesh.parent;while(owner!==scene&&!roots.has(owner))owner=owner.parent;const signature=names.map(name=>name+':'+mesh.geometry.attributes[name].itemSize+':'+mesh.geometry.attributes[name].normalized).join('|'),key=owner.uuid+':'+mesh.material.uuid+':'+mesh.castShadow+':'+mesh.receiveShadow+':'+mesh.renderOrder+':'+signature;if(!buckets.has(key))buckets.set(key,{owner,names,meshes:[]});buckets.get(key).meshes.push(mesh);});for(const {owner,names,meshes}of buckets.values()){if(meshes.length<3)continue;const inverse=owner.matrixWorld.clone().invert(),geometries=meshes.map(mesh=>mesh.geometry.clone().applyMatrix4(inverse.clone().multiply(mesh.matrixWorld))),vertexCount=geometries.reduce((n,g)=>n+g.attributes.position.count,0),indexCount=geometries.reduce((n,g)=>n+(g.index?g.index.count:g.attributes.position.count),0),geometry=new THREE.BufferGeometry();for(const name of names){const first=geometries[0].attributes[name],array=new Float32Array(vertexCount*first.itemSize);let offset=0;for(const g of geometries){array.set(g.attributes[name].array,offset);offset+=g.attributes[name].array.length;}geometry.setAttribute(name,new THREE.BufferAttribute(array,first.itemSize,first.normalized));}const index=new Uint32Array(indexCount);let indexOffset=0,vertexOffset=0;for(const g of geometries){const count=g.index?g.index.count:g.attributes.position.count;for(let i=0;i<count;i++)index[indexOffset++]=vertexOffset+(g.index?g.index.getX(i):i);vertexOffset+=g.attributes.position.count;}geometry.setIndex(new THREE.BufferAttribute(index,1));geometry.computeBoundingBox();geometry.computeBoundingSphere();// Bake any local outline segments with the same transforms as the batched vertices.
if(meshes.some(mesh=>mesh.geometry.userData.outlineProfile?.length)){
 const segments=geometry.userData.outlineProfile=[],point=new THREE.Vector3(),matrix=new THREE.Matrix4();
 for(const mesh of meshes){
  const profile=mesh.geometry.userData.outlineProfile;if(!profile)continue;
  matrix.multiplyMatrices(inverse,mesh.matrixWorld);
  for(let i=0;i<profile.length;i+=3){point.fromArray(profile,i).applyMatrix4(matrix);segments.push(point.x,point.y,point.z);}
 }
}
const batch=new THREE.Mesh(geometry,meshes[0].material);batch.castShadow=meshes[0].castShadow;batch.receiveShadow=meshes[0].receiveShadow;batch.renderOrder=meshes[0].renderOrder;batch.name='Static architecture batch';owner.add(batch);for(const mesh of meshes){mesh.visible=false;mesh.userData.staticBatchSource=true;}for(const g of geometries)g.dispose();staticBatchStats.sourceMeshes+=meshes.length;staticBatchStats.renderBatches++;}staticBatchStats.drawCallsSaved=staticBatchStats.sourceMeshes-staticBatchStats.renderBatches;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;}
await bootStep(84,'Optimizing the complete city');
// The front lamps and ground materials share the same moving positions. Project
// the two beams in city space so they cannot float above a ramp or bridge.
const drivingLights=[],drivingLevel={value:0};
const lampTransform=new THREE.Matrix4(),nose=new THREE.Vector3(),axis=new THREE.Vector3();
function registerHeadlamps(vehicle){
 const bulbs=[];
 vehicle.traverse(node=>{
  if(!node.isMesh)return;
  const paint=node.material?.color?.getHexString();
  if(['fff1be','fff2c6','faffdd','fff0be','fff5ce'].includes(paint))bulbs.push(node);
 });
 if(bulbs.length!==2)return;
 const base=bulbs[0].parent;
 const mount=bulbs[0].position.clone().lerp(bulbs[1].position,.5);
 const lamps=bulbs[0].material.clone();
 lamps.emissive.set('#ffefbb');lamps.emissiveIntensity=0;lamps.toneMapped=false;
 for(const bulb of bulbs)bulb.material=lamps;
 drivingLights.push({vehicle,base,mount,bulb:bulbs[0].position,lamps,row:drivingLights.length,beam:new THREE.Vector4(999,999,1,0)});
}
for(const v of [...cars,...northRoadVehicles,...harbourVehicles])registerHeadlamps(v.group);
for(const v of [...officeFleet,...refuellingVisits])registerHeadlamps(v.car);
for(const v of [airportDropoffCar,airportBus,...hydrogenTrucks])registerHeadlamps(v);
const beamPoses={value:drivingLights.map(l=>l.beam)};

// Index the actual perimeter solids before static meshes are merged. Reading
// the upper edges of vertical triangles also handles turns and open gates.
const beamWalls={value:null},wallCells=new Map(),wallGridSize=8;
const wallCell=(x,z)=>Math.floor(x/wallGridSize)+1024*Math.floor(z/wallGridSize);
function indexLightWalls(){
 const p=new THREE.Vector3(),q=p.clone(),r=p.clone();
 let stride=1;
 scene.updateMatrixWorld(true);
 scene.traverseVisible(mesh=>{
  if(!mesh.userData.boundaryTile&&!mesh.userData.lightPost)return;
  const {index,attributes:{position}}=mesh.geometry;
  const vertex=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
  for(let i=0;i<(index?index.count:position.count);i+=3){
   vertex(p,i);vertex(q,i+1);vertex(r,i+2);
   const tri=[p,q,r];
   for(let j=0;j<3;j++){
    const a=tri[j],b=tri[(j+1)%3],c=tri[(j+2)%3];
    if(Math.abs(a.y-b.y)>.001||a.y-c.y<.1)continue;
    const edge={x:a.x,z:a.z,u:b.x,v:b.z};
    const x0=Math.floor((Math.min(a.x,b.x)-5.1)/wallGridSize),x1=Math.floor((Math.max(a.x,b.x)+5.1)/wallGridSize);
    const z0=Math.floor((Math.min(a.z,b.z)-5.1)/wallGridSize),z1=Math.floor((Math.max(a.z,b.z)+5.1)/wallGridSize);
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
     const k=x+1024*z;
     if(!wallCells.has(k))wallCells.set(k,[]);
     stride=Math.max(stride,1+wallCells.get(k).push(edge));
    }
   }
  }
 });
 const rows=drivingLights.length;
 beamWalls.value=new THREE.DataTexture(new Float32Array(stride*rows*4),stride,rows,THREE.RGBAFormat,THREE.FloatType);
 beamWalls.value.needsUpdate=true;
}
const lampOffset=new THREE.Vector3();
function moveHeadlamps(){
 const level=streetRays.material.uniforms.strength.value;
 if(level===0&&drivingLevel.value===0)return;
 drivingLevel.value=level;
 updateTransitLights(level);
 const {data,width}=beamWalls.value.image;
 for(const {vehicle,base,mount,bulb,lamps,beam,row} of drivingLights){
  lamps.emissiveIntensity=level*2.9;
  if(!vehicle.visible||!level){beam.set(999,999,1,0);continue;}
  base.updateWorldMatrix(true,false);
  lampTransform.multiplyMatrices(cityFromStage.value,base.matrixWorld);
  nose.copy(mount).applyMatrix4(lampTransform);
  axis.set(mount.x,0,mount.z).transformDirection(lampTransform);
  const scale=Math.hypot(axis.x,axis.z)||1;
  beam.set(nose.x,nose.z,axis.x/scale,axis.z/scale);
  // One row per vehicle. Only pass segments within reach to the shader.
  const start=row*width*4;
  let pos=start+4;
  for(const e of wallCells.get(wallCell(nose.x,nose.z))||[]){
   const x=e.x-nose.x,z=e.z-nose.z,u=e.u-nose.x,v=e.v-nose.z;
   if(Math.min(x,u)>5||Math.max(x,u)<-5||Math.min(z,v)>5||Math.max(z,v)<-5)continue;
   if(Math.max(x*beam.z+z*beam.w,u*beam.z+v*beam.w)<-.01)continue;
   data[pos++]=x;data[pos++]=z;data[pos++]=u-x;data[pos++]=v-z;
  }
  data[start]=(pos-start-4)/4;
  data[start+1]=lampOffset.copy(bulb).applyMatrix4(lampTransform).distanceTo(nose);
  data[start+2]=nose.y;
 }
 beamWalls.value.needsUpdate=true;
}
// Use the same distance falloff on the bed, ties and steel rails. Do not
// project beyond the modeled track or onto the neighbouring platform.
const trainBeams={value:freightTrains.map(()=>new THREE.Vector4(0,0,1,0))};
function lightTrack(shader){
 bindCitySpace(shader);
 shader.uniforms.trainBeams=trainBeams;
 shader.vertexShader='varying vec2 trackPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
  #include <project_vertex>
  trackPoint=(cityFromStage*modelMatrix*vec4(transformed,1.)).xz;
 `);
 shader.fragmentShader=`varying vec2 trackPoint;
 uniform vec4 trainBeams[${freightTrains.length}];
 `+shader.fragmentShader.replace('#include <opaque_fragment>',`
  for(int j=0;j<${freightTrains.length};j++){
   vec4 pose=trainBeams[j];
   float d=(trackPoint.y-pose.y)*pose.z;
   float x=abs(trackPoint.x-pose.x);
   if(pose.w<=0.||x>1.7||d<=0.||d>=15.)continue;
   float width=.34+.113*d;
   float mainLobe=exp(-x*x/(width*width))*smoothstep(.4,4.2,d)*(1.-smoothstep(6.,15.,d));
   float nearLobe=exp(-pow(abs(x-.323)/(.16+.14*d),2.))*smoothstep(.3,1.8,d)*(1.-smoothstep(2.,6.,d));
   outgoingLight+=vec3(1.,.862,.62)*(.4+.86*diffuseColor.rgb)*pose.w*(.76*mainLobe+.38*nearLobe)*(1.-smoothstep(1.23,1.7,x));
  }
  #include <opaque_fragment>
 `);
}
const litTrackFinishes=new Map();
rail.traverse(mesh=>{
 if(!mesh.isMesh||!(mesh.userData.sleeper||mesh.name==='Train track ballast bed'||mesh.name.startsWith('Station rail ')))return;
 const old=mesh.material;
 if(!litTrackFinishes.has(old)){
  const lit=old.clone(),before=old.onBeforeCompile;
  lit.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);lightTrack(shader);};
  lit.customProgramCacheKey=()=>old.customProgramCacheKey()+'-rail-light';
  litTrackFinishes.set(old,lit);
 }
 mesh.material=litTrackFinishes.get(old);
});
function transitHalo(parent,color,size,x,y,z){
 const mat=dockHalo.clone();
 mat.color.set(color);mat.toneMapped=false;
 const halo=new THREE.Sprite(mat);
 halo.position.set(x,y,z);halo.scale.set(size,size,1);halo.renderOrder=4;
 halo.userData.outlineExcluded=true;parent.add(halo);
 return halo;
}
const trainOptics=freightTrains.map(train=>{
 const root=new THREE.Group();
 root.name='Leading locomotive high beams';root.visible=false;root.userData.outlineExcluded=true;
 train.add(root);
 const halos=[transitHalo(root,'#fffcf1',1.46,0,2.39,2.04)];
 for(const side of [-1,1])halos.push(transitHalo(root,'#fff5df',.72,.323*side,.927,2.83));
 const haze=new THREE.Mesh(new THREE.CylinderGeometry(.077,1.26,1,32,1,true),dockHaze.clone());
 haze.name='Rail high beam haze';haze.userData.outlineExcluded=true;haze.renderOrder=2;root.add(haze);
 return {root,halos,haze};
});
const aircraftLights=[],tipLight=jetWingStation(1,false);
for(const plane of airportPlanes){
 const lamps=new THREE.Group();lamps.name='Aircraft navigation lights';lamps.visible=false;
 lamps.userData.outlineExcluded=true;plane.add(lamps);
 for(const [name,color,x,y,z] of [
  ['Port wingtip','#ff253a',tipLight.leading,tipLight.y,-tipLight.z],
  ['Starboard wingtip','#27ff92',tipLight.leading,tipLight.y,tipLight.z],
  ['Tail light','#f5fbff',-4.94,2.954,0]
 ]){
  const core=new THREE.Mesh(new THREE.SphereGeometry(.055,12,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,toneMapped:false,depthWrite:false}));
  core.name=name;core.position.set(x,y,z);core.userData.outlineExcluded=true;
  lamps.add(core);
  const glow=transitHalo(lamps,color,.86,x,y,z);
  aircraftLights.push({lamps,core,glow});
 }
}
function updateTransitLights(level){
 for(const {lamps,core,glow} of aircraftLights){
  lamps.visible=level>.001;core.material.opacity=level;glow.material.opacity=level*.92;
 }
 for(let i=0;i<freightTrains.length;i++){
  const train=freightTrains[i],{root,halos,haze}=trainOptics[i];
  const direction=train.userData.phase==='departing'?-1:1;
  const centre=direction>0?engineZ:rearLocomotive.position.z-engineZ;
  const sourceZ=rail.position.z+train.position.z+centre+direction*2.02;
  const range=direction>0?25-sourceZ:sourceZ-northDistrictEdge;
  const intensity=train.visible?level*(train.userData.phase==='stopped'?.25:1)*
    THREE.MathUtils.smoothstep(sourceZ-northDistrictEdge,0,1.65):0;
  trainBeams.value[i].set(rail.position.x+train.position.x,sourceZ,direction,intensity);
  root.visible=intensity>.001;
  if(!root.visible)continue;
  root.position.z=centre;root.rotation.y=direction>0?0:Math.PI;
  for(const h of halos)h.material.opacity=intensity;
  // Keep the shaft inside the visible track limits, even during reversal.
  const run=Math.min(12,Math.max(.01,range-1.35)),drop=run*.18;
  haze.visible=run>1;
  haze.scale.set(run/12,Math.hypot(run,drop),run/12);
  haze.position.set(0,2.39-.5*drop,2.02+.5*run);
  haze.rotation.x=-Math.atan2(run,drop);
  haze.material.uniforms.power.value=intensity*.69;
 }
}
function illuminateRoad(shader){
 if(shader.uniforms.beamPoses)return;
 bindCitySpace(shader);
 shader.uniforms.drivingLevel=drivingLevel;
 shader.uniforms.beamPoses=beamPoses;
 shader.uniforms.beamWalls=beamWalls;
 shader.vertexShader='varying vec3 beamPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   beamPoint=(cityFromStage*modelMatrix*vec4(transformed,1.)).xyz;
 `);
 shader.fragmentShader=`varying vec3 beamPoint;
 uniform float drivingLevel;
 uniform vec4 beamPoses[${drivingLights.length}];
 uniform highp sampler2D beamWalls;
 float crossXZ(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
 bool lampBlocked(int row,int count,vec2 origin,vec2 point){
  vec2 ray=point-origin;
  for(int j=1;j<=count;j++){
   vec4 edge=texelFetch(beamWalls,ivec2(j,row),0);
   vec2 rel=edge.xy-origin;
   float d=crossXZ(ray,edge.zw);
   if(abs(d)<1.e-7)continue;
   float t=crossXZ(rel,edge.zw)/d,u=crossXZ(rel,ray)/d;
   if(t>=0. && t<=1. && u>=-.00001 && u<=1.00001)return true;
  }
  return false;
 }
 `+shader.fragmentShader.replace('#include <opaque_fragment>',`
  if(drivingLevel>.001){
   float beams=0.;
   for(int i=0;i<${drivingLights.length};i++){
    vec4 lightPose=beamPoses[i];
    vec2 delta=beamPoint.xz-lightPose.xy;
    if(dot(delta,delta)>25.)continue;
    float ahead=dot(delta,lightPose.zw);
    if(ahead<0.||ahead>4.8)continue;
    vec3 info=texelFetch(beamWalls,ivec2(0,i),0).xyz;
    float fall=info.z-beamPoint.y;
    if(fall<-.42||fall>1.65)continue;
    vec2 right=vec2(-lightPose.w,lightPose.z);
    float side=dot(delta,right),width=.085+.159*ahead,spread=info.y+.029*ahead;
    vec2 slopes=(vec2(side)-vec2(spread,-spread))/width;
    vec2 power=exp(-slopes*slopes);
    if(info.x>.5){
     vec2 offsetXZ=right*info.y;
     if(power.x>.00001&&lampBlocked(i,int(info.x),offsetXZ,delta))power.x=0.;
     if(power.y>.00001&&lampBlocked(i,int(info.x),-offsetXZ,delta))power.y=0.;
    }
    float lowBeam=smoothstep(.06,.82,ahead)*(1.-smoothstep(1.06,4.8,ahead));
    beams+=lowBeam*(power.x+power.y);
   }
   outgoingLight+=vec3(.52,.447,.292)*min(beams,1.36)*drivingLevel;
  }
  #include <opaque_fragment>
 `);
}
// One mipmapped tile supplies pigment variation at three physical scales.
function paintMiniatureSurfaces(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#808080';ctx.fillRect(0,0,256,256);
 let seed=3701;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<1100;i++){
  const x=random()*256,y=random()*256,length=5+random()*46,rise=(random()-.5)*6;
  ctx.strokeStyle=random()<.5?'rgba(244,239,224,.32)':'rgba(28,32,44,.26)';
  ctx.lineWidth=.65+random()*3.2;ctx.lineCap='round';
  for(const dx of [-256,0,256])for(const dy of [-256,0,256]){
   ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.quadraticCurveTo(x+dx+length*.5,y+dy+rise+1.6,x+dx+length,y+dy+rise);ctx.stroke();
  }
 }
 const tile=new THREE.CanvasTexture(canvas);tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
 tile.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const finishes=new Map(),paintShapes=new Map();
 // Slightly crowned sheet metal. Bake the normal roll before static parking
 // geometry is batched, keeping wheel arches, windows and panel seams intact.
 function curvedPaint(geometry){
  if(paintShapes.has(geometry))return paintShapes.get(geometry);
  const shape=geometry.clone(),{position,normal}=shape.attributes;
  const n=new THREE.Vector3(),p=new THREE.Vector3();
  for(let i=0;i<normal.count;i++){
   n.fromBufferAttribute(normal,i);
   p.fromBufferAttribute(position,i);
   p.set(.24*p.x,1.22*p.y,.38*p.z).clampScalar(-.32,.32);
   p.addScaledVector(n,-p.dot(n));
   n.add(p).normalize();normal.setXYZ(i,n.x,n.y,n.z);
  }
  paintShapes.set(geometry,shape);
  return shape;
 }
 scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const base=mesh.material,d=mesh.geometry.parameters||{};
  if(Array.isArray(base)||!base.color||base.transparent||base.map||(base.clippingPlanes?.length&&!mesh.userData.carPaint))return;
  const kind=mesh.userData.carPaint?'car':base.color.getHexString()==='38445c'?'road':
    mesh.geometry.type==='BoxGeometry'&&d.height>=1.25&&Math.max(d.width,d.depth)>=3&&!/window|glass|pane|sign/i.test(mesh.name)?'wall':null;
  if(!kind)return;
  if(kind==='car')mesh.geometry=curvedPaint(mesh.geometry);
  const key=base.uuid+kind;
  if(!finishes.has(key)){
   const roadUV=kind==='road'?'(cityFromStage*modelMatrix*vec4(position,1.)).xz':'position.xz';
   if(kind==='car'){
    // The prefiltered studio environment softens reflections even at rest.
    const finish=new THREE.MeshPhysicalMaterial({
     name:'NOVA automotive paint',color:base.color,metalness:.68,roughness:.235,
     clearcoat:1,clearcoatRoughness:.19,envMap:fanChrome.envMap,
     clippingPlanes:base.clippingPlanes,clipShadows:base.clipShadows,
     envMapIntensity:paintReflectivity*(.24+.76*dayNightState.daylight)
    });
    finish.onBeforeCompile=shader=>applyChromeFlecks(shader,fanGlitter,true);
    finish.customProgramCacheKey=()=>'nova-automotive-flakes';
    receiveStreetLight(finish,.34,false);
    automotivePaints.add(finish);finishes.set(key,finish);
    mesh.material=finish;return;
   }
   const finish=base.clone(),scale={wall:.35,road:.48}[kind],strength={wall:.8,road:.56}[kind];
   finish.onBeforeCompile=shader=>{
    bindCitySpace(shader);shader.uniforms.paintTile={value:tile};
    shader.vertexShader='varying vec2 paintUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nvec3 n=abs(normal);paintUV=(n.y>n.x && n.y>n.z ? '+roadUV+' : (n.x>n.z ? position.zy : position.xy))*'+scale.toFixed(2)+';');
    shader.fragmentShader='uniform sampler2D paintTile; varying vec2 paintUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',
     '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 + (texture2D(paintTile,paintUV).r-.50)*'+strength.toFixed(2)+';');
    if(kind==='road')illuminateRoad(shader);
   };
   finish.customProgramCacheKey=()=> 'nova-paint-'+kind;finishes.set(key,finish);
  }
  mesh.material=finishes.get(key);
 });
}
// A shared running-bond tile is projected at the same physical scale on each facade.
function applyFacadeBricks(){
 const pigment=document.createElement('canvas'),relief=document.createElement('canvas');
 for(const c of [pigment,relief]){c.width=c.height=256;}
 const paint=pigment.getContext('2d'),height=relief.getContext('2d');
 paint.fillStyle='#989898';paint.fillRect(0,0,256,256);
 height.fillStyle='#404040';height.fillRect(0,0,256,256);
 for(let row=0;row<8;row++)for(let col=-1;col<4;col++){
  const x=col*64+(row%2)*32,y=row*32,v=213+((row*17+((col+4)%4)*13)%31);
  paint.fillStyle='rgb('+[v,v,v].join(',')+')';paint.fillRect(x+1,y+1,62,30);
  paint.fillStyle='#f5f5f5';paint.fillRect(x+2,y+2,60,1);
  height.fillStyle='#a5a5a5';height.fillRect(x+1,y+1,62,30);
  height.fillStyle='#d0d0d0';height.fillRect(x+2,y+2,60,28);
 }
 const maps=[pigment,relief].map(canvas=>{
  const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return map;
 });
 const finishes=new Map();stationRearWall.userData.masonryFacade=true;
 scene.traverse(mesh=>{
  if(!mesh.userData.masonryFacade)return;
  const base=mesh.material;if(!finishes.has(base)){
   const m=base.clone();m.map=maps[0];m.bumpMap=maps[1];m.bumpScale=.024;m.roughness=.82;m.metalness=.035;
   m.name='Running bond masonry';finishes.set(base,m);
  }
  const {position,normal,uv}=mesh.geometry.attributes;
  for(let i=0;i<position.count;i++){
   const u=Math.abs(normal.getX(i))>.5?position.getZ(i)+mesh.position.z:position.getX(i)+mesh.position.x;
   uv.setXY(i,u/2.4,(position.getY(i)+mesh.position.y)/2.4);
  }
  uv.needsUpdate=true;mesh.material=finishes.get(base);
 });
}
function applyStoneFloors(){
 const stone=document.createElement('canvas');stone.width=stone.height=512;
 const ctx=stone.getContext('2d');ctx.fillStyle='#92959c';ctx.fillRect(0,0,512,512);
 // Four offset columns and four rows wrap seamlessly. Physical UV scale restores regular hexagons.
 const radiusX=512/6,radiusY=512/(4*Math.sqrt(3));
 for(let col=-1;col<=4;col++)for(let row=-1;row<=4;row++){
  const c=(col+4)%4,r=(row+4)%4,x=col*128,y=(row+(c%2)*.5)*128;
  const value=210+(c*19+r*11+c*r*3)%24;
  const shade=ctx.createLinearGradient(x-radiusX,y-radiusY,x+radiusX,y+radiusY);
  for(const [stop,v] of [[0,value+4],[1,value-4]])shade.addColorStop(stop,'rgb('+[v,v,v+1]+')');
  ctx.beginPath();
  for(let i=0;i<6;i++){const angle=i*Math.PI/3,px=x+.967*radiusX*Math.cos(angle),py=y+.967*radiusY*Math.sin(angle);if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);}
  ctx.closePath();ctx.fillStyle=shade;ctx.fill();
 }
 const map=new THREE.CanvasTexture(stone);map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const finishes=new Map();
 scene.traverse(mesh=>{
  if(!mesh.userData.stoneFloor)return;
  // Use the forecourt tile on a finer grid across the narrow entrance and office apron.
  const pitch=mesh.parent===energyOffice?1.2:1.8;
  const {position,normal,uv}=mesh.geometry.attributes;
  for(let i=0;i<position.count;i++){
   const u=position.getX(i)+mesh.position.x,v=position.getZ(i)+mesh.position.z;
   uv.setXY(i,normal.getY(i)>.9?u/pitch:.09,normal.getY(i)>.9?v/(pitch*2/Math.sqrt(3)):.09);
  }
  uv.needsUpdate=true;const base=mesh.material;
  if(!finishes.has(base)){const finish=base.clone();finish.name='Courtyard stone paving';finish.onBeforeCompile=illuminateRoad;finish.customProgramCacheKey=()=> 'nova-lit-paving';finish.color.multiplyScalar(.83);finish.map=map;finish.roughness=.94;finish.metalness=0;finishes.set(base,finish);}
  mesh.material=finishes.get(base);
 });
}
// Give glazing mounted directly on masonry an opaque reflective backing.
scene.updateMatrixWorld(true);
const facadeBounds=[];
scene.traverse(mesh=>{if(mesh.userData.masonryFacade)facadeBounds.push(new THREE.Box3().setFromObject(mesh).expandByScalar(.22));});
const glazedFinishes=new Map();
scene.traverse(mesh=>{
 const base=mesh.material,p=mesh.geometry?.parameters;
 if(!base?.isMeshPhysicalMaterial||!base.transparent||!p||Math.min(p.width??1,p.depth??1)>.15)return;
 const center=mesh.getWorldPosition(new THREE.Vector3());
 if(!facadeBounds.some(bounds=>bounds.containsPoint(center)))return;
 if(!glazedFinishes.has(base)){
  const finish=base.clone();finish.transparent=false;finish.opacity=1;finish.depthWrite=true;
  finish.color.lerp(new THREE.Color('#679db5'),.34);glazedFinishes.set(base,finish);
 }
 mesh.material=glazedFinishes.get(base);
});
// Sample each existing summit mesh directly so the roots intersect its sloping faces.
scene.updateMatrixWorld(true);
const summitRay=new THREE.Raycaster(),downward=new THREE.Vector3(0,-1,0);
const ridgeStoneGeometry=new THREE.IcosahedronGeometry(1,0);
const ridgeStoneMaterials=['#806354','#936a51','#736661'].map(color=>new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true}));
for(const finish of ridgeStoneMaterials)finishMountainStone(finish,false);
let terrainSeed=9247;function terrainRandom(){terrainSeed=(Math.imul(1664525,terrainSeed)+1013904223)>>>0;return terrainSeed/4294967296;}
const rockCandidates=[];
mountainModels.forEach(peak=>{
 peak.geometry.computeBoundingBox();const bounds=peak.geometry.boundingBox;
 const centre=peak.getWorldPosition(new THREE.Vector3()),radius=(bounds.max.x-bounds.min.x)/2;
 function sample(angle,r){
  const x=centre.x+radius*r*Math.cos(angle),z=centre.z+radius*r*Math.sin(angle);
  summitRay.set(new THREE.Vector3(x,centre.y+bounds.max.y+2,z),downward);
  const hit=summitRay.intersectObjects(mountainModels,false)[0];return hit?.object===peak?hit.point:null;
 }
 const clusters=radius<3?1:2+Math.floor(terrainRandom()*2);
 for(let c=0;c<clusters;c++){
  const angle=terrainRandom()*Math.PI*2,r=.11+terrainRandom()*.41,count=2+Math.floor(terrainRandom()*3);
  for(let i=0;i<count;i++){
   const point=sample(angle+(terrainRandom()-.5)*1.35,r+(terrainRandom()-.5)*.16);
   if(!point||(!classicPeaks&&point.y>centre.y+bounds.max.y*.69))continue;const sapling=tree(point.x,point.z,(radius<3?.3:.45)+terrainRandom()*.14);
   sapling.position.y=point.y-.085;sapling.name='Mountain ridge tree';hydro.attach(sapling);
  }
 }
 for(let i=0;i<Math.ceil(radius*1.4);i++){
  const point=sample(terrainRandom()*Math.PI*2,.18+terrainRandom()*.58);if(!point)continue;
  const size=.22+terrainRandom()*.45,stone=new THREE.Mesh(ridgeStoneGeometry,ridgeStoneMaterials[i%3]);
  stone.scale.set(size*1.25,size*.76,size);stone.rotation.set(terrainRandom(),terrainRandom()*6,terrainRandom());
  rockCandidates.push({peak,centre,radius,stone,size,angle:Math.atan2(point.z-centre.z,point.x-centre.x)});
 }
});
// Cast onto the exposed foothill or peak, including overlapping mountain shoulders.
const rockTerrain=mountainModels.slice(),rockTreeBounds=[],placedRocks=[],upperPeaks=new Set();
hydro.traverse(o=>{if(o.name==='Mountain foothill')rockTerrain.push(o);});
scene.updateMatrixWorld(true);
for(const {group} of treeModels)if(group.parent)rockTreeBounds.push(new THREE.Box3().setFromObject(group));
for(const [index,{peak,centre,radius,stone,size,angle}] of rockCandidates.entries()){
 const upper=radius>6&&upperPeaks.size<2&&!upperPeaks.has(peak);
 for(let attempt=0;attempt<14;attempt++){
  const a=angle+attempt*2.4,frac=(index*.618+attempt*.37)%1,r=radius*(upper?(classicPeaks?.10+.065*frac:.33+.12*frac):.83+.24*frac);
  const x=centre.x+r*Math.cos(a),z=centre.z+r*Math.sin(a);
  if(x< -97||x> -61&&z> -16&&z< -2||rockTreeBounds.some(b=>x>b.min.x-size&&x<b.max.x+size&&z>b.min.z-size&&z<b.max.z+size))continue;
  if(placedRocks.some(q=>Math.hypot(x-q.x,z-q.z)<size+q.size))continue;
  summitRay.set(new THREE.Vector3(x,50,z),downward);const hit=summitRay.intersectObjects(rockTerrain,false)[0];if(!hit)continue;
  const height=peak.geometry.boundingBox.max.y,level=(hit.point.y-centre.y)/height;
  if(upper?(hit.object!==peak||(classicPeaks?level<.75:level<.36||level>.66)):level>.17)continue;
  if(!upper&&roadsideRoads.some(road=>road.points.some(p=>Math.hypot(p.x-x,p.z-z)<road.halfWidth+size+.35)))continue;
  stone.position.copy(hit.point);stone.position.y-=size*(upper?.54:.34);stone.name=upper?'Embedded summit rock':'Foothill rock';
  scene.add(stone);hydro.attach(stone);placedRocks.push({x,z,size});if(upper)upperPeaks.add(peak);break;
 }
}
hydro.userData.rockPlacement={summit:upperPeaks.size,foothill:placedRocks.length-upperPeaks.size};
// The two shared industrial paths run between the factoryCompound grass strips.
for(const centreZ of [-20,10])for(const side of [-1,1]){
 let x=112+terrainRandom()*1.5;
 while(x<159){
  const z=centreZ+side*(1.5+(terrainRandom()-.5)*.20);
  if(!acceptedPlantings.some(p=>Math.hypot(p.x-x,p.z-z)<1.7)){
   const plant=tree(x,z,.65+terrainRandom()*.13);plant.position.y=-.005;plant.name='Industrial corridor tree';
   acceptedPlantings.push({x,z});
  }
  x+=1.7+terrainRandom()*1.05+(terrainRandom()<.29?2.4:0);
 }
}
function tileBoundaryWalls(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#aaa8a6';ctx.fillRect(0,0,512,256);
 for(let y=0;y<2;y++)for(let x=0;x<2;x++){
  const v=[226,238,234,222][y*2+x],g=ctx.createLinearGradient(x*256,y*128,(x+1)*256,(y+1)*128);
  g.addColorStop(0,'rgb('+[v,v,v-2]+')');g.addColorStop(1,'rgb('+[v-6,v-6,v-7]+')');
  ctx.fillStyle=g;ctx.fillRect(x*256+2,y*128+2,252,124);
 }
 const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const finishes=new Map();scene.updateMatrixWorld(true);
 scene.traverse(wall=>{
  if(!wall.userData.boundaryTile)return;
  const base=wall.material;
  if(!finishes.has(base)){const m=base.clone();m.map=map;m.roughness=.86;m.name='Large stacked boundary tiles';finishes.set(base,m);}
  if(wall.userData.wallPathUV){wall.material=finishes.get(base);return;}
  const {position,normal,uv}=wall.geometry.attributes,v=new THREE.Vector3();
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i).applyMatrix4(wall.matrixWorld);
   const along=Math.abs(normal.getX(i))>.5?position.getZ(i)+wall.position.z:position.getX(i)+wall.position.x;
   uv.setXY(i,along/1.8,(v.y+.04)/.56);
  }
  uv.needsUpdate=true;wall.material=finishes.get(base);
 });
}
tileBoundaryWalls();
indexLightWalls();
applyStoneFloors();
applyFacadeBricks();
paintMiniatureSurfaces();
// Neutral roof maps retain the district paint. Flat cassettes and folded metal
// use separate joints, with constant UVs on the soffit and fascia.
function roofSurfaceMap(folded){
 const canvas=document.createElement('canvas'),pitch=144;
 canvas.width=pitch*4;canvas.height=folded?16:pitch*4;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#aaaaaa';ctx.fillRect(0,0,canvas.width,canvas.height);
 for(let i=0;i<4;i++){
  const x=i*pitch;
  if(folded){
   // Each strip runs unbroken from the ridge to the eave.
   const fold=ctx.createLinearGradient(x,0,x+pitch,0);
   for(const [stop,c] of [[0,255],[.015,251],[.026,183],[.041,212],[.073,242],[.25,249],[.31,246],[.325,238],[.34,251],[.63,249],[.65,239],[.665,252],[.925,249],[.956,244],[.977,207],[.989,249],[1,255]]){
    fold.addColorStop(stop,'rgb('+[c,c,c]+')');
   }
   ctx.fillStyle=fold;ctx.fillRect(x,0,pitch,canvas.height);
   continue;
  }
  for(let j=0;j<4;j++){
   const y=j*pitch,v=249-((i*5+j*3+i*j)%6);
   ctx.fillStyle='#d0d0d0';ctx.fillRect(x+1,y+1,pitch-2,pitch-2);
   ctx.fillStyle='#ffffff';ctx.fillRect(x+2,y+2,pitch-5,pitch-5);
   const face=ctx.createLinearGradient(x,y,x+pitch,y+pitch);
   face.addColorStop(0,'rgb('+[v+4,v+4,v+4]+')');face.addColorStop(1,'rgb('+[v-4,v-4,v-4]+')');
   ctx.fillStyle=face;ctx.fillRect(x+4,y+4,pitch-8,pitch-8);
   // Recessed corner fasteners are only visible at close range.
   for(const u of [10,pitch-10])for(const w of [10,pitch-10]){
    ctx.fillStyle='#bcbcbc';ctx.beginPath();ctx.arc(x+u,y+w,1.6,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x+u-.35,y+w-.4,.9,0,Math.PI*2);ctx.fill();
   }
  }
 }
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
 map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return map;
}
const flatRoofSurface=roofSurfaceMap(false),standingSeamSurface=roofSurfaceMap(true);
const roofFinishes=new Map();
function tileRoof(mesh){
 const base=mesh.material,g=mesh.geometry,{position:p,normal:n}=g.attributes;
 const folded=g.type!=='BoxGeometry'||Math.abs(mesh.rotation.x)>.03||Math.abs(mesh.rotation.z)>.03;
 const key=base.uuid+(folded?'-seams':'-square');
 if(!roofFinishes.has(key)){
  const finish=base.clone();finish.map=folded?standingSeamSurface:flatRoofSurface;
  finish.name=folded?'Standing seam roof':'Square roof panels';
  finish.bumpMap=finish.map;finish.bumpScale=folded?.021:.009;
  finish.roughness=folded?.39:.56;finish.metalness=folded?.23:.09;
  roofFinishes.set(key,finish);
 }
 const uv=new THREE.BufferAttribute(new Float32Array(p.count*2),2);
 g.computeBoundingBox();const size=g.boundingBox.getSize(new THREE.Vector3());
 const tilePitch=folded?.69:.68;
 const density=mesh.userData.roofTiles==='office'?1/.15:1;
 const nx=density*Math.max(1,Math.round(size.x/tilePitch)),nz=density*Math.max(1,Math.round(size.z/tilePitch));
 for(let i=0;i<p.count;i++){
  if(n.getY(i)<.018){uv.setXY(i,.125,.125);continue;}
  if(g.type==='ConeGeometry'){
   const tangent=p.getX(i)*n.getZ(i)-p.getZ(i)*n.getX(i);
   uv.setXY(i,.125+tangent/2.4,.5);continue;
  }
  const x=(p.getX(i)-g.boundingBox.min.x)/size.x,z=(p.getZ(i)-g.boundingBox.min.z)/size.z;
  // Centre fractional edge tiles on the office roofs.
  uv.setXY(i,(x*nx+(Math.ceil(nx)-nx)/2)/4,folded?.5:(z*nz+(Math.ceil(nz)-nz)/2)/4);
 }
 g.setAttribute('uv',uv);mesh.material=roofFinishes.get(key);
}
scene.traverse(mesh=>{if(mesh.userData.roofTiles||mesh.userData.factoryRoof)tileRoof(mesh);});

// Keep the fleet finishes independent of building shaders and city-wide paint materials.
for(const vessel of [ammoniaShip,...harbourTugs.map(t=>t.group),...fishingBoats.map(b=>b.group)])vessel.userData.novaVessel=true;
for(const glazing of [shipWindowMaterial,marineCabWindowMaterial]){glazing.color.set('#97c9cf');glazing.emissive.set('#55e8cf');glazing.roughness=.18;}
shipWindowMaterial.color.set('#2d5167');
batchStaticArchitecture();
// Hydrogen export header and distribution mains. Each branch inherits the
// distance at its tee so the same moving front continues into both pipes.
const hydrogenDistribution = new THREE.Group();
hydrogenDistribution.name = 'Hydrogen distribution pipelines';
scene.add(hydrogenDistribution);
const hydrogenTravel = {value: 0};
const hydrogenSpeed = 1.404; // Scene units per second along every branch.
const pipeShell = clearPipeGlass;pipeShell.color.set('#addbff');
// Let the animated gas and bubbles inside the jacket pass the depth test.
pipeShell.transmission = 0;
pipeShell.transparent = true;
pipeShell.opacity = .32;
pipeShell.roughness = .24;
pipeShell.clearcoat = .35;
pipeShell.depthWrite = false;
pipeShell.side = THREE.FrontSide;
const flowingHydrogen = new THREE.MeshStandardMaterial({
  color: '#388cc5', emissive: '#237cae', emissiveIntensity: .32,
  transparent: true, opacity: .51, depthWrite: false,
  roughness: .41, metalness: .1
});
pipeShell.userData.distributionFinish = flowingHydrogen.userData.distributionFinish = true;
function softenPipeSilhouette(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
    diffuseColor.a *= smoothstep(.04, .79, facing);
    #include <opaque_fragment>`);
}
const jointPoses = [];
const bubbleRoutes = [];
const pipeAxis = new THREE.Vector3(0,0,1);
const distributionScale = detailedPlant ? .6 : 1;
function distributionRun(name, source, waypoints, nominalRadius) {
  const radius = nominalRadius * distributionScale;
  const coords = source ? [source.end,...waypoints] : waypoints;
  const curve = roundedPipeCentreline(coords, 1.35);
  const length = curve.getLength(), offset = source?.distance || 0;
  const end = coords.at(-1);
  // Buried mains only carry distance and connectivity for the downstream animation.
  if(coords.every(point=>point[1]<-1)) return {end,distance:offset+length};
  const segments = Math.max(60,Math.ceil(length*12));
  bubbleRoutes.push({samples:curve.getSpacedPoints(segments),length,offset,radius});
  const shell = new THREE.Mesh(smoothPipeGeometry(curve,radius*1.09),pipeShell);
  shell.name = name + ' · clear jacket';
  shell.renderOrder = 3;
  shell.userData.outlineExcluded = true;
  const geometry = smoothPipeGeometry(curve,radius*.79);
  const uv = geometry.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setX(i,offset+length*uv.getX(i));
  const flow = new THREE.Mesh(geometry,flowingHydrogen);
  flow.renderOrder = 1;
  flow.name = name + ' · hydrogen flow';
  flow.userData.outlineExcluded = true;
  hydrogenDistribution.add(shell,flow);
  const count = Math.max(1,Math.ceil(length/24));
  for(let i=0;i<=count;i++){
    const t = i/count;
    const orientation = new THREE.Quaternion().setFromUnitVectors(pipeAxis,curve.getTangentAt(t));
    jointPoses.push(new THREE.Matrix4().compose(curve.getPointAt(t),orientation,
      new THREE.Vector3(radius,radius,radius)));
  }
  return {end:coords.at(-1),distance:offset+length};
}

const buriedY=-2.4;
function hydrogenStation(name,x,z,controlSide=1,inletSide=-1){
  const unit=new THREE.Group();
  unit.name=name+' hydrogen connection point';
  unit.position.set(x,.18,z);
  if(inletSide===1)unit.rotation.y=Math.PI;
  hydrogenDistribution.add(unit);
  box(2.7,.13,2.18,'#a9bec7',-.43,.065,.33*controlSide,unit);
  // Motor, shaft coupling and compressor share a shaft aligned with the tank inlet.
  for(const [cx,r,length,color] of [[-1.19,.25,.57,'#337e91'],[-.79,.13,.26,'#9eb8c3'],[-.55,.30,.32,'#77abb8']]){
    const body=cyl(r,length,color,cx,.87,0,unit);
    body.rotation.z=Math.PI/2;
    box(length*.74,.48,r*.98,'#91a9af',cx,.39,0,unit);
  }
  for(let i=0;i<5;i++)cyl(.27,.029,'#457785',-1.41+i*.10,.87,0,unit).rotation.z=Math.PI/2;
  const vessel=softEndedTank(.45,.94,storageSilver,0,1.02,0,unit);
  vessel.name='Hydrogen buffer vessel';
  for(const y of[.55,1.49]){
    const head=part(new THREE.SphereGeometry(.45,32,16),'#abcbd4',0,y,0,unit);
    head.scale.y=.44;
  }
  for(const x of[-.25,.25])box(.12,.42,.18,'#7695a1',x,.34,0,unit);
  cyl(.457,.085,'#47aebe',0,1.16,0,unit);
  cyl(.22,.18,'#8baab6',0,1.65,0,unit);
  box(1.22,1.21,.67,'#dae8e9',-.48,.75,1.02*controlSide,unit);
  box(1.32,.08,.76,'#487f91',-.48,1.39,1.02*controlSide,unit);
  const faceZ=1.365*controlSide;
  box(.51,.34,.036,'#346477',-.66,.85,faceZ,unit);
  box(.36,.17,.043,'#84cfce',-.66,.875,faceZ+.018*controlSide,unit);
  for(const [i,color] of ['#61ac81','#eac26a'].entries())
    box(.075,.075,.045,color,-.21+i*.13,.83,faceZ+.019*controlSide,unit);
  const sign=industrialSign('H₂ CONTROL',1.18,{maxHeight:.24});
  const plate=mountedNameboard(sign,unit,-.48,1.19,1.355*controlSide,0,.048);
  plate.rotation.y=controlSide<0?Math.PI:0;
  { // Open-sided rain shelter over each hydrogen connection point.
    const roofZ=.22*controlSide;
    for(const px of [-2.08,.83])for(const pz of [-1.19,1.19])
      box(.11,2.76,.11,'#658b98',px,1.38,roofZ+pz,unit);
    box(3.04,.76,.1,'#d7e6e8',-.625,.38,roofZ+1.19,unit);
    for(const side of [-1,1]){
      const panel=box(3.29,.09,1.46,'#62a7b6',-.625,2.93,roofZ+side*.67,unit);
      panel.rotation.x=side*.24;tileRoof(panel);
    }
    for(const zEdge of [roofZ-1.19,roofZ+1.19]){
      beam([-2.10,2.74,zEdge],[.85,2.74,zEdge],.055,'#587682',unit);
      // Seat the sign below the projecting eave on a continuous metal rail.
      box(2.66,.18,.075,'#587682',-.625,2.64,zEdge-Math.sign(zEdge-roofZ)*.0375,unit);
      for(const [px,inward] of [[-2.08,1],[.83,-1]])
        beam([px,2.32,zEdge],[px+.42*inward,2.74,zEdge],.038,'#658591',unit);
    }
    for(const px of [-2.08,.83]){
      for(const side of [-1,1])beam([px,2.76,roofZ+side*1.19],[px,3.05,roofZ],.045,'#587682',unit);
    }
    const fascia=industrialSign('HYDROGEN SUPPLY STATION',3.16,{maxHeight:.42});
    mountedNameboard(fascia,unit,-.625,2.55,roofZ+1.19,0,.178);
    mountedNameboard(fascia,unit,-.625,2.55,roofZ-1.19,Math.PI,.178);
  }
  return [x,1.92,z];
}
const sourceTop=hydrogenStation('Electrolyser outlet',51.5,-14.25);
const sourceInlet=distributionRun('Electrolyser supply',null,[[44.24,1.55,-14.25],[48.3,1.55,-14.25],[49.1,1.05,-14.25],[50.06,1.05,-14.25]],.42);
const outlet=distributionRun('Electrolyser outlet',{end:sourceTop,distance:sourceInlet.distance+1.65},[
  [51.5,2.12,-14.25],[53.6,2.12,-14.25],[53.6,buriedY,-14.25]
],.42);
cyl(.58,.16,'#8da7af',53.6,.23,-14.25,hydrogenDistribution);
function buriedMain(name,source,x,z,radius){
  return distributionRun(name,source,[[x,buriedY,z]],radius);
}
function entranceConnector(name,source,x,z,wallPath){
  const centre=x+2.03;
  const inletSide=centre<44.24&&name!=='Aviation hub'?1:-1;
  const feedX=centre+2.03*inletSide;
  const inlet=buriedMain(name+' underground branch',source,feedX,z,.38);
  const riser=distributionRun(name+' entrance riser',inlet,[[feedX,1.05,z],[centre+1.41*inletSide,1.05,z]],.38);
  const top=hydrogenStation(name,x+2.03,z,(name==='Hydrogen fuel station'?-1:1)*-inletSide,inletSide);
  distributionRun(name+' side-wall feed',{end:top,distance:riser.distance+1.65},wallPath,.30);
  const [ex,ey,ez]=wallPath.at(-1);
  const previous=wallPath.at(-2);
  const direction=new THREE.Vector3(ex-previous[0],0,ez-previous[2]).normalize();
  const flange=cyl(.39,.12,'#92afbf',ex-direction.x*.08,ey,ez-direction.z*.08,hydrogenDistribution);
  flange.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);

}
const storage=buriedMain('Storage manifold',outlet,57.35,-17.75,.48);
distributionRun('Storage connection',storage,[[55.94,buriedY,-17.75],[55.94,1.55,-17.75]],.42);
entranceConnector('Aviation hub',storage,33.70,-35.1,[[35.73,2.12,-35.1],[37.27,2.12,-35.1]]);
const header=buriedMain('Main distribution header',outlet,57.35,25,.55);
const west=buriedMain('West distribution header',header,48,25,.42);
entranceConnector('Carbon capture plant',header,52.17,29.6,[[54.2,2.12,29.6],[54.2,2.12,35.6],[45.5,2.12,35.6]]);
entranceConnector('Power station',header,52.17,8.3,[[54.2,2.12,8.3],[54.2,2.12,15.35],[45.5,2.12,15.35]]);
entranceConnector('Hydrogen fuel station',west,22.87,27.3,[[24.9,2.12,27.3],[11.5,2.12,27.3]]);
const coast=buriedMain('Coastal distribution main',header,57.35,50.95,.5);
entranceConnector('Ammonia plant',coast,54.67,54.4,[[56.70,2.12,54.4],[58.52,2.12,54.4]]);
const east=buriedMain('Eastern distribution main',coast,106.9,29.1,.46);
entranceConnector('Oil refinery',east,110.1,41.8,[[112.13,2.12,41.8],[124.4,2.12,41.8],[124.4,2.12,41.1]]);
const works=buriedMain('Steel district main',east,106.9,.9,.41);
entranceConnector('Steel processing plant',works,110.1,5.73,[[112.13,2.12,5.73],[125.4,2.12,5.73],[125.4,2.12,5]]);
entranceConnector('Steel plant',works,110.1,-24.55,[[112.13,2.12,-24.55],[125.4,2.12,-24.55],[125.4,2.12,-27.5]]);
const pipeCollars = new THREE.InstancedMesh(new THREE.TorusGeometry(1.015,.14,8,20),
  new THREE.MeshStandardMaterial({color:'#eff6ff',roughness:.31,metalness:.12}),jointPoses.length);
jointPoses.forEach((matrix,i)=>pipeCollars.setMatrixAt(i,matrix));
pipeCollars.name = 'Distribution pipe couplings';
hydrogenDistribution.add(pipeCollars);
// Pale ceramic sleeves frame the uninterrupted blue run coming out of the hall.
for(const x of [44.40]){
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.63,.63,.24,40,1,true),pipeCollars.material);
  cuff.rotation.z=Math.PI/2;
  cuff.scale.set(distributionScale,1,distributionScale);
  cuff.position.set(x,1.55,-14.25);
  hydrogenDistribution.add(cuff);
}
// A soft contact shadow anchors the low outlet run to the plant slab.
const outletShadow = new THREE.Mesh(new THREE.PlaneGeometry(12.9,2.5*distributionScale),
  new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;
      void main(){
        float across=(vUv.y-.5)*2.;
        float ends=smoothstep(0.,.09,vUv.x)*(1.-smoothstep(.91,1.,vUv.x));
        gl_FragColor=vec4(.08,.19,.38,.25*exp(-3.8*across*across)*ends);
        #include <colorspace_fragment>
      }`}));
outletShadow.rotation.x=-Math.PI/2;
outletShadow.position.set(50.3,.174,-14.57);
outletShadow.userData.outlineExcluded=true;
hydrogenDistribution.add(outletShadow);
// The bubble stream uses distance from the plant so branches inherit the
// timing of their parent pipe. Sample the elbows once, then interpolate.
function createHydrogenBubbles(routes) {
  const spacing = 5.2;
  const beads = [{offset: 0, size: .76}, {offset: 1.08, size: .49}, {offset: 3.12, size: .64}];
  const capacity = routes.reduce((n,r) => n + (Math.ceil(r.length/spacing)+1)*beads.length, 0);
  const positions = new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage);
  const diameters = new THREE.BufferAttribute(new Float32Array(capacity),1).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',positions);
  geometry.setAttribute('bubbleDiameter',diameters);
  const material = new THREE.PointsMaterial({
    color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false
  });
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float bubbleDiameter;\n' + shader.vertexShader.replace(
      'gl_PointSize = size;', 'gl_PointSize = size * bubbleDiameter * length(modelMatrix[0].xyz) * projectionMatrix[1][1];');
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_particle_fragment>', `
      vec2 p = gl_PointCoord*2.-1.;
      float r = length(p);
      if (r >= 1.) discard;
      float glow = exp(-3.8*r*r) * (1.-smoothstep(.78,1.,r));
      diffuseColor.rgb = mix(vec3(.70,.88,.96),vec3(.97,.99,1.),glow);
      diffuseColor.a *= .62*glow;`);
  };
  const particles = new THREE.Points(geometry,material);
  particles.name = 'White hydrogen bubbles';
  particles.frustumCulled = false;
  particles.renderOrder = 2;
  particles.userData.outlineExcluded = true;
  hydrogenDistribution.add(particles);
  return function update(travel) {
    let count = 0;
    for (const {samples,length,offset,radius} of routes) {
      for (const bead of beads) {
        const start = THREE.MathUtils.euclideanModulo(travel + bead.offset - offset, spacing);
        for (let distance=start; distance<length; distance+=spacing) {
          const u = distance/length*(samples.length-1);
          const index = Math.min(Math.floor(u),samples.length-2);
          const a = samples[index], b = samples[index+1], t = u-index;
          positions.setXYZ(count,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
          diameters.setX(count++,2.32*radius*bead.size);
        }
      }
    }
    geometry.setDrawRange(0,count);
    positions.needsUpdate = diameters.needsUpdate = true;
  };
}
const updateHydrogenBubbles = createHydrogenBubbles(bubbleRoutes);
updateHydrogenBubbles(0);


await bootStep(87,'Preparing the interactive world');
// Cardinal markers sit at the midpoints of the actual expanded map perimeter.
const mapEdges={west:floor.position.x-floor.geometry.parameters.width/2,east:floor.position.x+floor.geometry.parameters.width/2,north:floor.position.z-floor.geometry.parameters.depth/2,south:floor.position.z+floor.geometry.parameters.depth/2};
const compassPoints=[{label:'North',x:floor.position.x,z:mapEdges.north},{label:'South',x:floor.position.x,z:mapEdges.south},{label:'East',x:mapEdges.east,z:floor.position.z},{label:'West',x:mapEdges.west,z:floor.position.z}];
for(const point of compassPoints){const el=document.createElement('div');el.className=point.y?'direction-marker building-target':'direction-marker';el.textContent=point.label;el.setAttribute('aria-label',point.label+' map edge');document.querySelector('#labels').appendChild(el);point.el=el;}
function placeScreenLabel(el,x,y,centered=false,dt=1/60){if(el._screenX===undefined||Math.hypot(x-el._screenX,y-el._screenY)>100){el._screenX=x;el._screenY=y;}else{const alpha=1-Math.exp(-24*Math.max(0,dt));el._screenX+=(x-el._screenX)*alpha;el._screenY+=(y-el._screenY)*alpha;}const sx=Math.round(el._screenX*100)/100,sy=Math.round(el._screenY*100)/100;if(el._drawX===sx&&el._drawY===sy)return;el._drawX=sx;el._drawY=sy;el.style.left='0px';el.style.top='0px';el.style.transform=`translate3d(${sx}px,${sy}px,0) translate(${el.dataset?.inlineLabel?'-31px':'-50%'},${centered?'-50%':'-100%'})`;}
function separateLocationBadges(){
 const occupied=[];
 for(const z of zones){
  const el=z.el;if(el===activeLocationBadge?.node||el.parentElement?.id!=='labels'){el.style.translate='';continue;}
  const x=el._drawX,y=el._drawY;if(el.style.display==='none'||!Number.isFinite(x)||x<0||x>innerWidth||y<0||y>innerHeight)continue;
  const w=el.offsetWidth,h=el.offsetHeight,left=x-31,right=left+w;
  const adjacent=occupied.filter(b=>left<b.right+5&&right>b.left-5);
  const options=[y,...adjacent.flatMap(b=>[b.top-5,b.bottom+h+5])];
  let best=y,cost=Infinity;
  for(const bottom of options){
   const top=bottom-h;if(top<1||bottom>innerHeight-1||adjacent.some(b=>top<b.bottom+4.9&&bottom>b.top-4.9))continue;
   if(Math.abs(bottom-y)<cost){cost=Math.abs(bottom-y);best=bottom;}
  }
  el.style.translate='0 '+Math.round(best-y)+'px';occupied.push({left,right,top:best-h,bottom:best});
 }
}
function updateDirections(dt=1/60){for(const p of compassPoints){const pos=new THREE.Vector3(p.x,p.y??.15,p.z).project(camera);placeScreenLabel(p.el,(pos.x*.5+.5)*innerWidth,(-pos.y*.5+.5)*innerHeight,true,dt);p.el.style.display=pos.z>1||pos.z< -1?'none':'';}}
// Outline view shares the scene and follows existing moving objects.
// The two higher circuits clear the stacks. Smaller birds follow the tree lines below.
const cityBirds=[];
{
 const path=points=>new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),true,'centripetal');
 const coast=path([[5,5.5,49],[14,5.1,51],[26,5.7,49.8],[29,6.5,43],[24,7.9,36],[13,7.2,35],[5.6,6.2,39]]);
 const works=path([[106,6.3,-44],[107,6.7,-32],[112,5.6,-24],[120,5.1,-21],[129,6.5,-23.5],[124,10.6,-31],[116,8,-44],[109,6.6,-49]]);
 const skyline=path([[102,14,-22],[115,13,-35],[120,12.5,-48],[135,12,-51],[156,14,-46],[156,15,-25],[144,14,-14],[124,13,-17]]);
 const estuary=path([[-14,12,50],[2,11,39],[14,10.4,32],[34,12,35],[43,13.5,48],[28,10.5,58],[4,11,61]]);
 const feather=color=>new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.88,flatShading:true});
 const brown=feather('#674133'),soot=feather('#392b32'),bone=feather('#fff4dc');
 const slate=feather('#233d5c'),cobalt=feather('#366183'),rust=feather('#e08b61');
 const form=new THREE.IcosahedronGeometry(1,1);
 const seaGrey=feather('#a5b9cc'),wingBlack=feather('#24364c'),seaWhite=feather('#fffdf5');
 function bird(route,phase,trips,size,large=false,offset=0,flock=null){
  const body=new THREE.Group(),wings=[];
  body.name=flock?'Fishing boat gull':large?'Soaring eagle':'Treetop swallow';
  body.scale.setScalar(size);scene.add(body);
  const plumage=flock?seaWhite:large?brown:slate,tip=large?soot:cobalt;
  function oval(c,x,y,z,sx,sy,sz){
   const m=part(form,c,x,y,z,body);m.scale.set(sx,sy,sz);
  }
  // Forward is local +Z. Each feather panel has its own shoulder or wrist pivot.
  function panel(parent,c,side,points){
   const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(side*x,-z)));
   const face=new THREE.ShapeGeometry(shape);face.rotateX(-Math.PI/2);
   return part(face,c,0,0,0,parent);
  }
  oval(plumage,0,.01,0,.118,.112,.365);
  oval(flock?seaWhite:large?bone:slate,0,.068,.29,.096,.091,.133);
  if(!large&&!flock)oval(bone,0,-.047,.06,.102,.081,.251);
  const bill=part(new THREE.ConeGeometry(.047,.14,6),(large||flock)?'#efaa39':rust,0,.049,.445,body);
  bill.rotation.x=Math.PI*.55;
  for(const side of [-1,1]){
   if(large||flock)oval('#262433',side*.082,.084,.339,.017,.018,.018);
   panel(body,flock?seaWhite:large?bone:slate,side,(large||flock)?[[0,-.18],[.079,-.21],[.151,-.478],[.065,-.505],[0,-.509]]:[[0,-.18],[.056,-.17],[.195,-.58],[0,-.346]]);
   const arm=new THREE.Group(),hand=new THREE.Group();
   arm.position.set(.072*side,.047,.015);body.add(arm);
   hand.position.set(.463*side,.005,0);arm.add(hand);
   if(flock){
    // The gull's longer swept wing has a pale mantle and dark primary feathers.
    panel(arm,seaGrey,side,[[0,.14],[.18,.183],[.464,.153],[.464,-.13],[.17,-.173],[0,-.149]]);
    panel(hand,seaGrey,side,[[0,.153],[.23,.126],[.371,.019],[.285,-.13],[0,-.13]]);
    panel(hand,wingBlack,side,[[.371,.019],[.57,-.171],[.451,-.12],[.533,-.205],[.402,-.15],[.462,-.207],[.285,-.13]]);
   }else{
    panel(arm,plumage,side,[[0,.146],[.25,.2],[.465,.162],[.465,-.15],[.20,-.209],[0,-.166]]);
   panel(hand,tip,side,large?
    [[0,.163],[.23,.13],[.478,.062],[.272,.04],[.513,-.026],[.278,-.041],[.485,-.121],[.254,-.102],[.417,-.19],[.215,-.157],[.307,-.226],[.106,-.2],[0,-.148]]:
    [[0,.162],[.235,.064],[.504,-.22],[.155,-.159],[0,-.15]]);
   }
   wings.push({arm,hand,side});
  }
  cityBirds.push({body,wings,route,phase,trips,large,offset,flock});
 }
 bird(coast,.04,7,.345);bird(coast,.068,7,.38,false,.62);bird(coast,.015,7,.33,false,-.43);
 bird(works,.22,6,.37);bird(works,.253,6,.34,false,.65);
 bird(skyline,.21,4,1.05,true);bird(estuary,.36,4,.96,true);

 // Separate tracks follow each fishing launch's drift, independent of hull roll and yaw.
 // Stagger each pair behind its leader so the flock opens out on the longer glides.
 const runs=[
  [[-3.85,5.35,.65],[-2,4.96,-1.65],[1.1,5.36,-2.21],[3.72,6.12,-.4],[2.76,6.52,1.74],[.1,6.01,2.3]],
  [[3.6,5.35,-.2],[2.06,5.04,-2.7],[-1.27,5.68,-2.35],[-3.55,6.1,.16],[-1.87,5.73,2.22],[1.86,5.12,2.17]],
  [[-3.68,6.12,-1.55],[-.72,5.47,-2.24],[2.83,5.28,-.95],[3.83,5.9,1.37],[1.23,6.49,2.6],[-2.47,6.87,1.41]]
 ];
 const formation=[[0,0,0,.612],[1.62,-.94,.38,.55],[3.24,1.01,-.26,.59]];
 fishingBoats.forEach(({group},i)=>{
  const route=path(runs[i]),length=route.getLength();
  for(const [k,[lag,side,lift,scale]] of formation.slice(0,[2,3,3][i]).entries()){
   const phase=(1+[.14,.48,.78][i]-lag/length)%1;
   bird(route,phase,[13,11,12][i],scale,false,side,{group,lift,beat:k*1.27+i*2.09});
  }
 });

}
function updateBirds(seconds){
 const tau=2*Math.PI,cycle=seconds/128;
 for(const {body,wings,route,phase,trips,large,offset,flock} of cityBirds){
  const u=(phase+cycle*trips)%1;
  const heading=route.getTangentAt(u),ahead=route.getTangentAt((u+.018)%1);
  const turn=heading.z*ahead.x-heading.x*ahead.z;
  const rhythm=flock?tau*cycle*264+flock.beat:tau*(phase*11+cycle*(large?156:393));
  const flapping=THREE.MathUtils.smoothstep(Math.sin(tau*(cycle*(large?13:32)+phase*9)),large?.54:-.72,.94);
  const sweep=flock?.63*THREE.MathUtils.smoothstep(Math.sin(tau*cycle*24+flock.beat),-.36,.86):(large?.47:.78)*flapping;
  route.getPointAt(u,body.position);
  if(flock){
   // Scale the loop about the boat so inward offsets never fold over in tight turns.
   const spread=1+offset*(.105+.012*Math.sin(cycle*tau*17+flock.beat));
   body.position.x=flock.group.position.x+body.position.x*spread;
   body.position.z=flock.group.position.z+body.position.z*spread;
  }else{
   body.position.x+=offset*heading.z;
   body.position.z-=offset*heading.x;
  }
  body.position.y+=(flock?flock.lift:offset*.38)+.10*Math.sin(tau*(cycle*31+phase*13))-.056*sweep*Math.sin(rhythm);
  body.rotation.set(-Math.asin(heading.y),Math.atan2(heading.x,heading.z),-THREE.MathUtils.clamp(turn*1.23,-.59,.59),'YXZ');
  for(const {arm,hand,side} of wings){
   arm.rotation.z=side*(.142+sweep*Math.sin(rhythm));
   hand.rotation.z=side*(-.113+.51*sweep*Math.sin(rhythm-.87));
  }
 }
}
updateBirds(0);
const outlineMovingRoots=new Set([...cityBirds.map(b=>b.body),shoreLife,officeCars,flame,...stationEntranceSigns.map(s=>s.pivot),...stationEscalators.map(e=>e.treads),...rotors,...captureFans,...cars.map(c=>c.group),...northRoadVehicles.map(v=>v.group),...fishingBoats.map(b=>b.group),...hydrogenTrucks,...refuellingVisits.map(v=>v.car),...freightTrains,...harbourVehicles.map(v=>v.group),...harbourParkedTrucks,...airportPlanes,...bridgeJoints,...runwayLightBulbs.map(b=>b.mesh),bridgeTerminalStub,bridgeTerminalArm,jetBridgeArm,jetBridgeCab,ammoniaShip,...harbourTugs.map(t=>t.group),...factorySmoke.map(s=>s.puff),...flowRoutes.flatMap(r=>r.pulses),...waterBubbles.map(b=>b.mesh),...waterStreaks.map(s=>s.mesh),...shoreWaves.map(w=>w.mesh),airportFlag,stationFlag,...stationClockFaces.flatMap(f=>[f.userData.hour,f.userData.minute,f.userData.second])]);
for(const source of factorySmoke)source.puff.userData.outlineExcluded=true;
for(const node of[...flowRoutes.flatMap(r=>r.pulses),...waterBubbles.map(b=>b.mesh),...waterStreaks.map(s=>s.mesh),airportFlag,stationFlag,lightPools])node.userData.outlineExcluded=true;
// Apply to the actual sign materials, including clones used by animated vehicles.
const styledSigns=new Set();
scene.traverse(object=>{for(const mat of [].concat(object.material||[])){
 const drawing=signLineMaps.get(mat.map);if(!drawing||styledSigns.has(mat))continue;styledSigns.add(mat);mat.userData.inkStyle='text';
 const previous=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey();
 mat.transparent=true;
 mat.onBeforeCompile=(shader,renderer)=>{previous(shader,renderer);shader.uniforms.sketchBlend=sketchBlend;shader.uniforms.signDrawing={value:drawing};
 shader.fragmentShader='uniform float sketchBlend;uniform sampler2D signDrawing;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor=mix(diffuseColor,texture2D(signDrawing,vMapUv),sketchBlend);if(diffuseColor.a<.018)discard;').replace('#include <alphatest_fragment>','if(sketchBlend<.001){\n#include <alphatest_fragment>\n}');};
 mat.customProgramCacheKey=()=>key+'-line-sign';
}});
// Preserve the blue and green components of NOVA pink in low light. Match
// painted surfaces as well as individual bands and petals on mixed-color meshes.
const pinkFinishes=new Set(),pinkSwatches=new Set([0xff718a,0xff708a,0xcc7d90,0xe38b87]);
const rosyRock=new Set([rockMaterial,...riverStoneMaterials,...ridgeStoneMaterials]);
scene.traverse(mesh=>{
 if(!mesh.isMesh)return;
 for(const mat of [].concat(mesh.material)){
  if(!mat?.isMeshStandardMaterial||pinkFinishes.has(mat))continue;
  const stone=rosyRock.has(mat);
  const stripe=mat===turbineStripe;
  const mask=stripe||mat.userData.inkStyle==='grass';
  if(!stone&&!mask&&!pinkSwatches.has(mat.color.getHex()))continue;
  pinkFinishes.add(mat);
  const before=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey();
  mat.onBeforeCompile=(shader,r)=>{
   before(shader,r);shader.uniforms.pinkNight=pinkNight;
   shader.fragmentShader='uniform float pinkNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float pigment=smoothstep(.04,.29,diffuseColor.r-max(diffuseColor.g,diffuseColor.b));
    float shade=1.-smoothstep(.22,.7,outgoingLight.r);
    outgoingLight+=pinkNight*pigment*${stripe?'vec3(1.24,.072,.214)':stone?'shade*vec3(.024,.020,.034)':'shade*vec3(.142,.068,.115)'};
    #include <opaque_fragment>
   `);
  };
  mat.customProgramCacheKey=()=>key+(stripe?'-nova-wind-glow':stone?'-nova-rose-stone':'-nova-rose');
 }
});
const wireframeView=globalThis.createAtlasWireframe?.(THREE,scene,outlineMovingRoots,camera);
function scheduleOutlinePreparation(){
 if(document.body.classList.contains('world-loading')||document.body.classList.contains('world-revealing')){
  setTimeout(scheduleOutlinePreparation,350);return;
 }
 if(window.requestIdleCallback)requestIdleCallback(()=>wireframeView?.prepare(),{timeout:900});
 else setTimeout(()=>wireframeView?.prepare(),0);
}
setTimeout(scheduleOutlinePreparation,350);
function updateSceneViewButton(){const button=document.querySelector('#day-night'),labels={day:'Day view',night:'Night view',wireframe:'Wireframe view'},next={day:'night',night:'wireframe',wireframe:'day'}[sceneView];button.dataset.view=sceneView;button.dataset.nextView=next;const activeIcon={day:'sun-icon',night:'moon-icon',wireframe:'wireframe-icon'}[next];for(const icon of button.querySelectorAll?.('svg')??[]){if(icon.classList.contains(activeIcon))icon.removeAttribute('hidden');else icon.setAttribute('hidden','');}button.setAttribute('aria-label','Switch to '+labels[next]);button.title='Switch to '+labels[next];button.disabled=sceneViewSwitching;button.setAttribute('aria-busy',String(sceneViewSwitching));if(button.nextElementSibling)button.nextElementSibling.textContent=sceneViewSwitching&&wireframeView?.state.preparing?'Preparing…':labels[next];}
async function setSceneView(mode){
 if(!['day','night','wireframe'].includes(mode)||sceneViewSwitching)return;
 sceneViewSwitching=true;sceneView=mode;updateSceneViewButton();
 try{
  if(mode==='night')wireframeView?.prepare().catch(console.error);
  if(mode==='wireframe')await wireframeView?.prepare();
  const target=mode==='night'?0:1,from=dayNightState.daylight,fromSketch=sceneSketchMix,targetSketch=mode==='wireframe'?1:0;
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1350;
  let previous=null,elapsed=0;
  function progress(now){
   if(previous!==null)elapsed+=Math.min(65,Math.max(0,now-previous));
   previous=now;return duration?Math.min(1,elapsed/duration):1;
  }
  lightingBlend=from;lightingOverride=mode==='night'?'night':'day';
  const lighting=new Promise(resolve=>{
   function frame(now){
    const t=progress(now),k=t*t*(3-2*t);
    sceneSketchMix=THREE.MathUtils.lerp(fromSketch,targetSketch,k);sketchBlend.value=sceneSketchMix;
    lightingBlend=THREE.MathUtils.lerp(from,target,k);updateDayNight();
    if(t<1)requestAnimationFrame(frame);else{lightingBlend=null;resolve();}
   }
   requestAnimationFrame(frame);
  });
  await Promise.all([lighting,wireframeView?.setEnabled(mode==='wireframe',{progress})]);
 }finally{sceneViewSwitching=false;updateSceneViewButton();}
}
function cycleSceneView(){return setSceneView({day:'night',night:'wireframe',wireframe:'day'}[sceneView]);}
updateSceneViewButton();

const airportMarkerAnchor=airportControlTower.localToWorld(new THREE.Vector3(0,12,0));
const railwayPanelAnchor=stationClockTower.localToWorld(new THREE.Vector3(6,11.8,0));
const zones=[
{name:'Hydroelectric valley',key:'hydro',viewPosition:[-18.04389,20.76762,-39.53015],viewTarget:[-56.33912,6.43861,-10.53771],x:hydro.position.x-35,z:-9,y:6.3,color:'#50b8d6',copy:'Mountain reservoir, dam and powerhouse, with a river flowing into the sea.'},
{name:'Solar and wind fields',labelOffsetY:-30,key:'solar',viewPosition:[12.99687,18.04425,47.56584],viewTarget:[-15.95865,2,10.58392],keys:['solar','wind'],x:-13,z:3,y:8,color:'#339fe0',copy:'East-facing solar arrays and wind turbines on both sides of the road supply renewable electricity.'},
{name:'Hydrogen plant',labelOffsetY:36,key:'hydrogen',viewPosition:[-3.06872,24.88992,-50.96976],viewTarget:[44.92889,3.28738,-13.70006],x:44,z:-14.75,y:7,color:'#2bb9cb',copy:'An electrolyser hall, process equipment, hydrogen storage and transport compound.'},
{name:'Steel plant',key:'steel',viewPosition:[82.36125,27.42711,21.35569],viewTarget:[137.03475,2.12673,-35.02317],x:137,z:-35,y:12,color:'#639eb9',copy:'A West-facing steelworks with production equipment and roof-mounted chimneys.'},
{name:'Steel processing',key:'warehouse',viewPosition:[75.47438,26.10822,46.44646],viewTarget:[137.9684,1.62037,-4.85729],x:138,z:-5,y:8,color:'#679eb5',copy:'Steel processing turns steel into finished sheets and components, using hydrogen for process heat to help lower carbon dioxide emissions.'},
{name:'Oil refinery',key:'welding',viewPosition:[94,24,65],viewTarget:[137,3,27],x:140.6,z:19.2,y:11.5,color:'#5ca6bc',copy:'Distillation towers, storage tanks and connected process equipment. Hydrogen supports desulphurisation and hydrocracking.'},
{name:'Ammonia plant',key:'harbour',viewPosition:[147.25437,23.66199,96.45632],viewTarget:[84.36398,2.03724,55.57451],x:81.5,z:60,y:8,color:'#419eb6',copy:'Ammonia production and storage beside a compact service road, truck loading bays and a marine loading jetty.'},
{name:'Shipping terminal',viewPosition:[121.30687,16.64011,112.13209],viewTarget:[73.93004,1.25021,86.03123],key:'harbour',objects:[ammoniaShip],x:71.5,z:90,y:8,color:'#5795ad',copy:'An ammonia carrier at the loading berth, supported by four small boats.'},
{name:'Carbon capture plant',key:'capture',viewPosition:[78.55152,10.6073,52.64157],viewTarget:[42.25706,2.33739,34.81994],x:42,z:35.5,y:8,color:'#55a9bd',copy:'A central CO2 capture building with processing towers, storage tanks and two raised 5 by 3 fan banks. Base-level piping connects the equipment.'},
{name:'Hydrogen refueling station',key:'refuel',viewPosition:[47.88392,15.19553,71.53269],viewTarget:[16.33474,1.95106,34.23424],x:16,z:34.5,y:7,color:'#179dc0',copy:'A South-facing hydrogen forecourt beside carbon capture, with car and tanker bays connected to the coastal road.'},
{name:'Railway terminal',key:'rail',viewPosition:[103.07921,21.6627,60.68453],viewTarget:[80.85109,4.40191,30],x:railwayPanelAnchor.x,z:railwayPanelAnchor.z,y:railwayPanelAnchor.y,color:'#398eac',copy:'Two freight tracks and three platforms serve trains carrying hydrogen tank wagons.'},
{name:'Aviation hub',viewPosition:[96.27361,18.00394,-80.04187],viewTarget:[38.50569,8.7579,-47.76566],key:'airport',x:airportMarkerAnchor.x,z:airportMarkerAnchor.z,y:airportMarkerAnchor.y,color:'#3d9ec4',copy:'A glazed departure hall with a rooftop control tower and retracting boarding bridge. Two planes alternate East-to-West departures and West-to-East arrivals, circling within the city at low altitude.'}
];
let selected=-1,tween=null,explicitFocus=false,cameraPanStart=null,cameraInputActive=false;const home={position:new THREE.Vector3(),target:new THREE.Vector3()};const pickable=[];
// Batched geometry replaces these hidden static leaves in every view.
{
 const replaced=[];
 scene.traverse(mesh=>{
  if(mesh.isMesh && !mesh.visible && !mesh.children.length &&
     (mesh.userData.staticBatchSource || mesh.userData.replacedByJoinedLandscape)) replaced.push(mesh);
 });
 for(const mesh of replaced) mesh.removeFromParent();
}
scene.updateMatrixWorld(true);
let overviewViewport;
// Opening composition calibrated from the user's preferred browser screenshot.
const openingView={position:new THREE.Vector3(226.836036,93.004020,113.011446),target:new THREE.Vector3(87.398419,2,38.493654),aspect:1790/1272};
function fitHome(){const width=innerWidth,height=innerHeight;overviewViewport={left:-1,right:1,top:1,bottom:-1};const scale=Math.max(1,openingView.aspect/camera.aspect);home.target.copy(openingView.target);home.position.copy(openingView.position).sub(openingView.target).multiplyScalar(scale).add(openingView.target);controls.maxDistance=Math.max(1200,home.position.distanceTo(home.target)*1.8);}
for(let i=0;i<zones.length;i++){const z=zones[i];const b=document.createElement('div');b.className='pin';b.setAttribute('role','button');b.setAttribute('tabindex','0');b.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!b.classList.contains('detail-surface')){event.preventDefault();select(i);}});b.dataset.inlineLabel='true';b.style.setProperty('--c',z.color);b.setAttribute('aria-label',String(i+1).padStart(2,'0')+' '+z.name);b.innerHTML='<span class="pin-orb continuous-orb" aria-hidden="true"><span class="loader-orb-flow"></span></span><span class="pin-number">'+String(i+1).padStart(2,'0')+'</span><span class="pin-name">'+z.name+'</span>';b.onclick=()=>{if(!b.classList.contains('detail-surface'))select(i);};document.querySelector('#labels').appendChild(b);z.el=b;const n=document.createElement('button');n.className='zone';n.style.setProperty('--c',z.color);n.innerHTML=`<span class="dot" aria-hidden="true"></span><small>${String(i+1).padStart(2,'0')}</small>${z.name}`;n.onclick=()=>select(i);document.querySelector('#sections').appendChild(n);z.nav=n;
const districtAccents=['#178270','#178270','#5145bd','#ab405e','#ab405e','#a36b11','#5145bd','#5145bd','#178270','#5145bd','#ab405e','#a36b11'];
for(const control of [b,n]){
  control.style.setProperty('--district-accent',districtAccents[i]);
  function highlightDistrict(active){
    for(const peer of [b,n])peer.classList.toggle('district-highlight',active);
  }
  control.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')highlightDistrict(true)});
  control.addEventListener('pointerleave',()=>highlightDistrict(false));
  control.addEventListener('focus',()=>highlightDistrict(true));
  control.addEventListener('blur',()=>highlightDistrict(false));
}for(const target of(z.objects??(z.keys??[z.key]).map(key=>groups[key])))target.traverse(m=>{if(!m.isMesh||!m.visible)return;if(!z.objects&&z.key==='harbour'){for(let ancestor=m;ancestor;ancestor=ancestor.parent)if(ancestor===ammoniaShip)return;}m.userData.zone=i;pickable.push(m);});}
// One active district: explicit selection, or the nearest orbit target when zoomed in.
function closestFocusedZone(target,distance,selection=-1){if(selection>=0&&selection<zones.length)return selection;if(distance>=home.position.distanceTo(home.target)*.78)return -1;let closest=-1,best=Infinity;for(let i=0;i<zones.length;i++){const z=zones[i],score=(z.x-target.x)**2+(z.z-target.z)**2;if(score<best){best=score;closest=i;}}return closest;}
function revealLocationInMenu(row){
 const list=document.getElementById('sections');
 if(!row||!list.clientHeight)return;
 const bounds=list.getBoundingClientRect(),item=row.getBoundingClientRect();
 const top=bounds.top+list.clientTop,bottom=top+list.clientHeight;
 if(item.bottom>bottom)list.scrollTop+=Math.ceil(item.bottom-bottom);
 else if(item.top<top)list.scrollTop-=Math.ceil(top-item.top);
}
const menuPanel=document.getElementById('locations-sidebar');
new ResizeObserver(()=>revealLocationInMenu(menuPanel.querySelector('[aria-current="location"]'))).observe(document.getElementById('sections'));
new MutationObserver(()=>requestAnimationFrame(()=>revealLocationInMenu(menuPanel.querySelector('[aria-current="location"]')))).observe(menuPanel,{attributes:true,attributeFilter:['data-open']});
let lastFocusedZone=-2;function updateZoneFocus(){const active=closestFocusedZone(controls.target,camera.position.distanceTo(controls.target),explicitFocus?selected:-1);if(active===lastFocusedZone)return;lastFocusedZone=active;zones.forEach((z,i)=>{const focused=i===active;z.nav.classList.toggle('active',focused);z.el.classList.toggle('active',focused);z.nav.setAttribute('aria-current',focused?'location':'false');z.el.setAttribute('aria-pressed',String(focused));});if(active>=0)revealLocationInMenu(zones[active].nav);}
// One smooth transition for camera position and view centre, without an aiming stage.
const cameraMotionVelocity=new THREE.Vector3(),cameraTargetVelocity=new THREE.Vector3(),previousCameraPose=camera.position.clone(),previousCameraTarget=controls.target.clone();
function clearCameraInertia(){controls._sphericalDelta?.set(0,0,0);controls._panOffset?.set(0,0,0);if('_scale' in controls)controls._scale=1;}
function createCameraFlight(from,to,fromTarget,target,fromVelocity=new THREE.Vector3(),fromTargetVelocity=new THREE.Vector3()){
const a=new THREE.Spherical().setFromVector3(from.clone().sub(fromTarget)),b=new THREE.Spherical().setFromVector3(to.clone().sub(target)),angle=THREE.MathUtils.euclideanModulo(b.theta-a.theta+Math.PI,Math.PI*2)-Math.PI,targetDistance=fromTarget.distanceTo(target),distance=from.distanceTo(to),duration=THREE.MathUtils.clamp(Math.max(1.6,1.875*targetDistance/38,1.875*distance/45,1.875*Math.abs(angle)/.55,1.875*Math.abs(b.radius-a.radius)/38),1.6,6);
return{from:from.clone(),to:to.clone(),fromTarget:fromTarget.clone(),target:target.clone(),a,b,angle,duration,elapsed:0,fromVelocity:fromVelocity.clone(),fromTargetVelocity:fromTargetVelocity.clone(),lift:Math.min(5,targetDistance*.035)*THREE.MathUtils.smoothstep(targetDistance,8,65)};}
function sampleCameraFlight(flight,t){t=THREE.MathUtils.clamp(t,0,1);if(t===0)return{position:flight.from.clone(),target:flight.fromTarget.clone()};if(t===1)return{position:flight.to.clone(),target:flight.target.clone()};const k=t*t*t*(10+t*(-15+6*t)),bump=64*Math.pow(t*(1-t),3),carry=(t-6*t*t*t+8*Math.pow(t,4)-3*Math.pow(t,5))*flight.duration,position=new THREE.Vector3().lerpVectors(flight.from,flight.to,k).addScaledVector(flight.fromVelocity,carry),target=new THREE.Vector3().lerpVectors(flight.fromTarget,flight.target,k).addScaledVector(flight.fromTargetVelocity,carry);position.y+=flight.lift*bump;return{position,target};}

function applyCameraFlight(flight,t){const pose=sampleCameraFlight(flight,t);camera.position.copy(pose.position);controls.target.copy(pose.target);clearCameraInertia();}
function fly(to,target){controls.autoRotate=false;controls.autoRotateSpeed=.15;cameraPanStart=null;navigationVelocity.set(0,0,0);clearCameraInertia();tween=createCameraFlight(camera.position,to,controls.target,target,cameraMotionVelocity,cameraTargetVelocity);}
function reset(afterClose=false){if(!afterClose&&queueDetailNavigation(()=>reset(true)))return;stopCityTour();prepareDetailBadge();controls.autoRotate=true;selected=-1;explicitFocus=false;document.querySelector('#detail').hidden=true;zones.forEach(z=>z.nav.classList.remove('active'));fitHome();fly(home.position.clone(),home.target.clone());}
let detailEntranceAnimation=null,detailExitAnimation=null,pendingDetailNavigation=null,pendingDetailPose=null,pendingDetailPan=null,activeLocationBadge=null;
const detailPanelTemplate=document.querySelector('#detail .detail-surface'),detailPanelMotion={duration:detailMotionDuration,horizontalEnd:.4,verticalEnd:.82,closeParagraphEnd:.18,closeVerticalEnd:.6};
function preserveOrbPhase(orb,time){if(time===undefined||!orb?.getAnimations)return;for(const animation of orb.getAnimations())if(animation.animationName==='orb-gradient-drift')animation.currentTime=time;}
function adoptLocationBadge(index){const detail=document.querySelector('#detail'),node=zones[index]?.el;if(!detail.replaceChildren||!node?.querySelector||activeLocationBadge?.node===node)return;const orb=node.querySelector('.pin-orb'),number=node.querySelector('.pin-number'),name=node.querySelector('.pin-name');if(!orb||!number)return;const phase=orb.getAnimations?.()[0]?.currentTime,style=node.style.cssText;activeLocationBadge={node,orb,number,name,style};node.replaceChildren(...detailPanelTemplate.childNodes);const kicker=node.querySelector('#detail-kicker'),topic=kicker.querySelector('.detail-topic');orb.classList.add('detail-orb');number.classList.add('detail-number');kicker.replaceChildren(orb,number,topic);node.classList.add('detail-surface');node.setAttribute('role','group');node.removeAttribute('tabindex');node.style.cssText='';detail.replaceChildren(node);getComputedStyle(orb,'::before').animationName;preserveOrbPhase(orb,phase);}
function releaseLocationBadge(){if(!activeLocationBadge)return;const {node,orb,number,name,style}=activeLocationBadge,phase=orb.getAnimations?.()[0]?.currentTime,bounds=node.getBoundingClientRect();for(const el of [orb,number])for(const animation of el.getAnimations())if(animation.effect?.getTiming().fill==='forwards')animation.cancel();detailPanelTemplate.replaceChildren(...node.childNodes);node.replaceChildren(orb,number,name);orb.classList.remove('detail-orb');number.classList.remove('detail-number');node.classList.remove('detail-surface');node.setAttribute('role','button');node.setAttribute('tabindex','0');node.style.cssText=style;document.querySelector('#detail').replaceChildren(detailPanelTemplate);document.querySelector('#labels').appendChild(node);activeLocationBadge=null;node._screenX=bounds.left+31;node._screenY=bounds.bottom;node._drawX=node._drawY=undefined;placeScreenLabel(node,node._screenX,node._screenY,false,0);getComputedStyle(orb,'::before').animationName;preserveOrbPhase(orb,phase);}

function detailContentMotion(visible,duration){const surface=document.querySelector('#detail .detail-surface');if(!surface?.querySelectorAll)return;const titleSize=surface.dataset.titleSize??20;for(const element of surface.querySelectorAll('h2,p,.detail-topic,.pin-number,.pin-orb,#close')){for(const animation of element.getAnimations?.()??[])animation.cancel();if(!element.animate)continue;let frames;if(element.matches('.pin-orb,.pin-number')){const orb=element.matches('.pin-orb'),small=orb?'18px':'12px',large=orb?'30px':'20px',props=size=>orb?{width:size,height:size,flexBasis:size}:{fontSize:size,lineHeight:size==='12px'?'18px':'30px'};frames=visible?[{...props(small),offset:0},{...props(small),offset:.4},{...props(large),offset:.82},{...props(large),offset:1}]:[{...props(large),offset:0},{...props(large),offset:.18},{...props(small),offset:.6},{...props(small),offset:1}];}else if(element.matches('.detail-topic'))frames=visible?[{opacity:0,fontSize:'13px',lineHeight:'18px',offset:0},{opacity:1,fontSize:'13px',lineHeight:'18px',offset:.4},{opacity:1,fontSize:titleSize+'px',lineHeight:'30px',offset:.82},{opacity:1,fontSize:titleSize+'px',lineHeight:'30px',offset:1}]:[{opacity:1,fontSize:titleSize+'px',lineHeight:'30px',offset:0},{opacity:1,fontSize:titleSize+'px',lineHeight:'30px',offset:.18},{opacity:1,fontSize:'13px',lineHeight:'18px',offset:.6},{opacity:0,fontSize:'13px',lineHeight:'18px',offset:1}];else if(visible){const start=.82;frames=[{opacity:0,offset:0},{opacity:0,offset:start},{opacity:1,offset:1}];}else frames=[{opacity:1,offset:0},{opacity:0,offset:.18},{opacity:0,offset:1}];element.animate(frames,{duration,easing:'linear',fill:visible?'none':'forwards'});}}

function prepareDetailBadge(){window.atlasNarration?.stop();if(detailEntranceAnimation)detailEntranceAnimation.cancel();if(detailExitAnimation)detailExitAnimation.cancel();detailEntranceAnimation=detailExitAnimation=null;pendingDetailNavigation=null;pendingDetailPose=null;pendingDetailPan=null;releaseLocationBadge();document.querySelector('#detail').dataset.mode='badge';}
function fitDetailPanelWidth(detail,surface){const topic=surface.querySelector('.detail-topic'),number=surface.querySelector('.pin-number');if(!topic||!number||!globalThis.getComputedStyle)return;const context=document.createElement('canvas').getContext('2d'),textWidth=(element,size)=>{const style=getComputedStyle(element);context.font=style.fontWeight+' '+(size??style.fontSize)+' '+style.fontFamily;return context.measureText(element.textContent).width;},available=Math.max(260,innerWidth-32),natural=textWidth(topic,'20px'),numberWidth=textWidth(number,'20px'),titleSize=Math.max(12,Math.min(20,Math.floor((available-104-numberWidth)/Math.max(1,natural)*200)/10));surface.style.setProperty('--detail-title-size',titleSize+'px');surface.dataset.titleSize=String(titleSize);detail.style.width=Math.min(available,Math.max(336,Math.ceil(textWidth(topic,titleSize+'px')+numberWidth+104)))+'px';}

function animateDetailEntrance(){const detail=document.querySelector('#detail');if(detail.dataset.enterPending!=='true')return;adoptLocationBadge(selected);detail.dataset.enterPending='false';if(detailExitAnimation)detailExitAnimation.cancel();if(detailEntranceAnimation)detailEntranceAnimation.cancel();detailExitAnimation=null;detail.dataset.mode='open';const narrationIndex=selected;window.atlasNarration?.play(narrationIndex,()=>{if(selected===narrationIndex&&!cityTour.playing&&detail.dataset.mode==='open')animateDetailExit();});const surface=document.querySelector('#detail .detail-surface');if(!surface?.animate)return;for(const element of surface.querySelectorAll('h2,p,.detail-topic,.pin-number,.pin-orb,#close'))for(const animation of element.getAnimations())animation.cancel();fitDetailPanelWidth(detail,surface);const width=detail.clientWidth||280,height=surface.offsetHeight,reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,duration=reduced?0:detailPanelMotion.duration,easing='cubic-bezier(.22,1,.36,1)';detailEntranceAnimation=surface.animate(detailSurfaceFrames(true,width,height),{duration,easing:'linear'});detailContentMotion(true,duration);}

function finishDetailCollapse(){const detail=document.querySelector('#detail');detail.dataset.mode='badge';detail.dataset.enterPending='false';if(detailExitAnimation)detailExitAnimation.cancel();detailExitAnimation=null;detail.hidden=true;releaseLocationBadge();}
function animateDetailExit(onClosed=null){window.atlasNarration?.stop();const detail=document.querySelector('#detail'),surface=document.querySelector('#detail .detail-surface');detail.dataset.enterPending='false';if(!surface?.animate){finishDetailCollapse();if(onClosed)onClosed();return;}const bounds=surface.getBoundingClientRect(),style=getComputedStyle(surface),padding=style.padding;if(detailEntranceAnimation)detailEntranceAnimation.cancel();if(detailExitAnimation)detailExitAnimation.cancel();detail.dataset.mode='closing';const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,duration=reduced?0:detailPanelMotion.duration,easing='cubic-bezier(.4,0,.2,1)',animation=surface.animate(detailSurfaceFrames(false,bounds.width,bounds.height,padding),{duration,easing:'linear',fill:'forwards'});detailExitAnimation=animation;detailContentMotion(false,duration);animation.finished.then(()=>{if(detailExitAnimation!==animation)return;finishDetailCollapse();if(onClosed)onClosed();}).catch(()=>{});}

function queueDetailNavigation(action){const detail=document.querySelector('#detail'),surface=document.querySelector('#detail .detail-surface');if(detail.hidden||detail.style.visibility!=='visible'||detail.dataset.mode!=='open'||!surface?.animate)return false;const tourPan=cityTour.playing&&(cityTour.phase==='panning'||cityTour.phase==='closing'),panElapsed=cityTour.phase==='closing'?(cityTour.closePanElapsed??cityTour.panSeconds)+cityTour.elapsed:cityTour.elapsed,continueOrbit=!tourPan&&controls.autoRotate;stopCityTour();tween=null;cameraPanStart=null;controls.autoRotate=continueOrbit;pendingDetailPan=tourPan?{elapsed:panElapsed}:null;pendingDetailPose=continueOrbit||tourPan?null:{position:camera.position.clone(),target:controls.target.clone()};pendingDetailNavigation=action;animateDetailExit(()=>{const next=pendingDetailNavigation;if(pendingDetailPose){camera.position.copy(pendingDetailPose.position);controls.target.copy(pendingDetailPose.target);}pendingDetailNavigation=null;pendingDetailPose=null;pendingDetailPan=null;if(next)next();});return true;}

function checkpointPosition(zone){const target=zone.viewTarget?new THREE.Vector3(...zone.viewTarget):new THREE.Vector3(zone.x,2,zone.z),position=zone.viewPosition?new THREE.Vector3(...zone.viewPosition):new THREE.Vector3(zone.x+24,25,zone.z+30),scale=Math.max(1,Math.min(2.6,1.4/camera.aspect));return position.sub(target).multiplyScalar(scale).add(target);}
function select(i,fromTour=false,afterClose=false){if(!fromTour){if(!afterClose&&i!==selected&&queueDetailNavigation(()=>select(i,false,true)))return;stopCityTour();}prepareDetailBadge();controls.autoRotate=false;selected=i;explicitFocus=true;const z=zones[i];zones.forEach((v,j)=>v.nav.classList.toggle('active',i===j));document.querySelector('#detail').hidden=false;document.querySelector('#detail').dataset.enterPending='true';document.querySelector('#detail').style.visibility='hidden';document.querySelector('#detail-kicker').innerHTML='<span class="detail-orb" aria-hidden="true"></span><span class="detail-number">'+String(i+1).padStart(2,'0')+'</span><span class="detail-topic">'+z.name+'</span>';document.querySelector('#detail-title').textContent=z.name;document.querySelector('#detail-copy').textContent=z.copy.trim();fly(checkpointPosition(z),z.viewTarget?new THREE.Vector3(...z.viewTarget):new THREE.Vector3(z.x,2,z.z));}
function zoom(f){stopCityTour();const offset=camera.position.clone().sub(controls.target).multiplyScalar(f).clampLength(controls.minDistance,controls.maxDistance);fly(controls.target.clone().add(offset),controls.target.clone());}
// City view plays a continuous drone tour in the same order as the sidebar.
const cityTour={playing:false,index:-1,phase:'idle',elapsed:0,overviewTravelSeconds:2.8,overviewHoldSeconds:0,travelSeconds:3.5,panSeconds:5,closeSeconds:1.05,completed:false,previousDamping:true};
function updateCityTourButton(){const button=document.querySelector('#reset');button.setAttribute('aria-pressed',String(cityTour.playing));button.setAttribute('aria-label','Start the twelve-checkpoint tour from the current view');button.setAttribute('title',cityTour.playing?'Restart at checkpoint one from the current view':'Fly directly to checkpoint one and play the city tour');const caption=button.nextElementSibling;if(caption)caption.textContent='City tour';}
function stopCityTour(completed=false){if(!cityTour.playing)return;cityTour.playing=false;cityTour.completed=completed;cityTour.phase=completed?'complete':'idle';controls.enableDamping=cityTour.previousDamping;controls.autoRotate=completed;controls.autoRotateSpeed=completed?0:.15;cameraPanStart=completed?performance.now():null;if(completed){tween=null;pendingDetailPan=pendingDetailPose=null;}updateCityTourButton();}
function cityTourTravelTime(from,to,fromTarget,target){return createCameraFlight(from,to,fromTarget,target).duration;}
function beginCityTourCheckpoint(index){cityTour.index=index;cityTour.phase='flying';cityTour.elapsed=0;cityTour.from=camera.position.clone();cityTour.fromTarget=controls.target.clone();cityTour.fromVelocity=cityTour.cameraVelocity?.clone()??new THREE.Vector3();select(index,true);tween=null;cameraPanStart=null;cityTour.to=checkpointPosition(zones[index]);cityTour.target=new THREE.Vector3(...zones[index].viewTarget);cityTour.flight=createCameraFlight(cityTour.from,cityTour.to,cityTour.fromTarget,cityTour.target,cityTour.fromVelocity);cityTour.travelSeconds=cityTour.flight.duration;updateCityTourButton();}
function startCityTour(afterClose=false){if(!afterClose&&queueDetailNavigation(()=>startCityTour(true)))return;prepareDetailBadge();stopCityTour();cityTour.previousDamping=controls.enableDamping;controls.autoRotate=false;controls.enableDamping=false;const currentPosition=camera.position.clone(),currentTarget=controls.target.clone(),currentQuaternion=camera.quaternion.clone();controls.update();camera.position.copy(currentPosition);controls.target.copy(currentTarget);camera.quaternion.copy(currentQuaternion);camera.updateMatrixWorld(true);clearNavigationKeys();navigationVelocity.set(0,0,0);cityTour.playing=true;cityTour.completed=false;cityTour.cameraVelocity=new THREE.Vector3();tween=null;cameraPanStart=null;beginCityTourCheckpoint(0);}

function returnCityTourToOverview(){releaseLocationBadge();cityTour.phase='returning';cityTour.elapsed=0;cityTour.from=camera.position.clone();cityTour.fromTarget=controls.target.clone();cityTour.fromVelocity=cityTour.cameraVelocity?.clone()??new THREE.Vector3();fitHome();cityTour.to=home.position.clone();cityTour.target=home.target.clone();cityTour.flight=createCameraFlight(cityTour.from,cityTour.to,cityTour.fromTarget,cityTour.target,cityTour.fromVelocity);cityTour.travelSeconds=cityTour.flight.duration;selected=-1;explicitFocus=true;document.querySelector('#detail').hidden=true;zones.forEach(z=>z.nav.classList.remove('active'));}
function panCityTourCheckpoint(elapsed){const rampSeconds=Math.min(1.2,cityTour.panSeconds*.24),u=THREE.MathUtils.clamp(elapsed/rampSeconds,0,1),ramp=u*u*u*(10+u*(-15+6*u)),integral=elapsed<rampSeconds?rampSeconds*(2.5*Math.pow(u,4)-3*Math.pow(u,5)+Math.pow(u,6)):elapsed-rampSeconds*.5,angularSpeed=-.08/(cityTour.panSeconds-rampSeconds*.5),angle=angularSpeed*integral,speed=angularSpeed*ramp,offset=cityTour.to.clone().sub(cityTour.target).applyAxisAngle(new THREE.Vector3(0,1,0),angle);camera.position.copy(cityTour.target).add(offset);controls.target.copy(cityTour.target);cityTour.cameraVelocity=new THREE.Vector3(offset.z*speed,0,-offset.x*speed);}
function updateIdleCameraPan(dt){if(dt<=0||document.hidden||cameraInputActive||tween||cityTour.playing||pendingDetailPan||pendingDetailPose||(!controls.autoRotate&&!cityTour.completed))return;const offset=camera.position.clone().sub(controls.target);offset.applyAxisAngle(new THREE.Vector3(0,1,0),-Math.PI*2/60*(controls.autoRotateSpeed??.15)*dt);camera.position.copy(controls.target).add(offset);camera.lookAt(controls.target);}
function updateCityTour(dt){if(!cityTour.playing||document.hidden||dt<=0)return;cityTour.elapsed+=dt;controls.autoRotate=false;if(cityTour.phase==='flying'||cityTour.phase==='overview-flying'||cityTour.phase==='returning'){const returning=cityTour.phase==='returning',overview=cityTour.phase==='overview-flying',t=Math.min(1,cityTour.elapsed/(overview?cityTour.overviewTravelSeconds:cityTour.travelSeconds));applyCameraFlight(cityTour.flight,t);if(t>=1){camera.position.copy(cityTour.to);controls.target.copy(cityTour.target);cityTour.phase='panning';cityTour.elapsed=0;if(returning)stopCityTour(true);else if(overview)beginCityTourCheckpoint(0);}}else if(cityTour.phase==='panning'){panCityTourCheckpoint(cityTour.elapsed);if(cityTour.elapsed>=cityTour.panSeconds&&!window.atlasNarration?.state.busy){cityTour.closePanElapsed=cityTour.elapsed;cityTour.phase='closing';cityTour.elapsed=0;animateDetailExit();}}else if(cityTour.phase==='closing'){panCityTourCheckpoint((cityTour.closePanElapsed??cityTour.panSeconds)+cityTour.elapsed);if(cityTour.elapsed>=cityTour.closeSeconds){finishDetailCollapse();if(cityTour.index+1<zones.length)beginCityTourCheckpoint(cityTour.index+1);else returnCityTourToOverview();}}}
updateCityTourButton();
const fullscreenButton=document.querySelector('#fullscreen');const pageRoot=document.documentElement;
const fullscreenAvailable=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
function syncFullscreenControl(){
 const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
 fullscreenButton.disabled=!fullscreenAvailable;
 fullscreenButton.setAttribute('aria-pressed',String(active));
 fullscreenButton.title=fullscreenAvailable?(active?'Exit full screen':'Full screen'):'Full screen is unavailable in this browser';
 fullscreenButton.setAttribute('aria-label',fullscreenButton.title);
}
fullscreenButton.onclick=async()=>{try{
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
 else await (pageRoot.requestFullscreen||pageRoot.webkitRequestFullscreen).call(pageRoot);
}catch{fullscreenButton.title='The browser declined full screen';}};
document.addEventListener('fullscreenchange',syncFullscreenControl);
document.addEventListener('webkitfullscreenchange',syncFullscreenControl);syncFullscreenControl();
document.querySelector('#reset').onclick=()=>startCityTour();document.querySelector('#close').onclick=()=>reset();document.querySelector('#back').onclick=()=>reset();document.querySelector('#day-night').onclick=cycleSceneView;controls.addEventListener('start',()=>{followPreview=false;cameraInputActive=true;stopCityTour();tween=null;explicitFocus=false;navigationVelocity.set(0,0,0);});controls.addEventListener('end',()=>{cameraInputActive=false;if(!tween&&!cityTour.playing){controls.autoRotate=true;controls.autoRotateSpeed=0;cameraPanStart=performance.now();}});window.addEventListener('keydown',e=>{if(e.key==='Escape')reset();if(e.key==='+'||e.key==='=')zoom(.8);if(e.key==='-')zoom(1.25);});
// Arrow-key navigation pans camera and orbit target together in the horizontal ground plane.
const navigationKeys=new Set(),navigationForward=new THREE.Vector3(),navigationRight=new THREE.Vector3(),navigationMove=new THREE.Vector3(),navigationVelocity=new THREE.Vector3();
const navigationIndicators=[...document.querySelectorAll('[data-navigation-key]')];
function showNavigationKeys(){for(const button of navigationIndicators){const pressed=navigationKeys.has(button.dataset.navigationKey);button.classList.toggle('pressed',pressed);button.setAttribute('aria-pressed',String(pressed));}}
function clearNavigationKeys(){navigationKeys.clear();showNavigationKeys();}
for(const button of navigationIndicators){button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture(event.pointerId);stopCityTour();navigationKeys.add(button.dataset.navigationKey);tween=null;showNavigationKeys();});const release=()=>{navigationKeys.delete(button.dataset.navigationKey);showNavigationKeys();};button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);}
// Mouse hints mirror actual canvas interaction without intercepting drag or wheel input.
const mouseIndicator=document.querySelector('#mouse-indicator');let scrollIndicatorTimer;
renderer.domElement.addEventListener('pointerdown',event=>{if(event.button===0)mouseIndicator.classList.add('drag-active');if(event.button===2)mouseIndicator.classList.add('pan-active');});const releaseDragIndicator=()=>mouseIndicator.classList.remove('drag-active','pan-active');window.addEventListener('pointerup',releaseDragIndicator);renderer.domElement.addEventListener('pointercancel',releaseDragIndicator);window.addEventListener('blur',()=>{releaseDragIndicator();mouseIndicator.classList.remove('scroll-active');});renderer.domElement.addEventListener('wheel',()=>{mouseIndicator.classList.add('scroll-active');clearTimeout(scrollIndicatorTimer);scrollIndicatorTimer=setTimeout(()=>mouseIndicator.classList.remove('scroll-active'),220);},{passive:true});
function editingField(target){return target?.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(target?.tagName);}
window.addEventListener('keydown',event=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)||editingField(event.target)||event.altKey||event.ctrlKey||event.metaKey)return;event.preventDefault();stopCityTour();navigationKeys.add(event.key);showNavigationKeys();tween=null;});
window.addEventListener('keyup',event=>{navigationKeys.delete(event.key);showNavigationKeys();});window.addEventListener('blur',clearNavigationKeys);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearNavigationKeys();});
function updateKeyboardNavigation(dt){if(dt<=0)return;if(navigationKeys.size===0&&navigationVelocity.lengthSq()<.0001){navigationVelocity.set(0,0,0);return;}explicitFocus=false;navigationForward.subVectors(controls.target,camera.position);navigationForward.y=0;navigationForward.normalize();navigationRight.crossVectors(navigationForward,camera.up).normalize();navigationMove.set(0,0,0);if(navigationKeys.has('ArrowUp'))navigationMove.add(navigationForward);if(navigationKeys.has('ArrowDown'))navigationMove.sub(navigationForward);if(navigationKeys.has('ArrowRight'))navigationMove.add(navigationRight);if(navigationKeys.has('ArrowLeft'))navigationMove.sub(navigationRight);const moving=navigationMove.lengthSq()>0,speed=THREE.MathUtils.clamp(camera.position.distanceTo(controls.target)*.48,9,54);if(moving)navigationMove.normalize().multiplyScalar(speed);const braking=80;for(const [axis,lo,hi]of[['x',-103,168],['z',-62,122]]){const remaining=navigationMove[axis]>=0?hi-controls.target[axis]:controls.target[axis]-lo;navigationMove[axis]=Math.sign(navigationMove[axis])*Math.min(Math.abs(navigationMove[axis]),Math.sqrt(2*braking*Math.max(0,remaining)));}const oldVelocity=navigationVelocity.clone(),alpha=1-Math.exp(-(moving?4.5:4)*dt);navigationVelocity.lerp(navigationMove,alpha);navigationMove.copy(oldVelocity).add(navigationVelocity).multiplyScalar(dt*.5);const nextX=THREE.MathUtils.clamp(controls.target.x+navigationMove.x,-103,168),nextZ=THREE.MathUtils.clamp(controls.target.z+navigationMove.z,-62,122);if(nextX===-103||nextX===168)navigationVelocity.x=0;if(nextZ===-62||nextZ===122)navigationVelocity.z=0;navigationMove.set(nextX-controls.target.x,0,nextZ-controls.target.z);controls.target.add(navigationMove);camera.position.add(navigationMove);}
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down,multiTouchGesture=false;const touchPointers=new Set();renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touchPointers.add(e.pointerId);if(touchPointers.size>1)multiTouchGesture=true;}down=e.button===0&&!multiTouchGesture?[e.clientX,e.clientY]:null;});renderer.domElement.addEventListener('pointercancel',e=>{touchPointers.delete(e.pointerId);if(!touchPointers.size)multiTouchGesture=false;down=null;});renderer.domElement.addEventListener('pointerup',e=>{if(e.pointerType==='touch'){touchPointers.delete(e.pointerId);if(multiTouchGesture){if(!touchPointers.size)multiTouchGesture=false;down=null;return;}}if(e.button!==0||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(pickable,false)[0];if(hit)select(hit.object.userData.zone);});
const openingFocus = new URLSearchParams(location.search).get('focus');
const sceneHost=document.querySelector("#scene");function resize(){if(renderer.xr.isPresenting)return;const width=sceneHost.clientWidth,height=sceneHost.clientHeight;if(!width||!height)return;camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height,false);fitHome();if(selected===-1){tween=null;camera.position.copy(home.position);controls.target.copy(home.target);camera.lookAt(home.target);controls.update();}}new ResizeObserver(resize).observe(sceneHost);renderer.xr.addEventListener('sessionend',()=>requestAnimationFrame(resize));document.querySelector('#detail').hidden=true;zones.forEach(zone=>zone.nav.classList.remove('active'));resize();
// Only the dedicated wildlife link travels with the family. Navigation releases it.
let followPreview=false;
function frameAircraft(plane){
 const wide=camera.aspect>=1.1,yaw=plane.userData.pose.yaw,up=THREE.Object3D.DEFAULT_UP;
 controls.target.set(wide?1.28:0,1,wide?.69:0).applyAxisAngle(up,yaw).add(plane.position);
 camera.position.set(6.1,2.8,-10.4).applyAxisAngle(up,yaw).normalize()
  .multiplyScalar(Math.max(14,(wide?24.5:18)/camera.aspect)).add(controls.target);
 camera.lookAt(controls.target);
}
const podCameraShift=new THREE.Vector3();
function trackPreview(time){
 if(tween||cityTour.playing||navigationKeys.size||cameraInputActive||controls.autoRotate){
  followPreview=false;return;
 }
 if(followPreview!=='pod')return frameAircraft(followPreview);
 podPosition(podCameraShift,time-.7);
 podCameraShift.x-=camera.aspect>1.1?1.6:0;
 podCameraShift.y=.28;
 podCameraShift.sub(controls.target);
 controls.target.add(podCameraShift);camera.position.add(podCameraShift);
}
// Open a shared detail view once, leaving the regular tour and reset untouched.
function applyOpeningFocus(){
 switch(openingFocus){
  case 'pipeline': controls.target.set(50,1.8,-13.65);camera.position.set(66.4,13.3,-1.8);break;
  case 'clock': controls.target.set(81.05,11.7,34.35);camera.position.set(90.85,19.3,26.95);break;
  case 'reservoir': {
   controls.target.set(camera.aspect>1.1?-54.25:-53,3.46,-9);
   camera.position.copy(controls.target).add(new THREE.Vector3(2.15,15.1,4.2));
   camera.position.sub(controls.target).multiplyScalar(Math.max(1,.86/camera.aspect)).add(controls.target);
   break;
  }
  case 'dam': controls.target.set(-46.25,1.57,-9);camera.position.set(-41.7,12.9,.58);break;
  case 'river-mouth': {
   const wide=camera.aspect>1.1;
   controls.target.set(wide?-18.4:-16.8,.12,wide?64.8:63.2);
   camera.position.set(12,15.7,13).multiplyScalar(Math.max(1,.97/camera.aspect)).add(controls.target);
   break;
  }
  case 'coast-walk': case 'office-traffic': case 'turbine-glow': case 'traffic': case 'east-traffic': case 'office-lights': case 'bus-lights': case 'rail-lights': {
   const views={
    'coast-walk':[[-66,.05,48.9],[17,6.7,-4.5]],
    'office-traffic':[[22.3,1,14.2],[6,39,-13]],
    'turbine-glow':[[-12.6,4.4,14],[12,5,10]],
    'traffic':[[ -26,1.25,47.5],[6,17.8,30]],
    'east-traffic':[[132,1,47.5],[10,21,32]],
    'office-lights':[[20,1.45,13.4],[20,15,-31]],
    'bus-lights':[[56,1,-39.5],[22,16,5]],
    'rail-lights':[[84,1,-28],[18,12,-19]]
   };
   const [target,offset]=views[openingFocus];
   // Start the review as the bus enters the lit lane, with its lamps in view.
   if(openingFocus==='bus-lights')airportService.clock=airportLoopLength*.825/1.12;
   controls.target.set(...target);
   camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(...offset),Math.max(1,1.6/camera.aspect));
   break;
  }
  case 'quay-lights': {
   controls.target.set(112.7,2.54,71.4);
   camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(8,11.6,17.2),Math.max(1,1.6/camera.aspect));
   break;
  }
  case 'gulls': {
   const wide=camera.aspect>1.1;
   controls.target.set(wide?-22.45:-18,3.55,71);
   camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(2,17.25,31),Math.max(1,1.73/camera.aspect));
   break;
  }
  case 'fishing': {
   controls.target.set(camera.aspect>1.1?-22.45:-18,.28,70.6);
   camera.position.copy(controls.target).add(new THREE.Vector3(0,28.5,25.5));
   camera.position.sub(controls.target).multiplyScalar(Math.max(1,1.68/camera.aspect)).add(controls.target);
   break;
  }
  case 'sea-life': {
   followPreview='pod';cameraPanStart=null;
   const time=performance.now();
   updateSea(time);
   podPosition(controls.target,time*.001-.7);
   controls.target.x-=camera.aspect>1.1?1.6:0;
   controls.target.y=.28;
   camera.position.set(0,10.45,15.6).multiplyScalar(Math.max(1,1.12/camera.aspect)).add(controls.target);
   break;
  }
  case 'bridge': controls.target.set(-54,.65,5);camera.position.set(-42,8.5,13);break;
  case 'bend': controls.target.set(-62,.65,6);camera.position.set(-50,8,11);break;
  case 'vehicle-paint': {
   controls.minDistance=2.6;
   const wide=camera.aspect>=1.1;
   controls.target.set(wide?-8.69:-8.94,.61,wide?31.64:31.46);
   camera.position.copy(controls.target).add(new THREE.Vector3(2.54,1.18,-2.36));
   camera.position.sub(controls.target).multiplyScalar(Math.max(1,1.1/camera.aspect)).add(controls.target);
   break;
  }
  case 'airplane': case 'airplane-orange': // Preserve older shared links.
  case 'airplane-coral': case 'airplane-mint': {
   followPreview=airportPlanes[openingFocus==='airplane'||openingFocus==='airplane-coral'?0:1];cameraPanStart=null;
   frameAircraft(followPreview);break;
  }
  case 'runways': {
   const wide=camera.aspect>1.1;
   controls.target.set(wide?-32:-29,.45,wide?-48:-44);
   camera.position.set(34,16,-9.5).multiplyScalar(Math.max(1,1.4/camera.aspect)).add(controls.target);
   break;
  }
  case 'dam-bridge': {
   const wide=camera.aspect>1.1;
   controls.target.set(wide?-40.25:-33.5,2.1,wide?6.45:2.3);
   camera.position.set(21,15.3,24.5).multiplyScalar(Math.max(1.44,2.46/camera.aspect)).add(controls.target);
   break;
  }
  case 'south-bridge':
   controls.target.set(-21.5,2.98,47.5);camera.position.set(-42,6,47.5);break;
  case 'coastal-gate':
   controls.target.set(49,1,47.5);camera.position.set(37,8,40);break;
  case 'power-roof': {
   const wide=camera.aspect>=1.1;
   controls.target.set(wide?39.1:40,3.52,wide?14.9:13);
   camera.position.copy(controls.target).add(new THREE.Vector3(15.75,13.5,7.6));
   camera.position.sub(controls.target).multiplyScalar(Math.max(1,1.2/camera.aspect)).add(controls.target);
   break;
  }
  case 'birds': {
   controls.target.set(14.0,6.05,44.6);
   camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(-4,11.6,29),Math.max(1,1.65/camera.aspect));
   break;
  }
  case 'steel-yard': {
   const wide=camera.aspect>=1.1;
   controls.target.set(wide?128:135,1.35,-49.75);
   camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(-14,56,30),Math.max(.93,1.81/camera.aspect));
   break;
  }
  case 'steel-roof': {
   const wide=camera.aspect>=1.1;
   controls.target.set(135,8,wide?-8.5:-5);
   camera.position.set(98,30.5,wide?-12.5:-9);
   const fit=Math.max(1,1.16/camera.aspect);
   camera.position.sub(controls.target).multiplyScalar(fit).add(controls.target);
   break;
  }
  default:return;
 }
 controls.autoRotate=false;
 camera.lookAt(controls.target);controls.update();
}
// Prepare the complete world behind the loading screen; reveal only at 100%.
const cityAssembly={done:!globalThis.atlasBoot,progress:globalThis.atlasBoot?0:1};
let last=null;const v=new THREE.Vector3();let worldAnimationStarted=false;
const overheadClouds=Array.from({length:12},(_,i)=>{
  const lobes=[[-.37,0,0,.17],[-.2,.06,.04,.22],[0,.1,0,.24],[.2,.04,-.05,.20],[.37,0,.02,.14]];
  const material=new THREE.MeshStandardMaterial({color:'#edf4f6',roughness:1,transparent:true,depthWrite:false});
  const cloud=new THREE.InstancedMesh(smokeBubbleGeometry,material,lobes.length);
  const puff=new THREE.Object3D();
  lobes.forEach(([x,y,z,r],j)=>{
    puff.position.set(x,y,z);
    puff.scale.set(r*1.14,r*.86,r);
    puff.updateMatrix();
    cloud.setMatrixAt(j,puff.matrix);
  });
  cloud.scale.setScalar(19+(i*7)%18);
  cloud.rotation.y=i*.74;
  cloud.position.set(0,42+(i*11)%20,-48+(i*37)%145);
  cloud.userData.outlineExcluded=true;
  scene.add(cloud);
  return cloud;
});
function updateClouds(seconds){
  overheadClouds.forEach((cloud,i)=>{
    const phase=(i/overheadClouds.length+seconds*.004)%1;
    cloud.position.x=-96+phase*260;
    cloud.material.opacity=(.22+.60*dayNightState.daylight)*THREE.MathUtils.smoothstep(phase,0,.09)*(1-THREE.MathUtils.smoothstep(phase,.91,1));
    cloud.visible=sceneView!=='wireframe';
  });
}
let immersiveCity=null;
function advanceImmersiveWorld(now,dt){
 hydrogenTravel.value+=dt*hydrogenSpeed;updateHydrogenBubbles(hydrogenTravel.value);
 updateClouds(now*.001);for(const rotor of rotors)if(rotor.userData.active)rotor.rotation.z-=dt*rotor.userData.rotationSpeed;
 updateTraffic(dt);updateNorthernTraffic(dt);updateRefuelling(dt);updateHarbourTraffic(dt);
 updateTrain(dt);updateAirport(dt);moveHeadlamps();updateHarbour(now);updateSea(now);updateFactorySmoke(now);updateWater(dt);updateStationEntranceSigns(now);
 updateStationEscalators(dt);updateStationFlag(now);updateAirportFlag(now);updateStationClock();
 updateWaterBubbles(dt);updateCurrent(dt);updateCaptureFans(dt);updateRunwayLights(dt);
}
function startWorldAnimation(){if(worldAnimationStarted)return;worldAnimationStarted=true;controls.autoRotate=false;controls.autoRotateSpeed=0;clearCameraInertia();renderer.setAnimationLoop(animate);}
async function finishBoot(){
 if(!globalThis.atlasBoot){document.querySelector('#loading').hidden=true;return;}
 await bootStep(86,'Preparing the city view');
await setSceneView(new URLSearchParams(location.search).get('view') || 'day');
 const now=performance.now();updateTraffic(0);updateNorthernTraffic(0);updateRefuelling(0);updateTrain(0);updateAirport(0);updateHarbour(now);updateHarbourTraffic(0);moveHeadlamps();updateSea(now);updateFactorySmoke(now);updateWater(0);updateWaterBubbles(0);updateCurrent(0);
 await bootStep(88,'Preparing lighting and materials');
 if(renderer.compileAsync)await renderer.compileAsync(scene,camera);else renderer.compile(scene,camera);


 // Warm visible draw resources on the real framebuffer, preserving shader variants.
 const warmMeshes=[];scene.traverseVisible(object=>{if(object.isMesh)warmMeshes.push(object);});
 const shadowPending=renderer.shadowMap.needsUpdate,oldScissor=renderer.getScissor(new THREE.Vector4()),oldScissorTest=renderer.getScissorTest();
 cityAssembly.warmup={meshes:warmMeshes.length,batches:0,maxBatchMs:0};
 try{for(const mesh of warmMeshes)mesh.visible=false;renderer.shadowMap.needsUpdate=false;renderer.setScissor(0,0,1,1);renderer.setScissorTest(true);
  for(let offset=0;offset<warmMeshes.length;offset+=48){const batch=warmMeshes.slice(offset,offset+48);for(const mesh of batch)mesh.visible=true;const started=performance.now();renderer.render(scene,camera);cityAssembly.warmup.maxBatchMs=Math.max(cityAssembly.warmup.maxBatchMs,performance.now()-started);for(const mesh of batch)mesh.visible=false;cityAssembly.warmup.batches++;await bootStep(88+5*Math.min(1,(offset+48)/warmMeshes.length),'Preparing city graphics');}
 }finally{for(const mesh of warmMeshes)mesh.visible=true;renderer.shadowMap.needsUpdate=shadowPending;renderer.setScissor(oldScissor);renderer.setScissorTest(oldScissorTest);}
 
 await bootStep(94,'Drawing the complete city');
 applyOpeningFocus();
 camera.updateMatrixWorld(true);for(const zone of zones){const projected=new THREE.Vector3(zone.x,zone.y,zone.z).project(camera);placeScreenLabel(zone.el,(projected.x*.5+.5)*innerWidth,(-projected.y*.5+.5)*innerHeight+(zone.labelOffsetY??0),false,0);zone.el.style.display=projected.z>1?'none':'';}updateDirections(0);updateZoneFocus();updateStationClock();
 renderer.render(scene,camera);
 await bootStep(96,'Finishing the first city frame');
 const gl=renderer.getContext();if(gl.fenceSync){const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();if(fence)await new Promise(resolve=>{const poll=()=>{const state=gl.clientWaitSync(fence,0,0);if(state===gl.TIMEOUT_EXPIRED)requestAnimationFrame(poll);else{gl.deleteSync(fence);resolve();}};requestAnimationFrame(poll);});}

 await bootStep(99,'Your city is ready');
 cityAssembly.done=true;cityAssembly.progress=1;
 startWorldAnimation();await globalThis.atlasBoot.finish();
 if(!followPreview)cameraPanStart=performance.now();
}
const tideTime={value:0}, sunlitWater={value:1};
// Channel UVs measure signed distance from the centre and metres along the flow.
function movingWater(material,key,pattern){
 material.onBeforeCompile=shader=>{
  shader.uniforms.tideTime=tideTime;
  shader.uniforms.sunlitWater=sunlitWater;
  shader.vertexShader='varying vec2 flowCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nflowCoord=uv;');
  shader.fragmentShader='varying vec2 flowCoord; uniform float tideTime; uniform float sunlitWater;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+pattern+
   '\n diffuseColor.rgb+=vec3(.075,.19,.18)*crest*(.25+.75*sunlitWater);');
 };
 material.customProgramCacheKey=()=>key;
}
// Give the falling sheet a solid depth silhouette. The translucent pool then covers only its submerged foot.
const chuteFinish=waterMaterial.clone();chuteFinish.transparent=false;chuteFinish.opacity=1;chuteFinish.depthWrite=true;
for(const sheet of spillways)sheet.waterSurface.material=chuteFinish;
movingWater(chuteFinish,'downhill-chute',`
 float across=flowCoord.x,s=flowCoord.y-tideTime*1.65;
 float ridge=.5+.5*cos(s*8.2+.32*sin(29.*across)+.6*sin(s*2.5));
 float crest=pow(ridge,3.)*(.35+.6*pow(.5+.5*cos(across*54.+.55*sin(s*2.)),2.));
`);
// The river UV ends at the open edge of the sea. Share the same transverse colour
// profile on both sides, with a slightly cooler centre and pale sandy margins.
const riverUV=river.waterSurface.geometry.attributes.uv;
const riverEnd=riverUV.getY(riverUV.count-1).toFixed(5);
const estuaryTint=`mix(vec3(.134,.674,.584),vec3(.076,.523,.509),1.-smoothstep(.15,5.85,inletDistance))`;
movingWater(waterMaterial,'downstream-estuary',`
 float toMouth=max(0.,${riverEnd}-flowCoord.y);
 float inletDistance=abs(flowCoord.x);
 float drift=.53*sin(1.45*flowCoord.x+.35*toMouth-tideTime*.24)*smoothstep(0.,6.,toMouth);
 float blend=1.-smoothstep(.0,13.2,toMouth+drift);
 diffuseColor.rgb=mix(diffuseColor.rgb,${estuaryTint},blend);
 float bank=sqrt(flowCoord.x*flowCoord.x+.08);
 float downstream=flowCoord.y-tideTime*.95;
 float phase=2.9*downstream+2.05*bank+.58*sin(.9*downstream+.45*bank);
 float waveId=floor(phase/6.2831853+.5);
 float seed=fract(sin(waveId*47.17)*4573.27);
 float width=mix(5.,12.,.5+.5*sin(.81*bank+seed*6.283));
 float breaks=smoothstep(-.75,.30,sin(flowCoord.x*1.27+seed*19.)+.32*cos(bank*2.1+downstream*.39));
 float life=.5+.5*cos(tideTime*mix(.26,.51,seed)+seed*38.);
 float crest=.25*pow(.5+.5*cos(phase),width)*(.32+.38*(.5+.5*cos(downstream*.72-bank*.9)))*breaks*smoothstep(.09,.78,life);
`);
movingWater(reservoirSurface.material,'reservoir-wavelets',`
 vec2 p=flowCoord*vec2(12.6,9.2);
 float wind=dot(p,vec2(1.24,2.51))-tideTime*.72+.53*sin(p.x*.87+tideTime*.17);
 float crest=.54*pow(.5+.5*cos(wind),4.)*(.5+.5*pow(.5+.5*sin(p.y*1.7-p.x*.5+tideTime*.27),2.));
`);
// The sea plane begins at z=64. Confine surf to its landward edge.
const hullSources=[
 ...fishingBoats.map(b=>[b.group,1.85,.72]),...harbourTugs.map(b=>[b.group,2.3,.98])
].map(([node,length,width])=>({node,length,width,pose:new THREE.Vector4(),size:new THREE.Vector4(length,width,0,0),point:new THREE.Vector3(),turn:0,tail:new THREE.Vector2(),last:null}));
function updateHullWater(){
 for(const h of hullSources){
  h.node.getWorldPosition(h.point);
  const heading=h.node.rotation.y,now=tideTime.value;
  const elapsed=h.last===null?0:Math.min(.15,Math.max(0,now-h.last));
  if(h.last===null||now-h.last>2)h.turn=heading;
  const delta=heading-h.turn;
  h.turn+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-Math.max(0,now-h.last)*.48));
  h.last=now;
  h.pose.set(h.point.x,h.point.z,Math.cos(heading),-Math.sin(heading));
  h.tail.set(Math.cos(h.turn),-Math.sin(h.turn));
  h.size.z=THREE.MathUtils.smoothstep(h.node.userData.speed||0,0,1.1);
  // Integrate each hull's speed. Re-scaling all elapsed time on a turn made the texture race backwards.
  h.size.w+=elapsed*.5*THREE.MathUtils.lerp(.23,1.9,h.size.z);
 }
}
seaMaterial.bumpMap=null;seaMaterial.roughness=.13;seaMaterial.clearcoatRoughness=.10;
seaMaterial.onBeforeCompile=shader=>{
 shader.uniforms.tideTime=tideTime;
 bindCitySpace(shader);shader.uniforms.hullPose={value:hullSources.map(h=>h.pose)};
 shader.uniforms.hullSize={value:hullSources.map(h=>h.size)};
 shader.uniforms.tailHeading={value:hullSources.map(h=>h.tail)};
 shader.vertexShader='varying vec2 seaXZ;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nseaXZ=(cityFromStage*modelMatrix*vec4(transformed,1.)).xz;');
 shader.fragmentShader=`float washHash(vec2 a){vec3 h=fract(a.xyx*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 float washNoise(vec2 p){vec2 cell=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(washHash(cell),washHash(cell+vec2(1.,0.)),q.x),mix(washHash(cell+vec2(0.,1.)),washHash(cell+1.),q.x),q.y);}
 `+'varying vec2 seaXZ; uniform float tideTime; uniform vec4 hullPose[7]; uniform vec4 hullSize[7];uniform vec2 tailHeading[7];\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float beach=seaXZ.y-64.;
 // The shallow shelf tracks the sand. Broad, stationary depth variations keep the blue bands organic.
 float shelf=beach+smoothstep(.25,6.,beach)*(washNoise(seaXZ*.13)-.5)*3.4;
 vec3 shallow=vec3(.136,.68,.586);
 vec3 middle=vec3(.007,.276,.44);
 vec3 offshore=vec3(.011,.074,.238);
 diffuseColor.rgb=mix(shallow,middle,smoothstep(-1.,14.,shelf));
 diffuseColor.rgb=mix(diffuseColor.rgb,offshore,smoothstep(7.,41.,shelf));
 // A narrow tongue of river water fans into the shallows and disperses offshore.
 float plumeShift=.44*sin(beach*.9+tideTime*.21)*smoothstep(0.,4.,beach);
 float inletDistance=abs(seaXZ.x+16.-plumeShift)/(1.+.1*beach);
 float mouth=(1.-smoothstep(4.88,6.3,inletDistance))*(1.-smoothstep(0.,6.2,beach));
 float dispersal=(1.-smoothstep(0.,7.8,beach))*(1.-smoothstep(5.87,7.8,inletDistance));
 diffuseColor.rgb=mix(diffuseColor.rgb,${estuaryTint},dispersal);
 float coast=(1.-mouth)*(1.-smoothstep(1.,8.,beach))*smoothstep(0.,.24,beach);
 float along=seaXZ.x;
 float advance=beach+tideTime*.64;
 float bend=.64*sin(along*.38+advance*.23)+.29*sin(along*.85-advance*.35)+.18*sin(along*1.73+advance*.19);
 float swell=advance*2.82+bend+1.13*sin(advance*.74+along*.16);
 float patches=.50+.23*sin(along*.76+advance*.43)+.19*sin(along*.33-advance*.68)+.13*sin(along*1.31+advance*.26);
 float crest=abs(fract(swell/6.283185+.5)-.5)*6.283185;
 float aa=min(.25,max(.015,fwidth(swell)));
 float foam=coast*(1.-smoothstep(.06,.10+aa,crest))*smoothstep(.30,.67,patches)*(.30+.32*patches);
 // One short crest per widely spaced offshore cell. Its pulse dies before the next pass.
 if(seaXZ.y>77. && seaXZ.y<105.8){
  vec2 cellSize=vec2(28.,13.5),grid=(seaXZ-vec2(-101.,77.))/cellSize,cell=floor(grid);
  float seed=fract(sin(dot(cell,vec2(15.73,41.19)))*9167.3);
  vec2 centre=vec2(.34+.29*seed,.32+.34*fract(seed*31.7));
  vec2 local=(fract(grid)-centre)*cellSize;
  float life=fract(tideTime*(.069+.021*seed)+seed*7.);
  float pulse=smoothstep(.04,.34,life)*(1.-smoothstep(.67,.98,life));
  float x=local.x,span=2.0+2.4*fract(seed*17.);
  float bend=.22*sin(x*.83+seed*11.)+.065*x*x+(seed-.5)*x*.38;
  float offset=local.y-bend+(life-.5)*2.15;
  float width=max(.044,min(.14,fwidth(offset)));
  float line=1.-smoothstep(.025,.055+width,abs(offset));
  float taper=1.-smoothstep(span*.5,span,abs(x));
  float gaps=smoothstep(-.72,.12,sin(x*1.37+seed*23.)+.40*cos(.7*x+life));
  foam+=.37*line*taper*gaps*pulse;
 }
 // Angled shoulders break into scattered foam above the churned water.
 vec2 wakeSlope=vec2(0.);
 float footprint=max(length(dFdx(seaXZ)),length(dFdy(seaXZ)));
 float detail=1.-smoothstep(.025,.13,footprint);
 float swellDetail=1.-smoothstep(.09,.42,footprint);
 for(int i=0;i<7;i++){
  vec4 pose=hullPose[i],m=hullSize[i];vec2 delta=seaXZ-pose.xy;
  float reach=mix(2.45,9.,m.z);
  float wakeGain=.25*mix(.19,1.,m.z);
  if(dot(delta,delta)>(reach+m.x+1.)*(reach+m.x+1.))continue;
  float aft=-dot(delta,pose.zw)-m.x*.82;
  if(aft<=0.||aft>=reach)continue;
  float age=aft/reach;
  float side=dot(delta,vec2(-pose.w,pose.z));
  side+=aft*age*dot(tailHeading[i],vec2(-pose.w,pose.z));
  float width=m.y*.62+aft*.33;
  if(abs(side)>width+1.35)continue;
  float travel=aft-m.w+float(i)*5.17;
  vec2 eddy=vec2(travel,side);
  float broken=washNoise(eddy*vec2(1.85,3.15)+.55*sin(eddy.yx*3.1));
  broken=mix(.5,broken,swellDetail);
  float fleck=mix(.5,washNoise(eddy*vec2(6.2,9.5)+broken*2.65),detail);
  float drift=.11*sin(travel*1.75+side*2.)+.17*(broken-.5);
  float crestDistance=abs(side+drift)-width;
  float fade=wakeGain*smoothstep(0.,.42,aft)*(1.-smoothstep(.20,1.,age))*smoothstep(.0,1.2,beach);
  float rim=exp(-pow(abs(crestDistance)/(.10+.50*age),2.));
  float wash=exp(-pow(abs(side+drift)/(.29+.21*aft),2.));
  float lip=.38*exp(-pow(abs(crestDistance+.26+age*.29)/(.12+.33*age),2.));
  float spindrift=smoothstep(.21+.30*age,.89,.8*broken+.36*fleck);
  foam+=fade*((rim+lip)*(.16+.75*spindrift)+wash*(.06+.40*spindrift));
  // Keep the small glints in hull coordinates and filter the high frequencies when viewed edge-on.
  float strength=fade*(.66*rim+.38*wash)*(.62+.38*broken)*swellDetail;
  vec2 lateral=vec2(-pose.w,pose.z);
  wakeSlope+=strength*(pose.zw*sin(aft*6.-tideTime)+lateral*cos(side*8.+tideTime));
 }
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.94,.96),min(.86,foam));
 `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 normal=normalize(normal+(mat3(viewMatrix)*vec3(.012*sin(swell*.7),0.,.105*cos(swell)))*coast);
 normal=normalize(normal+mat3(viewMatrix)*vec3(wakeSlope.x,0.,wakeSlope.y)*.065);
 `);
};
seaMaterial.customProgramCacheKey=()=> 'nova-integrated-wake';
for(const surface of [seaMaterial,waterMaterial,chuteFinish,waterSection])surface.userData.inkStyle='water';
beachFinish.userData.inkStyle='flat';
// Install after the final water shaders and the dynamic vessels are built.
wireframeView?.bindSurfaces();

await finishBoot();
function animate(now,frame){updateOfficeBeacons(now);tideTime.value=now*.001;sunlitWater.value=dayNightState.daylight;const dt=last===null?0:Math.max(0,Math.min((now-last)/1000,.05));last=now;if(immersiveCity?.render(now,dt,frame))return;hydrogenTravel.value += dt*hydrogenSpeed;updateHydrogenBubbles(hydrogenTravel.value);const motionNow=now;updateClouds(now*.001);if(tween){tween.elapsed+=dt;const t=Math.min(tween.elapsed/tween.duration,1);applyCameraFlight(tween,t);if(t===1){tween=null;cameraPanStart=now;}}updateTraffic(dt);updateNorthernTraffic(dt);rotors.forEach(r=>{if(r.userData.active)r.rotation.z-=dt*r.userData.rotationSpeed;});updateCityTour(dt);updateKeyboardNavigation(dt);if(followPreview)trackPreview(motionNow*.001);if(!tween&&cameraPanStart!==null&&now>=cameraPanStart){controls.autoRotate=true;controls.autoRotateSpeed=.15*THREE.MathUtils.smoothstep(now-cameraPanStart,0,1800);if(now-cameraPanStart>=1800)cameraPanStart=null;}if(pendingDetailNavigation&&pendingDetailPan){pendingDetailPan.elapsed+=dt;panCityTourCheckpoint(pendingDetailPan.elapsed);}else if(pendingDetailNavigation&&pendingDetailPose){camera.position.copy(pendingDetailPose.position);controls.target.copy(pendingDetailPose.target);}if(tween||cityTour.playing||pendingDetailPan||pendingDetailPose){clearCameraInertia();camera.lookAt(controls.target);}else{const autoRotate=controls.autoRotate;controls.autoRotate=false;controls.update(dt);controls.autoRotate=autoRotate;updateIdleCameraPan(dt);}camera.updateMatrixWorld(true);updateZoneFocus();zones.forEach((z,i)=>{v.set(z.x,z.y,z.z).project(camera);if(activeLocationBadge?.node!==z.el){placeScreenLabel(z.el,(v.x*.5+.5)*innerWidth,(-v.y*.5+.5)*innerHeight+(z.labelOffsetY??0),false,dt);z.el.style.display=v.z>1?'none':'';}if(selected===i){const detail=document.querySelector('#detail'),cardHeight=detail.offsetHeight||220,cardInset=(detail.offsetWidth||280)/2+16;placeScreenLabel(detail,Math.max(cardInset,Math.min(innerWidth-cardInset,(v.x*.5+.5)*innerWidth)),Math.max(cardHeight+16,Math.min(innerHeight-16,(-v.y*.5+.5)*innerHeight+(z.labelOffsetY??0))));const cameraTravelling=!!tween||cityTour.playing&&cityTour.phase!=='panning'&&cityTour.phase!=='closing';detail.style.visibility=v.z>1||cameraTravelling?'hidden':'visible';if(v.z<=1&&!cameraTravelling&&cityTour.phase!=='closing')animateDetailEntrance();}});separateLocationBadges();updateRefuelling(dt);updateTrain(dt);updateStationEscalators(dt);updateStationEntranceSigns(motionNow);updateStationClock();if(now-lastDayNightUpdate>1000){updateDayNight();lastDayNightUpdate=now;}updateStationFlag(motionNow);updateAirportFlag(motionNow);updateAirport(dt);updateRunwayLights(dt);updateCaptureFans(dt);updateHarbour(motionNow);updateHarbourTraffic(dt);moveHeadlamps();updateSea(motionNow);updateFactorySmoke(motionNow);updateWater(dt);updateWaterBubbles(dt);updateCurrent(dt);updateDirections(dt);if(dt>0){cameraMotionVelocity.copy(camera.position).sub(previousCameraPose).divideScalar(dt);cameraTargetVelocity.copy(controls.target).sub(previousCameraTarget).divideScalar(dt);}previousCameraPose.copy(camera.position);previousCameraTarget.copy(controls.target);renderer.render(scene,camera);}startWorldAnimation();if(!globalThis.atlasBoot)cameraPanStart=performance.now();window.atlas={scene,camera,controls,select,reset,setView:setSceneView,cycleView:cycleSceneView,wireframe:wireframeView,cityTour,startCityTour,stopCityTour,zones,panels,rotors,cars,flowRoutes,mergedConduitCount,hydrogenTrucks,stationTrain,trainService,freightTrains,airportPlane,airportPlanes,airportService,lightingState:dayNightState,startup:cityAssembly,northRoadVehicles,getPerformanceInfo:()=>({drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,staticBatchStats})};










































































































































































































































{
 const {createCityXR}=await import(new URL("./city-xr.js?v=nova202",document.baseURI).href);
 immersiveCity=createCityXR({showEntry:xrRequested,THREE,renderer,scene,zones,cityFromStage,footprint:{...mapEdges,bottom:floor.position.y-floor.geometry.parameters.height/2},overview:openingView,advanceWorld:advanceImmersiveWorld,leaveTour:()=>{stopCityTour();window.atlasNarration?.stop();}});
}

