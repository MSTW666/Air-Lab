function flightFrames(direction,width,offset=0){
 const distance=Math.max(320,width)*1.02,sign=direction<0?-1:1;
 return {
  outgoing:[{transform:`translate3d(${offset}px,0,0) rotate(0deg) scale(1)`,opacity:1},{transform:`translate3d(${-sign*distance}px,-24px,0) rotate(${-sign*5}deg) scale(.91)`,opacity:0}],
  incoming:[{transform:`translate3d(${sign*distance}px,20px,0) rotate(${sign*5}deg) scale(.91)`,opacity:0},{transform:`translate3d(${-sign*8}px,-3px,0) rotate(${-sign*.35}deg) scale(1.008)`,opacity:1,offset:.82},{transform:'translate3d(0,0,0) rotate(0deg) scale(1)',opacity:1}]
 };
}
async function flyModelTransition(canvas,stage,swap,options={},reduced=false){
 if(!options.animate||reduced||!canvas.animate||!stage.clientWidth){canvas.style.transform='';swap();return;}
 const ghost=document.createElement('canvas');ghost.className='flightGhost';ghost.setAttribute('aria-hidden','true');
 ghost.width=canvas.width;ghost.height=canvas.height;
 const ctx=ghost.getContext('2d');
 if(!ctx){canvas.style.transform='';swap();return;}
 ctx.drawImage(canvas,0,0);stage.append(ghost);stage.dataset.transition='flight';
 canvas.style.transform='';
 const frames=flightFrames(options.direction,stage.clientWidth,options.dragOffset||0);
 const timing={duration:740,easing:'cubic-bezier(.22,.7,.18,1)',fill:'both'};
 const animations=[];
 try{
  swap();
  animations.push(ghost.animate(frames.outgoing,timing),canvas.animate(frames.incoming,timing));
  const title=stage.querySelector('.modelTitle');if(title)animations.push(title.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:460,delay:160,fill:'both'}));
  await Promise.all(animations.map(a=>a.finished.catch(()=>{})));
 }finally{
  animations.forEach(a=>a.cancel());ghost.remove();delete stage.dataset.transition;canvas.style.transform='';
 }
}
function modelSwipeDirection(dx,dy,elapsed,width){
 const threshold=Math.min(100,Math.max(48,width*.12));
 return Math.abs(dx)>Math.abs(dy)*1.35&&(Math.abs(dx)>=threshold||Math.abs(dx)>32&&elapsed<250)?(dx<0?1:-1):0;
}
