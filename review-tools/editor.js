  // These controls are included only in the standalone review copy.
  const editor=document.getElementById('controls');
  const ui=id=>document.getElementById(id);
  const picker=ui('edit-card'), note=ui('editor-note'), save=ui('art-save');
  const art=pilotState.art||{};
  const imageURL=/^data:image\/(?:png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/]+=*$/;
  const kind=()=>section.dataset.kind;
  function editorLabel(){
    ui('edit-kind').textContent=kind()==='physical' ?
      locale.text('Physical card design','Diseño de la tarjeta física') :
      locale.text('Virtual card design','Diseño de la tarjeta virtual');
  }
  locale.onChange(editorLabel);
  function showEdits(){
    designs.forEach((d,i)=>{
      for(const type of ['virtual','physical']){
        for(const side of ['Front','Back']){
          const key=type+side, value=art[i]?.[key];
          if(value&&imageURL.test(value))d[key]=value;
          else delete d[key];
        }
      }
      objects[i].faces[0].classList.toggle('custom',kind()==='physical'&&!!d.physicalFront);
    });
    refreshArtwork();
    picker.value=String(active);editorLabel();
    ui('art-reset').disabled=!(art[active]?.[kind()+'Front']||art[active]?.[kind()+'Back']);
    note.textContent='';
  }
  designs.forEach(({title},i)=>picker.add(new Option((i+1)+' · '+title,i)));
  section.addEventListener('designchange',showEdits);
  kinds.forEach(button=>button.addEventListener('click',showEdits));
  function goToCards(){
    const panel=section.querySelector('.card-panel');
    window.scrollTo({top:panel.getBoundingClientRect().top+window.scrollY-(innerWidth<600?92:108),behavior:'instant'});
  }
  picker.onchange=()=>{choose(+picker.value);goToCards()};
  if(pilotState.kind==='physical')select('button[data-kind=physical]').click();
  if(Number.isInteger(pilotState.selected))choose(pilotState.selected);
  showEdits();
  if(pilotState.back)flip();
  for(const side of ['Front','Back']){
    const input=ui('art-'+side.toLowerCase());
    input.onchange=async()=>{
      const file=input.files[0], index=active, key=kind()+side;
      input.value='';
      if(!file)return;
      note.textContent=locale.text('Checking the image…','Comprobando la imagen…');save.disabled=true;
      try{
        const url=await new Promise((resolve,reject)=>{
          const read=new FileReader();
          read.onload=()=>resolve(read.result);read.onerror=reject;read.readAsDataURL(file);
        });
        if(!imageURL.test(url))throw Error();
        const texture=new Image();texture.src=url;await texture.decode();
        (art[index]??={})[key]=url;
        showEdits();
        if(active===index&&key===kind()+side){
          resetPose();if(side==='Back')flip();goToCards();
          if(innerWidth<860)editor.open=false;
        }
        note.textContent=locale.text('Image applied to ','Imagen aplicada a ')+designs[index].title+'.';
      }catch{
        note.textContent=locale.text('Could not open this image. Try a valid SVG, PNG, JPG or WebP.','No se pudo abrir la imagen. Prueba con un SVG, PNG, JPG o WebP válido.');
      }finally{save.disabled=false}
    };
  }
  ui('art-reset').onclick=()=>{
    for(const side of ['Front','Back'])delete art[active][kind()+side];
    showEdits();resetPose();
  };
  save.onclick=()=>{
    const flow=Object.fromEntries([...editor.querySelectorAll('input[type=range]')].map(e=>[e.id,+e.value]));
    const back=Math.cos(pose[0]*Math.PI/180)*Math.cos(pose[1]*Math.PI/180)<0;
    const settings=JSON.stringify({art,flow,language:document.documentElement.lang,kind:kind(),selected:active,back}).replaceAll('<','\\u003c');
    const html=pilotTemplate.replace(/(<script [^>]*id="card-art"[^>]*>)[^<]*/,(_,start)=>start+settings);
    const a=document.createElement('a');
    a.download='Cepa-Cards-Custom.html';
    a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  if(Number.isInteger(pilotState.selected) && !location.hash){
    document.fonts.ready.then(()=>requestAnimationFrame(goToCards));
  }
