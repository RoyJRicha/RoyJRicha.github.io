/* A neural glyph built from four sculpted branches, shaded once at startup.
   The signal paths follow the same curves used to form the sculpture. */
(() => {
  const canvas = document.getElementById('neural-glyph');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const toggle = document.getElementById('motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {abs, exp, sin, cos, PI, min, max, sqrt} = Math;
  const w = canvas.width/2, h = canvas.height/2;
  const scale = w/280;
  const tau = PI*2;
  const quadrants = [[1,-1],[-1,1],[-1,-1],[1,1]];

  // Each control point holds x, y and the radius of the branch.
  const branches = [
    [[29,157,5],[29,54,23],[71,21,29],[206,21,7]],
    [[49,73,11],[80,20,16],[127,104,9],[147,124,5]]
  ];
  const nodes = [[29,157,20],[206,21,17],[147,124,18]];
  function sample([a,b,c,d], t) {
    const s = 1-t;
    return a.map((v,i) => s**3*v + 3*s*s*t*b[i] + 3*s*t*t*c[i] + t**3*d[i]);
  }

  // Sweep a sphere down each curve. A soft maximum on squared depths
  // blends the branches where they split. All four share this geometry.
  function sculpt() {
    const depth = new Float32Array(w*h).fill(-1e4);
    const part = new Float32Array(w*h);
    const blend = 390;
    function sweep(points) {
      part.fill(-1e4);
      for (const [u,v,r] of points) {
        const x=u*scale, y=v*scale, r2=(r*scale)**2, reach=sqrt(r2+blend);
        const left=max(0, Math.floor(x-reach)), right=min(w,x+reach);
        const top=max(0, Math.floor(y-reach)), bottom=min(h,y+reach);
        for (let j=top; j<bottom; j++) {
          const row = r2-(j-y)**2;
          for (let i=left; i<right; i++) {
            const k=j*w+i;
            part[k] = max(part[k], row-(i-x)**2);
          }
        }
      }
      for (let k=0; k<depth.length; k++) {
        const a = depth[k], b = part[k];
        depth[k] = max(a,b) + max(0,blend-abs(a-b))**2/(4*blend);
      }
    }
    for (const curve of branches) sweep(Array.from({length:361}, (_,i) => sample(curve,i/360)));
    for (const node of nodes) sweep([node]);
    return depth;
  }

  // Surface normals reflect a broad key light and narrow blue rim lights.
  function finish(field) {
    const depth = field.map(z => sqrt(max(0,z)));
    const glass = document.createElement('canvas');
    glass.width = w*2;
    glass.height = h*2;
    const g = glass.getContext('2d');
    const image = g.createImageData(w*2,h*2);
    for (let y=1; y<h-1; y++) for (let x=1; x<w-1; x++) {
      const k = y*w+x;
      if (field[k] < -48) continue;
      // Estimate pixel coverage from the local slope at the silhouette.
      const slope = .5*Math.hypot(field[k-1]-field[k+1], field[k-w]-field[k+w]);
      const coverage = min(1, .5+field[k]/max(1,slope));
      if (coverage <= 0) continue;
      const dx=(depth[k-1]-depth[k+1])*.5, dy=(depth[k-w]-depth[k+w])*.5;
      const nz=1/sqrt(1+dx*dx+dy*dy);
      for (const [sx,sy] of quadrants) {
        const nx=dx*nz*sx, ny=dy*nz*sy;
        const rx=nx*nz*2, ry=ny*nz*2, rz=2*nz*nz-1;
        const tone=.14*x*sx/w+.21*y*sy/h;
        const light=max(0,.23-.27*nx-.32*ny+.36*nz-tone);
        const rim=(1-nz)**2;
        const key=exp(-((ry+.69+rx*.23)**2)/.016)*(.48-.27*rx);
        const edge=exp(-((rz+.59)**2)/.026)*(.63-.23*ry);
        const gloss=max(0,.90*nz-.27*nx-.34*ny)**58;
        const bounce=exp(-((ry-.84+rx*.08)**2)/.023)*.43;
        const spec=key+edge+gloss+bounce;
        const i=((h+sy*y)*w*2+w+sx*x)*4;
        image.data[i]=5+light**2*43+rim*28+spec*167;
        image.data[i+1]=10+light**2*100+rim*80+spec*194;
        image.data[i+2]=115+190*light+rim*34+spec*170;
        image.data[i+3]=255*coverage;
      }
    }
    g.putImageData(image,0,0);
    return glass;
  }

  function dot(x,y,r,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fill();
  }

  function glow(x,y,r,color) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    dot(x,y,r,g);
  }

  const glass = finish(sculpt());
  const star = new Path2D('M0-85C9-21 20-9 88 0C20 9 9 21 0 85C-9 21-20 9-88 0C-20-9-9-21 0-85Z');
  const routes = [
    [[67,55],[34,77],[29,107],[29,157]],
    [[67,55],[96,30],[143,21],[206,21]],
    [[67,55],[101,43],[128,105],[147,124]]
  ];

  function spark(time) {
    ctx.save();
    const pulse = .5+.5*cos(time*2.2);
    const size = 1+.055*pulse;
    ctx.scale(size,size);
    glow(0,0,93,'#577dff35');
    ctx.clip(star);
    const sweep = sin(time*.85)*14;
    const shade=ctx.createLinearGradient(-26+sweep,-21,24+sweep,22);
    shade.addColorStop(0,'#1644ff');
    shade.addColorStop(.26,'#3c89ff');
    shade.addColorStop(.57,'#264aff');
    shade.addColorStop(.9,'#0918aa');
    shade.addColorStop(1,'#204dff');
    ctx.fillStyle=shade;
    ctx.fill(star);
    ctx.fillStyle='#0804a44a';
    ctx.fill(new Path2D('M0-85L0 0L88 0L88-85ZM0 85L0 0L-88 0L-88 85Z'));
    ctx.fillStyle='#83edff5b';
    ctx.fill(new Path2D('M-88 0L0 0L0-85L-88-85Z'));
    ctx.strokeStyle='#cbf8ff';
    ctx.lineWidth=2.5;
    ctx.stroke(star);
    ctx.globalCompositeOperation='lighter';
    glow(0,0,33+7*pulse,'#1690ffb0');
    glow(0,0,13+5*pulse,'#5bf4ffc1');
    ctx.scale(.34+.06*pulse,.32+.05*pulse);
    ctx.fillStyle='white';
    ctx.fill(star);
    ctx.restore();
  }

  // The fine outer network moves in a slower plane behind the main forms.
  const links = [[0,3],[3,2],[2,4],[4,1],[0,5],[5,3],[5,2],[5,6],[2,6],[6,4],[6,1],[3,7],[4,8]];
  function network(time,index) {
    const angle = time*.66+index*1.8;
    const points = [...nodes,
      [94+7*sin(angle),165+7*cos(angle),6],
      [206+9*cos(angle),84+8*sin(angle),5.5],
      [81-4*sin(angle),104+6*cos(angle),4],
      [148+5*sin(angle),60+4*cos(angle),4],
      [58-8*sin(angle),186+6*cos(angle),2.5],
      [232+9*cos(angle),52-7*sin(angle),2.5]
    ];
    ctx.strokeStyle='#476dfa70';
    ctx.lineWidth=1;
    ctx.beginPath();
    for (const [a,b] of links) {
      ctx.moveTo(points[a][0],points[a][1]);
      ctx.lineTo(points[b][0],points[b][1]);
    }
    ctx.stroke();
    for (let i=3;i<points.length;i++) {
      const [x,y,r] = points[i];
      dot(x,y,r,i>6 ? '#91adff' : '#4165fb');
      if (i<=6) dot(x-1,y-1,r*.45,'#95d6ff');
    }
    for (let i=index%2; i<links.length; i+=4) {
      const [a,b] = links[i];
      const t = (time*.33 + index*.58 + i*.21)%1;
      const x = points[a][0]*(1-t)+points[b][0]*t;
      const y = points[a][1]*(1-t)+points[b][1]*t;
      ctx.globalAlpha = sin(PI*t);
      glow(x,y,9,'#187bff75');
      dot(x,y,2.3,'#2155ff');
      dot(x,y,1.3,'#e5ffff');
    }
    ctx.globalAlpha=1;
  }

  function signals(time,index) {
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round';
    routes.forEach((curve,i)=>{
      const t=(time*.29+index*.39+i*.33+.05)%1;
      const [x,y] = sample(curve,t);
      const [start,b,c,d] = curve;
      ctx.lineWidth=1.1;
      ctx.strokeStyle='#4bcfff71';
      ctx.beginPath();
      ctx.moveTo(...start);
      ctx.bezierCurveTo(...b,...c,...d);
      ctx.stroke();
      const tail = sample(curve,max(0,t-.34));
      const trail = ctx.createLinearGradient(...tail,x,y);
      trail.addColorStop(0,'#6fdfff00');
      trail.addColorStop(1,'#81faff');
      ctx.strokeStyle=trail;
      ctx.lineWidth=2;
      ctx.beginPath();
      for (let j=0;j<=12;j++) ctx.lineTo(...sample(curve,max(0,t-.34*(1-j/12))));
      ctx.globalAlpha=min(1,4*sin(PI*t));
      ctx.stroke();
      glow(x,y,19,'#1591fbbd');
      glow(x,y,7,'#c4fdfffa');
      dot(x,y,3,'white');
      ctx.globalAlpha=1;

      const [u,v,r]=nodes[i];
      const energy=max(0,1-5*min(t,1-t));
      glow(u,v,r*(.69+.7*energy),'#137bffcf');
      dot(u,v,r*.37,'#0c55ff9f');
      dot(u,v,r*(.16+.12*energy),'#b1ffff');
      ctx.lineWidth=.7;
      ctx.strokeStyle='#91ecffa5';
      ctx.beginPath();
      ctx.arc(u,v,r*.54,0,tau);
      ctx.stroke();
    });
    ctx.restore();
  }

  function draw(time) {
    ctx.setTransform(scale,0,0,scale,w,h);
    ctx.clearRect(-280,-216,560,432);
    ctx.translate(0,3*sin(.87*time));
    for (const [i,[sx,sy]] of quadrants.entries()) {
      ctx.save();
      ctx.scale(sx,sy);
      const drift = 2.4*sin(time*1.1+i*.28);
      ctx.translate(drift,drift);
      network(time,i);
      ctx.save();
      ctx.scale(sx,sy);
      // Draw the matching quarter so that all highlights face the same light.
      const left = sx < 0, top = sy < 0;
      ctx.drawImage(glass, left ? 0 : w, top ? 0 : h, w, h,
        left ? -280 : 0, top ? -216 : 0, 280, 216);
      ctx.restore();
      signals(time,i);
      ctx.restore();
    }
    spark(time);
  }

  let playing = !reduced.matches;
  let onScreen = true, frame, last = 0, time = 0;
  function animate(now) {
    if (now - last >= 1000 / 30 - 1) {
      time += Math.min(now - last, 65) * .001;
      last = now;
      draw(time);
    }
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    cancelAnimationFrame(frame);
    toggle.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
    toggle.dataset.playing = String(playing);
    if (playing && onScreen && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  toggle.addEventListener('click', () => {
    playing = !playing;
    sync();
  });
  reduced.addEventListener('change', () => {
    playing = !reduced.matches;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  }).observe(canvas);
  draw(0);
  toggle.hidden = false;
  sync();
})();
