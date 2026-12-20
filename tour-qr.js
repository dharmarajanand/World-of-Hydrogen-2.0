import {QRCode,QRErrorCorrectLevel} from './vendor/qr-code.js';

// Four white modules surround each code. Keep the three positioning marks intact.
export function drawTourQR(canvas,url,mode,u=16){
   const qr=new QRCode(-1,QRErrorCorrectLevel.H);
   qr.addData(url);qr.make();
   const n=qr.getModuleCount();
   canvas.width=canvas.height=(n+8)*u;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.scale(u,u);ctx.translate(4,4);
   function ramp(x,y,X,Y,...colors){
     const g=ctx.createLinearGradient(x,y,X,Y);
     colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
   }
   const ink=ramp(0,0,0,n,'#342e80','#17284c','#08485e');
   const navy='#18284c',paper='#fff';
   function rect(x,y,w,h,r,paint){
     ctx.fillStyle=paint;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
   }
   function finder(x,y,color){
     rect(x,y,7,7,1.65,navy);
     rect(x+1,y+1,5,5,.83,paper);
     rect(x+2,y+2,3,3,.71,color);
   }
   const dark=(x,y)=>x>=0&&y>=0&&x<n&&y<n&&qr.isDark(y,x);
   const panorama=mode==='360';
   const icon=panorama?null:document.getElementById('view-'+mode)?.querySelector('svg');
   const paths=icon?.querySelectorAll('path');
   const radius=panorama||paths?.length?Math.min(8,Math.floor(n/6)):-1,center=Math.floor(n/2);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
     if((Math.abs(x-center)<=radius&&Math.abs(y-center)<=radius)||!dark(x,y)||(x<7&&y<7)||(x<7&&y>=n-7)||(y<7&&x>=n-7))continue;
     const t=dark(x,y-1),b=dark(x,y+1),l=dark(x-1,y),r=dark(x+1,y);
     const round=(a,b)=>a||b?0:.37;
     rect(x,y,1,1,[round(t,l),round(t,r),round(b,r),round(b,l)],ink);
   }
   finder(0,0,'#5341c5');finder(n-7,0,'#235da9');finder(0,n-7,'#08787f');
   if(radius<0)return;
   ctx.translate(n/2,n/2);
   // Use the same proportions for short video links and longer headset links.
   ctx.scale((radius*2+1)/11,(radius*2+1)/11);
   ctx.translate(-16.5,-16.5);
   const badgeInk=ramp(0,11,0,22,'#222a5e','#17284c','#123752');
   ctx.translate(16.5,16.5);
   
   ctx.lineJoin='round';ctx.lineCap='round';
   function stroke(path,color,w){
     ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke(new Path2D(path));
   }
   if(!panorama){
     // Reserve a narrow white margin around the sidebar pictogram.
     const view=icon.viewBox.baseVal,scale=9.45/Math.max(view.width,view.height);
     ctx.scale(scale,scale);
     ctx.translate(-view.x-view.width/2,-view.y-view.height/2);
     for(const path of paths)stroke(path.getAttribute('d'),badgeInk,1.68);
     return;
   }
   // Keep the picture, panorama outline and degree mark on the video code.
   ctx.translate(-16.5,-16.5);
   rect(13.5,11.5,6,4,.45,badgeInk);
   ctx.save();ctx.translate(16.5,16.5);
     // Picture peaks and sun match the panorama pictogram in the sidebar.
     stroke('M-2.44 -1.85L-.83 -3.53L.88 -1.85M.25 -2.47L1.1 -3.32L2.46 -1.91',paper,.44);
     rect(.06,-4.5,.69,.69,.345,paper);
   ctx.restore();
   ctx.fillStyle=badgeInk;
   ctx.fill(new Path2D('M11.5 15Q11.5 14 12.74 13.45V14.66Q11.7 15.69 16.5 16.26Q21.3 15.69 20.26 14.66V13.45Q21.5 14 21.5 15V19.62C21.5 22.08 11.5 22.08 11.5 19.62Z'));
   ctx.translate(16.5,16.5);
     ctx.translate(-.54,0);
     stroke('M-3.23 1.05H-2.12Q-1.82 1.05 -1.82 1.35V1.98Q-1.82 2.25 -2.1 2.25H-3.17M-2.1 2.25Q-1.82 2.25 -1.82 2.54V3.16Q-1.82 3.45 -2.12 3.45H-3.23M.61 1.05H-.61V3.45H.61V2.25H-.61M1.88 1.05H3.16V3.45H1.88Z',paper,.55);
     ctx.beginPath();ctx.arc(4.31,.97,.46,0,Math.PI*2);
     ctx.lineWidth=.32;ctx.strokeStyle=paper;ctx.stroke();
}
