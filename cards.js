(() => {
  'use strict';

  // Replace the files here to change either side of both card types.
  // Optional overrides: virtualFront, virtualBack, physicalFront, physicalBack.
  // Set chip to false if your physical artwork already contains a chip.
  const designs = [
    {title:'Coral',    color:'#f75364', front:'assets/cards/coral.svg',    back:'assets/cards/coral-back.svg', chip:true},
    {title:'Orchid',   color:'#a58ce9', front:'assets/cards/orchid.svg',   back:'assets/cards/orchid-back.svg', chip:true},
    {title:'Midnight', color:'#3f153f', front:'assets/cards/midnight.svg', back:'assets/cards/midnight-back.svg', chip:true}
  ];
  // All distances use 10 scene units per mm. Camera and key light are fixed.
  const width=856, height=539.8, depth=7.6, corner=31.8;
  const light=new DOMPoint(-525,-590,1280);
  const eye=new DOMPoint(0,0,3200);
  const section=document.querySelector('#cards');
  const deck=section.querySelector('#deck');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const select=s=>section.querySelector(s);
  const div=cls=>{const e=document.createElement('div');e.className=cls;return e};
  const img=src=>{const e=new Image();e.src=src;e.alt='';e.draggable=false;return e};
  const count=designs.length, wrap=i=>(i%count+count)%count;
  const offset=index=>wrap(index-active+1)-1;
  const defaultPose=[9,-13,-6];
  let active=0, pose=defaultPose.slice(), pointer=null, raf=0, last=0;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const reduceAngle=a=>(a%360+540)%360-180;

  // Extrude the rounded perimeter between the two faces. The bottom and
  // right edges are shaded separately from the upper bevel.
  function makeEdges(solid){
    const vertices=[], edges=[];
    for(let k=0;k<4;k++){
      const x=(k===0||k===3?1:-1)*(width/2-corner);
      const y=(k<2?1:-1)*(height/2-corner);
      for(let i=0;i<=8;i++){
        const a=(k+i/8)*Math.PI/2;
        vertices.push([x+corner*Math.cos(a),y+corner*Math.sin(a)]);
      }
    }
    vertices.forEach(([x,y],index)=>{
      const [nx,ny]=vertices[(index+1)%vertices.length];
      const a=Math.atan2(ny-y,nx-x);
      const edge=div('card-edge');
      edge.style.width=(Math.hypot(nx-x,ny-y)+.35)+'px';
      edge.style.transform='translate3d('+x+'px,'+y+'px,0) rotateZ('+a+'rad) rotateX(90deg)';
      solid.append(edge);
      edges.push({edge,normal:[Math.sin(a),-Math.cos(a)]});
    });
    return edges;
  }
  function makeCard(design,index){
    const slot=div('card-slot'),solid=div('card-solid');
    slot.style.setProperty('--base',design.color);
    solid.setAttribute('role','button');
    solid.setAttribute('aria-label',design.title+' card');
    solid.setAttribute('aria-describedby','card-instructions');
    const edges=makeEdges(solid);
    const faces=['front','back'].map(side=>{
      const face=div('card-face card-'+side);
      face.append(img(design[side]));
      if(side==='front'&&design.chip){
        const chip=div('chip');chip.append(img('assets/cards/chip.svg'));face.append(chip);
      }
      solid.append(face);
      return face;
    });
    slot.append(solid);deck.append(slot);
    const swatch=document.createElement('button');
    swatch.className='swatch';swatch.type='button';
    swatch.title=design.title;swatch.setAttribute('aria-label',design.title);
    const color=document.createElement('span');
    color.style.background=design.color;swatch.append(color);
    swatch.addEventListener('click',()=>choose(index));
    select('#finishes').append(swatch);
    solid.addEventListener('pointerdown',e=>begin(e,index));
    solid.addEventListener('keydown',e=>key(e,index));
    solid.addEventListener('dblclick',()=>resetPose());
    return {slot,solid,swatch,faces,edges,design};
  }
  const objects=designs.map(makeCard);
  function announceDesign(){
    const title=designs[active].title;
    select('#deck-announcement').textContent=locale.text(
      `${title} selected, ${active+1} of ${count}`,
      `Tarjeta ${title} seleccionada, ${active+1} de ${count}`
    );
  }
  function refreshArtwork(){
    for(const {design,faces} of objects){
      for(const [i,side] of ['Front','Back'].entries()){
        const url=design[section.dataset.kind+side] || design[side.toLowerCase()];
        const face=faces[i].firstElementChild;
        if(face.getAttribute('src')!==url)face.src=url;
      }
    }
  }
  refreshArtwork();
  function layout(index){
    const side=offset(index);
    if(side===0)return [0,99,180,...pose];
    return [side*262,-48,-75,8,side*12,side*20];
  }
  function paint(item){
    const [x,y,z,rx,ry,rz]=item.current;
    const matrix=new DOMMatrix().translate(x,y,z).rotate(0,0,rz).rotate(0,ry,0).rotate(rx,0,0);
    item.solid.style.transform=matrix.toString();
    // Intersect the ray from the eye to the key light's mirror image with
    // each local face. The glint stays in the room as the card turns.
    const inverse=matrix.inverse(), l=light.matrixTransform(inverse), v=eye.matrixTransform(inverse);
    const length=Math.hypot(l.x,l.y,l.z);
    item.faces.forEach((el,i)=>{
      const sign=i===0?1:-1, d=sign*depth/2;
      const view=(v.z-d)*sign, source=(l.z-d)*sign;
      const align=clamp(source/length);
      const t=view/Math.max(1,view+source);
      const shine=source>0&&view>0 ? clamp(align*1280**2/length**2)*.69 : 0;
      const lx=width/2+sign*(v.x+t*(l.x-v.x));
      const ly=height/2+v.y+t*(l.y-v.y);
      el.style.setProperty('--px',Math.max(-2500,Math.min(3000,lx)).toFixed(2)+'px');
      el.style.setProperty('--py',Math.max(-2500,Math.min(3000,ly)).toFixed(2)+'px');
      el.style.setProperty('--shine',shine.toFixed(3));
      el.style.setProperty('--shade',(.39*(1-align)).toFixed(3));
      el.style.setProperty('--light-angle',Math.atan2(-l.x*sign,l.y)+'rad');
    });
    for(const {edge,normal:[a,b]} of item.edges){
      const n=(a*l.x+b*l.y)/length;
      const pct=Math.round(17+Math.abs(n)*60);
      const color='color-mix(in srgb,'+(n>0?'white':'#18091a')+' '+pct+'%,var(--base))';
      if(edge.style.background!==color)edge.style.background=color;
    }
  }
  function update(now){
    const amount=motion.matches?1:1-Math.exp(-Math.min(48,last?now-last:16)/(pointer?48:98));
    let more=false;last=now;
    objects.forEach((item,index)=>{
      const target=layout(index);
      if(!item.current)item.current=target.slice();
      else if(item.current.every((v,j)=>v===target[j]))return;
      item.current=item.current.map((v,j)=>{
        const delta=target[j]-v;
        if(Math.abs(delta)<.03||motion.matches)return target[j];
        more=true;return v+delta*amount;
      });
      paint(item);
    });
    if(more)raf=requestAnimationFrame(update);
    else{raf=0;last=0}
  }
  function animate(){
    if(motion.matches){
      if(raf)cancelAnimationFrame(raf);
      update(performance.now());
    }else if(!raf)raf=requestAnimationFrame(update);
  }
  function choose(index){
    const next=wrap(index);
    if(active!==next){
      // Normalize full turns so a previously explored design returns gently.
      const old=objects[active].current;
      if(old)for(let j=3;j<6;j++)old[j]=reduceAngle(old[j]);
      active=next;pose=defaultPose.slice();
    }
    objects.forEach(({solid,swatch,slot},i)=>{
      const distance=Math.abs(offset(i));
      slot.style.zIndex=String(count-distance);
      solid.tabIndex=distance===0?0:-1;
      for(const e of [solid,swatch])e.setAttribute('aria-pressed',String(i===active));
    });
    announceDesign();
    section.dispatchEvent(new CustomEvent('designchange',{detail:{index:active,name:designs[active].title}}));
    animate();
  }
  function begin(e,index){
    if(!e.isPrimary||e.button!==0||pointer)return;
    choose(index);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:pose.slice(),width:deck.getBoundingClientRect().width};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  deck.addEventListener('pointermove',e=>{
    if(!pointer||e.pointerId!==pointer.id)return;
    const scale=340/pointer.width, dx=(e.clientX-pointer.x)*scale,dy=(e.clientY-pointer.y)*scale;
    const [x,y,z]=pointer.start;
    pose=e.shiftKey?[x,y,z+dx]:[x-dy,y+dx,z];
    animate();
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])deck.addEventListener(ev,e=>{
    if(pointer?.id===e.pointerId)pointer=null;
  });
  function resetPose(){
    const current=objects[active].current;
    if(current)for(let j=0;j<3;j++)current[j+3]=defaultPose[j]+reduceAngle(current[j+3]-defaultPose[j]);
    pose=defaultPose.slice();animate();
  }
  function flip(){
    const back=Math.cos(pose[0]*Math.PI/180)*Math.cos(pose[1]*Math.PI/180)<0;
    const target=defaultPose.slice();
    if(!back)target[1]+=180;
    pose=target.map((a,j)=>pose[j]+reduceAngle(a-pose[j]));
    animate();
  }
  function key(e,index){
    if(index!==active)return;
    if(e.key==='Home')resetPose();
    else if(e.key==='Enter'||e.key===' ')flip();
    else if(e.key.startsWith('Arrow')){
      const axis=e.shiftKey?2:(e.key==='ArrowLeft'||e.key==='ArrowRight'?1:0);
      pose[axis]+=(e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1)*12;
      animate();
    }else return;
    e.preventDefault();
  }
  select('#turn-over').onclick=flip;
  select('#recenter').onclick=resetPose;
  select('#prev-card').onclick=()=>choose(active-1);
  select('#next-card').onclick=()=>choose(active+1);
  const kinds=section.querySelectorAll('.kind-picker button');
  const title=select('#card-title');
  const virtualCopy=select('#card-description').textContent;
  function updateCardCopy(){
    const physical=section.dataset.kind==='physical';
    const {text}=locale;
    title.firstChild.textContent=physical ? text('From app','De la app') : text('Your card,','Tu tarjeta,');
    title.querySelector('span').textContent=physical ? text('to wallet.','a tu cartera.') : text('your way.','a tu manera.');
    select('#card-description').textContent=physical ? text(
      'Want a physical Cepa card? Join the waitlist and we’ll email you when it’s ready to order.',
      '¿Quieres tu tarjeta física Cepa? Únete a la lista de espera y te avisaremos por correo cuando puedas pedirla.'
    ) : text(virtualCopy,'Crea tu tarjeta virtual en la app de Cepa y úsala al instante para compras en línea y suscripciones.');
    select('#card-availability').textContent=physical ? text('Coming soon','Próximamente') : text('Available now','Disponible ahora');
  }
  locale.onChange(()=>{
    updateCardCopy();
    for(const {solid,design} of objects){
      solid.setAttribute('aria-label',locale.text(design.title+' card','Tarjeta '+design.title));
    }
    announceDesign();
  });
  kinds.forEach(button=>button.addEventListener('click',()=>{
    const type=button.dataset.kind;
    if(section.dataset.kind===type)return;
    section.dataset.kind=type;
    refreshArtwork();
    kinds.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    updateCardCopy();
    select('#card-waitlist').hidden=type!=='physical';
    resetPose();
    if(!motion.matches)section.querySelector('.card-message').animate([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:260});
  }));
  function resize(){
    const scale=deck.parentElement.clientWidth/1560;
    deck.style.transform='translate(-50%,-50%) scale('+scale+')';
  }
  new ResizeObserver(resize).observe(deck.parentElement);
  resize();choose(0);
})();
