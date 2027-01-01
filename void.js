// The black hole in V0ID. Every tick is one byte of a real file, falling inwards.
const Void = (() => {
  const canvas = document.getElementById('ring'), zero = document.getElementById('zero');
  const W = 168, H = 64, still = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  let bytes = new Uint8Array(W * H), flow = 0, speed = 1, lit = 0, hover = 0, hurt = 0, pain = 0, last = 0, seen = true, running = false;
  const mouse = [9, 9], aim = [9, 9];

  const sample = b => { const out = new Uint8Array(W * H); for (let i = 0; i < out.length; i++) out[i] = b.length ? b[Math.floor(i * b.length / out.length)] : 0; return out; };

  if (!gl) { // Plain version for browsers without WebGL
    const c = canvas.getContext('2d');
    const draw = () => {
      const r = canvas.getBoundingClientRect(); canvas.width = r.width; canvas.height = r.height;
      const a = r.width / 2.8, b = r.height / 2.8, x = r.width / 2, y = r.height / 2;
      c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill();
      for (let i = 0; i < W * 4; i++) {
        const t = i % W / W * 6.2832, k = 1 - Math.floor(i / W) * .09, v = bytes[i * 16];
        c.strokeStyle = v === 0 ? '#4a4d5c' : v < 127 ? '#6f9bff' : '#a98bff';
        c.beginPath(); c.moveTo(x + Math.cos(t) * a * k, y + Math.sin(t) * b * k); c.lineTo(x + Math.cos(t) * a * (k - .06), y + Math.sin(t) * b * (k - .06)); c.stroke();
      }
    };
    new ResizeObserver(draw).observe(canvas);
    return { feed(b) { bytes = sample(b); draw(); }, hover() {}, hurt() {} };
  }

  const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  const FRAG = `
  #extension GL_OES_standard_derivatives : enable
  precision highp float;
  varying vec2 v; uniform sampler2D tex; uniform float flow,lit,hover,px,N,GAP,hurt; uniform vec2 mouse;
  const float TAU=6.2831853, ROWS=64., HOLE=.64;
  float hash(float n){return fract(sin(n*91.7)*4375.5);}
  void main(){
    vec2 q=v*1.4;                       // 1.0 is the edge of the letter
    vec2 m=q-mouse; float near=exp(-dot(m,m)*7.);
    q+=m*near*.16;                      // the pointer bends what is behind it
    float r=length(q), a=atan(q.y,q.x);
    float fall=pow(max(r-HOLE,0.),.86);
    float row=fall/GAP+flow, id=floor(row), fr=fract(row);
    float turn=flow*(.010+.012*hash(id))+hash(id+.5);
    float col=fract(a/TAU+turn)*N, cell=floor(col), fc=abs(fract(col)-.5);
    float b=texture2D(tex,vec2((cell+.5)/168.,(mod(id,ROWS)+.5)/ROWS)).r*255.;
    float e=px*1.4/GAP, ea=N*px/(TAU*max(r,.2))*1.4;
    float len=.34+.56*(b/255.);
    float tick=smoothstep(0.,e,fr-.05)*smoothstep(0.,e,len-fr)*(1.-smoothstep(0.,ea,fc-.2));
    vec3 col3=b<.5?vec3(.20,.21,.27):(b>=32.&&b<127.)||b==9.||b==10.||b==13.?vec3(.435,.608,1.):b<32.?vec3(.42,.46,.60):vec3(.663,.545,1.);
    col3=mix(col3,vec3(1.,.36,.42)*(.45+.55*b/255.),hurt);
    float beam=.95+.5*sin(a-2.3);       // the side moving towards you is brighter
    float inside=smoothstep(HOLE,HOLE+.03,r), out1=1.-smoothstep(.98,1.38,r);
    float sparse=mix(1.,step(.55,hash(cell+id*17.)),smoothstep(.96,1.05,r));
    float light=tick*inside*out1*sparse*(beam+near*1.1+lit*.9);
    float rim=exp(-pow((r-HOLE-.008)/.011,2.))*(.55+.75*max(0.,sin(a-2.3)))+exp(-max(r-HOLE,0.)*16.)*inside*.16;
    vec3 rgb=col3*light+mix(mix(vec3(.43,.6,1.),vec3(1.,.2,.28),hurt),vec3(.93,.94,1.),.45+.4*hover)*rim*(1.+hover+lit);
    float black=1.-smoothstep(1.-px*2.,1.,r);
    float alpha=max(black,clamp(light,0.,1.)*max(col3.r,col3.b));
    gl_FragColor=vec4(min(rgb,vec3(1.)),alpha);
  }`;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  let at = {};
  function setup() {
    gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    for (const n of ['flow', 'lit', 'hover', 'px', 'mouse', 'N', 'GAP', 'hurt']) at[n] = gl.getUniformLocation(prog, n);
  }
  function upload() { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, W, H, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes); }
  function paint() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (!w) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform1f(at.flow, flow % 6400); gl.uniform1f(at.lit, lit); gl.uniform1f(at.hover, hover); gl.uniform1f(at.hurt, hurt); gl.uniform1f(at.N, r.width < 300 ? 64 : 168); gl.uniform1f(at.GAP, r.width < 300 ? .1 : .052); gl.uniform1f(at.px, 2.8 / w); gl.uniform2f(at.mouse, ...mouse);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(t) {
    if (!running) return;
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    speed += ((hover ? 2.6 : .55) - speed) * Math.min(1, dt * 1.6); lit = Math.max(0, lit - dt * .8);
    flow += dt * speed; hurt += (pain - hurt) * Math.min(1, dt * 3);
    mouse[0] += (aim[0] - mouse[0]) * Math.min(1, dt * 7); mouse[1] += (aim[1] - mouse[1]) * Math.min(1, dt * 7);
    paint(); requestAnimationFrame(loop);
  }
  function wake() { const go = seen && !still.matches && !document.hidden; if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); } else if (!go) { running = false; paint(); } }

  setup(); upload();
  new ResizeObserver(() => { if (!running) paint(); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(zero);
  document.addEventListener('visibilitychange', wake); still.addEventListener('change', wake);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; });
  addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width * 2 - 1) * 1.4, y = (1 - (e.clientY - r.top) / r.height * 2) * 1.4;
    const inside = Math.hypot(x, y) < 2;
    if (inside && aim[0] === 9) { mouse[0] = x; mouse[1] = y; }
    aim[0] = inside ? x : 9; aim[1] = inside ? y : 9; if (!inside) { mouse[0] = mouse[1] = 9; }
  }, { passive: true });
  return {
    feed(b, burst) { bytes = sample(b); upload(); if (burst && !still.matches) { speed = 26; lit = 1; } if (!running) paint(); },
    hurt(on) { pain = on ? 1 : 0; if (!running) { hurt = pain; paint(); } },
    hover(on) { hover = on ? 1 : 0; if (!running) paint(); },
  };
})();
