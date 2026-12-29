/* A trefoil drawn as individual strands on a rotating, opaque tube. */
(() => {
  const canvas = document.getElementById('knot');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const toggle = document.getElementById('motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, PI, hypot } = Math;
  const tau = 2 * PI;
  const slices = 240;
  const radius = .83;
  const strands = 76;

  // A local coordinate frame at each point keeps the strands on the surface.
  const curve = Array.from({length: slices}, (_, i) => {
    const t = tau * i / slices;
    const x = sin(t) + 2 * sin(2*t), y = cos(t) - 2 * cos(2*t);
    const dx = cos(t) + 4 * cos(2*t), dy = -sin(t) + 4 * sin(2*t), dz = -3.45 * cos(3*t);
    const len = hypot(dx, dy, dz), horizontal = hypot(dx, dy);
    const nx = dy / horizontal, ny = -dx / horizontal;
    return {
      center: [x, y, -1.15 * sin(3*t)],
      normal: [nx, ny, 0],
      binormal: [-ny * dz / len, nx * dz / len, -horizontal / len],
      phase: t * 2
    };
  });

  function project(time) {
    const a = -.43 + .23 * sin(time), b = .18 + .22 * sin(time * .7);
    const c = 2.72 + .22 * sin(time * .65);
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cc = cos(c), sc = sin(c);
    function turn([x, y, z]) {
      const u = y*ca - z*sa, v = y*sa + z*ca, w = x*cb + v*sb;
      return [w*cc - u*sc, w*sc + u*cc, v*cb - x*sb];
    }
    return curve.map(({center, normal, binormal, phase}) => {
      const [x, y, z] = turn(center);
      const n = turn(normal), m = turn(binormal);
      const s = sin(phase + time * .32) * radius, c = cos(phase + time * .32) * radius;
      return { x, y, z, occluders: [],
        ax: n[0]*c + m[0]*s, ay: n[1]*c + m[1]*s, az: n[2]*c + m[2]*s,
        bx: m[0]*c - n[0]*s, by: m[1]*c - n[1]*s, bz: m[2]*c - n[2]*s };
    });
  }

  // From the camera, only nearby overlapping arcs can hide a strand.
  function hidden(ring, x, y, z) {
    for (const front of ring.occluders) {
      if (front.z > z && (x-front.x)**2 + (y-front.y)**2 < radius**2) return true;
    }
    return false;
  }

  function draw(time) {
    const rings = project(time);
    for (const ring of rings) {
      for (const other of rings) {
        if (other.z > ring.z + .1 && (ring.x-other.x)**2 + (ring.y-other.y)**2 < 4.4*radius**2)
          ring.occluders.push(other);
      }
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    const xs = rings.map(r => r.x), ys = rings.map(r => r.y);
    const x1 = Math.min(...xs), y1 = Math.min(...ys);
    const x2 = Math.max(...xs), y2 = Math.max(...ys);
    const scale = .96 * Math.min(canvas.width / (x2-x1+radius*2), canvas.height / ((y2-y1+radius*2)*.87));
    ctx.scale(scale, scale * .87);
    ctx.translate(-(x1+x2)/2, -(y1+y2)/2);
    const ink = ctx.createLinearGradient(-2.7, -2, 1.9, 3);
    ink.addColorStop(0, '#456aff');
    ink.addColorStop(.42, '#1646ff');
    ink.addColorStop(1, '#1025cc');
    ctx.strokeStyle = ink;
    ctx.lineWidth = .021;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let j = 0; j < strands; j++) {
      ctx.beginPath();
      const c = cos(j * tau / strands), s = sin(j * tau / strands);
      let px, py, pz, wasVisible;
      for (let i = 0; i <= slices; i++) {
        const r = rings[i % slices];
        const x = r.x + c*r.ax + s*r.bx, y = r.y + c*r.ay + s*r.by;
        const z = r.z + c*r.az + s*r.bz;
        const visible = z >= r.z && !hidden(r, x, y, z);
        // Clip each strand where it meets the silhouette of another arc.
        if (i && visible !== wasVisible) {
          let low = 0, high = 1;
          for (let k = 0; k < 4; k++) {
            const d = (low + high) / 2;
            const depth = pz + d*(z-pz);
            const front = depth >= rings[i-1].z + d*(r.z-rings[i-1].z);
            if ((front && !hidden(r, px+d*(x-px), py+d*(y-py), depth)) === visible) high = d;
            else low = d;
          }
          if (visible) ctx.moveTo(px + high*(x-px), py + high*(y-py));
          else ctx.lineTo(px + low*(x-px), py + low*(y-py));
        }
        if (visible) {
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        wasVisible = visible;
        px = x; py = y; pz = z;
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  let playing = !reduced.matches;
  let onScreen = true, frame, last = 0, time = 0;
  function animate(now) {
    if (now - last >= 1000 / 30 - 1) {
      time += Math.min(now - last, 65) * .00048;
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
