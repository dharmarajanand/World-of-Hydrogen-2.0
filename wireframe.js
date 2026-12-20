/* Pale surfaces and feature edges, prepared once and reversible without rebuilding the city. */
window.createAtlasWireframe=function(THREE,scene,movingRoots,camera){
 const button=document.querySelector('#wireframe-toggle'),caption=button?.querySelector?.('.wireframe-label'),staticRoot=new THREE.Group(),dynamicLines=[],edgeCache=new Map();staticRoot.name='City wireframe outlines';staticRoot.visible=false;scene.add(staticRoot);
 const ink=new THREE.LineBasicMaterial({color:'#414141',transparent:true,opacity:.72,depthWrite:false,toneMapped:false});const lineStyles=new Map([['none',ink]]);let enabled=false,preparing=null,ready=false,segments=0,surfacesActive=false,transitionSerial=0,transitioning=false,warmed=false;

 ink.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPencilPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPencilPosition=position;').replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z-=.0000005*gl_Position.w;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPencilPosition;').replace('#include <color_fragment>','#include <color_fragment>\nfloat pencilPressure=.82+.18*sin(dot(vPencilPosition,vec3(17.1,23.7,13.3)));diffuseColor.a*=pencilPressure;');};ink.customProgramCacheKey=()=> 'hydrogen-pencil-outline-v1';
 function lineStyle(originals){const original=originals.find(material=>material.clippingPlanes?.length)??originals[0],planes=original.clippingPlanes??[],key=planes.length?JSON.stringify([!!original.clipIntersection,...planes.map(p=>[p.normal.x,p.normal.y,p.normal.z,p.constant])]):'none';if(!lineStyles.has(key)){const material=ink.clone();material.clippingPlanes=planes;material.clipIntersection=original.clipIntersection;material.onBeforeCompile=ink.onBeforeCompile;material.customProgramCacheKey=ink.customProgramCacheKey;lineStyles.set(key,material);}return lineStyles.get(key);}
 function update(){button?.setAttribute('aria-pressed',String(enabled));button?.setAttribute('aria-label',enabled?'Return to solid view':'Show wireframe view');if(caption)caption.textContent=preparing?'Preparing…':enabled?'Solid view':'Wireframe';if(button)button.disabled=!!preparing;}
 // Resolve ink after vertex paint, bitmaps, procedural shading and lighting.
 // This includes geometry whose own edges are omitted from the line batches.
 const inkAmount={value:0};
 function bindSurfaces(){
  const seen=new Set();
  scene.traverse(node=>{
   if(!node.material||node.userData.staticBatchSource)return;
   for(const mat of [].concat(node.material)){
    if(!mat||seen.has(mat)||mat.isShadowMaterial)continue;
    seen.add(mat);
    const previous=mat.onBeforeCompile,cacheKey=mat.customProgramCacheKey();
    const kind=mat.userData.inkStyle||((mat.isPointsMaterial||mat.isSpriteMaterial||mat.blending===THREE.AdditiveBlending||mat.isShaderMaterial)?'effect':mat.isLineBasicMaterial?'line':mat.isMeshStandardMaterial?'solid':'flat');
    mat.customProgramCacheKey=()=>cacheKey+'-ink-'+kind;
    mat.onBeforeCompile=function(shader,renderer){
     previous.call(this,shader,renderer);
     shader.uniforms.novaInk=inkAmount;
     let finish='float grey=.952;';
     if(kind==='solid'){
      finish=`
       vec3 surfaceNormal=normalize(normal);
       float facing=abs(dot(surfaceNormal,normalize(vViewPosition)));
       float rim=1.-smoothstep(.03,.23+min(.4,fwidth(facing)),facing);
       float wash=dot(surfaceNormal,normalize(vec3(-.35,.8,.52)));
       float grey=.927+.052*wash-.31*rim;
      `;
     }else if(kind==='grass'){
      // Isolated blades and flowers are unindexed. Trace their edges in the
      // shader instead of allocating hundreds of thousands of line objects.
      shader.vertexShader='varying vec3 bladeEdge;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       int cornerId=gl_VertexID%3;
       bladeEdge=cornerId==0?vec3(1.,0.,0.):cornerId==1?vec3(0.,1.,0.):vec3(0.,0.,1.);
      `);
      shader.fragmentShader='varying vec3 bladeEdge;\n'+shader.fragmentShader;
      finish=`
       vec3 widths=bladeEdge/max(fwidth(bladeEdge),vec3(.0001));
       float grey=mix(.56,.95,smoothstep(.05,.84,min(widths.x,min(widths.y,widths.z))));
      `;
     }else if(kind==='effect')finish='float grey=.94;gl_FragColor.a*=1.-novaInk;';
     else if(kind==='line')finish='float grey=.34;';
     else if(kind==='water')finish='float grey=.932;gl_FragColor.a=mix(gl_FragColor.a,1.,novaInk);';
     else if(kind==='text')finish='float grey=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));';
     // Use display-space grey even on unlit or custom materials. Preserve all
     // of the base shader's clipping, alpha tests, and animated silhouettes.
     const end=shader.fragmentShader.lastIndexOf('}');
     shader.fragmentShader='uniform float novaInk;\n'+shader.fragmentShader.slice(0,end)+`
       if(novaInk>0.){
        ${finish}
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(grey),novaInk);
       }
     `+shader.fragmentShader.slice(end);
    };
    mat.needsUpdate=true;
   }
  });
 }
 function skipped(mesh){if(mesh.userData.staticBatchSource)return true;for(let parent=mesh;parent;parent=parent.parent)if(parent.userData.outlineExcluded)return true;return false;}
 async function prepare(){if(ready)return;scene.updateMatrixWorld(true);const meshes=[];scene.traverse(mesh=>{if(mesh.isMesh&&!skipped(mesh))meshes.push(mesh);});
  const geometries=[...new Set(meshes.filter(m=>(!m.isInstancedMesh||m.userData.rigidInstances)&&m.geometry?.attributes.position).map(m=>m.geometry))];
  let worker;
  try{
   worker=new Worker(new URL('./wireframe-worker.js',document.baseURI),{type:'module'});
   const buffers=await new Promise((resolve,reject)=>{
    worker.onmessage=e=>resolve(e.data);worker.onerror=e=>reject(new Error(e.message));
    worker.postMessage(geometries.map(g=>({position:g.attributes.position.array,index:g.index?.array})));
   });
   buffers.forEach((array,i)=>edgeCache.set(geometries[i],new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(array,3))));
  }catch(error){console.warn('Local outline preparation fallback',error);}
  finally{worker?.terminate();}
  const staticBatches=new Map(),movingBatches=new Map();let lastYield=performance.now();
  function append(batches,key,material,array){if(!batches.has(key))batches.set(key,new Map());const materials=batches.get(key);if(!materials.has(material))materials.set(material,[]);materials.get(material).push(array);}
  // Only rigid instances can be baked into an outline. Keep the result local
  // to the moving root, so rails, ladders and windows stay on the swaying ship.
  const local=new THREE.Matrix4(),instance=new THREE.Matrix4(),pose=new THREE.Matrix4(),point=new THREE.Vector3();
  for(const mesh of meshes){
   if((mesh.isInstancedMesh&&!mesh.userData.rigidInstances)||!mesh.geometry?.attributes.position)continue;
   const geometry=mesh.geometry;
   if(!edgeCache.has(geometry))edgeCache.set(geometry,new THREE.EdgesGeometry(geometry,32));
   const edges=edgeCache.get(geometry).attributes.position.array;
   const profile=geometry.userData.outlineProfile||[];
   if(!edges.length&&!profile.length)continue;
   const originals=Array.isArray(mesh.material)?mesh.material:[mesh.material];
   const material=lineStyle(originals);
   let root=mesh;while(root&&!movingRoots.has(root))root=root.parent;
   if(root){
    geometry.computeBoundingBox();
    const size=geometry.boundingBox.getSize(new THREE.Vector3());
    if(Math.max(size.x,size.y,size.z)<(root.userData.novaVessel?.08:.6))continue;
    local.copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
   }else local.copy(mesh.matrixWorld);
   const count=mesh.isInstancedMesh?mesh.count:1;
   const pipes=mesh.isInstancedMesh&&geometry.type==='CylinderGeometry';
   const array=new Float32Array((edges.length+profile.length+(pipes?24:0))*count);
   let offset=0;
   for(let i=0;i<count;i++){
    pose.copy(local);
    if(mesh.isInstancedMesh){mesh.getMatrixAt(i,instance);pose.multiply(instance);}
    for(const source of [edges,profile]){
     for(let j=0;j<source.length;j+=3){
      point.fromArray(source,j).applyMatrix4(pose).toArray(array,offset);
      offset+=3;
     }
    }
    if(pipes){
     for(let k=0;k<4;k++)for(const h of [-.5,.5]){
      point.set(Math.cos(k*Math.PI/2),h,Math.sin(k*Math.PI/2)).applyMatrix4(pose).toArray(array,offset);offset+=3;
     }
    }
   }
   append(root?movingBatches:staticBatches,root||staticRoot,material,array);
   segments+=array.length/6;
   if(performance.now()-lastYield>8){await new Promise(resolve=>requestAnimationFrame(resolve));lastYield=performance.now();}
  }
  for(const [batches,moving]of[[staticBatches,false],[movingBatches,true]])for(const [root,materials]of batches)for(const [material,arrays]of materials){const merged=new Float32Array(arrays.reduce((sum,array)=>sum+array.length,0));let offset=0;for(const array of arrays){merged.set(array,offset);offset+=array.length;}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(merged,3));geometry.computeBoundingSphere();const line=new THREE.LineSegments(geometry,material);line.name=moving?'Moving feature edges':'Static feature edges';line.visible=!moving||surfacesActive;line.renderOrder=2;line.raycast=()=>{};root.add(line);if(moving)dynamicLines.push(line);}edgeCache.clear();ready=true;
 }
 async function preload(){if(ready)return;if(!preparing){preparing=prepare();update();}const task=preparing;try{await task;}finally{if(preparing===task){preparing=null;update();}}}
 async function warmup(renderer,camera){await preload();if(warmed)return;const nodes=[];scene.traverse(node=>{if(node.isMesh||node.isLine||node.isPoints)nodes.push({node,visible:node.visible,material:node.material});});const rootVisible=staticRoot.visible,shadowPending=renderer.shadowMap.needsUpdate,scissor=renderer.getScissor(new THREE.Vector4()),scissorTest=renderer.getScissorTest();try{for(const entry of nodes)entry.node.visible=false;staticRoot.visible=true;renderer.shadowMap.needsUpdate=false;renderer.setScissor(0,0,1,1);renderer.setScissorTest(true);const resources=[...staticRoot.children,...dynamicLines];for(let i=0;i<resources.length;i+=24){const batch=resources.slice(i,i+24);for(const node of batch)node.visible=true;renderer.render(scene,camera);for(const node of batch)node.visible=false;await new Promise(resolve=>requestAnimationFrame(resolve));}warmed=true;}finally{for(const entry of nodes){entry.node.visible=entry.visible;entry.node.material=entry.material;}staticRoot.visible=rootVisible;renderer.shadowMap.needsUpdate=shadowPending;renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);}}

 async function setEnabled(value,timing={}){
  value=!!value;
  if(value)await preload();
  if(!value&&!surfacesActive){enabled=false;update();return;}
  const token=++transitionSerial,fromInk=surfacesActive?ink.opacity:0;
  const fromSurface=inkAmount.value;
  for(const line of lineStyles.values())line.opacity=fromInk;
  enabled=value;surfacesActive=true;transitioning=true;staticRoot.visible=true;
  for(const line of dynamicLines)line.visible=true;
  document.body.classList.toggle('wireframe-view',enabled);update();
  const start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1350;
  await new Promise(resolve=>{
   function frame(now){
    if(token!==transitionSerial){resolve();return;}
    const t=timing.progress?timing.progress(now):duration?Math.min(1,(now-start)/duration):1;
    const k=t*t*(3-2*t);
    inkAmount.value=THREE.MathUtils.lerp(fromSurface,value?1:0,k);
    for(const line of lineStyles.values())line.opacity=THREE.MathUtils.lerp(fromInk,value?.72:0,k);
    if(t<1){requestAnimationFrame(frame);return;}
    transitioning=false;
    if(!value){surfacesActive=false;staticRoot.visible=false;for(const line of dynamicLines)line.visible=false;}
    update();resolve();
   }
   requestAnimationFrame(frame);
  });
 }
 button?.addEventListener('click',()=>setEnabled(!enabled));update();return{prepare:preload,warmup,bindSurfaces,setEnabled,toggle:()=>setEnabled(!enabled),get state(){return{enabled,ready,transitioning,preparing:!!preparing,segments,warmed,clippedOutlineDrawCalls:[...staticRoot.children,...dynamicLines].filter(line=>line.material.clippingPlanes?.length).length,staticDrawCalls:staticRoot.children.length,dynamicDrawCalls:dynamicLines.length};}};
};
