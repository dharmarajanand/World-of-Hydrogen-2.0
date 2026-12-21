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
     // Keep the lettering inside the original safe area of the center mark.
     ctx.scale(9.5/24,9.5/24);ctx.translate(-12,-12);
     if(mode==='vr'){
       ctx.save();ctx.scale(1,.82);
       for(const path of Array.from(paths).slice(0,2))stroke(path.getAttribute('d'),badgeInk,1.62);
       ctx.restore();
       stroke('M4 12.6H20Q22 12.6 22 14.6V20.4Q22 22.4 20 22.4H14L12 21.1L10 22.4H4Q2 22.4 2 20.4V14.6Q2 12.6 4 12.6Z',badgeInk,1.65);
       stroke('M6.1 15.1L8.55 19.7L10.85 15.1',badgeInk,1.47);
     }else{
       // A phone with a cube above the AR label.
       stroke('M6.2 10.4V3.2Q6.2 1.2 8.2 1.2H20.4Q22.4 1.2 22.4 3.2V20.8Q22.4 22.8 20.4 22.8H8.2Q6.2 22.8 6.2 20.8V13.4 M10.3 1.4L11.2 2.9H17.4L18.3 1.4',badgeInk,1.52);
       stroke('M10.7 6.8L14.3 4.85L17.9 6.8V10.6L14.3 12.6L10.7 10.6Z M10.7 6.8L14.3 8.7L17.9 6.8M14.3 8.7V12.6 M10.6 9.4H3.4L1.15 14.3H6.15M2.4 14.3V20.8',badgeInk,1.33);
       ctx.translate(2.35,.3);
       stroke('M6.05 19.7L8.45 14.95L10.8 19.7M6.95 18.2H9.85',badgeInk,1.4);
     }
     stroke('M13 19.7V15H15.7C18.25 15 18.25 17.65 15.7 17.65H13.1M15.35 17.7L17.7 19.7',badgeInk,1.42);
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
