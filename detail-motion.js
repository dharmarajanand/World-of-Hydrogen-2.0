// Shared by the 3D detail card and its stereo presentation.
export const detailMotionDuration=1050;
export function detailSurfaceFrames(opening,width,height,padding='22px'){
  const easing=opening?'cubic-bezier(.22,1,.36,1)':'cubic-bezier(.4,0,.2,1)';
  return opening?
    [{width:'62px',height:'34px',padding:'7px 9px',offset:0,easing},{width:width+'px',height:'34px',padding:'7px 22px',offset:.4,easing},{width:width+'px',height:height+'px',padding:'22px',offset:.82},{width:width+'px',height:height+'px',padding:'22px',offset:1}]:
    [{width:width+'px',height:height+'px',padding,offset:0},{width:width+'px',height:height+'px',padding,offset:.18,easing},{width:width+'px',height:'34px',padding:'7px 22px',offset:.6,easing},{width:'62px',height:'34px',padding:'7px 9px',offset:1}];
}
