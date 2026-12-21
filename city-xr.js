import {drawTourQR} from './tour-qr.js?v=nova200';
import {detailMotionDuration,detailSurfaceFrames} from './detail-motion.js';
import {createGazeTour,drawGazeBadge,drawNovaOrb} from './gaze-tour.js?v=nova162';
export function createCityXR({showEntry=false,THREE,renderer,scene,zones,cityFromStage,footprint,overview,advanceWorld,leaveTour}) {
  const ui=document.createElement('section');
  ui.id='city-xr';
  ui.innerHTML=`<div class="ar-heading"><strong>Hydrogen City</strong><button type="button" class="exit">Exit</button></div>
   <p role="status" aria-live="polite"></p>
   <div class="active" hidden>
    <div class="ar-tools" hidden>
     <div class="ar-size"><label for="ar-size">Width</label><input id="ar-size" type="range" min="35" max="150" step="5" value="90"><output for="ar-size">90 cm</output></div>
     <div class="ar-actions"><button type="button" data-turn="-1" aria-label="Rotate left 30 degrees">&#8630; Left</button><button type="button" data-turn="1" aria-label="Rotate right 30 degrees">Right &#8631;</button><button type="button" class="relocate">Move</button></div>
    </div>
   </div>`;
  const overlay=document.createElement('div');
  overlay.className='xr-overlay';ui.hidden=true;overlay.append(ui);document.body.append(overlay);
  const status=ui.querySelector('[role=status]'),active=ui.querySelector('.active');
  const arButton=document.querySelector('#view-ar'),vrButton=document.querySelector('#view-vr'),videoButton=document.querySelector('#view-video');
  const supported=new Set();
  const appleMobile=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const handheld=appleMobile||matchMedia('(pointer:coarse)').matches;
  function syncButtons(){
    arButton.disabled=pending||!!session;
    vrButton.disabled=pending||!!session;
  }
  const glassStyle=document.createElement('link');
  glassStyle.rel='stylesheet';glassStyle.href=new URL('./ar-glass.css?v=nova202',import.meta.url).href;
  document.head.append(glassStyle);
  const arHeading='Explore the Hydrogen City in Augmented Reality';
  function tourIcon(mode){
    const source=mode==='ar'?arButton:mode==='vr'?vrButton:videoButton;
    const icon=source?.querySelector('svg')?.cloneNode(true);
    if(!icon)return Object.assign(document.createElement('img'),{className:'ar-tour-icon',src:'./assets/icon-'+mode+'.svg',alt:''});
    icon.classList.add('ar-tour-icon');icon.setAttribute('aria-hidden','true');
    return icon;
  }
  // Keep the city behind the share panel, with the real navigation menu above it.
  const shareLayer=document.createElement('div');
  shareLayer.className='tour-share-layer';
  document.querySelector('#app').append(shareLayer);
  const openShare=()=>shareLayer.querySelector('dialog[open]');
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let requestedShare=null,shareMotion=null,afterShare=null;

  // Only one dialog may be visible. A switch finishes the old exit first;
  // another click while it shrinks simply changes the pending destination.
  function animateShare(dialog,opening){
    const hidden={transform:'scale(.80)',opacity:0},shown={transform:'scale(1)',opacity:1};
    let from=opening?hidden:shown;
    if(shareMotion){
      // Reverse an interrupted gesture from the exact frame on screen.
      const style=getComputedStyle(dialog);
      from={transform:style.transform,opacity:style.opacity};
      shareMotion.onfinish=null;shareMotion.cancel();shareMotion=null;
    }
    dialog.toggleAttribute('data-leaving',!opening);
    function finish(){
      const finished=shareMotion;
      shareMotion=null;
      if(!opening)dialog.close();
      finished?.cancel();
      if(!opening){
        const action=afterShare;afterShare=null;
        if(requestedShare)showShare(requestedShare);
        else action?.();
      }
    }
    if(reduceMotion.matches||!dialog.animate){finish();return;}
    shareMotion=dialog.animate([from,opening?shown:hidden],{
      duration:opening?300:185,fill:'both',
      easing:opening?'cubic-bezier(.18,.78,.25,1)':'cubic-bezier(.4,0,.78,.52)'
    });
    shareMotion.onfinish=finish;
  }
  function showShare(next,after=null){
    afterShare=after;
    requestedShare=next;
    shareLayer.classList.toggle('share-active',!!next);
    const current=openShare();
    if(current){
      const leaving=current.hasAttribute('data-leaving');
      if(current===next&&leaving)animateShare(current,true);
      else if(current!==next&&!leaving)animateShare(current,false);
      return;
    }
    if(!next)return;
    const menuToggle=document.querySelector('#locations-toggle');
    if(menuToggle.getAttribute('aria-expanded')==='true')menuToggle.click();
    next.removeAttribute('data-leaving');
    next.show();
    if(next===vrShare)void issueCode();
    animateShare(next,true);
  }
  function toggleShare(dialog){
    const next=requestedShare===dialog?null:dialog;
    showShare(next);
    return !!next;
  }
  // Intercept the native method=dialog close so X and Escape use the same exit.
  shareLayer.addEventListener('submit',event=>{
    event.preventDefault();showShare(null);
  });
  document.addEventListener('click',event=>{
    const current=openShare();
    if(!current||current.contains(event.target)||event.target.closest('#view-ar,#view-vr,#view-video'))return;
    showShare(null);
  },true);
  window.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!openShare())return;
    event.preventDefault();event.stopPropagation();showShare(null);
  },true);
  // AR, VR and video share the sidebar glass and a single keyboard-accessible layout.
  function tourDialog(mode,title,label,actionTag='button'){
    const dialog=document.createElement('dialog');
    dialog.className='ar-handoff ar-tour-glass tour-share '+mode+'-share';
    dialog.setAttribute('aria-labelledby',mode+'-share-title');
    dialog.innerHTML=`<form method="dialog">
      <button class="tour-close" aria-label="Close" autofocus><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <h2 id="${mode}-share-title">${title}</h2>
      <div class="tour-code" hidden><canvas role="img" aria-label="QR code for ${title}"></canvas></div>
      <p role="status"></p>
      <div class="tour-actions" role="group" aria-label="Link actions">
        <${actionTag} class="tour-primary ar-demo" ${actionTag==='button'?'type="button"':''}>${label}</${actionTag}>
        <button type="button" class="tour-copy ${mode}-copy" aria-label="Copy link" hidden>
          <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="8" y="8" width="12" height="13" rx="2.5"/><path d="M15 6V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/></svg>
          <span class="copy-tip" role="status">Copy link</span>
        </button>
      </div>
      <input hidden readonly class="manual-link" aria-label="Select and copy link">
    </form>`;
    dialog.querySelector("h2").before(tourIcon(mode));
    const code=dialog.querySelector('.tour-code'),copy=dialog.querySelector('.tour-copy'),manual=dialog.querySelector('input');
    const tip=copy.querySelector('span'),hint=dialog.querySelector('p'),action=dialog.querySelector('.tour-primary');
    let feedback,originalHint,shareUrl='';
    function reset(){
      clearTimeout(feedback);if(copy.dataset.done)hint.textContent=originalHint;delete copy.dataset.done;tip.textContent='Copy link';manual.hidden=true;
    }
    function setLink(url){
      reset();
      // The code, hint and action row occupy the same space even while Wi-Fi responds.
      code.querySelector('.tour-error')?.remove();
      code.hidden=copy.hidden=false;
      code.setAttribute('aria-busy',String(!url));copy.disabled=!url;
      shareUrl=url?new URL(url,document.baseURI).href:'';
      if(!shareUrl)return;
      if(mode==='ar')hint.textContent='Scan the QR code to view on your mobile.';
      if(mode==='vr')hint.textContent='Scan the QR code to view in your headset.';
      drawTourQR(code.querySelector('canvas'),shareUrl,mode==='video'?'360':mode);
    }
    copy.onclick=async()=>{
      const current=shareUrl;
      try{
        await navigator.clipboard.writeText(current);
        if(!dialog.open||shareUrl!==current)return;
        reset();originalHint=hint.textContent;hint.textContent='Link copied';copy.dataset.done='true';
        feedback=setTimeout(reset,1900);
      }catch{
        if(!dialog.open||shareUrl!==current)return;
        manual.value=current;manual.hidden=false;manual.focus();manual.select();
      }
    };
    dialog.addEventListener('close',reset);
    shareLayer.append(dialog);
    const source=mode==='ar'?arButton:mode==='vr'?vrButton:videoButton;
    dialog.id=mode+'-share';
    source.setAttribute('aria-haspopup','dialog');
    source.setAttribute('aria-controls',dialog.id);
    return {dialog,hint,action,setLink};
  }
  const localHost=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const arPanel=tourDialog('ar','Green Hydrogen AR','Open AR link');
  const {dialog:qr,action:previewButton}=arPanel;
  const arBase = localHost ? 'https://dharmarajanand.github.io/World-of-Hydrogen-2.0/' : new URL('./',location.href);
  arPanel.setLink(new URL('?xr=ar',arBase).href);
  // Use the loaded NOVA scene for the tour, including the desktop stereo fallback.
  const panorama=document.createElement('section');
  panorama.className='city-panorama';
  panorama.hidden=true;
  panorama.innerHTML='<div class="look" aria-label="Look around"></div><button class="vr-exit" aria-label="Exit VR">Exit VR</button><span class="vr-motion" hidden role="status"></span>';
  document.body.append(panorama);
  const panoCamera=new THREE.PerspectiveCamera(70,1,.1,2200);
  const gaze=createGazeTour(THREE,zones),direction=new THREE.Vector3(),aimUp=new THREE.Vector3();
  const stereo=new THREE.StereoCamera();stereo.aspect=.5;
  const eyes=[0,1].map(()=>{
    const pane=document.createElement('div');pane.className='tour-eye';
    pane.innerHTML='<canvas class="gaze-dot" width="232" height="128" aria-hidden="true"></canvas>';
    panorama.insertBefore(pane,panorama.querySelector('.look'));return pane;
  });
  let flight=null,calibrated=false,tourFullscreen=false;
  const sensorOffset=new THREE.Quaternion(),sensorPose=new THREE.Quaternion(),sensorEuler=new THREE.Euler();
  const vertical=new THREE.Vector3(0,0,1);
  const cameraBasis=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
  function orient(e){
    if(flight||pointers.size||e.alpha==null||e.beta==null||e.gamma==null)return;
    const rad=Math.PI/180;
    sensorPose.setFromEuler(sensorEuler.set(e.beta*rad,e.alpha*rad,-e.gamma*rad,'YXZ')).multiply(cameraBasis)
      .multiply(new THREE.Quaternion().setFromAxisAngle(vertical,-(screen.orientation?.angle??window.orientation??0)*rad));
    if(!calibrated){sensorOffset.copy(sensorPose).invert().premultiply(panoCamera.quaternion);calibrated=true;}
    panoCamera.quaternion.copy(sensorOffset).multiply(sensorPose);
  }
  let panoStop=-1;
  function landmarkCameraPosition(zone){
    const position=new THREE.Vector3(...zone.viewPosition);
    return position.lerp(new THREE.Vector3(...zone.viewTarget),0.20);
  }
  function showStop(index,now){
    flight=null;calibrated=false;gaze.reset();panoStop=index;
    const zone=zones[index];
    panoCamera.position.copy(zone?landmarkCameraPosition(zone):overview.position);
    panoCamera.lookAt(zone?new THREE.Vector3(...zone.viewTarget):overview.target);
    arriveAtBoard(index,now);
  }
  function flightDuration(from,to){
    return 3000+5000*THREE.MathUtils.smoothstep(from.distanceTo(to),20,150);
  }
  function flightEase(t){return t*t*t*(t*(6*t-15)+10);}
  function visit(index,now){
    if(flight||!zones[index])return;
    if(index===panoStop){arriveAtBoard(index,now);return;}
    const zone=zones[index],destination=panoCamera.clone();
    destination.position.copy(landmarkCameraPosition(zone));destination.lookAt(...zone.viewTarget);
    stopAndCollapse(now);
    flight={index,start:now,duration:flightDuration(panoCamera.position,destination.position),from:panoCamera.position.clone(),to:destination.position,rotation:panoCamera.quaternion.clone(),endRotation:destination.quaternion};
    gaze.reset();
  }
  const look=panorama.querySelector('.look'),pointers=new Map(),projected=new THREE.Vector3();
  function pick(x,y){
    const bounds=renderer.domElement.getBoundingClientRect(),half=Math.floor(bounds.width/2);
    const right=x-bounds.left>=half,width=right?bounds.width-half:half;
    const eye=right?stereo.cameraR:stereo.cameraL;
    if(board.visible){
      projected.copy(board.position).applyMatrix4(eye.matrixWorldInverse);
      const depth=-projected.z;
      projected.applyMatrix4(eye.projectionMatrix);
      const u=2*(x-bounds.left-(right?half:0))/width-1,v=1-2*(y-bounds.top)/bounds.height;
      const m=eye.projectionMatrix.elements;
      const now=performance.now();
      const hit=depth>0&&boardHit((u-projected.x)*depth/m[0],(v-projected.y)*depth/m[5],now);
      if(hit===2)stopAndCollapse(now);
      if(hit)return;
    }
    let nearest=-1,limit=22*22;
    gaze.group.children.forEach((pin,index)=>{
      if(!pin.visible)return;
      projected.copy(pin.position).project(eye);
      if(projected.z< -1||projected.z>1||Math.abs(projected.x)>1||Math.abs(projected.y)>1)return;
      const dx=bounds.left+(right?half:0)+(projected.x+1)*width/2-x;
      const dy=bounds.top+(1-projected.y)*bounds.height/2-y;
      const squared=dx*dx+dy*dy;
      if(squared<limit){nearest=index;limit=squared;}
    });
    if(nearest>=0)visit(nearest,performance.now());
  }
  function zoom(factor){

    panoCamera.fov=THREE.MathUtils.clamp(panoCamera.fov*factor,30,95);
    panoCamera.updateProjectionMatrix();
  }
  const separation=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
  look.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(Math.sign(e.deltaY)*.1));},{passive:false});
  look.onpointerdown=e=>{
    if(e.button!==0)return;

    look.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,drag:false});
    if(pointers.size>1)for(const p of pointers.values())p.drag=true;
  };
  look.onpointermove=e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const pinch=pointers.size===2,oldDistance=pinch?separation():0;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(pinch){const distance=separation();if(distance&&oldDistance)zoom(oldDistance/distance);return;}
    if(pointers.size!==1||flight)return;
    if(Math.hypot(p.x-p.startX,p.y-p.startY)>4)p.drag=true;
    if(!p.drag)return;
    const angles=new THREE.Euler().setFromQuaternion(panoCamera.quaternion,'YXZ');
    const rate=panoCamera.fov*Math.PI/180/Math.max(1,look.clientHeight);
    angles.y+=dx*rate;angles.x=THREE.MathUtils.clamp(angles.x+dy*rate,-1.55,1.55);
    panoCamera.quaternion.setFromEuler(angles);calibrated=false;
  };
  look.onpointerup=e=>{
    const p=pointers.get(e.pointerId);pointers.delete(e.pointerId);
    if(p&&!p.drag&&Math.hypot(e.clientX-p.startX,e.clientY-p.startY)<=4)pick(e.clientX,e.clientY);
  };
  look.onlostpointercapture=look.onpointercancel=e=>{pointers.delete(e.pointerId);};
  document.addEventListener('visibilitychange',()=>{gaze.reset();closeSince=null;paintGaze(0);});
  function prepareVrShortcut(){
    if(document.querySelector('link[rel="manifest"]'))return;
    const manifest=document.createElement('link');
    manifest.rel='manifest';
    manifest.href=new URL('./vr.webmanifest',import.meta.url).href;
    document.head.append(manifest);
  }
  function explainIphoneFullscreen(){
    if(!appleMobile||panorama.hidden||navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches)return;
    const dialog=document.createElement('dialog');
    dialog.className='ar-handoff';
    dialog.setAttribute('aria-label','Full-screen VR on iPhone');
    dialog.innerHTML='<form method="dialog"><h2>Full-screen VR on iPhone</h2><p>Tap Share, then Add to Home Screen. Open Hydrogen City VR from that icon and tap Start VR to tour without the address bar.</p><button>Continue in browser</button></form>';
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);
    dialog.showModal();
  }
  function requestTourFullscreen(onUnavailable){
    const root=document.documentElement;
    if(document.fullscreenElement||document.webkitFullscreenElement||navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches)return;
    const request=root.requestFullscreen||root.webkitRequestFullscreen;
    const unavailable=()=>queueMicrotask(()=>onUnavailable?.());
    if(!request){unavailable();return;}
    try{
      Promise.resolve(request.call(root,{navigationUI:'hide'}))
        .then(()=>{tourFullscreen=true;}).catch(unavailable);
    }catch{unavailable();}
  }
  function exitTourFullscreen(){
    if(tourFullscreen&&(document.fullscreenElement||document.webkitFullscreenElement)){
      Promise.resolve((document.exitFullscreen||document.webkitExitFullscreen).call(document)).catch(()=>{});
    }
    tourFullscreen=false;
  }
  qr.addEventListener('close',()=>{if(panorama.hidden)exitTourFullscreen();});
  function openPanorama(){
    prepareVrShortcut();
    if(handheld)requestTourFullscreen(explainIphoneFullscreen);

    leaveTour();ui.hidden=true;panorama.hidden=false;
    panorama.classList.add('split-view');document.body.classList.add('panorama-open');
    panoCamera.fov=70;panoCamera.updateProjectionMatrix();scene.add(gaze.group,panelLayer);showStop(-1);
    window.addEventListener('deviceorientation',orient);
    const hint=panorama.querySelector('.vr-motion');hint.hidden=true;
    function denied(){hint.hidden=false;hint.textContent='Drag to look around. To use head movement, allow motion access when you reopen VR.';}
    if(window.DeviceOrientationEvent?.requestPermission)window.DeviceOrientationEvent.requestPermission().then(result=>{if(result!=='granted')denied();},denied);
  }
  function closePanorama(){
    exitTourFullscreen();
    window.atlasNarration?.stop();pointers.clear();tourFullscreen=false;flight=null;gaze.reset();gaze.group.removeFromParent();panelLayer.removeFromParent();hideBoard();
    window.removeEventListener('deviceorientation',orient);
    panorama.hidden=true;document.body.classList.remove('panorama-open');
  }
  window.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panorama.hidden)panorama.querySelector('.vr-exit').click();});
  panorama.querySelector('.vr-exit').onclick=()=>{closePanorama();document.querySelector('#view-vr').focus();};
  const stage=new THREE.Scene(),anchor=new THREE.Group(),world=new THREE.Group();
  const eye=new THREE.PerspectiveCamera(70,1,.01,2200);
  const reticle=new THREE.Mesh(new THREE.RingGeometry(.059,.067,56).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x2bcabe,side:THREE.DoubleSide}));
  reticle.visible=false;reticle.matrixAutoUpdate=false;anchor.add(world);stage.add(anchor,reticle);
  const boardCanvas=document.createElement('canvas');boardCanvas.width=896;
  const texture=new THREE.CanvasTexture(boardCanvas);texture.colorSpace=THREE.SRGBColorSpace;
  const panelLayer=new THREE.Group();
  panelLayer.renderOrder=9;
  const board=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false,depthWrite:false,toneMapped:false}));
  board.visible=false;board.renderOrder=9;board.center.set(.5,0);panelLayer.add(board);
  let closeSince=null,openBoard=-1,motion=null,boardDeadline=Infinity;
  const measure=document.createElement('div');
  measure.style.cssText='position:fixed;left:-10000px;top:0;visibility:hidden;contain:strict;box-sizing:border-box;pointer-events:none';
  document.body.append(measure);
  const artwork=document.createElement('canvas');
  function saveArtwork(){
    artwork.width=boardCanvas.width;artwork.height=boardCanvas.height;
    artwork.getContext('2d').drawImage(boardCanvas,0,0);
  }
  function startMotion(opening,now){
    motion?.animation.cancel();
    const animation=measure.animate(detailSurfaceFrames(opening,artwork.width/3,artwork.height/3),
      {duration:detailMotionDuration,easing:'linear',fill:'both'});
    animation.pause();animation.currentTime=0;
    motion={opening,start:now,animation,reverseFrom:null};
  }
  // Use the same bottom-anchored sprite coordinates for gaze and taps in either eye.
  const closeInset=27,closeRadius=22;
  const relative=new THREE.Vector3(),across=new THREE.Vector3(),above=new THREE.Vector3();
  function boardHit(rightOffset,upOffset,now){
    if(!board.visible||openBoard<0||!board.scale.x||!board.scale.y)return 0;
    const w=artwork.width/3,h=artwork.height/3;
    const x=(board.center.x+rightOffset/board.scale.x)*w;
    const y=(1-board.center.y-upOffset/board.scale.y)*h;
    if(x<0||x>w||y<0||y>h)return 0;
    const ready=!motion||(motion.opening&&motion.reverseFrom===null&&now-motion.start>=detailMotionDuration*.82);
    return ready&&Math.hypot(x-w+closeInset,y-closeInset)<=closeRadius?2:1;
  }
  function stopAndCollapse(now){
    window.atlasNarration?.stop();
    boardDeadline=Infinity;
    collapseBoard(now);
  }
  function updateGaze(position,dir,now,up){
    let hit=0;
    if(board.visible&&!document.hidden){
      relative.subVectors(board.position,position);
      if(relative.dot(dir)>0){
        across.crossVectors(dir,up).normalize();above.crossVectors(across,dir);
        hit=boardHit(-relative.dot(across),-relative.dot(above),now);
      }
    }
    const result=gaze.update(position,dir,now,up,!!hit);
    if(hit!==2){closeSince=null;return result;}
    // Both headset and stereo views use a fresh, uninterrupted dwell on X.
    closeSince??=now;
    const progress=(now-closeSince)/gaze.dwellMs;
    if(progress<1)return {target:zones.length,progress};
    closeSince=null;
    stopAndCollapse(now);
    return result;
  }
  function collapseBoard(now){
    if(!board.visible||motion?.opening===false||motion?.reverseFrom!=null)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){hideBoard();return;}
    if(motion?.opening && now-motion.start<detailMotionDuration){
      motion.reverseFrom=Math.max(0,now-motion.start);motion.start=now;
    }else startMotion(false,now);
  }
  function hideBoard(){
    closeSince=null;
    if(openBoard>=0)gaze.group.children[openBoard].visible=true;
    motion?.animation.cancel();motion=null;openBoard=-1;board.visible=false;
  }
  function arriveAtBoard(index,now){
    if(index<0){hideBoard();return;}
    if(index===openBoard)return;
    showBoard(index,now);
    void window.atlasNarration?.play(index,()=>{
      if(openBoard===index)collapseBoard(performance.now());
    });
  }
  function showBoard(index,now){
    hideBoard();openBoard=index;board.visible=true;
    // Muted tours have no narration end callback. Return the badge after the reading time.
    boardDeadline=now+1000*Math.max(6,window.atlasNarration?.state?.durations?.[index]??10);
    gaze.group.children[index].visible=false;
    // One canvas texture, generated from the active city stop and shared between the eyes.
    const zone=zones[index];
    paintBoard(String(index+1).padStart(2,'0')+'  '+zone.name,zone.copy);
    saveArtwork();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)startMotion(true,now);
  }
  function sizeBoard(position,now){
    if(!board.visible||openBoard<0)return;
    if(now>=boardDeadline&&!window.atlasNarration?.state?.busy){
      boardDeadline=Infinity;collapseBoard(now);
      if(!board.visible)return;
    }
    const pin=gaze.group.children[openBoard];
    const distance=pin.position.distanceTo(position);
    const w=artwork.width/3,h=artwork.height/3;
    let width=w,height=h,expanded=1;
    if(motion){
      const time=motion.reverseFrom===null?now-motion.start:motion.reverseFrom-(now-motion.start);
      const t=THREE.MathUtils.clamp(time/detailMotionDuration,0,1);
      motion.animation.currentTime=t*detailMotionDuration;
      const style=getComputedStyle(measure);width=parseFloat(style.width);height=parseFloat(style.height);
      const progress=motion.opening?t:1-t;
      expanded=THREE.MathUtils.clamp((progress-.4)/.42,0,1);
      const fade=THREE.MathUtils.clamp((progress-.82)/.18,0,1);
      const c=boardCanvas.getContext('2d');
      c.setTransform(boardCanvas.width/width,0,0,boardCanvas.height/height,0,0);
      c.clearRect(0,0,width,height);
      c.save();c.beginPath();c.roundRect(0,0,width,height,17);c.clip();
      const padding=parseFloat(style.paddingLeft),top=parseFloat(style.paddingTop);
      const orbSize=18+12*expanded,fontSize=12+8*expanded;
      const glass=c.createLinearGradient(0,0,width,height);glass.addColorStop(0,'#f5fbfc');glass.addColorStop(1,'#dbeaf0');
      c.fillStyle=glass;c.fillRect(0,0,width,height);c.strokeStyle='#fff';c.lineWidth=2;c.stroke();
      c.drawImage(artwork,23*3,22*3,30*3,30*3,padding,top,orbSize,orbSize);
      c.fillStyle='#008fb6';c.textBaseline='middle';c.font='700 '+fontSize+'px Manrope';
      const tx=padding+orbSize+7,cy=top+orbSize/2,num=String(openBoard+1).padStart(2,'0');
      c.fillText(num,tx,cy);
      c.globalAlpha=THREE.MathUtils.clamp(progress/.4,0,1);
      const titleX=tx+c.measureText(num).width+7;c.font='700 '+(13+7*expanded)+'px Manrope';
      c.fillText(zones[openBoard].name,titleX,cy);
      if(fade>0){c.globalAlpha=fade;c.drawImage(artwork,0,0,width,height);}
      c.restore();texture.needsUpdate=true;
      if((motion.reverseFrom!==null&&time<=0)||(!motion.opening&&t===1)){hideBoard();return;}
      if(motion.opening&&t===1){motion.animation.cancel();motion=null;}
    }
    const unit=distance*.34/300;
    // Match the actual gaze badge at the collapsed endpoint in both eyes.
    const badgeWidth=pin.scale.x*220/232,badgeHeight=pin.scale.y*104/128;
    const widthFraction=(width-62)/(w-62),heightFraction=(height-34)/(h-34);
    board.scale.set(THREE.MathUtils.lerp(badgeWidth,w*unit,widthFraction),
      THREE.MathUtils.lerp(badgeHeight,h*unit,heightFraction),1);
    board.center.y=.5*(1-heightFraction);
    board.position.copy(pin.position);board.position.y+=distance*.044*heightFraction;
  }
  const orbCanvas=eyes[0].querySelector('.gaze-dot');
  const orb=orbCanvas.getContext('2d'),otherEye=eyes[1].querySelector('.gaze-dot').getContext('2d');
  const orbTexture=new THREE.CanvasTexture(orbCanvas);orbTexture.colorSpace=THREE.SRGBColorSpace;
  const pointerLayer=new THREE.Group();pointerLayer.renderOrder=10;stage.add(pointerLayer);
  const headsetDot=new THREE.Sprite(new THREE.SpriteMaterial({map:orbTexture,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));
  headsetDot.scale.set(.032*232/128,.032,1);headsetDot.center.set(64/232,.5);
  let painted=-1,paintedTarget=-2;
  function paintGaze(progress,target=-1){
    const step=Math.round(progress*360);
    if(step===painted&&target===paintedTarget)return;
    painted=step;paintedTarget=target;
    drawGazeBadge(orb,-1,target<0?null:step/360);
    otherEye.clearRect(0,0,232,128);otherEye.drawImage(orbCanvas,0,0);orbTexture.needsUpdate=true;
  }
  paintGaze(0);
  headsetDot.renderOrder=10;headsetDot.visible=false;pointerLayer.add(headsetDot);
  const headPoint=new THREE.Vector3(),headRotation=new THREE.Quaternion(),worldRay=new THREE.Vector3();
  let headsetFlight=null;
  let session=null,mode=null,hits=null,placed=false,pending=false,stop=-1,firstPose=true;
  let initialHeading=0,origin=new THREE.Vector3(),savedClip=[],savedXR=false;
  const arPlanes=[],modelClipPlanes=new Map(),demoCamera=new THREE.PerspectiveCamera(39,1,.01,16);
  const tools=ui.querySelector('.ar-tools'),widthInput=ui.querySelector('#ar-size'),readout=ui.querySelector('output'),move=ui.querySelector('.relocate');
  const boardWidth=footprint.east-footprint.west,centreX=(footprint.east+footprint.west)/2,centreZ=(footprint.south+footprint.north)/2;
  let preview=false,yaw=0,lastFocus=null,drag=null,elevation=.61;
  const overlayGuard=document.createElement('div');
  overlayGuard.className='ar-preview-orbit';overlayGuard.hidden=true;overlay.prepend(overlayGuard);
  const bounds=[[[1,0,0],-footprint.west+.01],[[-1,0,0],footprint.east+.01],[[0,0,1],-footprint.north+.01],[[0,0,-1],footprint.south+.01],[[0,1,0],-footprint.bottom+.01],[[0,-1,0],72]];
  function updateTable(){
    readout.textContent=widthInput.value+' cm';
    if(!placed)return;
    anchor.scale.setScalar(Number(widthInput.value)/100/boardWidth);
    anchor.rotation.set(0,yaw,0);
    world.position.set(-centreX,-footprint.bottom,-centreZ);
    world.updateWorldMatrix(true,false);
    arPlanes.splice(0,arPlanes.length,...bounds.map(([axis,d])=>new THREE.Plane(new THREE.Vector3(...axis),d).applyMatrix4(world.matrixWorld)));
  }
  function showTable(){
    placed=true;anchor.visible=true;reticle.visible=false;tools.hidden=false;
    move.textContent=preview?'Reset':'Move';
    modelClipPlanes.clear();
    scene.traverse(object=>{
      for(const material of [].concat(object.material||[]))for(const plane of material.clippingPlanes||[]){
        if(!modelClipPlanes.has(plane))modelClipPlanes.set(plane,plane.clone());
      }
    });
    updateTable();
    message(preview?'Tabletop preview. Drag to look around.':'Walk around the city or adjust it below.');
  }
  function resetTable(){
    yaw=preview?-.28:0;widthInput.value='90';elevation=.61;updateTable();
  }
  function beginPreview(){
    if(preview||pending||session)return;
    lastFocus=arButton;
    if(qr.open)qr.close();
    leaveTour();preview=true;stage.background=scene.background;
    overlayGuard.hidden=false;document.body.classList.add('ar-table-preview');
    ui.hidden=false;active.hidden=false;anchor.position.set(0,0,0);
    resetTable();showTable();ui.querySelector('.exit').focus({preventScroll:true});
  }
  function closePreview(){
    if(!preview)return;
    preview=false;drag=null;placed=false;reticle.visible=false;modelClipPlanes.clear();
    overlayGuard.hidden=tools.hidden=ui.hidden=active.hidden=true;
    document.body.classList.remove('ar-table-preview');
    lastFocus?.focus({preventScroll:true});
  }
  widthInput.oninput=updateTable;
  for(const button of tools.querySelectorAll('[data-turn]'))button.onclick=()=>{yaw+=Number(button.dataset.turn)*Math.PI/6;updateTable();};
  move.onclick=()=>{
    if(preview){resetTable();return;}
    placed=false;reticle.visible=false;anchor.visible=false;tools.hidden=true;
    message('Aim at a new flat surface and tap the ring to place the city.');
  };
  overlayGuard.onpointerdown=e=>{
    if(!preview||drag)return;
    overlayGuard.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,elevation};
  };
  overlayGuard.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    yaw=drag.yaw+(e.clientX-drag.x)*.009;
    elevation=THREE.MathUtils.clamp(drag.elevation+(e.clientY-drag.y)*.005,.14,1.48);updateTable();
  };
  overlayGuard.onlostpointercapture=()=>{drag=null;};
  window.addEventListener('keydown',e=>{if(preview&&e.key==='Escape'){e.preventDefault();closePreview();}});
  function startArHere(){
    if(qr.open)qr.close();
    if(supported.has('immersive-ar'))void enter('immersive-ar');
    else if(appleMobile)location.assign('./ar.html');
    else beginPreview();
  }
  previewButton.onclick=()=>{
    if(supported.has('immersive-ar')){showShare(null);void enter('immersive-ar');}
    else showShare(null,startArHere);
  };
  function message(s){status.textContent=s;}
  function paintBoard(title,body){
    const c=boardCanvas.getContext('2d'),scale=3,textX=60,padding=22;
    c.font='700 20px Manrope';
    const width=Math.ceil(Math.max(336,textX+c.measureText(title).width+padding+38));
    const lines=[];
    let line='';
    c.font='400 15px Manrope';
    for(const word of body.trim().split(/\s+/)){
      const next=line?line+' '+word:word;
      if(line&&c.measureText(next).width>width-textX-padding){lines.push(line);line=word;}
      else line=next;
    }
    if(line)lines.push(line);
    const bodyBaseline=72,lineHeight=21;
    const height=Math.ceil(bodyBaseline+(lines.length-1)*lineHeight+c.measureText(lines.at(-1)||'').actualBoundingBoxDescent+padding);
    if(boardCanvas.width!==width*scale||boardCanvas.height!==height*scale){
      texture.dispose();boardCanvas.width=width*scale;boardCanvas.height=height*scale;
    }
    c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,width,height);
    const glass=c.createLinearGradient(0,0,width,height);
    glass.addColorStop(0,'#fcfeff');glass.addColorStop(.48,'#f1f9fb');glass.addColorStop(1,'#def0f7');
    c.fillStyle=glass;c.strokeStyle='rgba(255,255,255,.91)';c.lineWidth=1.5;
    c.beginPath();c.roundRect(1,1,width-2,height-2,17);c.fill();c.stroke();
    drawNovaOrb(c,38,37,14.5);
    c.font='700 20px Manrope';c.fillStyle='#008fb6';c.textBaseline='middle';
    c.fillText(title,textX,37);
    c.save();c.translate(width-closeInset,closeInset);
    c.fillStyle='#e3e4ff';c.strokeStyle='#c3c3f6';c.lineWidth=1;
    c.beginPath();c.arc(0,0,16,0,Math.PI*2);c.fill();c.stroke();
    c.strokeStyle='#44389e';c.lineWidth=2.6;c.lineCap='round';
    c.beginPath();c.moveTo(-5.5,-5.5);c.lineTo(5.5,5.5);c.moveTo(-5.5,5.5);c.lineTo(5.5,-5.5);c.stroke();c.restore();
    c.font='400 15px Manrope';c.fillStyle='#354f60';c.textBaseline='alphabetic';
    lines.forEach((text,i)=>c.fillText(text,textX,bodyBaseline+i*lineHeight));
    texture.needsUpdate=true;
  }
  function viewpoint(index,now){
    headsetFlight=null;gaze.reset();
    stop=index;
    const zone=zones[index],pos=zone?landmarkCameraPosition(zone):overview.position.clone(),aim=zone?new THREE.Vector3(...zone.viewTarget):overview.target.clone();
    const direction=aim.sub(pos);anchor.rotation.set(0,Math.atan2(direction.x,-direction.z)-initialHeading,0);anchor.scale.setScalar(1);world.position.copy(pos).multiplyScalar(-1);anchor.position.copy(origin);anchor.visible=true;
    arriveAtBoard(index,now);

  }
  function select(){
    if(mode!=='immersive-ar'||placed||!reticle.visible)return;
    anchor.position.setFromMatrixPosition(reticle.matrix);showTable();
  }
  function cleanup(){
    window.atlasNarration?.stop();headsetFlight=null;headsetDot.visible=false;panelLayer.removeFromParent();gaze.group.removeFromParent();gaze.reset();
    hits?.cancel();hits=null;session=null;mode=null;pending=false;placed=false;reticle.visible=false;hideBoard();
    tools.hidden=true;modelClipPlanes.clear();arPlanes.length=0;cityFromStage.value.identity();
    renderer.clippingPlanes=savedClip;renderer.xr.enabled=savedXR;
    active.hidden=true;ui.hidden=true;
    syncButtons();message('Choose a view.');
  }
  async function enter(type){
    if(pending||session)return;pending=true;syncButtons();
    let requested;
    try{
      const ar=type==='immersive-ar';
      if(!ar&&!supported.has(type)){
        const available=await navigator.xr?.isSessionSupported(type);
        if(!available)throw new DOMException('Immersive VR unavailable','NotSupportedError');
        supported.add(type);
      }
      const options=ar?{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay'],domOverlay:{root:overlay}}:{optionalFeatures:['local-floor']};
      
      const request=navigator.xr.requestSession(type,options);
      void window.atlasMusic?.getContext()?.resume().catch(()=>{});
      requested=await request;leaveTour();session=requested;mode=type;firstPose=true;placed=false;
      savedClip=renderer.clippingPlanes;savedXR=renderer.xr.enabled;renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
      requested.addEventListener('end',cleanup,{once:true});requested.addEventListener('select',select);
      await renderer.xr.setSession(requested);
      if(session!==requested)return;
      if(ar){
        const viewer=await requested.requestReferenceSpace('viewer');const source=await requested.requestHitTestSource({space:viewer});
        if(session!==requested){source.cancel();return;}hits=source;stage.background=null;anchor.visible=false;resetTable();tools.hidden=true;
        message('Move your phone slowly over a table or floor. Tap when the ring appears.');
      }else{stage.background=scene.background;message('Hold the center orb on any number for two seconds to visit or reopen it.');}
      active.hidden=!ar;ui.hidden=!ar;pending=false;
    }catch(error){
      if(requested&&session===requested)await requested.end().catch(()=>{});
      ui.hidden=true;
      pending=false;
      syncButtons();
      if(type==='immersive-vr'&&error.name!=='NotAllowedError'){
        ui.hidden=true;
        openPanorama();
        return;
      }
      ui.hidden=false;message(error.name==='NotAllowedError'?'Camera or headset access was declined. You can try again.':'This device could not start the immersive view. Try a compatible browser or explore in 3D.');
    }
  }
  ui.addEventListener('beforexrselect',e=>e.preventDefault());
  ui.querySelector('.exit').onclick=()=>{
    if(preview)closePreview();else if(session)void session.end();else ui.hidden=true;
  };

  const video=tourDialog('video','Hydrogen 360\u00b0 video','Link to the video','a');
  videoButton.disabled=true;
  videoButton.title='360\u00b0 video will be available after publication';
  async function configureVideo(){
    try{
      const response=await fetch('./youtube-video.json',{cache:'no-cache'});if(!response.ok)return;
      const {videoId}=await response.json();if(!/^[A-Za-z0-9_-]{11}$/.test(videoId||''))return;
      video.action.href='https://youtu.be/'+videoId;
      video.setLink(video.action.href);
      video.hint.textContent='Scan the QR code to watch the 360\u00b0 tour.';
      videoButton.title='Watch the 360\u00b0 video';videoButton.disabled=false;
    }catch{ /* An unpublished video has no active destination. */ }
  }
  video.action.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(video.action.target==='_blank'){showShare(null);return;}
    event.preventDefault();
    showShare(null,()=>location.assign(video.action.href));
  });
  videoButton.onclick=()=>{
    if(toggleShare(video.dialog))window.atlasNarration?.stop();
  };
  // Direct VR URLs bypass the sharing panel, including URLs opened by a scan.
  function startVrHere(){
    if(supported.has('immersive-vr'))void enter('immersive-vr');
    else openPanorama();
  }
  const vrPanel=tourDialog('vr','Green Hydrogen VR','Open VR link');
  const {dialog:vrShare,hint}=vrPanel;
  vrPanel.action.onclick=()=>{
    // XR, motion sensors and fullscreen need the original user gesture.
    if(handheld||supported.has('immersive-vr')){showShare(null);startVrHere();}
    else showShare(null,startVrHere);
  };
  let handoffId=0,renew;
  vrShare.onclose=()=>{if(!vrShare.open){handoffId++;clearTimeout(renew);renew=null;}};
  async function issueCode(){
    const id=++handoffId;
    clearTimeout(renew);
    if(!renew){
      vrPanel.setLink(null);
      hint.textContent='Scan the QR code to view in your headset.';
    }
    renew=null;
    try{
      const share=localHost?await fetch('http://127.0.0.1:4194/vr',{
        method:'POST',cache:'no-store',signal:AbortSignal.timeout(5000)
      }).then(r=>{if(!r.ok)throw Error('No Wi-Fi');return r.json();}):null;
      if(!vrShare.open||id!==handoffId)return;
      const url=new URL(share?.base||location.pathname,location.origin);
      url.searchParams.set('xr','vr');
      const review=new URL(location.href).searchParams.get('review');
      if(review)url.searchParams.set('review',review);
      vrPanel.setLink(url.href);
      if(share)renew=setTimeout(issueCode,share.lifetime-60000);
    }catch{
      if(!vrShare.open||id!==handoffId)return;
      vrPanel.setLink(null);
      const slot=vrShare.querySelector('.tour-code');
      slot.setAttribute('aria-busy','false');
      const error=document.createElement('span');error.className='tour-error';
      error.textContent=localHost?'Connect to Wi-Fi and reopen the city to share a headset link.':'QR code unavailable.';
      slot.append(error);
      hint.textContent='You can still open VR on this device.';
    }
  }
  vrButton.onclick=()=>toggleShare(vrShare);
  arButton.onclick=()=>toggleShare(qr);
  async function detect(){
    arButton.disabled=vrButton.disabled=true;
    await Promise.all(['immersive-ar','immersive-vr'].map(async type=>{
      try{if(await navigator.xr?.isSessionSupported(type))supported.add(type);}catch{}
    }));
    syncButtons();
    const target=new URLSearchParams(location.search).get('xr');
    if(target==='vr'){
      prepareVrShortcut();
      // Immersive sessions and handheld motion access need a user gesture.
      if(!handheld&&!supported.has('immersive-vr')){openPanorama();return;}
    }
    if(target==='tabletop'){beginPreview();return;}
    if(target==='ar'||target==='vr'){
      const isAR=target==='ar';
      const entry=document.createElement('dialog');
      entry.className='ar-handoff ar-tour-glass';
      const form=document.createElement('form');form.method='dialog';
      const heading=document.createElement('h2');heading.textContent=isAR?arHeading:'Virtual reality tour';
      const ready=target==='vr'||appleMobile||supported.has('immersive-ar');
      const launch=document.createElement('button');launch.type='button';
      launch.textContent=isAR?'Start AR':'Start VR';launch.disabled=!ready;
      launch.onclick=()=>{entry.close();if(isAR)startArHere();else startVrHere();};
      const dismiss=document.createElement('button');dismiss.textContent='Return to city';
      form.append(tourIcon(isAR?'ar':'vr'));
      form.append(heading);
      if(!ready){const hint=document.createElement('p');hint.textContent='Room placement needs an AR-compatible phone. You can preview the current city here.';form.append(hint);launch.disabled=false;launch.textContent='Preview tabletop';launch.onclick=()=>{entry.close();beginPreview();};}
      form.append(launch,dismiss);entry.append(form);document.body.append(entry);
      entry.addEventListener('close',()=>entry.remove(),{once:true});entry.showModal();
    }else if(showEntry){
      const tile=target==='vr'?vrButton:arButton;
      const sidebar=tile.closest('aside');
      if(sidebar && matchMedia('(max-width:900px)').matches && sidebar.dataset.open!=='true')document.querySelector('#locations-toggle').click();
      requestAnimationFrame(()=>tile.scrollIntoView({block:'nearest'}));
    }
  }
  void configureVideo();void detect();
  // Desktop preview uses the city's camera space and existing compiled materials.
  // Only a tracked AR session needs to move the scene into the physical room.
  const previewInverse=new THREE.Matrix4(),previewAim=new THREE.Vector3();
  function drawTablePreview(){
    world.updateWorldMatrix(true,false);
    previewInverse.copy(world.matrixWorld).invert();
    demoCamera.position.applyMatrix4(previewInverse);
    demoCamera.lookAt(previewAim.set(0,.012,0).applyMatrix4(previewInverse));
    demoCamera.near=.01/anchor.scale.x;
    demoCamera.far=16/anchor.scale.x;
    demoCamera.updateProjectionMatrix();
    cityFromStage.value.identity();
    renderer.render(scene,demoCamera);
  }
  function drawStage(camera,spatial){
    const previousClip=renderer.clippingPlanes;
    world.add(scene);
    world.updateWorldMatrix(true,false);
    cityFromStage.value.copy(world.matrixWorld).invert();
    if(spatial){
      renderer.clippingPlanes=arPlanes;
      for(const [plane,original] of modelClipPlanes)plane.copy(original).applyMatrix4(world.matrixWorld);
    }
    try{renderer.render(stage,camera);}finally{
      if(spatial)for(const [plane,original] of modelClipPlanes)plane.copy(original);
      world.remove(scene);renderer.clippingPlanes=previousClip;cityFromStage.value.identity();
      scene.updateWorldMatrix(false,false);
    }
  }
  function render(now,dt,frame){
    if(preview){
      advanceWorld(now,dt);
      const w=renderer.domElement.clientWidth,h=Math.max(1,renderer.domElement.clientHeight);
      const sidePanel=h<=480&&w>h;
      const padX=sidePanel?Math.min(w*.48,ui.offsetWidth+14):0;
      const padY=sidePanel?0:Math.min(h*.45,ui.offsetHeight+18);
      // Keep the city in the part of the screen above or beside the controls.
      demoCamera.setViewOffset(w,h,padX*.5,padY*.5,w,h);
      const depthRatio=(footprint.south-footprint.north)/boardWidth;
      // Allow for the long side of the board when it rotates toward the viewer.
      const halfDepth=.49*(Math.abs(Math.sin(yaw))+depthRatio*Math.abs(Math.cos(yaw)));
      const verticalFit=halfDepth*(Math.cos(elevation)+Math.sin(elevation)*h/(h-padY)/Math.tan(demoCamera.fov*Math.PI/360));
      const radius=Math.max(1.48,1.62*h/(w-padX),1.09*h/(h-padY),verticalFit+.1);
      demoCamera.position.set(0,Math.sin(elevation)*radius,Math.cos(elevation)*radius);
      drawTablePreview();return true;
    }
    if(!panorama.hidden&&!session){
      advanceWorld(now,dt);
      const aspect=renderer.domElement.clientWidth/Math.max(1,renderer.domElement.clientHeight);
      if(panoCamera.aspect!==aspect){panoCamera.aspect=aspect;panoCamera.updateProjectionMatrix();}
      {
        if(flight){
          const t=Math.min(1,(now-flight.start)/flight.duration),ease=flightEase(t);
          panoCamera.position.lerpVectors(flight.from,flight.to,ease);
          panoCamera.quaternion.slerpQuaternions(flight.rotation,flight.endRotation,ease);
          if(t===1)showStop(flight.index,now);
        }

        const result=updateGaze(panoCamera.position,panoCamera.getWorldDirection(direction),now,aimUp.set(0,1,0).applyQuaternion(panoCamera.quaternion));

        paintGaze(flight?0:result.progress,flight?-1:result.target);
        if(!flight&&result.progress===1)visit(result.target,now);
        sizeBoard(panoCamera.position,now);
        panoCamera.updateMatrixWorld();stereo.update(panoCamera);
        const width=renderer.domElement.clientWidth,height=renderer.domElement.clientHeight,half=Math.floor(width/2);
        renderer.setScissorTest(true);
        try{
          for(const [i,camera] of [stereo.cameraL,stereo.cameraR].entries()){
            const x=i*half,w=i?width-half:half;
            renderer.setViewport(x,0,w,height);renderer.setScissor(x,0,w,height);renderer.render(scene,camera);
          }
        }finally{renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);renderer.setScissor(0,0,width,height);}
        return true;
      }

    }
    if(!frame||!session||frame.session!==session)return false;
    advanceWorld(now,dt);const ref=renderer.xr.getReferenceSpace(),pose=ref&&frame.getViewerPose(ref);
    if(!pose)return true;
    if(mode==='immersive-ar'){
      if(!placed&&hits){
        const hit=frame.getHitTestResults(hits).map(h=>h.getPose(ref)).find(p=>p&&p.transform.matrix[5]>.90);
        if(!!hit!==reticle.visible)message(hit?'Tap to place the city here.':'Move your phone slowly over a table or floor.');
        reticle.visible=!!hit;
        if(hit){reticle.matrix.fromArray(hit.transform.matrix);reticle.matrixWorldNeedsUpdate=true;}
      }
    }else{
      if(firstPose){const t=pose.transform;origin.set(t.position.x,t.position.y,t.position.z);const d=new THREE.Vector3(0,0,-1).applyQuaternion(new THREE.Quaternion(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w));initialHeading=Math.atan2(d.x,-d.z);viewpoint(-1);world.add(gaze.group,panelLayer);firstPose=false;}
      const {position,orientation}=pose.transform;
      headPoint.copy(position);headRotation.set(orientation.x,orientation.y,orientation.z,orientation.w);
      direction.set(0,0,-1).applyQuaternion(headRotation);
      headsetDot.visible=true;headsetDot.position.copy(headPoint).addScaledVector(direction,1);

      world.updateWorldMatrix(true,false);
      aimUp.set(0,1,0).applyQuaternion(headRotation);
      world.worldToLocal(headPoint);worldRay.copy(direction).applyQuaternion(headRotation.copy(anchor.quaternion).invert());
      const aim=updateGaze(headPoint,worldRay,now,aimUp.applyQuaternion(headRotation));

      paintGaze(headsetFlight?0:aim.progress,headsetFlight?-1:aim.target);
      if(aim.progress===1&&!headsetFlight&&aim.target===stop){
        arriveAtBoard(stop,now);
      }else if(aim.progress===1&&!headsetFlight){
        const zone=zones[aim.target],to=landmarkCameraPosition(zone).negate();
        const forward=new THREE.Vector3(...zone.viewTarget).add(to);
        initialHeading=Math.atan2(direction.x,-direction.z);
        const yaw=anchor.rotation.y,turn=Math.atan2(forward.x,-forward.z)-initialHeading-yaw;
        headsetFlight={index:aim.target,start:now,from:world.position.clone(),to,duration:flightDuration(world.position,to),yaw,turn:Math.atan2(Math.sin(turn),Math.cos(turn))};
        stopAndCollapse(now);
      }
      if(headsetFlight){
        const t=Math.min(1,(now-headsetFlight.start)/headsetFlight.duration),ease=flightEase(t);
        world.position.lerpVectors(headsetFlight.from,headsetFlight.to,ease);
        anchor.rotation.y=headsetFlight.yaw+headsetFlight.turn*ease;
        if(t===1)viewpoint(headsetFlight.index,now);
      }
      sizeBoard(headPoint,now);


    }
    drawStage(eye,mode==='immersive-ar'&&placed);
    return true;
  }
  return {render};
}
