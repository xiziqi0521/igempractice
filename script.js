// ════════════════════════════════════════════════════════
// script.js — SynthOS Component Library
// 所有 JS 逻辑集中在这里，通过 index.html 末尾的 <script src> 加载
// ════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────
// 【cursor-component】
// 三层光标：dot 精确跟随，ring 惰性跟随，trail 最慢
// ─────────────────────────────────────────────────────
(function initCursor() {
  const dot   = document.getElementById('c-dot');
  const ring  = document.getElementById('c-ring');
  const trail = document.getElementById('c-trail');

  let mx = 0, my = 0;   // 鼠标真实位置
  let rx = 0, ry = 0;   // ring 当前位置
  let tx = 0, ty = 0;   // trail 当前位置

  document.addEventListener('mousemove', e => {
    mx = e.clientX;
    my = e.clientY;
    // dot 直接跟随，无延迟
    dot.style.cssText = `left:${mx}px;top:${my}px`;
  });

  (function animate() {
    // 线性插值：每帧向目标靠近一定比例，产生惰性效果
    rx += (mx - rx) * 0.1;   // ring：10% 靠近速度
    ry += (my - ry) * 0.1;
    tx += (mx - tx) * 0.06;  // trail：6% 靠近速度，更慢
    ty += (my - ty) * 0.06;

    ring.style.cssText  = `left:${rx}px;top:${ry}px`;
    trail.style.cssText = `left:${tx}px;top:${ty}px`;

    requestAnimationFrame(animate);
  })();
})();


// ─────────────────────────────────────────────────────
// 【scroll-reveal + nav highlight】
// IntersectionObserver 替代方案：监听 scroll，给进入视口的元素加 .vis
// ─────────────────────────────────────────────────────
function checkReveal() {
  document.querySelectorAll('.rv').forEach(el => {
    if (el.getBoundingClientRect().top < innerHeight - 80) {
      el.classList.add('vis');
    }
  });
}

function updateNavHighlight() {
  const sections  = document.querySelectorAll('.comp-section');
  const navLinks  = document.querySelectorAll('.catalog-nav a');
  let current = '';

  sections.forEach(s => {
    if (scrollY >= s.offsetTop - 120) current = s.id;
  });

  navLinks.forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === '#' + current);
  });
}

window.addEventListener('scroll', () => {
  checkReveal();
  updateNavHighlight();
});

window.addEventListener('load', checkReveal);


// ─────────────────────────────────────────────────────
// 【shader-component】
// WebGL 全屏 fragment shader：FBM 噪声 + plasma 场 + DNA 螺旋
// ─────────────────────────────────────────────────────
(function initShader() {
  const canvas = document.getElementById('shader-canvas');
  const parent = canvas.parentElement;
  const gl     = canvas.getContext('webgl');
  if (!gl) return;

  // 顶点着色器：固定全屏四边形，不需要修改
  const vsrc = `
    attribute vec2 pos;
    void main() { gl_Position = vec4(pos, 0., 1.); }
  `;

  // 片段着色器：每个像素的颜色计算逻辑
  const fsrc = `
    precision highp float;
    uniform float u_time;  /* JS 每帧传入的时间值 */
    uniform vec2  u_res;   /* 画布宽高，用于坐标归一化 */

    /* 随机哈希函数 */
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

    /* 平滑噪声 */
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
      return mix(
        mix(hash(i), hash(i + vec2(1, 0)), u.x),
        mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x),
        u.y
      );
    }

    /* FBM（分形布朗运动）：叠加多层噪声 */
    float fbm(vec2 p) {
      float v = 0., a = .5;
      for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.; a *= .5; }
      return v;
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy / u_res) * 2. - 1.;
      uv.x *= u_res.x / u_res.y;  /* 修正宽高比 */
      float t = u_time * .18;

      float n1 = fbm(uv * 1.8 + vec2(t, .5));
      float n2 = fbm(uv * 2.2 + vec2(-t * .7, t * .4));
      float n3 = fbm(uv * 1.2 + vec2(t * .3, -t * .6) + n1 * .4);

      /* Plasma 场：三个正弦波叠加 */
      float plasma = sin(uv.x * 3. + n1 * 4. + t)
                   * sin(uv.y * 2.5 + n2 * 3. + t * .7)
                   * sin((uv.x + uv.y) * 2. + n3 * 3. + t * .5);
      plasma = plasma * .5 + .5;

      /* DNA 双螺旋提示 */
      float helix = abs(sin(uv.y * 8. + t * 1.5 + uv.x * 2.));
      helix = smoothstep(.9, 1., helix) * .15;

      /* 调色板 */
      vec3 c1 = vec3(.0, .87, .76);   /* cyan */
      vec3 c2 = vec3(.24, .35, 1.);   /* indigo */
      vec3 c3 = vec3(.08, .04, .1);   /* dark */
      vec3 c4 = vec3(1., .17, .43);   /* magenta */

      vec3 col = mix(c3, c1, plasma * .25);
      col += c2 * n2 * .08;
      col += c4 * helix;
      col += c1 * helix * .5;

      /* 暗角效果 */
      col *= 1. - length(uv) * .35;

      gl_FragColor = vec4(col, 1.);
    }
  `;

  // 编译着色器
  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsrc));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsrc));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  // 全屏四边形的顶点数据
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

  const loc = gl.getAttribLocation(prog, 'pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uRes  = gl.getUniformLocation(prog, 'u_res');

  function resize() {
    canvas.width  = parent.clientWidth;
    canvas.height = parent.clientHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  }

  resize();
  window.addEventListener('resize', resize);

  // 渲染循环：每帧递增时间，驱动动画
  let t = 0;
  (function loop() {
    t += 0.016;
    gl.uniform1f(uTime, t);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(loop);
  })();
})();


// ─────────────────────────────────────────────────────
// 【particle-component】
// Canvas 2D 粒子场：Verlet 积分 + 鼠标斥力 + 粒子连线
// ─────────────────────────────────────────────────────
(function initParticle() {
  const canvas = document.getElementById('particle-canvas');
  const ctx    = canvas.getContext('2d');
  const COUNT  = 80;
  const LINK_DIST = 120;

  let mx = -999, my = -999;
  let pts = [];

  function resize() {
    const r   = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width  = r.width * dpr;
    canvas.height = r.height * dpr;
    canvas.style.width  = r.width  + 'px';
    canvas.style.height = r.height + 'px';
  }

  resize();
  window.addEventListener('resize', () => { resize(); pts = []; });

  // 随机创建一个粒子
  function mkPt() {
    return {
      x:   Math.random() * canvas.width,
      y:   Math.random() * canvas.height,
      vx:  (Math.random() - .5) * .5,
      vy:  (Math.random() - .5) * .5,
      r:   Math.random() * 2 + 1,
      hue: 160 + Math.random() * 80
    };
  }

  for (let i = 0; i < COUNT; i++) pts.push(mkPt());

  // 监听鼠标位置
  canvas.addEventListener('mousemove', e => {
    const r   = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 2);
    mx = (e.clientX - r.left) * dpr;
    my = (e.clientY - r.top)  * dpr;
  });
  canvas.addEventListener('mouseleave', () => { mx = -999; my = -999; });

  (function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 更新每个粒子位置
    pts.forEach(p => {
      // 鼠标斥力
      const dx = p.x - mx, dy = p.y - my;
      const d  = Math.sqrt(dx * dx + dy * dy);
      if (d < 100) { p.vx += dx / d * .4; p.vy += dy / d * .4; }

      p.x  += p.vx;
      p.y  += p.vy;
      p.vx *= .98;  // 摩擦力衰减
      p.vy *= .98;

      // 边界反弹
      if (p.x < 0 || p.x > canvas.width)  p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
    });

    // 画粒子间连线（距离越近越不透明）
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        const d  = Math.sqrt(dx * dx + dy * dy);
        if (d < LINK_DIST) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = `rgba(0,255,224,${(1 - d / LINK_DIST) * .2})`;
          ctx.lineWidth = .8;
          ctx.stroke();
        }
      }
    }

    // 画粒子点（速度越快越亮）
    pts.forEach(p => {
      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${.4 + speed * .4})`;
      ctx.fill();
    });

    requestAnimationFrame(loop);
  })();
})();


// ─────────────────────────────────────────────────────
// 【circuit-component】
// Canvas 绘制基因线路图，支持 on / off / pulse 三种模式
// ─────────────────────────────────────────────────────
const CircuitComponent = (function () {

  // 三种模式的配置
  const modes = {
    on:    { color: '#00ffe0', info: '<strong>ACTIVE</strong> — Signal: Inducer → Promoter (activated) → RBS → CDS (translating) → Terminator → Protein detected.' },
    off:   { color: '#ff2b6d', info: '<strong>SILENT</strong> — Promoter blocked by repressor. No transcription. No protein output.' },
    pulse: { color: '#c6ff47', info: '<strong>PULSE</strong> — Oscillating signal. Inducer toggles ON/OFF. Pulsatile protein expression.' }
  };

  // 节点定义
  const nodes = [
    { id: 'inducer',  x: 40,  label: 'INDUCER',  shape: 'hex' },
    { id: 'promoter', x: 140, label: 'PROMOTER', shape: 'flag' },
    { id: 'rbs',      x: 250, label: 'RBS',      shape: 'rect' },
    { id: 'cds',      x: 370, label: 'CDS',      shape: 'rect' },
    { id: 'term',     x: 490, label: 'TERM',     shape: 'term' },
    { id: 'protein',  x: 590, label: 'PROTEIN',  shape: 'circle' },
  ];

  let mode    = 'on';
  let pulseT  = 0;
  let pulsePAF = null;

  // 绘制单个节点
  function drawNode(ctx, n, col, glow) {
    const cy = 80, s = 32;
    ctx.save();
    if (glow) { ctx.shadowColor = col; ctx.shadowBlur = 24; }
    ctx.strokeStyle = col;
    ctx.lineWidth   = 1.5;
    ctx.fillStyle   = col + '18';

    const x = n.x, y = cy;

    if (n.shape === 'hex') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 - Math.PI / 6;
        ctx.lineTo(x + s * Math.cos(a), y + s * Math.sin(a));
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();

    } else if (n.shape === 'flag') {
      ctx.beginPath();
      ctx.moveTo(x - s + 6, y - s + 6); ctx.lineTo(x + s - 6, y - s + 6);
      ctx.lineTo(x + s + 6, y);          ctx.lineTo(x + s - 6, y + s - 6);
      ctx.lineTo(x - s + 6, y + s - 6); ctx.closePath();
      ctx.fill(); ctx.stroke();

    } else if (n.shape === 'rect') {
      ctx.beginPath();
      ctx.roundRect(x - s + 4, y - s + 6, s * 2 - 8, s * 2 - 12, 4);
      ctx.fill(); ctx.stroke();

    } else if (n.shape === 'term') {
      ctx.beginPath();
      ctx.moveTo(x, y - s + 8); ctx.lineTo(x, y + s - 8);
      ctx.moveTo(x - s + 10, y - s + 8); ctx.lineTo(x + s - 10, y - s + 8);
      ctx.stroke();

    } else if (n.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(x, y, s - 4, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    ctx.restore();
    ctx.fillStyle = col;
    ctx.font = 'bold 8px "Space Mono",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(n.label, x, cy + s + 16);
  }

  // 绘制节点间连线（带箭头）
  function drawConnector(ctx, x1, x2, col, progress = 1) {
    const y  = 80;
    const ex = x1 + (x2 - x1) * progress;
    ctx.beginPath();
    ctx.moveTo(x1 + 30, y);
    ctx.lineTo(ex - 30, y);
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();

    if (progress >= 1) {
      ctx.beginPath();
      ctx.moveTo(ex - 30, y - 6); ctx.lineTo(ex - 18, y); ctx.lineTo(ex - 30, y + 6);
      ctx.fillStyle = col; ctx.fill();
    }
  }

  function render() {
    const wrap = document.getElementById('c-svg-wrap');
    const W = wrap.clientWidth || 900, H = 200;
    const DPR = Math.min(devicePixelRatio, 2);

    let canvas = wrap.querySelector('canvas');
    if (!canvas) { canvas = document.createElement('canvas'); wrap.appendChild(canvas); }
    canvas.width  = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(DPR, DPR);
    ctx.clearRect(0, 0, W, H);

    // 按宽度缩放节点位置
    const scale  = W / 650;
    const scaled = nodes.map(n => ({ ...n, x: Math.round(n.x * scale + 20) }));

    const col    = modes[mode].color;
    const active = mode !== 'off';
    const pFill  = mode === 'pulse' ? (Math.sin(pulseT * 2) * .5 + .5) : 1;

    // 连线
    for (let i = 0; i < scaled.length - 1; i++) {
      drawConnector(
        ctx, scaled[i].x, scaled[i + 1].x,
        active ? col + '60' : 'rgba(90,106,136,.3)',
        active ? (mode === 'pulse' ? pFill : 1) : 0
      );
    }

    // 节点
    scaled.forEach((n, i) => {
      const glow = active && (mode === 'pulse' ? pFill > i / scaled.length : true);
      drawNode(ctx, n, active ? col : 'rgba(90,106,136,.5)', glow);
    });

    // 底部说明
    document.getElementById('c-info').innerHTML = modes[mode].info;
  }

  function animate() {
    cancelAnimationFrame(pulsePAF);
    if (mode === 'pulse') {
      pulseT += 0.04;
      render();
      pulsePAF = requestAnimationFrame(animate);
    } else {
      render();
    }
  }

  window.addEventListener('load', animate);
  window.addEventListener('resize', animate);

  // 暴露给 HTML onclick 调用的接口
  return {
    setMode(m, btn) {
      mode = m;
      document.querySelectorAll('.c-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      animate();
    }
  };
})();


// ─────────────────────────────────────────────────────
// 【ode-simulator-component】
// Hill 函数 + 4 阶 Runge-Kutta，滑块实时更新
// ─────────────────────────────────────────────────────
(function initODE() {
  const canvas = document.getElementById('sim-canvas');
  const ctx    = canvas.getContext('2d');

  // 当前参数
  let a = 5, b = 0.5, n = 2, k = 2, I = 5;

  // Hill 函数 H(I) = I^n / (K^n + I^n)
  function hillFn(I, n, K) {
    return Math.pow(Math.max(I, 0), n) / (Math.pow(K, n) + Math.pow(Math.max(I, 0), n));
  }

  // 单步 RK4 积分
  function rk4(P, dt, a, b, H) {
    const f  = p => a * H - b * p;
    const k1 = f(P);
    const k2 = f(P + dt / 2 * k1);
    const k3 = f(P + dt / 2 * k2);
    const k4 = f(P + dt * k3);
    return P + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4);
  }

  // 运行 600 步模拟
  function simulate() {
    const H = hillFn(I, n, k);
    let P = 0, data = [];
    for (let t = 0; t < 600; t++) {
      P = rk4(P, 0.05, a, b, H);
      data.push(P);
    }
    return data;
  }

  function draw() {
    const data = simulate();
    const DPR  = Math.min(devicePixelRatio, 2);
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width  = rect.width * DPR;
    canvas.height = 320 * DPR;
    ctx.scale(DPR, DPR);

    const W = rect.width, H = 320;
    const maxY = Math.max(...data) * 1.12;
    const pad  = { t: 28, r: 24, b: 44, l: 56 };
    const cw   = W - pad.l - pad.r;
    const ch   = H - pad.t - pad.b;

    ctx.clearRect(0, 0, W, H);

    // 网格线
    ctx.strokeStyle = 'rgba(255,255,255,.04)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + ch * i / 4;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cw, y); ctx.stroke();
    }

    // Y 轴标签
    ctx.fillStyle = '#3a4a60'; ctx.font = '10px "Space Mono",monospace'; ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      ctx.fillText((maxY * (4 - i) / 4).toFixed(2), pad.l - 8, pad.t + ch * i / 4 + 4);
    }

    // X 轴标签
    ctx.textAlign = 'center';
    [0, 100, 200, 300, 400, 500, 599].forEach(i => {
      ctx.fillText((i * 0.05).toFixed(0) + 'h', pad.l + cw * i / 599, pad.t + ch + 18);
    });

    // 渐变填充
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = pad.l + cw * i / 599;
      const y = pad.t + ch - (v / maxY) * ch;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.lineTo(pad.l + cw, pad.t + ch);
    ctx.lineTo(pad.l, pad.t + ch);
    ctx.closePath();
    const gf = ctx.createLinearGradient(0, pad.t, 0, pad.t + ch);
    gf.addColorStop(0, 'rgba(0,255,224,.2)');
    gf.addColorStop(1, 'rgba(0,255,224,.0)');
    ctx.fillStyle = gf; ctx.fill();

    // 折线
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = pad.l + cw * i / 599;
      const y = pad.t + ch - (v / maxY) * ch;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#00ffe0'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();

    // 稳态值
    const ss = (a * hillFn(I, n, k) / b);
    document.getElementById('ss-num').textContent = ss.toFixed(2);
  }

  // 绑定所有滑块
  function bindSliders() {
    const sliders = [
      { id: 's-a', out: 'v-a', dec: 1, set: v => { a = v; } },
      { id: 's-b', out: 'v-b', dec: 2, set: v => { b = v; } },
      { id: 's-n', out: 'v-n', dec: 1, set: v => { n = v; } },
      { id: 's-k', out: 'v-k', dec: 1, set: v => { k = v; } },
      { id: 's-i', out: 'v-i', dec: 1, set: v => { I = v; } },
    ];

    sliders.forEach(cfg => {
      const el  = document.getElementById(cfg.id);
      const out = document.getElementById(cfg.out);

      const update = () => {
        const v   = +el.value;
        const min = +el.min, max = +el.max;
        cfg.set(v);
        out.textContent = v.toFixed(cfg.dec);
        // 更新滑块渐变填充
        el.style.setProperty('--range-fill', ((v - min) / (max - min) * 100).toFixed(1) + '%');
        draw();
      };

      el.addEventListener('input', update);
      // 初始化填充
      const v   = +el.value;
      const min = +el.min, max = +el.max;
      el.style.setProperty('--range-fill', ((v - min) / (max - min) * 100).toFixed(1) + '%');
    });
  }

  window.addEventListener('load', () => { bindSliders(); draw(); });
  window.addEventListener('resize', draw);
})();


// ─────────────────────────────────────────────────────
// 【grn-component】
// D3 force-directed graph：14 节点，18 边，drag + tooltip
// ─────────────────────────────────────────────────────
(function initGRN() {
  const gNodes = [
    { id: 'araC',    type: 'tf',     fn: 'Arabinose-inducible TF' },
    { id: 'lacI',    type: 'tf',     fn: 'Lac repressor, IPTG-sensitive' },
    { id: 'tetR',    type: 'tf',     fn: 'Tet repressor, dox-sensitive' },
    { id: 'cI',      type: 'tf',     fn: 'Lambda CI repressor' },
    { id: 'rpoS',    type: 'tf',     fn: 'Stationary-phase sigma factor σ38' },
    { id: 'fis',     type: 'tf',     fn: 'Factor for Inversion Stimulation' },
    { id: 'ihfA',    type: 'tf',     fn: 'Integration Host Factor α' },
    { id: 'crp',     type: 'tf',     fn: 'cAMP Receptor Protein' },
    { id: 'GFP',     type: 'rep',    fn: 'Green Fluorescent Protein' },
    { id: 'mCherry', type: 'rep',    fn: 'Red fluorescent reporter' },
    { id: 'sfGFP',   type: 'rep',    fn: 'Superfolder GFP' },
    { id: 'LuxR',    type: 'sig',    fn: 'Quorum sensing LuxR activator' },
    { id: 'OmpR',    type: 'sig',    fn: 'Two-component response regulator' },
    { id: 'RecA',    type: 'stress', fn: 'SOS response / DNA damage sensor' },
  ];

  const gLinks = [
    { s:'araC', t:'GFP',     type:'act' }, { s:'lacI', t:'GFP',     type:'rep' },
    { s:'tetR', t:'lacI',    type:'rep' }, { s:'cI',   t:'tetR',    type:'rep' },
    { s:'lacI', t:'cI',      type:'rep' }, { s:'crp',  t:'araC',    type:'act' },
    { s:'rpoS', t:'sfGFP',   type:'act' }, { s:'fis',  t:'rpoS',    type:'rep' },
    { s:'ihfA', t:'crp',     type:'act' }, { s:'LuxR', t:'GFP',     type:'act' },
    { s:'LuxR', t:'mCherry', type:'act' }, { s:'OmpR', t:'RecA',    type:'act' },
    { s:'RecA', t:'cI',      type:'rep' }, { s:'crp',  t:'sfGFP',   type:'act' },
    { s:'ihfA', t:'fis',     type:'rep' }, { s:'tetR', t:'sfGFP',   type:'rep' },
    { s:'RecA', t:'mCherry', type:'act' }, { s:'OmpR', t:'lacI',    type:'rep' },
  ].map(l => ({ source: l.s, target: l.t, type: l.type }));

  // 节点类型 → 颜色映射
  const cmap = { tf: '#3d5aff', rep: '#c6ff47', sig: '#00ffe0', stress: '#ff2b6d' };

  const svgEl = document.getElementById('grn-svg');
  const W     = svgEl.parentElement.clientWidth || 900;
  const H     = 440;
  const svg   = d3.select('#grn-svg').attr('viewBox', `0 0 ${W} ${H}`);

  // 箭头 marker 定义
  const defs = svg.append('defs');
  ['act', 'rep'].forEach(t => {
    defs.append('marker')
      .attr('id', 'gm-' + t)
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 19).attr('refY', 0)
      .attr('markerWidth', 7).attr('markerHeight', 7)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', t === 'act' ? 'rgba(0,255,224,.6)' : 'rgba(255,43,109,.6)');
  });

  // 背景网格
  const gg = svg.append('g').attr('opacity', .03);
  for (let x = 0; x < W; x += 40) gg.append('line').attr('x1',x).attr('y1',0).attr('x2',x).attr('y2',H).attr('stroke','white').attr('stroke-width',.5);
  for (let y = 0; y < H; y += 40) gg.append('line').attr('x1',0).attr('y1',y).attr('x2',W).attr('y2',y).attr('stroke','white').attr('stroke-width',.5);

  // D3 力模拟
  const sim = d3.forceSimulation(gNodes)
    .force('link',    d3.forceLink(gLinks).id(d => d.id).distance(95).strength(.7))
    .force('charge',  d3.forceManyBody().strength(-280))
    .force('center',  d3.forceCenter(W / 2, H / 2))
    .force('collide', d3.forceCollide(38));

  const link = svg.append('g')
    .selectAll('line').data(gLinks).enter().append('line')
    .attr('stroke', d => d.type === 'act' ? 'rgba(0,255,224,.4)' : 'rgba(255,43,109,.4)')
    .attr('stroke-width', 1.5)
    .attr('marker-end', d => 'url(#gm-' + d.type + ')');

  const node = svg.append('g')
    .selectAll('g').data(gNodes).enter().append('g')
    .style('cursor', 'none')
    .call(d3.drag()
      .on('start', (ev, d) => { if (!ev.active) sim.alphaTarget(.3).restart(); d.fx = d.x; d.fy = d.y; })
      .on('drag',  (ev, d) => { d.fx = ev.x; d.fy = ev.y; })
      .on('end',   (ev, d) => { if (!ev.active) sim.alphaTarget(0); d.fx = null; d.fy = null; })
    );

  // 节点圆
  node.append('circle')
    .attr('r', 16)
    .attr('fill',   d => cmap[d.type] + '20')
    .attr('stroke', d => cmap[d.type])
    .attr('stroke-width', 1.5);

  // 脉冲扩散环（动画循环）
  node.append('circle')
    .attr('r', 16).attr('fill', 'none')
    .attr('stroke', d => cmap[d.type])
    .attr('stroke-width', 1).attr('opacity', 0)
    .each(function (d, i) {
      const el = d3.select(this);
      (function pulse() {
        el.attr('r', 16).attr('opacity', .6)
          .transition().duration(2400).delay(i * 120)
          .attr('r', 36).attr('opacity', 0)
          .on('end', pulse);
      })();
    });

  // 节点文字标签
  node.append('text')
    .attr('text-anchor', 'middle')
    .attr('dominant-baseline', 'middle')
    .attr('fill', '#edf0f7')
    .attr('font-size', '9px')
    .attr('font-family', 'Space Mono,monospace')
    .attr('font-weight', '700')
    .text(d => d.id);

  // Tooltip 交互
  const tt = document.getElementById('tooltip');
  node
    .on('mouseenter', (ev, d) => {
      document.getElementById('tt-name').textContent = d.id;
      document.getElementById('tt-info').textContent = `${d.type.toUpperCase()} · ${d.fn}`;
      tt.style.opacity     = '1';
      tt.style.borderColor = cmap[d.type] + '80';
    })
    .on('mousemove', ev => {
      tt.style.left = (ev.clientX + 16) + 'px';
      tt.style.top  = (ev.clientY - 44) + 'px';
    })
    .on('mouseleave', () => tt.style.opacity = '0');

  // 每帧更新位置
  sim.on('tick', () => {
    link
      .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
    node
      .attr('transform', d =>
        `translate(${Math.max(20, Math.min(W - 20, d.x))},${Math.max(20, Math.min(H - 20, d.y))})`
      );
  });
})();


// ─────────────────────────────────────────────────────
// 【dataviz-component】
// Canvas 折线图 + 入场动画 + IntersectionObserver + Tab 切换
// ─────────────────────────────────────────────────────
const DataVizComponent = (function () {
  const datasets = [
    { label: 'GFP Fluorescence (AU)', col: '#00ffe0', data: [0,.18,.72,1.9,4.2,6.8,8.5,9.2,9.65,9.85,9.95,10] },
    { label: 'OD₆₀₀ Growth Curve',   col: '#3d5aff', data: [.04,.07,.11,.18,.42,.88,1.38,1.65,1.82,1.89,1.91,1.92] },
    { label: 'Dose-Response (norm.)', col: '#ff2b6d', data: [.01,.02,.04,.10,.28,.52,.76,.89,.95,.98,.99,1.0] },
    { label: 'Repressilator [LacI]',  col: '#c6ff47', data: [.1,.85,1.6,.9,.05,.8,1.55,.85,.02,.75,1.5,.8] },
  ];

  let idx  = 0;   // 当前激活的数据集
  let anim = 0;   // 动画进度 0→1
  let raf  = null;

  function draw() {
    const canvas = document.getElementById('data-canvas');
    const DPR    = Math.min(devicePixelRatio, 2);
    const rect   = canvas.parentElement.getBoundingClientRect();
    canvas.width  = rect.width * DPR;
    canvas.height = 300 * DPR;

    const ctx  = canvas.getContext('2d');
    ctx.scale(DPR, DPR);

    const W    = rect.width, H = 300;
    const d    = datasets[idx];
    const maxY = Math.max(...d.data) * 1.12;
    const pad  = { t: 32, r: 28, b: 44, l: 58 };
    const cw   = W - pad.l - pad.r;
    const ch   = H - pad.t - pad.b;

    // 当前动画帧绘制多少个点
    const n = Math.max(1, Math.floor(d.data.length * Math.min(anim, 1)));

    ctx.clearRect(0, 0, W, H);

    // 网格
    ctx.strokeStyle = 'rgba(255,255,255,.04)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + ch * i / 4;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cw, y); ctx.stroke();
    }
    for (let j = 0; j < d.data.length; j++) {
      const x = pad.l + cw * j / (d.data.length - 1);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ch); ctx.stroke();
    }

    // 坐标标签
    ctx.fillStyle = '#3a4a60'; ctx.font = '10px "Space Mono",monospace'; ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) ctx.fillText((maxY * (4 - i) / 4).toFixed(2), pad.l - 8, pad.t + ch * i / 4 + 4);
    ctx.textAlign = 'center';
    const xl = ['0h','1h','2h','3h','4h','5h','6h','7h','8h','9h','10h','11h'];
    d.data.forEach((_, i) => ctx.fillText(xl[i], pad.l + cw * i / (d.data.length - 1), pad.t + ch + 18));

    // 渐变填充
    if (n > 1) {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = pad.l + cw * i / (d.data.length - 1);
        const y = pad.t + ch - (d.data[i] / maxY) * ch;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.lineTo(pad.l + cw * (n - 1) / (d.data.length - 1), pad.t + ch);
      ctx.lineTo(pad.l, pad.t + ch); ctx.closePath();
      const gf = ctx.createLinearGradient(0, pad.t, 0, pad.t + ch);
      gf.addColorStop(0, d.col + '25'); gf.addColorStop(1, d.col + '00');
      ctx.fillStyle = gf; ctx.fill();
    }

    // 折线
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = pad.l + cw * i / (d.data.length - 1);
      const y = pad.t + ch - (d.data[i] / maxY) * ch;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = d.col; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();

    // 数据点
    for (let i = 0; i < n; i++) {
      const x = pad.l + cw * i / (d.data.length - 1);
      const y = pad.t + ch - (d.data[i] / maxY) * ch;
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fillStyle = d.col; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.strokeStyle = d.col + '35'; ctx.lineWidth = 1; ctx.stroke();
    }

    // 标题
    ctx.fillStyle = d.col; ctx.font = 'bold 11px "Syne",sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(d.label, pad.l + 8, pad.t + 17);

    // 动画还没结束就继续
    if (anim < 1) { anim += .028; raf = requestAnimationFrame(draw); }
  }

  // 进入视口才触发动画
  new IntersectionObserver(
    e => { if (e[0].isIntersecting && anim === 0) { anim = .01; draw(); } },
    { threshold: .3 }
  ).observe(document.getElementById('data-canvas').parentElement);

  window.addEventListener('resize', () => { if (anim >= 1) draw(); });

  return {
    switch(i, btn) {
      idx = i; anim = 0;
      cancelAnimationFrame(raf);
      document.querySelectorAll('.viz-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      draw();
    }
  };
})();
