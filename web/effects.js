/*
 * Vanilla JS/CSS adaptations inspired by React Bits (https://reactbits.dev) components:
 * Split Flap Text, SpotlightCard, DotGrid (Canvas spring & shockwave), FadeContent, BlurText (directional page transition), sliding nav pill.
 * Original design concepts © David Haz / React Bits, licensed under MIT + Commons Clause v1.0.
 * Re-implemented natively here as part of an application (no React runtime, no redistribution as a component library).
 */
(function () {
  'use strict';

  const WORDS = ['奖学金评定', '保研与推免', '转专业政策', '四六级报名'];
  const CYCLE_MS = 7000;
  const FLIP_MS = 130;
  const STAGGER_MS = 60;

  let wordIdx = 0;
  let lastFlipAt = Date.now();
  let introPlayed = false;
  let rafPending = false;
  let prevNavPos = null;
  let prevNavIdx = null;
  let prevView = typeof view !== 'undefined' ? view : document.body.dataset.page;

  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Split Flap 热词翻牌（保留已验收版本） ---------- */
  function flipTile(tile, ch) {
    const current = tile.querySelector('.sf-ch');
    if (!current || current.textContent === ch) return;
    if (reducedMotion()) { current.textContent = ch; return; }
    tile.querySelectorAll('.sf-leaf').forEach(el => el.remove());
    const leaf = document.createElement('span');
    leaf.className = 'sf-leaf';
    leaf.textContent = current.textContent;
    leaf.setAttribute('aria-hidden', 'true');
    tile.appendChild(leaf);
    current.textContent = ch;
    setTimeout(() => { leaf.remove(); }, FLIP_MS + 40);
  }

  function renderWord(immediate = false) {
    const board = document.querySelector('.v3-flapboard');
    if (!board) return;
    const chars = Array.from(WORDS[wordIdx]);
    board.querySelectorAll('.sf-tile').forEach((tile, i) => {
      const ch = chars[i] || '';
      if (immediate) {
        const cur = tile.querySelector('.sf-ch');
        if (cur) cur.textContent = ch;
        tile.querySelectorAll('.sf-leaf').forEach(el => el.remove());
      } else {
        setTimeout(() => flipTile(tile, ch), reducedMotion() ? 0 : i * STAGGER_MS);
      }
    });
    board.dataset.word = WORDS[wordIdx];
  }

  function flipTo(idx) {
    wordIdx = ((idx % WORDS.length) + WORDS.length) % WORDS.length;
    lastFlipAt = Date.now();
    renderWord(false);
  }

  function onHomeVisible() {
    return (typeof view === 'undefined' || view === 'home') &&
      !document.hidden &&
      !(typeof box !== 'undefined' && box && box.open);
  }

  setInterval(() => {
    if (!onHomeVisible()) { lastFlipAt = Math.max(lastFlipAt, Date.now() - CYCLE_MS + 1200); return; }
    if (Date.now() - lastFlipAt >= CYCLE_MS) {
      if (document.querySelector('.v3-flapboard')) flipTo(wordIdx + 1);
      else lastFlipAt = Date.now();
    }
  }, 500);

  /* ---------- 2. SpotlightCard 卡片光斑（保留） ---------- */
  function bindSpotlight(el) {
    el.classList.add('fx-spot');
    if (el.dataset.spotBound === '1') return;
    el.dataset.spotBound = '1';
    let raf = 0;
    el.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || reducedMotion()) return;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--fx-mx', (e.clientX - r.left).toFixed(1) + 'px');
        el.style.setProperty('--fx-my', (e.clientY - r.top).toFixed(1) + 'px');
        el.style.setProperty('--fx-op', '1');
      });
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--fx-op', '0'); });
  }

  /* ---------- 3. 华丽升级版 DotGrid：Canvas 彩色点阵 + 流光波 + 弹簧斥力 + 点击涟漪 ---------- */
  const PALETTE = [
    [216, 168, 56],   // 暖金
    [116, 196, 138],   // 嫩芽绿
    [42, 158, 116],   // 翡翠绿
    [54, 148, 156]    // 清青
  ];

  function paletteAt(t) {
    const n = PALETTE.length - 1;
    const f = Math.max(0, Math.min(n - 0.0001, t * n));
    const i = Math.floor(f), k = f - i;
    const a = PALETTE[i], b = PALETTE[i + 1];
    return [
      Math.round(a[0] + (b[0] - a[0]) * k),
      Math.round(a[1] + (b[1] - a[1]) * k),
      Math.round(a[2] + (b[2] - a[2]) * k)
    ];
  }

  function mountDotCanvas(hero) {
    let cv = hero.querySelector('canvas.dotcanvas');
    if (cv && cv.dataset.running === '1') return;
    if (!cv) {
      cv = document.createElement('canvas');
      cv.className = 'dotcanvas';
      cv.setAttribute('aria-hidden', 'true');
      hero.prepend(cv);
    }
    const ctx = cv.getContext('2d');
    const state = { dots: [], w: 0, h: 0, mx: -9999, my: -9999, inView: true, raf: 0, waves: [], visibleMouse: false };
    hero._dotState = state;
    cv.dataset.running = '1';

    function resize() {
      const rect = hero.getBoundingClientRect();
      state.w = rect.width;
      state.h = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(state.w * dpr));
      cv.height = Math.max(1, Math.round(state.h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gap = state.w < 600 ? 20 : 24;
      state.dots = [];
      for (let y = gap * 0.5; y < state.h; y += gap) {
        for (let x = gap * 0.5; x < state.w; x += gap) {
          const mix = Math.max(0, Math.min(1, (x / Math.max(1, state.w)) * 0.75 + (1 - y / Math.max(1, state.h)) * 0.25));
          const c = paletteAt(mix);
          state.dots.push({ x, y, ox: 0, oy: 0, vx: 0, vy: 0, c, ph: (x * 0.013 + y * 0.021) });
        }
      }
      draw(performance.now());
    }

    function draw(now) {
      ctx.clearRect(0, 0, state.w, state.h);
      const t = now * 0.001;
      const W = state.w, H = state.h;
      // 清理已结束的涟漪
      state.waves = state.waves.filter(wv => now - wv.born < 1500);

      for (let i = 0; i < state.dots.length; i++) {
        const d = state.dots[i];
        // 1) 缓慢流淌的背景波光（华丽但柔和）
        const waveRaw = Math.sin(t * 1.25 - d.x * 0.011 + d.y * 0.015);
        const wave = Math.pow(Math.max(0, waveRaw), 5);

        // 2) 鼠标弹簧斥力目标
        let tx = 0, ty = 0, hoverK = 0;
        if (state.visibleMouse) {
          const dx = (d.x + d.ox) - state.mx;
          const dy = (d.y + d.oy) - state.my;
          const dist = Math.hypot(dx, dy);
          const R = 125;
          if (dist < R && dist > 0.01) {
            const k = 1 - dist / R;
            hoverK = k * k;
            const push = hoverK * 22;
            tx = (dx / dist) * push;
            ty = (dy / dist) * push;
          }
        }

        // 3) 点击涟漪推力与亮度加成
        let rippleK = 0;
        for (let j = 0; j < state.waves.length; j++) {
          const wv = state.waves[j];
          const age = now - wv.born;
          const radius = age * 0.42;
          const dx = d.x - wv.x, dy = d.y - wv.y;
          const dist = Math.hypot(dx, dy) || 1;
          const band = Math.abs(dist - radius);
          if (band < 34) {
            const kk = (1 - band / 34) * (1 - age / 1500);
            rippleK = Math.max(rippleK, kk);
            if (!reducedMotion()) { tx += (dx / dist) * kk * 16; ty += (dy / dist) * kk * 16; }
          }
        }

        // 弹簧积分（弹性回弹）
        if (!reducedMotion()) {
          d.vx = (d.vx + (tx - d.ox) * 0.14) * 0.76;
          d.vy = (d.vy + (ty - d.oy) * 0.14) * 0.76;
          d.ox += d.vx;
          d.oy += d.vy;
        }

        const energy = Math.min(1, wave * 0.65 + hoverK * 1.1 + rippleK * 1.2);
        const r = 1.35 + wave * 1.05 + hoverK * 2.0 + rippleK * 1.8;
        const alpha = 0.26 + wave * 0.34 + hoverK * 0.42 + rippleK * 0.35;
        const cx = d.x + d.ox, cy = d.y + d.oy;
        // 鼠标或波峰处混入一点暖金高光，形成金绿交织的华丽感
        const goldMix = Math.min(1, hoverK * 0.9 + rippleK * 0.8);
        const rr = Math.round(d.c[0] + (226 - d.c[0]) * goldMix);
        const gg = Math.round(d.c[1] + (178 - d.c[1]) * goldMix);
        const bb = Math.round(d.c[2] + (64 - d.c[2]) * goldMix);
        ctx.beginPath();
        ctx.fillStyle = `rgba(${rr},${gg},${bb},${Math.min(0.92, alpha).toFixed(3)})`;
        ctx.arc(cx, cy, r * (0.85 + energy * 0.15), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop(now) {
      state.raf = 0;
      if (!cv.isConnected) return;
      if (!state.inView || document.hidden || (typeof view !== 'undefined' && view !== 'home')) { state.runningLoop = false; return; }
      draw(reducedMotion() ? 0 : now);
      if (!reducedMotion()) { state.runningLoop = true; state.raf = requestAnimationFrame(loop); }
    }

    function kickLoop() {
      if (!state.raf && state.inView && !document.hidden && cv.isConnected && !reducedMotion()) {
        state.runningLoop = true;
        state.raf = requestAnimationFrame(loop);
      }
    }

    if (hero.dataset.dotEventsBound !== '1') {
      hero.dataset.dotEventsBound = '1';
      hero.addEventListener('pointermove', e => {
        const st = hero._dotState;
        if (!st) return;
        const r = hero.getBoundingClientRect();
        st.mx = e.clientX - r.left;
        st.my = e.clientY - r.top;
        st.visibleMouse = e.pointerType !== 'touch';
        kickLoop();
      });
      hero.addEventListener('pointerleave', () => {
        const st = hero._dotState;
        if (st) st.visibleMouse = false;
      });
      hero.addEventListener('pointerdown', e => {
        const st = hero._dotState;
        if (!st || reducedMotion()) return;
        const r = hero.getBoundingClientRect();
        st.waves.push({ x: e.clientX - r.left, y: e.clientY - r.top, born: performance.now() });
        kickLoop();
      }, { passive: true });
    }

    state.kickLoop = kickLoop;
    if (window.ResizeObserver) new ResizeObserver(resize).observe(hero);
    if (window.IntersectionObserver) {
      new IntersectionObserver(entries => {
        state.inView = entries[0]?.isIntersecting !== false;
        if (state.inView) kickLoop();
      }, { threshold: 0 }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kickLoop(); });
    resize();
    kickLoop();
  }

  /* ---------- 4. 顶栏五导航灵动切换：滑动胶囊 + 底部滑线 + 按压回弹 + 页面方向感过渡 ---------- */
  function mountNavGlide() {
    const nav = document.querySelector('header nav');
    if (!nav) return;
    const btns = Array.from(nav.querySelectorAll('button'));
    if (!btns.length) return;
    const activeIdx = btns.findIndex(b => b.classList.contains('active'));
    const activeBtn = activeIdx >= 0 ? btns[activeIdx] : null;

    let pill = nav.querySelector('.nav-pill');
    let bar = nav.querySelector('.nav-bar');
    if (!pill) {
      pill = document.createElement('span');
      pill.className = 'nav-pill';
      pill.setAttribute('aria-hidden', 'true');
      nav.insertBefore(pill, nav.firstChild);
    }
    if (!bar) {
      bar = document.createElement('span');
      bar.className = 'nav-bar';
      bar.setAttribute('aria-hidden', 'true');
      nav.insertBefore(bar, nav.firstChild);
    }

    if (!activeBtn || activeBtn.offsetWidth === 0) {
      pill.style.opacity = '0';
      bar.style.opacity = '0';
      prevNavPos = null;
      prevNavIdx = null;
      return;
    }

    // 胶囊留白：桌面左右各 9px，手机分段导航紧凑贴合
    const padX = window.innerWidth <= 760 ? 2 : 9;
    const cur = { left: activeBtn.offsetLeft - padX, width: activeBtn.offsetWidth + padX * 2, barLeft: activeBtn.offsetLeft, barW: activeBtn.offsetWidth, idx: activeIdx };
    if (window.innerWidth <= 760) {
      const centerKey = document.body.dataset.page + ':' + activeIdx;
      if (nav.dataset.fxCenterKey !== centerKey) {
        nav.dataset.fxCenterKey = centerKey;
        const want = Math.max(0, activeBtn.offsetLeft - (nav.clientWidth - activeBtn.offsetWidth) / 2);
        if (Math.abs(nav.scrollLeft - want) > 4) {
          if (reducedMotion()) nav.scrollLeft = want;
          else nav.scrollTo({ left: want, behavior: 'smooth' });
        }
      }
    }

    if (!reducedMotion() && prevNavPos && (prevNavPos.left !== cur.left || prevNavPos.width !== cur.width || prevNavIdx !== cur.idx)) {
      pill.style.opacity = '1';
      pill.style.transform = `translateX(${cur.left}px)`;
      pill.style.width = cur.width + 'px';
      bar.style.opacity = '1';
      bar.style.transform = `translateX(${cur.barLeft}px)`;
      bar.style.width = cur.barW + 'px';

      const p0 = prevNavPos.left, w0 = prevNavPos.width;
      const midX = (p0 + cur.left) / 2;
      const stretchW = Math.max(w0, cur.width) + 22;

      pill.animate([
        { transform: `translateX(${p0}px)`, width: w0 + 'px' },
        { transform: `translateX(${midX - 11}px)`, width: stretchW + 'px', offset: 0.48 },
        { transform: `translateX(${cur.left}px)`, width: cur.width + 'px' }
      ], { duration: 500, easing: 'cubic-bezier(.22, 1.22, .36, 1)' });

      const b0 = prevNavPos.barLeft, bw0 = prevNavPos.barW;
      const bMid = (b0 + cur.barLeft) / 2;
      const bStretch = Math.max(bw0, cur.barW) + 18;
      bar.animate([
        { transform: `translateX(${b0}px)`, width: bw0 + 'px' },
        { transform: `translateX(${bMid - 9}px)`, width: bStretch + 'px', offset: 0.48 },
        { transform: `translateX(${cur.barLeft}px)`, width: cur.barW + 'px' }
      ], { duration: 460, easing: 'cubic-bezier(.2, 1.18, .36, 1)' });

      // 目标按钮文字的弹性轻落点反馈
      activeBtn.animate([
        { scale: '1' },
        { scale: '1.06', offset: 0.5 },
        { scale: '1' }
      ], { duration: 360, easing: 'cubic-bezier(.34, 1.56, .64, 1)' });
    } else {
      pill.style.opacity = '1';
      pill.style.transform = `translateX(${cur.left}px)`;
      pill.style.width = cur.width + 'px';
      bar.style.opacity = '1';
      bar.style.transform = `translateX(${cur.barLeft}px)`;
      bar.style.width = cur.barW + 'px';
    }

    prevNavPos = cur;
    prevNavIdx = cur.idx;

  }

  function runPageTransition() {
    const curView = typeof view !== 'undefined' ? view : document.body.dataset.page;
    if (curView === prevView) return;
    const prevIdx = prevNavIdx;
    prevView = curView;
    const main = document.querySelector('main');
    if (!main || reducedMotion()) return;
    const curIdx = prevNavIdx; // 在 mountNavGlide 执行后再取方向会更准，这里延迟到 rAF 后统一调用
    const d = (typeof curIdx === 'number' && typeof prevIdx === 'number') ? Math.sign(curIdx - prevIdx) : 0;
    main.animate([
      { opacity: 0, transform: `translate(${d !== 0 ? d * 28 : 0}px, ${d !== 0 ? 4 : 14}px)`, filter: 'blur(6px)' },
      { opacity: 1, transform: 'translate(0px, 0px)', filter: 'blur(0px)' }
    ], { duration: 480, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }

  /* ---------- 5. 一次性入场 ---------- */
  function playIntroOnce(root) {
    if (introPlayed || reducedMotion()) return;
    const targets = [
      ...root.querySelectorAll('.v3-eyebrow, .v3-hotbar'),
      ...root.querySelectorAll('.v3-composer'),
      ...root.querySelectorAll('.v3-picks, .v3-excard')
    ];
    targets.forEach((el, i) => {
      el.classList.add('fx-fade-in');
      el.style.animationDelay = Math.min(i * 35, 210) + 'ms';
    });
    introPlayed = true;
  }

  const MATH_SYMS = [
    ['y = x²', '4%', '62%', 22, '#237c5b', 16, -2],
    ['lim Δx→0', '38%', '12%', 17, '#b5872f', 18, -5],
    ['∂y / ∂x', '52%', '76%', 24, '#268f78', 15, -1],
    ['f′(x)', '63%', '20%', 26, '#237c5b', 19, -8],
    ['∫ dx', '24%', '16%', 26, '#2a8e83', 17, -4],
    ['x² + 2xh + h²', '47%', '85%', 15, '#b5872f', 21, -9],
    ['dy', '78%', '66%', 22, '#268f78', 14, -6],
    ['Σ', '14%', '42%', 28, '#237c5b', 20, -3],
    ['h → 0', '68%', '86%', 15, '#b5872f', 18, -11]
  ];

  function mountFeatureBg(root) {
    const card = root.querySelector('.v3-feature');
    if (!card) return;
    if (!card.querySelector('.fx-symfield')) {
      const box = document.createElement('span');
      box.className = 'fx-symfield';
      box.setAttribute('aria-hidden', 'true');
      box.innerHTML = MATH_SYMS.map(([t, l, tp, fs, col, dur, del]) =>
        `<i style="left:${l};top:${tp};font-size:${fs}px;color:${col};--dur:${dur}s;--delay:${del}s">${t}</i>`
      ).join('');
      card.insertBefore(box, card.firstChild);
    }
    if (card.dataset.symBound !== '1') {
      card.dataset.symBound = '1';
      card.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch' || reducedMotion()) return;
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--sym-px', (-nx * 10).toFixed(1) + 'px');
        card.style.setProperty('--sym-py', (-ny * 8).toFixed(1) + 'px');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--sym-px', '0px');
        card.style.setProperty('--sym-py', '0px');
      });
    }
  }

  function mountToolBg(root) {
    root.querySelectorAll('.v3-tool').forEach(btn => {
      if (!btn.querySelector('.fx-sheen')) {
        const s = document.createElement('span');
        s.className = 'fx-sheen';
        s.setAttribute('aria-hidden', 'true');
        btn.appendChild(s);
      }
    });
  }

  /* ---------- 6. 第 3 批内页专属动效（签名比对防重播） ---------- */
  const innerSig = { learn: '', studyDir: '', studyTopic: '', chat: '', task: '', letters: '', blind: '', desk: '', proof: '', initProof: false };

  function animSoft(el, dur = 360, dy = 8, blurPx = 0) {
    if (!el || reducedMotion() || typeof el.animate !== 'function') return;
    el.animate([
      { opacity: 0.25, transform: `translateY(${dy}px)`, filter: blurPx > 0 ? `blur(${blurPx}px)` : 'none' },
      { opacity: 1, transform: 'translateY(0px)', filter: blurPx > 0 ? 'blur(0px)' : 'none' }
    ], { duration: dur, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'none' });
  }

  function trackSig(key, val, active, fn) {
    const prev = innerSig[key];
    innerSig[key] = val;
    if (!active || prev === val || prev === '' || reducedMotion()) return;
    fn();
  }

  function mountInnerMotion(curView, viewJustChanged) {
    const active = !viewJustChanged && !reducedMotion();

    // 学习中心：20 知识卡光斑 + 目录/详情内容轻过渡
    document.querySelectorAll('.v2-study .sj-grid button').forEach(el => {
      el.style.setProperty('--spot-rgb', 'rgba(45,160,110,.13)');
      bindSpotlight(el);
    });
    if (curView === 'study') {
      const dir = document.querySelector('.v2-study .sj-dir');
      const topic = document.querySelector('.v2-study .sj-topic');
      if (dir) trackSig('studyDir', dir.innerText.slice(0, 300), active, () => animSoft(dir, 340, 8, 0));
      if (topic) {
        const t = topic.innerText.slice(0, 200);
        const prev = innerSig.studyTopic;
        innerSig.studyTopic = t;
        if (active && prev !== '' && prev !== t) animSoft(topic, 380, 10, 0);
      }
    }

    // 经验库与材料工具页卡片光斑
    document.querySelectorAll('.v2-libcard').forEach(el => {
      el.style.setProperty('--spot-rgb', 'rgba(45,160,110,.13)');
      bindSpotlight(el);
    });
    document.querySelectorAll('.v2-toolcard').forEach((el, i) => {
      const cols = ['rgba(45,160,110,.14)', 'rgba(117,139,212,.15)', 'rgba(216,168,56,.16)', 'rgba(235,145,90,.15)'];
      el.style.setProperty('--spot-rgb', cols[i % 4]);
      bindSpotlight(el);
    });
    document.querySelectorAll('.v2-entry').forEach(el => {
      el.style.setProperty('--spot-rgb', 'rgba(45,160,110,.11)');
      bindSpotlight(el);
    });

    // 经验验证室：切换条件/情境后判定结果平滑滚动淡入（AnimatedContent 思路）
    if (curView === 'learn') {
      const sheet = document.querySelector('.v2-learn .ls-sheet');
      if (sheet) trackSig('learn', sheet.innerText, active, () => animSoft(sheet, 340, 8, 2));
    }

    // 本机核验：题目推进或出行动单时面板柔和上移淡入（仅内容签名变化时）
    if (curView === 'task') {
      const qa = document.querySelector('.v2w-task .panel.qa');
      const out = document.querySelector('.v2w-task .panel.output');
      const el = qa || out;
      if (el) {
        const h2 = el.querySelector('h2')?.innerText || '';
        trackSig('task', (out ? 'out:' : 'qa:') + h2, active, () => animSoft(el, 360, 10, 0));
      }
    }

    // 对话页：等待转回答、追问换轮时回答面板柔和出现（复制/看弹窗等重绘不重播）
    if (curView === 'chat') {
      const busy = document.querySelector('.v2w-chat .panel.waiting');
      const qa = document.querySelector('.v2w-chat .panel.qa');
      if (!busy && qa) {
        const sig = (qa.querySelector('h2')?.innerText || '') + '|' + (qa.querySelector('.prose')?.innerText || qa.innerText).slice(0, 120);
        trackSig('chat', sig, active, () => {
          animSoft(qa, 440, 12, 0);
          const msg = document.querySelector('.v2w-chat .panel.message');
          if (msg) animSoft(msg, 440, 10, 0);
        });
      } else if (busy) {
        innerSig.chat = '';
      }
    }

    // 申请书检查 / 匿名检查 / 回执比对：结果刷新轻反馈（正在输入时不闪）
    if (curView === 'letters') {
      const r = document.getElementById('letter-result');
      const typing = document.activeElement && document.activeElement.id === 'letter-text';
      if (r) trackSig('letters', r.innerText, active && !typing, () => animSoft(r, 300, 6, 1.5));
    }
    if (curView === 'blind') {
      const r = document.querySelector('.v2w-blind .blind-sheet');
      const typing = document.activeElement && document.activeElement.id === 'blind-words';
      if (r) trackSig('blind', r.innerText, active && !typing, () => animSoft(r, 300, 6, 1.5));
    }
    if (curView === 'desk') {
      const r = document.querySelector('.v2w-desk .du-result') || document.querySelector('.v2w-desk .du-again');
      if (r) trackSig('desk', r.innerText, active, () => animSoft(r, 300, 6, 1));
    }

    // 查证页：结果卡片错落浮入（结果签名变化时才播，最多前 8 条）
    if (curView === 'proof') {
      const box = document.querySelector('.v2w-proof .pf-results');
      const txt = box ? box.innerText.trim() : '';
      const changed = txt !== innerSig.proof;
      innerSig.proof = txt;
      if (box && txt && (changed || !innerSig.initProof)) {
        innerSig.initProof = true;
        const cards = Array.from(box.children).slice(0, 8);
        cards.forEach((c, i) => {
          if (reducedMotion() || typeof c.animate !== 'function') return;
          c.animate([
            { opacity: 0, transform: 'translateY(10px)' },
            { opacity: 1, transform: 'translateY(0px)' }
          ], { duration: 420, delay: i * 45, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
        });
      }
    }
  }

  /* ---------- 7. 柔光丝绒拖尾（可开关试用版，输入/划选自动避让） ---------- */
  const TRAIL_KEY = 'youju_fx_trail_v1';
  const TRAIL_LIFE = 380;
  let trailEnabled = true;
  try { trailEnabled = sessionStorage.getItem(TRAIL_KEY) !== '0'; } catch (e) {}
  let trailCv = null, trailCtx = null;
  let trailPts = [];
  let trailRaf = 0;

  function trailAllowedTarget(target) {
    if (!target || !target.closest) return true;
    return !target.closest('input, textarea, select, [contenteditable="true"], dialog, .custom');
  }

  function ensureTrailCanvas() {
    if (trailCv && trailCv.isConnected) return;
    trailCv = document.createElement('canvas');
    trailCv.className = 'fx-trail-canvas';
    trailCv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(trailCv);
    trailCtx = trailCv.getContext('2d');
    sizeTrail();
  }

  function sizeTrail() {
    if (!trailCv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    trailCv.width = Math.round(window.innerWidth * dpr);
    trailCv.height = Math.round(window.innerHeight * dpr);
    trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clearTrail() {
    trailPts = [];
    if (trailRaf) { cancelAnimationFrame(trailRaf); trailRaf = 0; }
    if (trailCtx && trailCv) trailCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  function setTrail(v) {
    trailEnabled = !!v;
    try { sessionStorage.setItem(TRAIL_KEY, trailEnabled ? '1' : '0'); } catch (e) {}
    if (!trailEnabled) clearTrail();
    mountTrailToggle();
  }

  function drawTrail(now) {
    trailRaf = 0;
    if (!trailCv || !trailCtx) return;
    trailPts = trailPts.filter(p => now - p.t < TRAIL_LIFE);
    trailCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const n = trailPts.length;
    if (n < 2) return;

    const ctx = trailCtx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 外圈柔光晕
    ctx.beginPath();
    ctx.moveTo(trailPts[0].x, trailPts[0].y);
    for (let i = 1; i < n - 1; i++) {
      const mx = (trailPts[i].x + trailPts[i + 1].x) / 2;
      const my = (trailPts[i].y + trailPts[i + 1].y) / 2;
      ctx.quadraticCurveTo(trailPts[i].x, trailPts[i].y, mx, my);
    }
    ctx.lineTo(trailPts[n - 1].x, trailPts[n - 1].y);
    ctx.strokeStyle = 'rgba(88, 190, 136, 0.12)';
    ctx.lineWidth = 9;
    ctx.stroke();

    // 分段渐隐主丝线（薄荷绿 -> 暖金渐变，越靠近鼠标越清晰）
    for (let i = 1; i < n; i++) {
      const p0 = trailPts[i - 1], p1 = trailPts[i];
      const life = Math.max(0, 1 - (now - p1.t) / TRAIL_LIFE);
      const ratio = i / (n - 1);
      const r = Math.round(238 * (1 - ratio) + 52 * ratio);
      const g = Math.round(194 * (1 - ratio) + 176 * ratio);
      const b = Math.round(96 * (1 - ratio) + 126 * ratio);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = `rgba(${r},${g},${b},${(life * 0.72).toFixed(3)})`;
      ctx.lineWidth = 0.8 + life * 2.6;
      ctx.stroke();
    }
    if (!document.hidden && trailEnabled) trailRaf = requestAnimationFrame(drawTrail);
  }

  function kickTrail() {
    if (!trailRaf && trailEnabled && !document.hidden) trailRaf = requestAnimationFrame(drawTrail);
  }

  window.addEventListener('resize', () => { sizeTrail(); clearTrail(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTrail(); });
  window.addEventListener('blur', clearTrail);
  document.addEventListener('pointerdown', () => { trailPts = []; });
  document.addEventListener('pointermove', e => {
    if (!trailEnabled || reducedMotion() || e.pointerType === 'touch') return;
    if (e.buttons !== 0 || !trailAllowedTarget(e.target)) return;
    const last = trailPts[trailPts.length - 1];
    if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 2) return;
    ensureTrailCanvas();
    trailPts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (trailPts.length > 16) trailPts.shift();
    kickTrail();
  }, { passive: true });

  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-fx-toggle="trail"]') : null;
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    setTrail(!trailEnabled);
  }, true);

  function mountTrailToggle() {
    const foot = document.querySelector('footer');
    if (!foot) return;
    let btn = foot.querySelector('[data-fx-toggle="trail"]');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fx-trail-btn';
      btn.setAttribute('data-fx-toggle', 'trail');
      const host = foot.firstElementChild || foot;
      host.appendChild(btn);
    }
    const on = trailEnabled && !reducedMotion();
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.innerHTML = `<span class="fx-trail-dot"></span>流光拖尾：${on ? '开' : '关'}`;
    btn.title = '点击开启或关闭鼠标柔光拖尾（输入框与划选文字时自动隐藏）';
  }

  /* ---------- 8. 全站统一交互确认引擎 + 返回胶囊 + 卡片皮肤 + 分段滑块 ---------- */
  // 8a. 6 个二级工作页统一左上「返回」胶囊（全部复用顶栏已验证的 data-act 路由）
  const WORK_BACK = {
    '.v2w-letters': ['tools', '返回材料工具'],
    '.v2w-desk': ['tools', '返回材料工具'],
    '.v2w-blind': ['tools', '返回材料工具'],
    '.v2w-task': ['home', '返回校园问答'],
    '.v2w-chat': ['home', '返回校园问答'],
    '.v2w-proof': ['back', '返回上一页']
  };
  function mountWorkBackButtons() {
    Object.entries(WORK_BACK).forEach(([sel, [act, label]]) => {
      const wrap = document.querySelector(sel);
      if (!wrap) return;
      const kicker = wrap.querySelector('.v2-head .v2-kicker') || wrap.querySelector('.v2-kicker');
      if (!kicker) return;
      let b = kicker.querySelector('.v2-backbtn');
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.className = 'v2-backbtn';
        kicker.prepend(b);
      }
      if (b.dataset.act !== act) b.setAttribute('data-act', act);
      if (b.innerHTML !== icon('back', 14) + `<span>${label}</span>`) b.innerHTML = icon('back', 14) + `<span>${label}</span>`;
    });
  }

  // 8b. 学习中心 20 章节卡微极光背景 + 深绿课程大卡翡翠极光符号场 + 详情介绍卡皮肤 + 工具卡新元素
  const CARD_SYMBOLS = ['lim', '∫', 'dx', 'π', '∂y', 'Σ', '∞', 'f′', 'Δx', 'x²'];
  const TIP_SYMS = [
    ['lim', '68%', '20%', 34, 'rgba(255,255,255,.14)', 15, -2],
    ['y = x²', '83%', '64%', 28, 'rgba(252,220,120,.18)', 18, -6],
    ['f′(x)', '58%', '68%', 26, 'rgba(190,255,222,.16)', 16, -4],
    ['∂y/∂x', '88%', '18%', 22, 'rgba(255,255,255,.13)', 20, -9],
    ['∫ dx', '76%', '44%', 24, 'rgba(252,220,120,.14)', 17, -1],
    ['Δx→0', '63%', '12%', 18, 'rgba(190,255,222,.14)', 19, -7]
  ];

  function mountCardSkins() {
    // 1) 20 个章节文字卡：复刻 2.2.1 式柔和极光背景（浅色低饱和，绝不干扰黑字）
    document.querySelectorAll('.v2-study .sj-grid button').forEach((card, idx) => {
      card.classList.add('fx-chapter');
      if (!card.querySelector('.mini-aurora')) {
        const sym = CARD_SYMBOLS[idx % CARD_SYMBOLS.length];
        const layer = document.createElement('span');
        layer.className = 'mini-aurora';
        layer.setAttribute('aria-hidden', 'true');
        layer.innerHTML = `<i class="ma-orb o1"></i><i class="ma-orb o2"></i><i class="ma-sym">${sym}</i>`;
        card.prepend(layer);
      }
      bindSpotlight(card);
    });
    document.querySelectorAll('.v2-study .sj-topiccard').forEach(card => bindSpotlight(card));

    // 2) 课程详情深绿大卡（无穷小的比较等）：深底翡翠极光 + 微光公式漂浮 + 视差
    const tip = document.querySelector('.v2-study .sj-tip');
    if (tip) {
      if (!tip.querySelector('.tip-aurora')) {
        const aur = document.createElement('span');
        aur.className = 'tip-aurora';
        aur.setAttribute('aria-hidden', 'true');
        tip.prepend(aur);
      }
      if (!tip.querySelector('.tip-syms')) {
        const box = document.createElement('span');
        box.className = 'tip-syms';
        box.setAttribute('aria-hidden', 'true');
        box.innerHTML = TIP_SYMS.map(([t, l, tp, fs, col, dur, del]) =>
          `<i style="left:${l};top:${tp};font-size:${fs}px;color:${col};--dur:${dur}s;--delay:${del}s">${t}</i>`
        ).join('');
        tip.appendChild(box);
      }
      if (tip.dataset.tipBound !== '1') {
        tip.dataset.tipBound = '1';
        tip.addEventListener('pointermove', e => {
          if (e.pointerType === 'touch' || reducedMotion()) return;
          const r = tip.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          tip.style.setProperty('--tip-px', (-nx * 10).toFixed(1) + 'px');
          tip.style.setProperty('--tip-py', (-ny * 8).toFixed(1) + 'px');
        });
        tip.addEventListener('pointerleave', () => {
          tip.style.setProperty('--tip-px', '0px');
          tip.style.setProperty('--tip-py', '0px');
        });
      }
    }
    // 下方介绍与小卡片（讲解、视频选集、跨校对照、资源、补基础）加柔和光斑与卡片质感
    document.querySelectorAll('.v2-study .sj-explain, .v2-study .sj-clip, .v2-study .sj-compare, .v2-study .sj-res, .v2-study .sj-pre, .v2-study .sj-verdict').forEach(el => {
      el.style.setProperty('--spot-rgb', 'rgba(45,160,110,.10)');
      bindSpotlight(el);
    });

    // 3) 常用核对工具 4 卡：流光细描边 + 圆圈箭头按钮 + 底部进度线
    document.querySelectorAll('.v2-toolcard').forEach(card => {
      if (!card.querySelector('.orbit-border')) {
        const ob = document.createElement('span');
        ob.className = 'orbit-border';
        ob.setAttribute('aria-hidden', 'true');
        card.appendChild(ob);
      }
      if (!card.querySelector('.card-baseline')) {
        const bl = document.createElement('span');
        bl.className = 'card-baseline';
        bl.setAttribute('aria-hidden', 'true');
        card.appendChild(bl);
      }
      const go = card.querySelector('.v2-tgo');
      if (go && go.dataset.upgraded !== '1') {
        go.dataset.upgraded = '1';
        go.innerHTML = `<span>进入工具</span><i class="go-circle">${icon('arrow', 13)}</i>`;
      }
    });

    // 4) 按学校模板核验卡：圆圈箭头 + 底部进度线 + 编号胶囊美化
    document.querySelectorAll('.v2-checkgrid a').forEach((a, i) => {
      a.style.setProperty('--spot-rgb', 'rgba(45,160,110,.12)');
      bindSpotlight(a);
      if (!a.querySelector('.card-baseline')) {
        const bl = document.createElement('span');
        bl.className = 'card-baseline';
        bl.setAttribute('aria-hidden', 'true');
        a.appendChild(bl);
      }
      const top = a.querySelector('.v2-cktop');
      if (top && top.dataset.upgraded !== '1') {
        top.dataset.upgraded = '1';
        const svg = top.querySelector('svg');
        if (svg && !top.querySelector('.go-circle')) {
          const c = document.createElement('i');
          c.className = 'go-circle';
          c.innerHTML = svg.outerHTML;
          svg.replaceWith(c);
        }
      }
    });
  }

  // 8c. 分段胶囊滑动指示器（首页 校园问答/查证/找课、学习中心 Tab、验证室 Tab）
  const segPrev = new Map();
  const SEG_GROUPS = [
    ['home-modes', '.v3home .sj-modes'],
    ['study-tabs', '.v2-study .sj-tabs'],
    ['learn-tabs', '.v2-learn .ls-tabs']
  ];
  function mountSegmentGlide() {
    SEG_GROUPS.forEach(([key, sel]) => {
      const group = document.querySelector(sel);
      if (!group) return;
      const btns = Array.from(group.querySelectorAll('button'));
      if (!btns.length) return;
      group.classList.add('has-seg-glide');
      group.style.position = 'relative';
      let gl = group.querySelector(':scope > .seg-glide');
      if (!gl) {
        gl = document.createElement('span');
        gl.className = 'seg-glide';
        gl.setAttribute('aria-hidden', 'true');
        group.insertBefore(gl, group.firstChild);
      }
      const act = group.querySelector('button[aria-pressed="true"]') || btns.find(b => b.classList.contains('active')) || btns[0];
      if (!act || act.offsetWidth === 0) return;
      const cur = { left: act.offsetLeft, top: act.offsetTop, width: act.offsetWidth, height: act.offsetHeight, idx: btns.indexOf(act) };
      gl.style.top = cur.top + 'px';
      gl.style.height = cur.height + 'px';
      const prev = segPrev.get(key);
      if (!reducedMotion() && prev && (prev.left !== cur.left || prev.width !== cur.width)) {
        gl.style.left = '0px';
        gl.style.width = cur.width + 'px';
        const midX = (prev.left + cur.left) / 2;
        const stretch = Math.max(prev.width, cur.width) + 14;
        gl.animate([
          { transform: `translateX(${prev.left}px)`, width: prev.width + 'px' },
          { transform: `translateX(${midX - 7}px)`, width: stretch + 'px', offset: 0.48 },
          { transform: `translateX(${cur.left}px)`, width: cur.width + 'px' }
        ], { duration: 460, easing: 'cubic-bezier(.22, 1.22, .36, 1)' });
        // 新激活按钮里的小图标轻微旋转点亮
        const ic = act.querySelector('svg');
        if (ic) ic.animate([{ transform: 'rotate(-12deg) scale(.9)' }, { transform: 'rotate(6deg) scale(1.15)', offset: 0.6 }, { transform: 'rotate(0deg) scale(1)' }], { duration: 380, easing: 'ease-out' });
      } else {
        gl.style.transform = `translateX(${cur.left}px)`;
        gl.style.width = cur.width + 'px';
      }
      segPrev.set(key, cur);
    });
  }

  // 8d. 全局即时确认引擎：所有按钮/选项/链接 0ms 波纹 + 弹性回弹 + 选项确认绿闪（事件委托，永不被 render 丢失）
  const OPTION_SEL = '.option, .ls-opt, .sj-choice, .fact, [aria-pressed], input[type="radio"], input[type="checkbox"], .letter-switch button, .blind-switch button, .du-switch button, [data-act^="study:rate:"]';
  let lastPointerDownTs = 0;

  function rippleColorFor(el) {
    try {
      let node = el;
      for (let d = 0; d < 5 && node; d++, node = node.parentElement) {
        const m = getComputedStyle(node).backgroundColor.match(/[\d.]+/g);
        if (!m || m.length < 3) continue;
        const alpha = m.length >= 4 ? Number(m[3]) : 1;
        if (alpha < 0.5) continue;
        const [r, g, b] = m.map(Number);
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return lum < 0.45 ? 'rgba(255,255,255,.34)' : 'rgba(24,158,104,.20)';
      }
    } catch (e) {}
    return 'rgba(24,158,104,.20)';
  }

  function playConfirmFx(el, x, y) {
    if (!el || !el.isConnected || reducedMotion()) return;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const cs = getComputedStyle(el);
    const isInline = cs.display === 'inline' && el.tagName !== 'LABEL';
    if (el.tagName === 'LABEL' && cs.display === 'inline') el.style.display = 'inline-flex';
    const cx = typeof x === 'number' ? (x - r.left) : r.width / 2;
    const cy = typeof y === 'number' ? (y - r.top) : r.height / 2;

    // 1) 弹性按压回弹（用独立 scale 属性，不覆盖 transform）
    if (typeof el.animate === 'function') {
      el.animate([
        { scale: '1' },
        { scale: el.classList.contains('option') || el.classList.contains('v2-toolcard') || el.classList.contains('v2-libcard') ? '0.975' : '0.94', offset: 0.32 },
        { scale: '1' }
      ], { duration: 320, easing: 'cubic-bezier(.34, 1.56, .64, 1)' });
    }

    // 2) 波纹（卡片/按钮型完整扩散，纯内联文本链接用小光点淡出不破坏换行）
    const host = isInline ? el.parentElement : el;
    if (host) {
      if (!isInline) {
        const pos = getComputedStyle(host).position;
        if (pos === 'static') host.classList.add('fx-rpos');
        host.classList.add('fx-rclip');
      }
      const sp = document.createElement('span');
      sp.className = isInline ? 'fx-ripple fx-ripple-dot' : 'fx-ripple';
      const size = isInline ? 46 : Math.max(r.width, r.height) * 2.3;
      const px = isInline ? Math.max(0, Math.min(host.clientWidth, x - host.getBoundingClientRect().left)) : cx;
      const py = isInline ? Math.max(0, Math.min(host.clientHeight, y - host.getBoundingClientRect().top)) : cy;
      sp.style.cssText = `width:${size}px;height:${size}px;left:${px}px;top:${py}px;background:${rippleColorFor(isInline ? host : el)}`;
      host.appendChild(sp);
      if (typeof sp.animate === 'function') {
        const anim = sp.animate([
          { transform: 'translate(-50%,-50%) scale(0)', opacity: 0.95 },
          { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }
        ], { duration: 540, easing: 'cubic-bezier(.16, 1, .3, 1)' });
        anim.onfinish = () => sp.remove();
      }
      setTimeout(() => { sp.remove(); }, 650);
    }

    // 3) 选项类元素的即时「确认绿光闪 + 徽章弹跳」（手指点下瞬间立刻确认，不等后端返回）
    if (el.tagName === 'LABEL' || (el.matches && el.matches(OPTION_SEL)) || (el.querySelector && el.querySelector(OPTION_SEL) && el.closest(OPTION_SEL))) {
      const target = el.closest(OPTION_SEL) || el;
      const fl = document.createElement('span');
      fl.className = 'fx-flash';
      fl.style.borderRadius = getComputedStyle(target).borderRadius || '10px';
      target.appendChild(fl);
      if (typeof fl.animate === 'function') {
        const fa = fl.animate([{ opacity: 0.38 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' });
        fa.onfinish = () => fl.remove();
      }
      setTimeout(() => { fl.remove(); }, 560);
      // 外圈确认光环扩散
      if (typeof target.animate === 'function') {
        target.animate([
          { boxShadow: '0 0 0 0 rgba(32,168,114,.36)' },
          { boxShadow: '0 0 0 11px rgba(32,168,114,0)' }
        ], { duration: 520, easing: 'ease-out' });
      }
      // 字母徽章或状态小圆标弹跳
      const badge = target.querySelector(':scope > span:first-child, :scope > i:first-child');
      if (badge && badge.tagName !== 'SPAN' || (badge && !badge.classList.contains('ma-orb') && badge.children.length === 0)) {
        if (badge && typeof badge.animate === 'function') badge.animate([{ scale: '1' }, { scale: '1.22', offset: 0.45 }, { scale: '1' }], { duration: 360, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      }
    }
  }

  function ensureGlobalFeedback() {
    if (window.__fxFeedbackBound) return;
    window.__fxFeedbackBound = true;
    document.addEventListener('pointerdown', e => {
      if (e.button !== undefined && e.button !== 0) return;
      lastPointerDownTs = Date.now();
      const el = e.target && e.target.closest ? e.target.closest('button, [role="button"], a, label:has(input[type="checkbox"]), label:has(input[type="radio"])') : null;
      if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
      playConfirmFx(el, e.clientX, e.clientY);
    }, true);
    // 键盘 Enter / Space 触发时（无 pointerdown）同样给中心波纹与反馈
    document.addEventListener('click', e => {
      if (e.detail !== 0) return;
      if (Date.now() - lastPointerDownTs < 500) return;
      const el = e.target && e.target.closest ? e.target.closest('button, [role="button"], a, label:has(input[type="checkbox"]), label:has(input[type="radio"])') : null;
      if (!el || el.disabled) return;
      playConfirmFx(el);
    }, true);
    document.addEventListener('change', e => {
      if (!e.target || e.target.tagName !== 'SELECT' || reducedMotion()) return;
      e.target.classList.remove('fx-sel-flash');
      void e.target.offsetWidth;
      e.target.classList.add('fx-sel-flash');
    }, true);
    // 验证室、关键信息行、学习中心选项点击瞬间若有输入框获得焦点导致闪动，统一禁掉冗余闪烁
  }

  // 8e. 关键信息确认度圆环：数值变化时百分比数字滚动 + 圆环弹性光晕
  let lastDialVal = null, lastDialView = '';
  let dialRaf = 0;
  function mountDialFeedback(curView, viewJustChanged) {
    const span = document.querySelector('.v2w .dial span');
    const dial = document.querySelector('.v2w .dial');
    if (!span || !dial) { lastDialVal = null; lastDialView = ''; return; }
    const cur = parseInt(span.innerText, 10);
    if (isNaN(cur)) return;
    if (lastDialView !== curView || viewJustChanged || lastDialVal === null || reducedMotion()) {
      lastDialVal = cur;
      lastDialView = curView;
      return;
    }
    if (lastDialVal === cur) return;
    const from = lastDialVal;
    lastDialVal = cur;
    if (dialRaf) cancelAnimationFrame(dialRaf);
    const start = performance.now();
    const dur = 480;
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - t, 3);
      const val = Math.round(from + (cur - from) * ease);
      if (span.childNodes[0] && span.childNodes[0].nodeType === 3 && /^\s*\d+\s*$/.test(span.childNodes[0].nodeValue)) {
        span.childNodes[0].nodeValue = String(val);
      }
      if (t < 1) dialRaf = requestAnimationFrame(step);
      else dialRaf = 0;
    }
    dialRaf = requestAnimationFrame(step);
    if (typeof dial.animate === 'function') {
      dial.animate([
        { scale: '1', boxShadow: '0 0 0 0 rgba(32,168,114,.35)' },
        { scale: '1.14', boxShadow: '0 0 0 9px rgba(32,168,114,0)', offset: 0.45 },
        { scale: '1', boxShadow: '0 0 0 14px rgba(32,168,114,0)' }
      ], { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  }

  function mountMicroFeedback() {
    const toast = document.getElementById('toast');
    if (toast && !toast.dataset.fxObs) {
      toast.dataset.fxObs = '1';
      let lastTxt = toast.textContent;
      new MutationObserver(() => {
        if (toast.hidden || reducedMotion()) return;
        const txt = toast.textContent;
        if (txt === lastTxt && toast.classList.contains('fx-toast-run')) return;
        lastTxt = txt;
        toast.classList.remove('fx-toast-run');
        void toast.offsetWidth;
        toast.classList.add('fx-toast-run');
      }).observe(toast, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true });
    }
    const dlg = document.getElementById('popup');
    if (dlg && !window.__fxDlgSwapBound) {
      window.__fxDlgSwapBound = true;
      let wasOpen = dlg.open, lastSig = dlg.innerHTML;
      new MutationObserver(() => {
        const sig = dlg.innerHTML;
        const isOpen = dlg.open;
        if (isOpen && wasOpen && sig !== lastSig) {
          Array.from(dlg.children).forEach(ch => {
            if (!ch.classList.contains('dialogtitle')) {
              ch.classList.remove('fx-dlg-swap');
              void ch.offsetWidth;
              ch.classList.add('fx-dlg-swap');
            }
          });
        }
        wasOpen = isOpen;
        lastSig = sig;
      }).observe(dlg, { childList: true });
      dlg.addEventListener('close', () => { wasOpen = false; lastSig = dlg.innerHTML; });
    }
  }

  // 8f. 第三档仪式感动效：行动单逐条浮入 + 上传材料 chip 弹入与对勾打勾
  let lastActionListSig = '';
  const seenChipsByGroup = new Map();
  function spawnChipCheck(chip) {
    const badge = document.createElement('span');
    badge.className = 'fx-chip-check';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.8"/><path d="M6.3 10.3l2.4 2.4 5.1-5.3"/></svg>';
    chip.appendChild(badge);
    setTimeout(() => badge.remove(), 2300);
  }
  function mountRitualFx() {
    // A) 本机核验「我的行动单」结果首次生成时，逐条 50ms 错落浮入（勾选单条不重播）
    const output = document.querySelector('.v2w-task .panel.output');
    if (output) {
      const items = Array.from(output.querySelectorAll('.action'));
      const sig = items.map(el => (el.querySelector('b')?.textContent || '') + '#' + (el.classList.contains('warn') ? 'w' : '')).join('||');
      if (sig && sig !== lastActionListSig) {
        lastActionListSig = sig;
        if (!reducedMotion()) {
          items.forEach((item, i) => {
            const delay = Math.min(i, 12) * 50;
            if (typeof item.animate === 'function') {
              item.animate([
                { opacity: 0, transform: 'translateY(14px) scale(0.985)' },
                { opacity: 1, transform: 'translateY(0) scale(1)' }
              ], { duration: 420, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
            }
            const mark = item.querySelector('.checkbtn, svg');
            if (mark && typeof mark.animate === 'function') {
              mark.animate([
                { scale: '0.5', opacity: 0.2 },
                { scale: '1.16', opacity: 1, offset: 0.6 },
                { scale: '1', opacity: 1 }
              ], { duration: 380, delay: delay + 110, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
            }
          });
        }
      }
    } else {
      lastActionListSig = '';
    }

    // B) 上传材料 chip：新加入的材料弹入并带绿色对勾描边打勾角标（已存在的 chip 不重播）
    document.querySelectorAll('.chips').forEach(wrap => {
      const chips = Array.from(wrap.querySelectorAll('.chip'));
      const groupKey = (document.body.dataset.page || 'home') + (wrap.closest('.v2w-task') ? ':task' : ':other');
      const names = chips.map(c => (c.querySelector('button')?.textContent || c.textContent || '').trim());
      const prev = seenChipsByGroup.get(groupKey);
      seenChipsByGroup.set(groupKey, new Set(names));
      if (prev === undefined || reducedMotion()) return; // 首次挂载仅记录已有材料，不补播
      chips.forEach((chip, i) => {
        if (prev.has(names[i])) return;
        if (typeof chip.animate === 'function') {
          chip.animate([
            { opacity: 0, transform: 'translateY(7px) scale(0.86)' },
            { opacity: 1, transform: 'translateY(-1px) scale(1.035)', offset: 0.68 },
            { opacity: 1, transform: 'translateY(0) scale(1)' }
          ], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
        }
        spawnChipCheck(chip);
      });
    });
  }

  function mountInteractionLayer(curView, viewJustChanged) {
    ensureGlobalFeedback();
    mountMicroFeedback();
    mountWorkBackButtons();
    mountSegmentGlide();
    mountCardSkins();
    mountDialFeedback(curView, viewJustChanged);
    mountRitualFx();
  }

  function mountAll() {
    mountTrailToggle();
    mountInteractionLayer(typeof view !== 'undefined' ? view : document.body.dataset.page, (typeof view !== 'undefined' ? view : document.body.dataset.page) !== prevView);
    mountNavGlide();
    const curView = typeof view !== 'undefined' ? view : document.body.dataset.page;
    const viewJustChanged = curView !== prevView;
    if (curView !== prevView) {
      prevView = curView;
      const main = document.querySelector('main');
      const dir = document.documentElement.dataset.navDir === 'right' ? 1 : document.documentElement.dataset.navDir === 'left' ? -1 : 0;
      if (main && !reducedMotion()) {
        // 加长版两段式柔雾去模糊（820ms），无中途亮度跌落、不闪屏
        main.animate([
          { opacity: 0, transform: `translate(${dir * 16}px, 8px)`, filter: 'blur(10px)' },
          { opacity: 0.8, transform: `translate(${dir * 5}px, 2px)`, filter: 'blur(3px)', offset: 0.45 },
          { opacity: 1, transform: 'translate(0px, 0px)', filter: 'blur(0px)' }
        ], { duration: 820, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      }
    }
    mountInnerMotion(curView, viewJustChanged);
    const root = document.querySelector('.v3-stage1');
    if (!root) return;
    const board = root.querySelector('.v3-flapboard');
    if (board && !board.querySelector('.sf-leaf')) {
      board.dataset.word = WORDS[wordIdx];
      renderWord(true);
    }
    root.querySelectorAll('.v3-excard, .v3-tool').forEach(bindSpotlight);
    mountFeatureBg(root);
    mountToolBg(root);
    const hero = root.querySelector('.v3-hero');
    if (hero) mountDotCanvas(hero);
    playIntroOnce(root);
  }

  function scheduleMount() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => { rafPending = false; mountAll(); });
  }

  // 仅记录导航切换方向（供新页方向感滑入使用），不再对旧页做叠加变暗动画，杜绝闪烁
  document.addEventListener('click', e => {
    const navBtn = e.target && e.target.closest ? e.target.closest('header nav button') : null;
    if (!navBtn) return;
    const btns = Array.from(document.querySelectorAll('header nav button'));
    const newIdx = btns.indexOf(navBtn);
    const dir = prevNavIdx !== null ? Math.sign(newIdx - prevNavIdx) : 0;
    document.documentElement.dataset.navDir = dir > 0 ? 'right' : dir < 0 ? 'left' : 'fade';
  }, true);

  window.Effects = {
    trailEnabled: () => trailEnabled,
    setTrail: setTrail,
    current: () => WORDS[wordIdx],
    next: () => flipTo(wordIdx + 1),
    mount: mountAll,
    config: { cycleMs: CYCLE_MS, flipMs: FLIP_MS, staggerMs: STAGGER_MS }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scheduleMount);
  else scheduleMount();
  if (document.body) {
    new MutationObserver(records => {
      const onlyOurs = records.every(r => r.target && r.target.nodeType === 1 &&
        (r.target.classList.contains('dotcanvas') || r.target.classList.contains('nav-pill') || r.target.classList.contains('nav-bar')));
      if (!onlyOurs) scheduleMount();
    }).observe(document.body, { childList: true, subtree: true });
  }
})();
