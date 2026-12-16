// Edit these values and reload. Widths are ratios, distances are CSS pixels.
const FLOW_CONFIG = {
  farWidthRatio: 0.59, // 0.30 = farther/narrower, 0.90 = closer/wider.
  nearWidth: 0.92,     // Fraction of viewport between the two near paths.
  bendStart: 0.85,     // Fraction of hero height where the near plane ends.
  bendHeight: 0.30,    // Vertical span of both bends, relative to hero height.
  rounding: 0.32,      // Fraction of bend spent rounding each end (0.05–0.50).
  focalLength: 1000,
  linesPerSide: 3,
  speed: 180,          // Remaining upward speed at the top, in world units/s.
  gravity: 78.48,      // 9.81 m/s² at 8 world units/m. Zero gives uniform speed.
  centerRate: 2.1,     // Average launches per second across the interior.
  centerOpacity: 0.82,
  lineWidth: 2.6,
  glow: 0.55,
  fadeStart: 0.78,     // Fractions of the full canvas including the extension.
  fadeEnd: 0.99
};

(() => {
  const c = FLOW_CONFIG, canvas = document.querySelector('#trails');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const seed=Math.random()*10000;
  const clamp = x => Math.max(0, Math.min(1,x));
  const base = document.createElement('canvas'), bg = base.getContext('2d');
  let bounds,veil,w,h,H,points,travelTime,lanes,accent,time=0,last=0,frame,visible=true;

  // Integral of a smooth velocity ramp. Straight center, zero slope and
  // zero curvature at both joins. No discontinuity when changing depth.
  function bend(t) {
    t=clamp(t);
    const r=Math.min(.5,Math.max(.05,c.rounding));
    if(t>.5) return 1-bend(1-t);
    if(t>=r) return (t-r/2)/(1-r);
    const u=t/r;
    return r*u*u*u*(1-u/2)/(1-r);
  }
  // Gravity changes the time along the arc, not the shape or lighting.
  function updateTravelTime(){
    let prev;
    travelTime=0;
    for(const p of points){
      // Energy conservation along the 3D guide, including the shallow bend.
      p.v=Math.sqrt(c.speed**2+2*c.gravity*(p.Y+H/2));
      if(prev) travelTime+=2*Math.hypot(p.Y-prev.Y,p.z-prev.z)/(p.v+prev.v);
      p.s=travelTime;
      prev=p;
    }
  }
  function build(){
    w=canvas.clientWidth; h=canvas.clientHeight; H=canvas.parentElement.clientHeight;
    const d=Math.min(devicePixelRatio||1,1.65,Math.sqrt(7600000/(w*h)));
    canvas.width=base.width=Math.round(w*d);
    canvas.height=base.height=Math.round(h*d);
    for(const g of [ctx,bg]) g.setTransform(d,0,0,d,0,0);
    const style=getComputedStyle(canvas);
    accent=style.getPropertyValue('--hero-accent').trim();
    const f=c.focalLength, ratio=Math.max(.15,Math.min(1,c.farWidthRatio));
    const start=H*c.bendStart, span=Math.min(H*c.bendHeight,h-start-90);
    const near=w*(w < 951 ? .945 : c.nearWidth)/2;
    const gap=Math.min(10,w*.009);
    // Each lane has a constant world X. Invert the projection at the
    // chosen screen heights to keep both tangencies anchored on resize.
    const origin=canvas.getBoundingClientRect();
    bounds=['header','.quote'].map(selector=>{
      const r=document.querySelector(selector).getBoundingClientRect();
      return [r.left-origin.left,r.top-origin.top,r.right-origin.left,r.bottom-origin.top];
    });
    points=[];
    for(let y=0;y<=h;y++){
      const scale=1-(1-ratio)*bend((y-start)/span);
      const z=f*(1/scale-1), Y=(y-H/2)/scale;
      points.push({y:H/2+Y*f/(f+z),Y,z,scale:f/(f+z)});
    }
    updateTravelTime();
    const surface=new Path2D();
    for(const p of points) surface.lineTo(w/2+w*.5*p.scale,p.y);
    for(let i=h;i>=0;i--) surface.lineTo(w/2-w*.5*points[i].scale,points[i].y);
    surface.closePath();
    bg.save();bg.clip(surface);
    const colors=style.getPropertyValue('--hero-background').match(/#[\da-f]{6}/gi);
    const paper=style.getPropertyValue('--paper').trim();
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*clamp(t));
    const smooth=t=>(t=clamp(t),t*t*(3-2*t));
    const bell=x=>Math.exp(-x*x);
    const top=rgb(colors[0]),bottom=rgb(colors[1]),fog=rgb(paper);
    // Shade a continuous folded sheet. Tilt follows the world-space normal.
    // Cache the lighting at resize, including the grazing reflection and
    // the shadow cast under the front lip onto the receding plane.
    for(let y=0;y<Math.min(h,Math.ceil(start+span*1.17));y++){
      const p=points[y],q=points[y+1],t=(y-start)/span;
      const tilt=Math.atan2(q.z-p.z,q.Y-p.Y);
      const depth=clamp((1-p.scale)/Math.max(.001,1-ratio));
      const haze=smooth((t-.51)/.65);
      const face=mix(top,bottom,y/start);
      const row=bg.createLinearGradient(w*(1-p.scale)/2,0,w*(1+p.scale)/2,0);
      for(let j=0;j<=64;j++){
        const x=j/64,edge=Math.abs(2*x-1);
        const key=bell((x-.28)/.49);
        const spec=bell((tilt-.58)/.27)*(1-smooth((t-.23)/.23));
        const roll=bell((t-.05)/.24);
        const rim=edge**12*(.38+.62*roll);
        let col=mix(face,[112,19,72],.22*key+.12*edge);
        col=mix(col,[171,43,87],roll*(.23+.23*key));
        col=mix(col,[255,153,162],spec*(.13+.29*key));
        col=mix(col,[24,1,25],smooth((t-.15)/.32)*.93);
        col=mix(col,[153,46,97],smooth((depth-.45)/.55)*(.57+.23*key));
        col=mix(col,[255,109,137],rim*(.48+.25*key));
        col=mix(col,[255,184,210],bell((t-.87)/.21)*.36);
        col=mix(col,fog,haze);
        row.addColorStop(x,'rgb('+col.map(Math.round).join(',')+')');
      }
      bg.fillStyle=row;bg.fillRect(0,y,w,1.05);
    }
    bg.restore();
    // Light continues behind the frosted section. Keep the lower plane
    // transparent to reveal the liquid background through the glass.
    const light = bg.createLinearGradient(0,H,0,h);
    light.addColorStop(0,accent+'00');
    light.addColorStop(.45,accent+'25');
    light.addColorStop(1,accent+'00');
    if(c.linesPerSide) for (const d of [-1,1]) {
      const x = w/2+d*near*ratio;
      bg.save();bg.strokeStyle=light;bg.lineWidth=2;bg.shadowBlur=18;
      bg.shadowColor=accent;bg.beginPath();bg.moveTo(x,start+span);
      bg.lineTo(x,h);bg.stroke();bg.restore();
    }
    veil=ctx.createLinearGradient(0,0,0,Math.min(210,H*.24));
    veil.addColorStop(0,colors[0]);
    veil.addColorStop(.38,colors[0]+'f5');
    veil.addColorStop(1,colors[0]+'00');
    lanes=[];
    for(const side of [-1,1]) for(let i=0;i<c.linesPerSide;i++){
      const x=side*(near+(i-(c.linesPerSide-1)/2)*gap);
      const path=new Path2D();
      for(const p of points) path.lineTo(w/2+x*p.scale,p.y);
      bg.strokeStyle=accent+'32';bg.lineWidth=.8;bg.stroke(path);
      lanes.push({x,i,phase:i*.337+(side>0?.17:0)});
    }
    canvas.style.maskImage='linear-gradient(black '+100*c.fadeStart+'%,transparent '+100*c.fadeEnd+'%)';
    canvas.parentElement.classList.add('ready');
    draw();
  }
  function pulse(lane,head,size){
    if(head>travelTime||head+size<0)return;
    let lo=0,hi=h;
    while(lo<hi){const m=(lo+hi)>>1;if(points[m].s<head)lo=m+1;else hi=m}
    const edges=[];
    for(let j=lo;j<=h&&points[j].s<=head+size;j++){
      const p=points[j],u=(p.s-head)/size;
      const x=w/2+lane.x*p.scale;
      // Keep the copy and calculator quiet. Fade smoothly near their bounds.
      let visibility=1;
      if(lane.inner)for(const [l,t,r,b] of bounds){
        const dist=Math.hypot(Math.max(l-x,0,x-r),Math.max(t-p.y,0,p.y-b));
        visibility=Math.min(visibility,.035+.965*clamp(dist/42));
      }
      const radius=visibility*c.lineWidth*p.scale*Math.sin(Math.PI*u)**.72*(1.35-u)*(.85-lane.i*.12);
      edges.push([x,p.y,radius]);
    }
    if(edges.length<2)return;
    function ribbon(k,color,blur){
      ctx.beginPath();
      for(const [x,y,r] of edges)ctx.lineTo(x-r*k,y);
      for(let i=edges.length-1;i>=0;i--){const [x,y,r]=edges[i];ctx.lineTo(x+r*k,y)}
      ctx.closePath();ctx.shadowBlur=blur;ctx.fillStyle=color;ctx.fill();
    }
    ctx.shadowColor=accent;ctx.globalAlpha=c.glow*(lane.alpha??1);
    ribbon(2,accent+'80',13);ctx.globalAlpha=lane.alpha??1;
    ribbon(1,accent,4);ribbon(.24,'#fff1e8',0);ctx.globalAlpha=1;
  }
  function draw(){
    ctx.clearRect(0,0,w,h);ctx.drawImage(base,0,0,w,h);
    for(const lane of lanes){
      const period=2.35+.23*lane.i;
      const offset=((lane.phase*travelTime-time)%period+period)%period;
      for(let head=offset-period;head<travelTime;head+=period)
        pulse(lane,head,.61+.09*lane.i);
    }
    // Each launch keeps its own lateral coordinate for the full trip.
    // Hash the launch number so frames and resizes never reshuffle live paths.
    const rate=c.centerRate*(w<951?.64:1);
    if(rate>0)for(let n=Math.floor((time-travelTime-2)*rate);n<=time*rate;n++){
      const random=k=>{const v=Math.sin(n*127.1+k*311.7+seed)*43758.5453;return v-Math.floor(v)};
      const age=time-(n+.85*random(1))/rate;
      if(age<0)continue;
      const x=n%3===0 ? w*(.065+(random(2)-.5)*.18) : (random(2)-.5)*w*.81;
      const lane={x,i:1+random(3)*2,inner:true,alpha:c.centerOpacity*(.55+.45*random(4))};
      pulse(lane,travelTime-age,.22+.48*random(5));
    }
    ctx.fillStyle=veil;ctx.fillRect(0,0,w,Math.min(210,H*.24));
  }
  function tick(now){
    if(last)time+=Math.min(.1,(now-last)/1000);
    last=now;draw();frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);last=0;
    if(visible&&!document.hidden&&!still.matches&&(c.linesPerSide||c.centerRate))frame=requestAnimationFrame(tick);
    else if(points)draw();
  }
  // Use the same controls in the site and the downloadable review copy.
  const controls=document.getElementById('controls');
  const sliders=controls.querySelectorAll('#flow-tuner input[type=range]');
  const defaults={...c};
  let pendingBuild;
  function apply(slider){
    c[slider.id]=slider.valueAsNumber;
    controls.querySelector('output[for="'+slider.id+'"]').value=slider.value;
  }
  function rebuild(){
    pendingBuild=null;
    build();
    sync();
  }
  for(const slider of sliders){
    // Only exported previews supply an initial value of their own.
    slider.value=slider.defaultValue || defaults[slider.id];
    apply(slider);
    slider.addEventListener('input',()=>{
      apply(slider);
      if(slider.id==='linesPerSide'||slider.id==='farWidthRatio'){
        // Limit expensive background rebuilds during a continuous drag.
        pendingBuild ??= setTimeout(rebuild,80);
      }else{
        if(slider.id==='gravity')updateTravelTime();
        if(slider.id==='centerRate'||still.matches)sync();
      }
    });
  }
  document.getElementById('flow-reset').addEventListener('click',()=>{
    clearTimeout(pendingBuild);
    for(const slider of sliders){
      slider.value=defaults[slider.id];
      apply(slider);
    }
    rebuild();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&controls.open){
      controls.open=false;
      controls.querySelector('summary').focus({preventScroll:true});
    }
  });

  // The same projected stream crosses the join from the deck to the hero.
  const zone=document.querySelector('#cards');
  const resize=new ResizeObserver(()=>{
    const target=canvas.parentElement.offsetHeight+zone.offsetHeight;
    if(canvas.style.height!==target+'px')canvas.style.height=target+'px';
    build();
  });
  resize.observe(canvas.parentElement);
  resize.observe(zone);
  // Recalculate the quiet areas when translated copy changes the layout.
  resize.observe(document.querySelector('header'));
  resize.observe(document.querySelector('.quote'));
  canvas.style.height=(canvas.parentElement.offsetHeight+zone.offsetHeight)+'px';
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(canvas);
  still.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  build();sync();
})();
