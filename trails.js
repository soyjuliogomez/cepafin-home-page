// The contours are sampled along the route so each ribbon bends through the turn.
(() => {
  const canvas = document.getElementById('trails');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const accent = getComputedStyle(canvas).getPropertyValue('--hero-accent').trim();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, frame, visible = true, elapsed = 0, previous;
  const streams = [
    {side:-1,lane:0,phase:.84,speed:.074}, {side:1,lane:0,phase:.62,speed:.078},
    {side:-1,lane:1,phase:.38,speed:.068}, {side:1,lane:1,phase:.19,speed:.071},
    {side:-1,lane:2,phase:.09,speed:.063}, {side:1,lane:2,phase:.91,speed:.067}
  ];

  function position(stream,t) {
    const y = height * (1.42 - 1.9*t);
    const level = 1 - y/height;
    const mobile = width < 570;
    const spread = mobile ? width * .45 : Math.min(width * .28,385);
    const flare = mobile ? .14 : .52;
    const offset = spread * (.94 + flare * Math.tanh((level-.64)*5)
      + .12*Math.sin(level*8 + stream.lane*.38) + stream.lane*.075);
    return {x:width/2 + stream.side*offset,y};
  }

  function ribbon(stream,head) {
    const len = (width < 570 ? .125 : .16) + stream.lane*.019;
    const radius = (width < 570 ? 3.1 : 5.6) + stream.lane*.58;
    const left=[], right=[], glint=[], core=[], filament=[];
    for(let i=0;i<=48;i++) {
      const u=i/48, t=head-len*(1-u);
      const p=position(stream,t), ahead=position(stream,t+.0004);
      const dx=ahead.x-p.x, dy=ahead.y-p.y, norm=Math.hypot(dx,dy);
      // A fine trailing tip opens into a rounded, slightly asymmetric head.
      const r=radius*Math.pow(u,.7)*Math.sqrt(Math.max(0,1-Math.pow(u,13)));
      const offset = k => ({x:p.x-dy/norm*r*k,y:p.y+dx/norm*r*k});
      left.push(offset(-1)); right.push(offset(1)); glint.push(offset(-.78));
      core.push(offset(.23)); filament.push(offset(1.35+.55*Math.sin(u*Math.PI)));
    }
    const tail=left[0], nose=left[left.length-1];
    if(tail.y<0 || nose.y>height) return;
    const paint = (stops) => {
      const gradient=ctx.createLinearGradient(tail.x,tail.y,nose.x,nose.y);
      stops.forEach(([p,c])=>gradient.addColorStop(p,c));
      return gradient;
    };
    function trace(points) {
      ctx.beginPath(); ctx.moveTo(points[0].x,points[0].y);
      for(let i=1;i<points.length;i++) ctx.lineTo(points[i].x,points[i].y);
    }
    const fill=paint([[0,accent + '00'],[.36,accent + '3b'],[.76,accent + '99'],[.94,accent + 'ba'],[1,accent]]);
    trace([...left,...right.reverse()]);ctx.closePath();ctx.fillStyle=fill;
    ctx.shadowColor='rgba(255,255,255,.85)';ctx.shadowBlur=7;ctx.fill();ctx.shadowBlur=0;
    ctx.strokeStyle=paint([[0,accent + '00'],[.35,accent + '50'],[.83,accent + 'cc'],[1,accent]]);ctx.lineWidth=1;ctx.stroke();
    const strokes=[
      [core,2.2,[[0,accent + '00'],[.67,accent + '99'],[.89,accent],[1,accent]]],
      [filament,1,[[0,accent + '00'],[.65,accent + '77'],[1,accent + '00']]],
      [glint,1.7,[[0,accent + '00'],[.52,accent + '55'],[.88,accent],[1,accent]]]
    ];
    for(const [points,w,stops] of strokes){trace(points);ctx.strokeStyle=paint(stops);ctx.lineWidth=w;ctx.stroke();}
  }

  function draw() {
    ctx.clearRect(0,0,width,height);
    for(const stream of streams) {
      for(let lane=0;lane<2;lane++) {
        ctx.beginPath();
        for(let j=0;j<=100;j++) {
          const p=position(stream,j/100),x=p.x+stream.side*lane*3;
          if(j===0) ctx.moveTo(x,p.y); else ctx.lineTo(x,p.y);
        }
        ctx.lineWidth=lane ? .65 : 1;
        ctx.strokeStyle=lane ? accent + '12' : accent + '26';ctx.stroke();
      }
      const head=(elapsed*stream.speed + stream.phase)%1;
      ribbon(stream,head);
      ribbon(stream,(head+.5)%1);
    }
  }
  function step(now) {
    if(previous !== undefined) elapsed += Math.min((now-previous)/1000,.1);
    previous=now;draw();frame=requestAnimationFrame(step);
  }
  function schedule() {
    cancelAnimationFrame(frame);previous=undefined;
    if(!width || !height) return;
    draw();
    if(!reduced.matches && visible && !document.hidden) frame=requestAnimationFrame(step);
  }
  new ResizeObserver(() => {
    width=canvas.clientWidth;height=canvas.clientHeight;
    const ratio=Math.min(devicePixelRatio || 1,2);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);schedule();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(canvas);
  reduced.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);
})();
