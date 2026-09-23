'use strict';
// A single decorative constellation. No animation work runs behind the workspace.
(() => {
  const canvas=document.getElementById('particles');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let width=0,height=0,frame=0,last=0,time=0;
  let particles=[];
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    const scale=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    particles=Array.from({length:width<760?90:160},()=>({
      angle:Math.random()*Math.PI*2,radius:.3+Math.random()*.7,
      offset:Math.random()*Math.PI*2,size:.5+Math.random()*1.3,
      color:Math.random()<.6?'128,82,255':Math.random()<.7?'21,132,110':'173,123,38'
    }));
    draw();
  }
  function draw(){
    ctx.clearRect(0,0,width,height);
    if(!width||!height)return;
    const rtl=document.documentElement.dir==='rtl';
    const centerX=width<760?width*.5:width*(rtl?.7:.3);
    const centerY=width<760?260:height*.54;
    const radius=Math.min(width*.35,320);
    const points=particles.map(p=>{
      const a=p.angle+time*.000045;
      return {x:centerX+Math.cos(a)*radius*p.radius,
        y:centerY+Math.sin(a)*radius*.8*p.radius+Math.sin(a*2+p.offset)*24,p};
    });
    points.forEach((point,i)=>{
      for(let j=i+1;j<points.length;j++){
        const other=points[j],distance=Math.hypot(point.x-other.x,point.y-other.y);
        if(distance<54){ctx.strokeStyle=`rgba(128,82,255,${(1-distance/54)*.10})`;ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(point.x,point.y);ctx.lineTo(other.x,other.y);ctx.stroke();}
      }
      ctx.fillStyle=`rgba(${point.p.color},${.12+point.p.radius*.18})`;
      ctx.beginPath();ctx.arc(point.x,point.y,point.p.size,0,Math.PI*2);ctx.fill();
    });
  }
  function animate(stamp){
    if(stamp-last>32){time+=Math.min(stamp-last,50);last=stamp;draw();}
    frame=requestAnimationFrame(animate);
  }
  function sync(){
    cancelAnimationFrame(frame);draw();last=performance.now();
    if(!reduced.matches&&!document.hidden&&!document.getElementById('login').hidden)frame=requestAnimationFrame(animate);
  }
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas);
  const loginObserver=new MutationObserver(sync);loginObserver.observe(document.getElementById('login'),{attributes:true,attributeFilter:['hidden']});
  const directionObserver=new MutationObserver(draw);directionObserver.observe(document.documentElement,{attributes:true,attributeFilter:['dir']});
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));
  window.addEventListener('pageshow',sync);
  sync();
})();
