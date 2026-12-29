/* A typographic sequence inspired by retail agent workflows.
   No data feeds. Each spread has its own cut, tilt and type placement. */
(() => {
  const canvas = document.getElementById('orchestration');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const toggle = document.getElementById('motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const caption = document.getElementById('agent-cue');
  const beats = [
    {word: 'Context', cue: 'Product data', width: 382, tilt: .31,
      seams: [-179,-110,-44,30,99,171], top: [-110,-134,-159,-136,-111], bottom: [110,134,159,136,111]},
    {word: 'Search', cue: 'Tool call', width: 351, tilt: .22,
      seams: [-167,-135,-95,15,74,154], top: [-113,-133,-155,-118,-83], bottom: [80,104,132,148,118]},
    {word: 'Verify', cue: 'Retailer evidence', width: 312, tilt: .365,
      seams: [-158,-88,-14,56,117,159], top: [-79,-109,-142,-160,-129], bottom: [131,154,130,105,77]},
    {word: 'Result', cue: 'Evidence report', width: 338, tilt: .24,
      seams: [-154,-121,-85,22,86,150], top: [-108,-122,-141,-132,-118], bottom: [107,122,141,132,118]}
  ];
  const ink = '#101422';
  const paper = '#fbfbf9';
  const shades = [
    ['#f8f9ff','#e3e9f9','#cfd7eb','#e8ebf6'],
    ['#dce9ff','#b6c8fc','#91a6ed','#b6c5ff'],
    ['#6288ff','#2b57fb','#143ce4','#0d28b8'],
    ['#3b66fc','#1d44ee','#112ebe','#13258f'],
    ['#e8efff','#cedbff','#a3b4ee','#c8d3fc']
  ];
  const {min,max,sin,cos,PI} = Math;
  const mix = (a,b,p) => a+(b-a)*p;
  function ease(x) {
    const t = max(0,min(1,x));
    return t*t*t*(t*(t*6-15)+10);
  }
  function light(x1,y1,x2,y2,colors) {
    const gradient = ctx.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((c,i) => gradient.addColorStop(i/(colors.length-1),c));
    return gradient;
  }

  // Stable, fine paper grain, repeated at native canvas resolution.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 160;
  const stamp = tile.getContext('2d');
  const pixels = stamp.createImageData(160,160);
  let seed = 93;
  for (let i=0; i<pixels.data.length; i+=4) {
    seed = seed*16807 % 2147483647;
    const k = seed / 2147483647;
    pixels.data.fill(k < .5 ? 0 : 255, i, i+3);
    pixels.data[i+3] = Math.abs(k-.5)*31;
  }
  stamp.putImageData(pixels,0,0);
  const grain = ctx.createPattern(tile,'repeat');
  ctx.scale(2,2);
  ctx.translate(280,196);

  function plane(i,x,y,right,bottom,tilt,shine) {
    const w = right-x, h = bottom-y;
    ctx.save();
    ctx.transform(1,0,-tilt,1,0,0);
    ctx.translate(x,y);
    // The lower edge, contact shadow and face move as one piece.
    ctx.shadowColor = 'rgba(24,40,95,.21)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 13;
    ctx.fillStyle = shades[i][3];
    ctx.fillRect(0,2,w,h);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = light(0,0,w*.75,h,shades[i]);
    ctx.fillRect(0,0,w,h);
    const sweep = h*(.26+.19*shine);
    ctx.fillStyle = light(0,sweep-70,45,sweep+100,['#ffffff00','#ffffff24','#ffffff00']);
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = grain;
    ctx.scale(.5,.5);
    ctx.fillRect(0,0,w*2,h*2);
    ctx.scale(2,2);
    ctx.fillStyle = '#ffffff80';
    ctx.fillRect(0,0,w,.9);
    ctx.fillRect(0,0,.85,h);
    ctx.fillStyle = '#07154522';
    ctx.fillRect(w-1,1,1,h-1);
    ctx.restore();
  }

  // Stack all four cues in one grid cell to reserve the same space at any zoom.
  // Set each word once. The ink reverses to white only where the type
  // crosses the two dark paper faces, even as they slide under it.
  for (const b of beats) {
    b.label = document.createElement('span');
    b.label.textContent = b.cue;
    caption.append(b.label);
    const lettering = document.createElement('canvas');
    lettering.width = 920;
    lettering.height = 440;
    const text = lettering.getContext('2d');
    text.scale(2,2);
    text.font = 'italic 144px "Times New Roman", Times, serif';
    text.letterSpacing = '-7px';
    const m = text.measureText(b.word);
    const width = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    text.translate(230,110);
    text.scale(b.width / width,1);
    text.fillStyle = ink;
    text.fillText(b.word,m.actualBoundingBoxLeft-width/2,45);
    b.lettering = lettering;
  }
  const plate = document.createElement('canvas');
  plate.width = 1120;
  plate.height = 540;
  const type = plate.getContext('2d');
  type.scale(2,2);
  type.translate(280,135);
  function title(b,x,y,depth,alpha,seams,tilt) {
    if (alpha <= 0) return;
    const scale = 1+depth*.085;
    type.clearRect(-280,-135,560,270);
    type.drawImage(b.lettering,x-230*scale,y-110*scale,460*scale,220*scale);
    type.save();
    type.globalCompositeOperation = 'source-atop';
    type.transform(1,0,-tilt,1,0,0);
    type.fillStyle = paper;
    type.fillRect(seams[2],-135,seams[4]-seams[2],270);
    type.restore();
    ctx.save();
    ctx.globalAlpha = alpha;
    if (Math.abs(depth) > .01) ctx.filter = 'blur(' + (14*Math.abs(depth)) + 'px)';
    ctx.drawImage(plate,-280,-135,560,270);
    ctx.restore();
  }

  // Take the old word out of focus as the next one comes forward.
  // Phase offsets let the paper faces settle at slightly different times.
  const seconds = 4.7;
  let current;
  function draw(time) {
    const beat = (time / seconds) % beats.length;
    const index = Math.floor(beat), phase = beat-index;
    const a = beats[index], b = beats[(index+1)%beats.length];
    const turn = ease((phase-.61)/.39);
    const pan = sin(beat*PI/2), lift = cos(beat*PI/2);
    const tilt = mix(a.tilt,b.tilt,turn) + .025*pan;
    const seams = a.seams.map((p,i) => {
      const t = ease((phase-.58-.018*i)/.33);
      return mix(p,b.seams[i],t) + (i-2.5)*4*lift + 6*pan;
    });
    ctx.clearRect(-280,-196,560,432);
    for (let i=0;i<5;i++) {
      const t = ease((phase-.58-.018*i)/.33);
      const y = (i-2)*3*pan + (i%2 ? 1 : -1)*14*sin(t*PI);
      plane(i,seams[i],mix(a.top[i],b.top[i],t)+y,
        seams[i+1]+(i===4 ? 0 : 11),mix(a.bottom[i],b.bottom[i],t)+y,
        tilt,sin(beat*PI/2+i*.72));
    }
    const out = ease((phase-.615)/.24);
    const enter = 1-ease((phase-.72)/.28);
    title(a,-9*pan-17*out,3*lift-10*out,out,1-ease((phase-.69)/.15),seams,tilt);
    title(b,-9*pan+14*enter,3*lift+10*enter,-enter,ease((phase-.745)/.17),seams,tilt);
    const cue = phase<.795 ? a.label : b.label;
    if (cue !== current) {
      current?.classList.remove('current');
      cue.classList.add('current');
      current = cue;
    }
    caption.style.opacity = ease(Math.abs(phase-.795)/.085);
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
    if (reduced.matches) {
      time = Math.floor(time/seconds+.205)*seconds;
      draw(time);
    }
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
