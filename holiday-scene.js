/* The nine HTML buttons remain the game's controls. Their centres follow the 3D objects. */
(() => {
  'use strict';
  const T = window.THREE;
  const board = document.querySelector('.tree-board');
  const canvas = document.getElementById('treeScene');
  const controls = document.getElementById('certificates');
  if (!T) return;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
  } catch (_) {
    return; // The same composition and controls are available in the poster.
  }
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2.22,2.22,2.775,-2.775,.1,25);
  camera.position.set(0,4.95,12);
  camera.lookAt(0,2.37,0);
  camera.updateMatrixWorld();
  const root = new T.Group();
  scene.add(root);
  const vector = (x,y,z) => new T.Vector3(x,y,z);
  const material = (color, shine=30, specular=0x555044) => new T.MeshPhongMaterial({color,shininess:shine,specular});
  // Broad studio reflections give the foil and satin visible curvature at phone sizes.
  const studio=new T.Scene();
  studio.background=new T.Color(0x888787);
  const panelGeo=new T.PlaneGeometry(1,1);
  const panelMat=new T.MeshBasicMaterial({side:T.DoubleSide});
  panelMat.color.setScalar(4);
  for(const [x,y,z,w,h] of [[-4,4,3,4,7],[4,2,-3,2,6],[1,5,0,4,3]]){
    const panel=new T.Mesh(panelGeo,panelMat);
    panel.position.set(x,y,z);panel.scale.set(w,h,1);panel.lookAt(0,0,0);studio.add(panel);
  }
  const reflection=new T.PMREMGenerator(renderer);
  scene.environment=reflection.fromScene(studio,.04).texture;
  reflection.dispose();panelGeo.dispose();panelMat.dispose();
  const satin=(color,metalness=.44)=>new T.MeshStandardMaterial({color,metalness,roughness:.34,envMapIntensity:.85});
  const gold = satin(0xd7a45c,.76);
  const silk = satin(0xe2b77e);
  const roseSilk = satin(0xb07c86);
  const creamSilk = satin(0xf3ddbc);
  const items = [];
  const orb = new T.SphereGeometry(1,16,12);
  function mesh(geometry,mat,parent,x=0,y=0,z=0) {
    const object = new T.Mesh(geometry,mat);
    object.castShadow=true;object.receiveShadow=true;
    object.position.set(x,y,z);
    parent.add(object);
    return object;
  }
  function group(parent,x,y,z) {
    const object = new T.Group();
    object.position.set(x,y,z);
    parent.add(object);
    return object;
  }
  function sphere(parent,mat,x,y,z,r) {
    const ball=mesh(orb,mat,parent,x,y,z);
    ball.scale.setScalar(r);
    return ball;
  }
  function cord(parent,points,r,mat,segments=20) {
    return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,6,false),mat,parent);
  }
  scene.add(new T.HemisphereLight(0xfff6e9,0x888176,1.25));
  for(const [x,y,z,color,power] of [[-4,7,6,0xffedcf,2.15],[4,3,2,0xe3eeff,.75],[2,5,-4,0xffdfaf,1.45]]){
    const light = new T.DirectionalLight(color,power);
    light.position.set(x,y,z);
    if(x<0){
      light.castShadow=true;
      Object.assign(light.shadow.camera,{left:-3,right:3,top:5,bottom:-3,near:.1,far:20});
      light.shadow.mapSize.set(1024,1024);
      light.shadow.normalBias=.013;light.shadow.bias=-.0004;
      light.target.position.y=2;root.add(light.target);
    }
    root.add(light);
  }

  // Each bough is a curved main shoot with pairs of shorter shoots branching off it.
  function shootGeometry(rings,sides) {
    const positions=[],indices=[];

    for(let i=0;i<=rings;i++){
      const u=i/rings;
      const width=.008+.5*Math.pow(Math.sin(Math.PI*u),.67)*(1.15-.38*u);
      for(let j=0;j<sides;j++){
        const a=2*Math.PI*j/sides;
        positions.push(width*Math.cos(a),-.27*Math.sin(u*Math.PI*.78)-.10*u+width*.55*Math.sin(a),u);
        if(i<rings){
          const a0=i*sides+j,b=i*sides+(j+1)%sides;
          indices.push(a0,b,a0+sides,b,b+sides,a0+sides);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    return geo;
  }
  const shoots=[[],[]];
  const temp=new T.Object3D();
  const greens=[0x295743,0x335e47,0x406952,0x355f4a,0x244d3b];
  function shoot(x,y,z,angle,width,depth,length,tint){
    temp.position.set(x,y,z);temp.rotation.set(.32,angle,0,'YXZ');
    temp.scale.set(width,depth,length);temp.updateMatrix();
    shoots[width<.12?0:1].push([temp.matrix.clone(),tint]);
  }
  mesh(new T.CylinderGeometry(.13,.18,.9,16),material(0x765640),root,0,.68,0);
  for(let level=0;level<11;level++){
    const r=1.69-level*.150, y=1.25+level*.318;
    const count=21-level;
    mesh(new T.ConeGeometry(r*.57,level<9?.64:.32,32),material(greens[level%5]),root,0,y+.15,0);
    for(let j=0;j<count;j++){
      const a=j*2*Math.PI/count+level*.71;
      const sin=Math.sin(a),cos=Math.cos(a);
      const length=r*(.96+.045*Math.sin(j*9+level*2));
      const depth=.44-level*.024;
      const branchY=y+r*.30+.07*Math.sin(j*13+level);
      shoot(0,branchY,0,a,r*.20,depth,length,greens[(j+level)%5]);
      for(let k=1;k<=3;k++) for(const side of [-1,1]){
        const t=.15+k*.14;
        const reach=(.62-k*.092)*r;
        shoot(sin*t*r,branchY-.3*t*r-.16*depth-.045*k,cos*t*r,
          a+side*(.70-k*.07),reach*.29,depth*.40,reach,greens[(j+k+level)%5]);
        const twigAngle=a+side*(.70-k*.07);
        for(let n=0;n<4;n++)for(const fork of [-1,1]){
          const fraction=.12+n*.17;
          const needle=reach*(.52-n*.065);
          shoot(sin*t*r+Math.sin(twigAngle)*reach*fraction,branchY-.3*(t*r+reach*fraction)-.19*depth-.045*k,
            cos*t*r+Math.cos(twigAngle)*reach*fraction,twigAngle+fork*(.67-.06*n),
            needle*.24,needle*.22,needle,greens[(j+n+level)%5]);
        }
      }
    }
  }
  const evergreen=material(0xffffff,18,0x293a2c);
  shoots.forEach((parts,index)=>{
    const foliage=new T.InstancedMesh(shootGeometry(index?7:4,index?7:4),evergreen,parts.length);
    parts.forEach(([matrix,tint],i)=>{foliage.setMatrixAt(i,matrix);foliage.setColorAt(i,new T.Color(tint));});
    foliage.castShadow=true;foliage.receiveShadow=true;root.add(foliage);
  });

  const pearl=material(0xf2dfba,75,0xfff4dc);
  const mutedRose=material(0xaa7771,60,0xffdbca);
  const lightBead=material(0xffe6a0,45);
  lightBead.emissive.setHex(0xb68135);
  const garland=[];
  for(let i=0;i<=160;i++){
    const t=i/160,y=1.33+t*2.84,r=(4.36-y)*.48+.09;
    const a=t*Math.PI*2*3.3+.65;
    const point=vector(Math.sin(a)*r,y-.055*Math.sin(a*4),Math.cos(a)*r);
    garland.push(point);
    if(i%3===0)sphere(root,lightBead,point.x,point.y,point.z,.024);
  }
  cord(root,garland,.011,gold,160);
  for(let i=0;i<35;i++){
    const t=(i+.4)/35, y=1.16+t*2.90,r=(4.55-y)*.45+.025;
    const a=i*2.39996+.55;
    const x=r*Math.sin(a),z=r*Math.cos(a),size=.073+(1-t)*.053;
    cord(root,[vector(x,y+size,z),vector(x*.98,y+size+.07,z*.98),vector(x*.90,y+size+.12,z*.90)],.007,gold,6);
    sphere(root,[gold,pearl,mutedRose][i%3],x,y,z,size);
    mesh(new T.CylinderGeometry(.021,.029,.048,8),gold,root,x,y+size,z);
  }

  // Faceted front and back share a narrow gold rim.
  const star=group(root,0,4.79,0);
  const starPoints=[];
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,r=i%2?.148:.34;
    starPoints.push(vector(r*Math.cos(a),r*Math.sin(a),0));
  }
  const starVertices=[];
  for(let i=0;i<10;i++){
    const p=starPoints[i],q=starPoints[(i+1)%10];
    starVertices.push(0,0,.13,p.x,p.y,0,q.x,q.y,0,0,0,-.095,q.x,q.y,0,p.x,p.y,0);
  }
  const starGeo=new T.BufferGeometry();
  starGeo.setAttribute('position',new T.Float32BufferAttribute(starVertices,3));starGeo.computeVertexNormals();
  mesh(starGeo,gold,star);star.rotation.y=-.14;
  mesh(new T.CylinderGeometry(.037,.068,.27,12),gold,root,0,4.51,0);

  function slab(w,h,d,mat,parent,x=0,y=0,z=0,bevel=.025){
    const shape=new T.Shape();
    const left=-w/2+bevel,right=w/2-bevel,bottom=-h/2+bevel,top=h/2-bevel;
    const corner=Math.min(.045,h/5,w/5);
    shape.moveTo(left+corner,bottom);shape.lineTo(right-corner,bottom);
    shape.quadraticCurveTo(right,bottom,right,bottom+corner);shape.lineTo(right,top-corner);
    shape.quadraticCurveTo(right,top,right-corner,top);shape.lineTo(left+corner,top);
    shape.quadraticCurveTo(left,top,left,top-corner);shape.lineTo(left,bottom+corner);
    shape.quadraticCurveTo(left,bottom,left+corner,bottom);
    const geo=new T.ExtrudeGeometry(shape,{depth:d-2*bevel,bevelEnabled:true,bevelSegments:2,steps:1,bevelThickness:bevel,bevelSize:bevel,curveSegments:4});
    geo.translate(0,0,-d/2+bevel);
    return mesh(geo,mat,parent,x,y,z);
  }

  const badge=document.createElement('canvas');badge.width=512;badge.height=272;
  const pen=badge.getContext('2d');
  const wash=pen.createLinearGradient(0,0,512,272);
  wash.addColorStop(0,'#a35c68');wash.addColorStop(.55,'#884454');wash.addColorStop(1,'#743847');
  pen.fillStyle=wash;pen.fillRect(0,0,512,272);
  pen.strokeStyle='#e8c997';pen.lineWidth=4;pen.strokeRect(17,16,478,240);
  pen.fillStyle='#ffe9bc';pen.textAlign='center';pen.font='39px Georgia';pen.fillText('K O K O',256,103);
  pen.font='600 64px Arial';pen.fillText('Сертификат',256,195);
  const texture=new T.CanvasTexture(badge);texture.colorSpace=T.SRGBColorSpace;
  const print=new T.MeshBasicMaterial({map:texture});
  const tagMat=material(0x884454,42);
  for(const [x,y,z,angle] of [[0,3.66,.59,-.07],[-.59,2.87,.86,.09],[.60,2.84,.87,-.08],[-1.12,1.83,1.00,.10],[0,1.98,1.39,-.04],[1.12,1.78,1.05,-.10]]){
    const tag=group(root,x,y,z);
    tag.rotation.z=angle;tag.rotation.y=x*.105;
    slab(.91,.49,.105,tagMat,tag);
    mesh(new T.PlaneGeometry(.865,.451),print,tag,0,0,.054);
    cord(tag,[vector(-.038,.244,0),vector(-.045,.34,-.02),vector(.018,.43,-.09),vector(.051,.33,-.12),vector(.034,.244,-.06)],.012,gold);
    items.push(tag);
  }

  function ribbon(parent,path,width,mat){
    const c=new T.CatmullRomCurve3(path.map(p=>vector(...p)));
    const v=[],f=[];
    for(let i=0;i<=24;i++){
      const point=c.getPoint(i/24),twist=.63+.34*Math.sin((i/24)*Math.PI*2);
      v.push(point.x,point.y-width*.5*twist,point.z-width*.39,point.x,point.y+width*.5*twist,point.z+width*.39);
      if(i<24){const n=i*2;f.push(n,n+1,n+2,n+1,n+3,n+2);}
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(f);geo.computeVertexNormals();
    mat.side=T.DoubleSide;mesh(geo,mat,parent);
  }
  function bow(parent,w,h,mat){
    const b=group(parent,0,h,0);b.rotation.y=.20;
    for(const sign of [-1,1]){
      ribbon(b,[[0,0,0],[sign*w*.19,.14,-.045],[sign*w*.35,.25,.015],[sign*w*.41,.115,.045],[sign*w*.23,.048,.075],[0,.025,.012]],.15,mat);
    }
    sphere(b,mat,0,.045,.035,.079).scale.set(.076,.058,.080);
    ribbon(b,[[0,.045,.025],[-w*.14,.028,.15],[-w*.26,.022,.27],[-w*.30,-.062,.33]],.13,mat);
  }
  function present(x,z,w,h,d,color,ribbonMat,angle,round=false){
    const box=group(root,x,h/2+.04,z);box.rotation.y=angle;
    const paper=new T.MeshStandardMaterial({color,roughness:.67,metalness:.06,envMapIntensity:.55});
    const lid=group(box,0,0,0);
    box.userData.lid=lid;
    if(round){
      mesh(new T.CylinderGeometry(w/2,w*.485,h,48),paper,box);
      mesh(new T.CylinderGeometry(w*.52,w*.52,.115,48),paper,lid,0,h/2-.055,0);
      mesh(new T.CylinderGeometry(w*.524,w*.524,.021,48),ribbonMat,lid,0,h/2-.102,0);
    }else{
      slab(w,h,d,paper,box);
      slab(w+.035,.12,d+.035,paper,lid,0,h/2-.045);
      mesh(new T.BoxGeometry(.115,h+.018,d+.045),ribbonMat,box,-w*.14,.008,0);
      mesh(new T.BoxGeometry(w+.044,.012,.105),ribbonMat,lid,0,h/2+.023,0);
    }
    bow(lid,w,h/2+.022,ribbonMat);items.push(box);
  }
  present(-1.06,1.13,.81,.69,.68,0xbc9292,creamSilk,-.36);
  present(-.05,1.68,1.06,.41,.62,0xe5cda7,roseSilk,.14);
  present(1.04,1.12,.74,.78,.74,0x91a590,silk,-.18,true);

  const shadowStamp=document.createElement('canvas');
  shadowStamp.width=shadowStamp.height=128;
  const brush=shadowStamp.getContext('2d'),fade=brush.createRadialGradient(64,64,0,64,64,64);
  fade.addColorStop(0,'rgba(52,35,24,.43)');fade.addColorStop(.45,'rgba(52,35,24,.22)');fade.addColorStop(1,'rgba(52,35,24,0)');
  brush.fillStyle=fade;brush.fillRect(0,0,128,128);
  const shadowInk=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowStamp),transparent:true,depthWrite:false});
  for(const [x,z,w,d] of [[0,.05,3.7,3.1],[-1.06,1.13,1.44,1.30],[-.05,1.68,1.65,1.13],[1.04,1.12,1.35,1.31]]){
    const shadow=mesh(new T.PlaneGeometry(w,d),shadowInk,root,x,0,z);
    shadow.rotation.x=-Math.PI/2;shadow.castShadow=false;shadow.receiveShadow=false;
  }

  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let pointer=0,pointerTilt=0,inside=false,frame=0,last=0,lost=false,dirty=true;
  let yaw=motion.matches?0:-.14,pitch=0;
  const projected=new T.Vector3();
  function invalidate(){dirty=true;if(!frame&&!lost&&!document.hidden)frame=requestAnimationFrame(draw);}
  function draw(now){
    frame=0;
    if(lost || document.hidden || !board.clientWidth)return;
    const drift=inside?pointer*.31:.055*Math.sin(now*.00052);
    const target=motion.matches?0:drift, tilt=motion.matches?0:pointerTilt*.034;
    const step=Math.min(1,Math.max(.12,(now-last)/100));last=now;
    yaw+=(target-yaw)*step;pitch+=(tilt-pitch)*step;
    if(dirty||Math.abs(root.rotation.y-yaw)>.0015||Math.abs(root.rotation.x-pitch)>.0015){
      root.rotation.set(pitch,yaw,0);
      for(let i=0;i<items.length;i++){
        const button=controls.children[i];
        if(!button)continue;
        const lifted=button.matches('.open,.hl,:focus-visible')||(!button.disabled&&button.matches(':hover'));
        items[i].scale.setScalar(lifted?1.08:1);
        if(items[i].userData.lid){
          const lid=items[i].userData.lid;
          lid.position.y=button.classList.contains('open')?.18:0;
          lid.rotation.z=lid.position.y*.55;
        }
      }
      root.updateMatrixWorld(true);
      items.forEach((item,i)=>{
        const button=controls.children[i];
        if(!button)return;
        item.getWorldPosition(projected).project(camera);
        button.style.left=Math.round((projected.x+1)*board.clientWidth/2)+'px';
        button.style.top=Math.round((1-projected.y)*board.clientHeight/2)+'px';
      });
      renderer.render(scene,camera);board.classList.add('live-tree');dirty=false;
    }
    if(!motion.matches)frame=requestAnimationFrame(draw);
  }
  function resize(){
    if(board.clientWidth)renderer.setSize(board.clientWidth,board.clientHeight,false);
    invalidate();
  }
  let dragStart=null, dragged=false;
  board.addEventListener('pointerdown',e=>{dragStart={x:e.clientX,y:e.clientY};dragged=false;});
  board.addEventListener('click',e=>{
    if(dragged && e.detail>0){e.preventDefault();e.stopPropagation();}
    dragged=false;
  },true);
  board.addEventListener('pointermove',e=>{
    if(dragStart && Math.hypot(e.clientX-dragStart.x,e.clientY-dragStart.y)>9)dragged=true;
    const bounds=board.getBoundingClientRect();
    inside=true;pointer=2*(e.clientX-bounds.left)/bounds.width-1;
    pointerTilt=2*(e.clientY-bounds.top)/bounds.height-1;
    invalidate();
  });
  function release(){dragStart=null;inside=false;pointerTilt=0;invalidate();}
  board.addEventListener('pointerleave',release);
  board.addEventListener('pointerup',e=>{dragStart=null;if(e.pointerType!=='mouse')release();});
  board.addEventListener('pointercancel',release);
  for(const event of ['focusin','focusout','pointerover','pointerout'])controls.addEventListener(event,invalidate);
  new MutationObserver(invalidate).observe(controls,{subtree:true,childList:true,attributes:true,attributeFilter:['class','disabled']});
  new ResizeObserver(resize).observe(board);
  motion.addEventListener('change',invalidate);
  document.addEventListener('visibilitychange',invalidate);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;cancelAnimationFrame(frame);frame=0;
    board.classList.remove('live-tree');
    for(const button of controls.children){button.style.left='';button.style.top='';}
  });
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;resize();});
  resize();
})();
