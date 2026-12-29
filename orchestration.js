/* Agent Assembly. Orthographic projection of a glass stack and three
   removable modules. The animation and the still share the same renderer. */
(() => {
  const canvas = document.getElementById('orchestration');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const toggle = document.getElementById('motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const caption = document.getElementById('agent-cue');
  const {min, max, cos, sin, PI, sqrt} = Math;
  const turn = PI * 2;
  const duration = 21;
  const still = 16.5;
  const captions = [
    [0, 'Model core'], [1.2, 'Data & context'], [3.1, 'Tools & APIs'],
    [5, 'Eval module'], [7, 'Test run'], [9, 'Eval miss'],
    [10.7, 'Adjustment'], [12.9, 'Retest'], [15, 'Eval passed'],
    [18.3, 'Disassembly']
  ].map(([start, text]) => {
    const label = document.createElement('span');
    label.textContent = text;
    caption.append(label);
    return {start, label};
  });

  function ease(t) {
    t = max(0, min(1, t));
    return t*t*t*(t*(6*t-15)+10);
  }
  function ramp(t, start, end) {
    return ease((t-start)/(end-start));
  }
  const band = (t, a,b,c,d) => ramp(t,a,b) - ramp(t,c,d);
  const sweep = (t, center, half) => ease(1 - Math.abs(t-center)/half);
  function paint(g, colors) {
    colors.forEach((color,i) => {
      if (Array.isArray(color)) g.addColorStop(...color);
      else g.addColorStop(i/(colors.length-1), color);
    });
    return g;
  }
  function linear(x,y,u,v,...colors) {
    return paint(ctx.createLinearGradient(x,y,u,v), colors);
  }
  function radial(x,y,r,...colors) {
    return paint(ctx.createRadialGradient(x,y,0,x,y,r), colors);
  }
  function fill(path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }
  function stroke(path, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  function circle(x,y,r, start=0,end=turn) {
    const path = new Path2D();
    path.arc(x,y,r,start,end);
    return path;
  }
  function line(points) {
    const path = new Path2D();
    for (const [x,y] of points) path.lineTo(x,y);
    return path;
  }
  function soft(x,y,w,h,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(w,h);
    fill(circle(0,0,1), radial(0,0,1,color,color.slice(0,7)+'00'));
    ctx.restore();
  }

  // Project a filleted hexagon. Keep the visible edge for the glass
  // bevels, internal reflections and the travelling test signal.
  let pitch, rise, yaw, light;
  function contour(r, corner, angle) {
    const pts = [];
    const center = r - 2*corner/sqrt(3);
    let left=0, right=0;
    for (let i=0;i<6;i++) {
      const a = angle + i*PI/3;
      const u = center*cos(a), v = center*sin(a);
      for (let j=-8;j<=8;j++) {
        const b = a+j*PI/48;
        const x = u+corner*cos(b), y = (v+corner*sin(b))*pitch;
        pts.push([x,y]);
        if (x < pts[left][0]) left = pts.length-1;
        if (x > pts[right][0]) right = pts.length-1;
      }
    }
    const front = right < left ? pts.slice(right,left+1)
      : pts.slice(right).concat(pts.slice(0,left+1));
    const top = line(pts);
    top.closePath();
    return {top, front, edge:line(front)};
  }

  // Reflections travel around the bevels with the viewing angle. Fade
  // grazing highlights instead of changing faces abruptly mid-rotation.
  function facets(front, clear, angle) {
    const right = front[0][0], left = front[front.length-1][0];
    const g = ctx.createLinearGradient(left,0,right,0);
    const base = clear ?
      ['#7495e3','#fff','#acc0fa','#e0efff','#ccdfff','#a0bbfe','#fff','#8aa6e3'] :
      ['#101897','#89cbff','#162acb','#265bff','#062bcc','#0926c3','#86b4ff','#061374'];
    [0,.008,.028,.3,.63,.964,.99,1].forEach((x,i)=>g.addColorStop(x,base[i]));
    const bands = clear ?
      ['#acc5fc','#8aa2e8','#bacdf3','#fff','#f2faff','#a6c2ff','#d8e4ff'] :
      ['#0c26b5','#061275','#1430bf','#a3dfff','#547bff','#1635eb','#284cfa'];
    for (let i=0;i<6;i++) {
      const a = angle + i*PI/3;
      const x = .5+.46*cos(a);
      const width = ramp(sin(a),.27,.69);
      if (width>0) {
        [-.055,-.022,-.012,-.006,.003,.02,.07].forEach((dx,j)=>{
          g.addColorStop(x+width*dx,bands[j]);
        });
      }
    }
    return g;
  }

  // Side faces, lower lip, bevel and top surface are projected separately.
  function slab(r,corner,height,angle,clear,face,energy=0) {
    const {top,front,edge} = contour(r,corner,angle);
    const wall = line(front);
    for (let i=front.length-1;i>=0;i--) wall.lineTo(front[i][0],front[i][1]+height);
    wall.closePath();
    fill(wall,facets(front,clear,angle));
    ctx.save();
    ctx.clip(wall);
    const l = r*pitch*.84;
    const strip = light*r*.35;
    fill(wall,linear(strip-r,0,strip+r,60,'#ffffff23','#eaffff00','#ddffff51','#ffffff00','#0627c732','#e9ffff46'));
    fill(wall,linear(0,-l*.3,0,l+height,'#ffffff29','#b5e0ff20','#0c26ce08','#00236f20','#ffffff15'));
    for (const [y,c,w] of [[height-1,'#07157c4a',2.6],[height-2.4,'#defdff6b',.75],
                            [2,'#06127924',3.6],[.4,'#ffffffba',1.6]]) {
      ctx.save();
      ctx.translate(0,y);
      stroke(edge,c,w);
      ctx.restore();
    }
    ctx.translate(0,height*.75);
    stroke(edge,linear(-r,0,r,0,'#fff0','#dff6ff6a','#ffffff00','#e0fbff80','#fff0'),1);
    if (energy>0) {
      ctx.globalAlpha=energy;
      stroke(edge,'#b7ecff85',7);
      stroke(edge,'#ffffff',2.3);
    }
    ctx.restore();
    fill(top,face);
    stroke(top,clear ? '#7c9bdf81' : '#0825b36b',1.4);
    stroke(top,'#f6fcffba',.8);
    ctx.save();
    ctx.scale(.978,.978);
    stroke(top,linear(-r,0,r,4,'#e1f2ffaf','#ffffff0c','#f1fbffbd','#b8caff06','#ffffffbd'),.8);
    ctx.restore();
    return top;
  }

  function bevel(r,corner,angle,height,clear,energy) {
    const face = clear ?
      linear(-r,-r*.5,r,r*.3,'#b7d4ff','#ebf4ff','#d2e1ff','#a0beff') :
      linear(-r*.75,-r*.55,r*.68,r*.62,'#769fff','#254eff','#1129b2','#1841e5','#83acff');
    const top = slab(r,corner,height,angle,clear,face,energy);
    ctx.save();
    ctx.clip(top);
    const x = (light-.2)*r;
    const inner = contour(r-6,corner-4,angle).top;
    stroke(inner,linear(-r,0,r,4,'#ddf8ff26','#fff','#a3c7ff36','#efffffba'),1.2);
    fill(top,linear(x-r,-r*.4,x+r,r*.25,'#fff0','#f3faff50','#fff0','#ffffff2a','#fff0'));
    if (clear) {
      fill(inner,linear(-68,-42,64,48,'#e7f4ff84','#8ca2fe4a','#f4ffff5a'));
      soft(-r*.6,-10,32,34,'#feffff96');
    }
    ctx.restore();
  }

  // An inset optical element, with the reflection above the focal plane
  // and a refracted crescent on the far side of the glass.
  function lens(tuning,energy,power) {
    ctx.save();
    ctx.scale(1,pitch);
    soft(0,1,105,105,'#385feba8');
    fill(circle(0,0,78),linear(-78,0,78,0,'#98bcff','#fff','#799fff','#bfd7ff','#f4ffff'));
    fill(circle(0,0,75),linear(-74,0,75,0,'#9ab9ff','#b3ccff','#335de1','#d4edff','#6692ed'));
    fill(circle(0,3,72),radial(-8,0,78,'#1838f3','#1447ed','#638bff','#d6f4ff'));
    stroke(circle(0,0,77),'#ffffffbe',1.2);
    const phase = tuning+yaw;
    for (let i=0;i<3;i++) {
      const a=phase+turn*i/3;
      stroke(circle(0,0,68,a+.04,a+1.73),linear(-71,0,73,0,'#edffff','#e0f5ff46','#fff'),1.9);
    }
    ctx.restore();
    ctx.save();
    ctx.translate(0,-8);
    ctx.scale(1,.81);
    const r=60;
    const x=light*12;
    const orb=circle(0,0,r);
    fill(orb,radial(x-18,-36,101,'#7acaff','#3d7fff','#163bfb','#020ea1','#1036ff','#43d2ff'));
    ctx.clip(orb);
    soft(-30,34,43,21,'#63dfffba');
    soft(17,50,39,20,'#8eefff');
    soft(1,52,32,8,'#eefffffc');
    fill(orb,radial(-2,0,r+2,[0,'#fff0'],[.79,'#ffffff00'],[.96,'#153fad56'],[1,'#e1fdff']));
    ctx.save();
    ctx.translate(x-15,-31);
    ctx.rotate(-.53);
    ctx.scale(1,.5);
    fill(circle(0,0,44),linear(0,-43,0,34,'#f7ffffe6','#d5eeff5a','#ffffff00'));
    stroke(circle(0,0,43,3.7,5.14),linear(-31,0,27,0,'#fff2','#fff','#fff3'),3.7);
    ctx.restore();
    stroke(circle(0,0,55,.47,2.63),linear(-40,0,29,0,'#bbfaff0a','#dbffff','#dbfcff12'),2.5);
    stroke(circle(0,0,53,-.92,-.28),linear(36,-43,54,-16,'#fff1','#edfaffab','#fff0'),2);
    stroke(circle(0,0,59),linear(-45,-12,37,32,'#fff9','#adc2ff1a','#e2fdffc4'),1.6);
    if (power+energy>0) {
      ctx.globalAlpha=min(1,power*.78+energy);
      soft(0,3,63,63,'#33afff');
      soft(0,4,42,39,'#d2f9ff');
    }
    ctx.restore();
  }

  function stack(t,active,adjust,test,power) {
    const twist = PI/3*band(t,10.8,12.7,18.5,20.85);
    const h = 6*(1-active)+12*adjust;
    const plates = [
      [-23-h,121,24,false], [9+5*adjust,120,24,false], [40+h,121,22,true]
    ];
    plates.forEach(([z,r,thickness,clear],i) => {
      ctx.save();
      ctx.translate(0,-z*rise);
      const offset = i===1 ? twist : 0;
      if (i) {
        soft(0,thickness*rise+12,134,71,'#021088a5');
        ctx.save();
        ctx.translate(0,thickness*rise+2);
        const {top} = contour(108,20,yaw);
        fill(top,'#071399');
        ctx.restore();
      }
      const signal = sweep(test,1.61-i*.31,.56);
      bevel(r,22,yaw+offset,thickness*rise,clear,min(1,signal+power*.64));
      if (i===2) lens(twist*1.5,signal,power);
      ctx.restore();
    });
  }

  // The light converges on the lens, crosses the glass stack and reaches
  // the evaluation module. The second run follows the very same path.
  function pulse(test) {
    if (test<0 || test>2.14) return;
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.translate(0,-40*rise);
    ctx.scale(1,pitch);
    const arc = band(test,.18,.54,.99,1.37);
    ctx.globalAlpha = arc;
    const angle = ramp(test,.19,1.19)*PI;
    const half = .42*(1-.5*angle/PI);
    for (const sign of [-1,1]) {
      const a = -PI/2 + sign*angle;
      const sector = circle(0,0,76,a-half,a+half);
      stroke(sector,'#92cfff87',13);
      stroke(sector,'#fff',4.2);
      soft(76*cos(a),76*sin(a),31,30,'#d9fffffe');
    }
    ctx.restore();
    const f = ramp(test,1.06,1.99);
    const wave = band(test,.96,1.23,1.81,2.14);
    ctx.save();
    ctx.globalAlpha=wave;
    const x=-sin(yaw)*107;
    const y=-40*rise+76*pitch+f*87;
    soft(x,y,64,32,'#64b8ffdc');
    soft(x,y,42,12,'#e5fffffc');
    soft(x,y,26,4,'#ffffff');
    ctx.restore();
  }

  function mark(kind,miss,pass,lit) {
    const ink = lit ? '#fff' : '#1839c9';
    ctx.lineWidth=3;
    if (kind===0) {
      // Stacked source documents.
      const plane = line([[0,-19],[23,-8],[0,3],[-23,-8],[0,-19]]);
      stroke(plane,ink,3.8);
      for (const y of [1,10]) stroke(line([[-22,y],[0,y+11],[22,y]]),ink,3.8);
    } else if (kind===1) {
      stroke(line([[-12,-12],[-23,0],[-12,12]]),ink,4);
      stroke(line([[12,-12],[23,0],[12,12]]),ink,4);
      stroke(line([[5,-18],[-5,18]]),ink,4);
    } else if (miss) {
      stroke(line([[-14,-14],[14,14]]),ink,5.8);
      stroke(line([[-14,14],[14,-14]]),ink,5.8);
    } else if (pass) {
      stroke(line([[-19,0],[-5,14],[21,-15]]),ink,6.3);
    } else {
      stroke(circle(0,0,19),ink,3.5);
      stroke(circle(0,0,10),ink,3.1);
      fill(circle(0,0,3.2),ink);
    }
  }

  // Module centres travel along the normals of three alternating faces.
  function position(i,fit) {
    const a = yaw + (i===0 ? -5*PI/6 : i===1 ? -PI/6 : PI/2);
    const d = 151+(1-fit)*(i===2 ? 83 : 68);
    const height = (i===2 ? -12 : 38) + 7*sin(fit*PI);
    return [d*cos(a), d*sin(a)*pitch-height*rise];
  }

  function module(i,fit,effect,miss,pass) {
    const [x,y] = position(i,fit);
    ctx.save();
    ctx.translate(x,y);
    if (i===2) {
      ctx.globalAlpha=fit;
      soft(3,7,88,49,'#061b7fa0');
      ctx.globalAlpha=1;
    }
    const top = slab(56,14,22,yaw,true,
      linear(-37,-22,27,34,'#deeaff','#fff','#f4f8ff','#d3e2ff'),effect);
    const color=miss ? '#182139' : '#244bfa';
    ctx.save();
    ctx.scale(.965,.965);
    ctx.globalAlpha = effect;
    fill(top,linear(-23,-28,22,32,miss ? '#47506c' : '#6aa4ff',color,miss ? '#121522' : '#1022bf'));
    ctx.restore();
    ctx.scale(1,.82);
    mark(i,miss,pass,effect>.5);
    ctx.restore();
  }

  let current;
  function draw(time) {
    const t = time % duration;
    const phase = turn*t/duration;
    const fit = [band(t,1.2,3.1,18.5,21),band(t,3.1,5,18.6,20.96),band(t,5,7,18.3,20.8)];
    const adjust = band(t,10.68,11.47,12.16,12.93);
    const miss = t>=9 && t<10.98;
    const pass = t>=15 && t<18.9;
    const power = band(t,15.1,16.25,18.12,18.9);
    const test = t<11 ? t-7 : t-13;
    const lit = band(t,14.96,15.32,18.28,18.9);
    const result = band(t,8.86,9.26,10.72,11.16);
    const cue = captions.findLast(c => c.start<=t);
    if (cue !== current) {
      current?.label.classList.remove('current');
      cue.label.classList.add('current');
      current = cue;
    }

    yaw = -.08*cos(phase) + .105*sin(phase);
    pitch = .628 + .029*sin(phase);
    rise = sqrt(1-pitch*pitch);
    light = sin(phase+.52);
    ctx.clearRect(0,0,1120,864);
    ctx.save();
    ctx.scale(2,2);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.translate(280,163+10*fit[2]);
    const focus = 1 + .12*fit[2];
    ctx.scale(focus,focus);
    // Soft projected shadows on a light studio floor.
    soft(5,103,181,60,'#384fa035');
    soft(0,100,133,33,'#112a8747');
    for (let i=0;i<3;i++) {
      const [x,y] = position(i,fit[i]);
      soft(x+5,y+(i===2 ? 25 : 67),82,32,'#3255b02e');
    }
    if (power>0) {
      ctx.globalAlpha=power;
      soft(0,85,207,79,'#5e9fff57');
      ctx.globalAlpha=1;
    }
    for (let i=0;i<2;i++) {
      const effect = max(sweep(t,2.92+i*1.9,.55),sweep(test,.16+i*.28,.52),lit);
      module(i,fit[i],effect,false,false);
    }
    stack(t,fit[2],adjust,test,power);
    pulse(test);
    const glow = max(sweep(t,6.78,.55),sweep(test,1.87,.44)*.37,result,lit);
    module(2,fit[2],glow,miss,pass);
    ctx.restore();
  }

  let playing = !reduced.matches;
  let onScreen = true, frame, last = 0, time = playing ? 0 : still;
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
      time = still;
      draw(time);
    }
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  }).observe(canvas);
  draw(time);
  toggle.hidden = false;
  sync();
})();
