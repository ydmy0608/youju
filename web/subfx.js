/* 有据 · 新窗口子页面共用反馈动效层（check 核验台 / trial 四组回执试用）
   纯原生实现，事件委托，不依赖主站全局变量；打包脚本内联本文件时样式一并注入。 */
(function () {
  'use strict';
  if (window.__subFxLoaded) return;
  window.__subFxLoaded = true;

  const reduce = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  if (!document.getElementById('subfx-style')) {
    const st = document.createElement('style');
    st.id = 'subfx-style';
    st.textContent = [
      '.subfx-rpos{position:relative}',
      '.subfx-rclip{overflow:hidden}',
      '.subfx-rip{position:absolute;border-radius:50%;transform:translate(-50%,-50%) scale(0);opacity:1;pointer-events:none;animation:subfxRipple .62s cubic-bezier(.2,.65,.3,1) forwards;z-index:0}',
      '@keyframes subfxRipple{0%{transform:translate(-50%,-50%) scale(0);opacity:.95}70%{opacity:.55}100%{transform:translate(-50%,-50%) scale(1);opacity:0}}',
      '.subfx-flash{animation:subfxFlash .58s ease-out}',
      '@keyframes subfxFlash{0%{box-shadow:0 0 0 0 rgba(24,158,104,.34)}100%{box-shadow:0 0 0 11px rgba(24,158,104,0)}}',
      '.subfx-checkpulse{animation:subfxCheckPulse .48s ease-out}',
      '@keyframes subfxCheckPulse{0%{background-color:rgba(33,184,119,.18)}100%{background-color:rgba(33,184,119,0)}}',
      '.subfx-selglow{animation:subfxSelGlow .9s ease-out}',
      '@keyframes subfxSelGlow{0%{border-color:#24a676;box-shadow:0 0 0 4px rgba(36,166,118,.24)}100%{border-color:#c8dfd2;box-shadow:0 0 0 0 rgba(36,166,118,0)}}',
      '.subfx-step{animation:subfxStepIn .4s cubic-bezier(.22,1,.36,1) both}',
      '@keyframes subfxStepIn{from{opacity:0;transform:translateY(13px)}to{opacity:1;transform:translateY(0)}}',
      '.subfx-dlgswap{animation:subfxDlgSwap .3s cubic-bezier(.22,1,.36,1) both}',
      '@keyframes subfxDlgSwap{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}',
      /* 弹窗本体开关过渡（与现代浏览器离散属性过渡配合） */
      'dialog#dialog{opacity:1;transform:translateY(0) scale(1);transition:opacity .18s ease,transform .2s cubic-bezier(.22,1,.36,1),display .2s allow-discrete,overlay .2s allow-discrete}',
      'dialog#dialog:not([open]){opacity:0;transform:translateY(10px) scale(.975)}',
      '@starting-style{dialog#dialog[open]{opacity:0;transform:translateY(16px) scale(.95)}}',
      'dialog#dialog::backdrop{opacity:1;transition:opacity .2s ease,backdrop-filter .22s ease,-webkit-backdrop-filter .22s ease,display .2s allow-discrete,overlay .2s allow-discrete}',
      'dialog#dialog:not([open])::backdrop{opacity:0;backdrop-filter:blur(0);-webkit-backdrop-filter:blur(0)}',
      '@starting-style{dialog#dialog[open]::backdrop{opacity:0;backdrop-filter:blur(0);-webkit-backdrop-filter:blur(0)}}',
      /* Toast 轻提示弹入 */
      '.subfx-toastpop{animation:subfxToastPop .34s cubic-bezier(.22,1,.36,1)}',
      '@keyframes subfxToastPop{0%{opacity:0;transform:translate(-50%,16px) scale(.96)}100%{opacity:1;transform:translate(-50%,0) scale(1)}}',
      /* trial 进度条 */
      '.subfx-progress{margin:22px 0 4px;padding:12px 16px;background:#f3faf6;border:1px solid #dceee4;border-radius:14px}',
      '.subfx-phead{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:#46705f;margin-bottom:9px}',
      '.subfx-phead b{color:#107355;font-weight:700;font-variant-numeric:tabular-nums}',
      '.subfx-ptrack{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}',
      '.subfx-ptrack i{height:6px;border-radius:999px;background:#dcebe2;transition:background-color .38s ease,transform .38s ease,box-shadow .38s ease}',
      '.subfx-ptrack i.done{background:#3cc48d}',
      '.subfx-ptrack i.now{background:#107355;transform:scaleY(1.18);box-shadow:0 0 0 3px rgba(16,115,85,.12)}',
      /* trial 复选选项胶囊卡 */
      '#test fieldset{display:flex;flex-wrap:wrap;gap:10px;padding:16px}',
      '#test legend{margin-bottom:2px}',
      '#test fieldset label{display:inline-flex;align-items:center;gap:9px;padding:10px 15px;margin:0;border:1px solid #d8e8df;border-radius:12px;background:#fbfdfc;color:#1d4537;font-weight:550;font-size:14px;transition:background-color .2s,border-color .2s,box-shadow .2s,transform .2s;user-select:none}',
      '#test fieldset label:hover{background:#f1faf5;border-color:#9bd4b8}',
      '#test fieldset label:has(input:checked){background:#e4f7ec;border-color:#27a877;color:#0c5e41;box-shadow:0 3px 10px rgba(16,115,85,.08)}',
      '#test fieldset label input[type=checkbox]{accent-color:#107355;cursor:pointer;flex:none}',
      /* check 步骤勾选行增强确认感（负边距让绿底外扩，文字零位移） */
      '.steps label{display:flex;align-items:flex-start;gap:10px;margin:0 -10px;padding:11px 10px;border-radius:10px;transition:background-color .2s,box-shadow .2s}',
      '.steps label:has(input:checked){background:#e8f8f0;border-color:#cbeadd}',
      '.check{margin:0 -10px;padding:8px 10px;border-radius:10px;transition:background-color .2s,box-shadow .2s}',
      '.check:has(input:checked){background:#e8f8f0;box-shadow:0 0 0 1px #cdeedd inset}',
      '@media (prefers-reduced-motion: reduce){.subfx-step,.subfx-flash,.subfx-checkpulse,.subfx-selglow,.subfx-dlgswap,.subfx-toastpop{animation:none!important}dialog#dialog,dialog#dialog::backdrop{transition:none!important}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function rippleColorFor(el) {
    let node = el;
    for (let i = 0; i < 5 && node; i++, node = node.parentElement) {
      const bg = getComputedStyle(node).backgroundColor;
      const m = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (m && (m[4] === undefined || Number(m[4]) >= 0.5)) {
        const lum = (0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3])) / 255;
        return lum < 0.42 ? 'rgba(255,255,255,0.34)' : 'rgba(24,158,104,0.22)';
      }
    }
    return 'rgba(24,158,104,0.22)';
  }

  function playFx(el, x, y, onlyPress) {
    if (!el || !el.isConnected || reduce()) return;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const isLabel = el.tagName === 'LABEL';
    if (typeof el.animate === 'function') {
      el.animate([
        { scale: '1' },
        { scale: isLabel ? '0.972' : '0.94', offset: 0.32 },
        { scale: '1' }
      ], { duration: 300, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }
    if (onlyPress) return;

    const cs = getComputedStyle(el);
    if (cs.display === 'inline') el.style.display = 'inline-flex';
    if (cs.position === 'static') el.classList.add('subfx-rpos');
    el.classList.add('subfx-rclip');
    const sp = document.createElement('span');
    sp.className = 'subfx-rip';
    const size = Math.max(r.width, r.height) * 2.3;
    const cx = typeof x === 'number' ? Math.max(0, x - r.left) : r.width / 2;
    const cy = typeof y === 'number' ? Math.max(0, y - r.top) : r.height / 2;
    sp.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + cx + 'px;top:' + cy + 'px;background:' + rippleColorFor(el);
    el.appendChild(sp);
    setTimeout(() => sp.remove(), 660);

    if (isLabel || el.matches('[aria-pressed], .item, .seg .btn, .pill')) {
      el.classList.remove('subfx-flash');
      void el.offsetWidth;
      el.classList.add('subfx-flash');
      setTimeout(() => el.classList.remove('subfx-flash'), 620);
    }
  }

  const TARGET_SEL = 'button, .btn, a.btn, [role="button"], label, [aria-pressed], .item[data-do]';
  let lastDown = 0;
  document.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0) return;
    lastDown = Date.now();
    const el = e.target && e.target.closest ? e.target.closest(TARGET_SEL) : null;
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    playFx(el, e.clientX, e.clientY, false);
  }, true);
  document.addEventListener('click', e => {
    if (e.detail !== 0 || Date.now() - lastDown < 500) return;
    const el = e.target && e.target.closest ? e.target.closest(TARGET_SEL) : null;
    if (!el || el.disabled) return;
    playFx(el, undefined, undefined, false);
  }, true);

  // 轻按压反馈给普通链接与导航项
  document.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0) return;
    const el = e.target && e.target.closest ? e.target.closest('a, .nav') : null;
    if (!el || el.matches(TARGET_SEL)) return;
    playFx(el, e.clientX, e.clientY, true);
  }, true);

  // 「返回有据」：新开的子标签且无浏览历史时，直接关闭本标签回到原主站标签（不留重复主站标签）；
  // 若浏览器策略不允许关闭或本标签内已有历史，则不拦截原生链接，由原生链接在当前标签跳回。
  document.addEventListener('click', e => {
    if (e.defaultPrevented || (e.button !== undefined && e.button !== 0)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target && e.target.closest ? e.target.closest('a.brand[title="返回有据首页"], .yj-return a') : null;
    if (!a) return;
    if (history.length <= 1) {
      try { window.close(); } catch (err) {}
    } else if (document.referrer && location.protocol !== 'file:' && document.referrer.startsWith(location.origin)) {
      const refPath = document.referrer.slice(location.origin.length);
      if (!refPath.includes('check/index.html') && !refPath.includes('trial.html')) {
        e.preventDefault();
        history.back();
      }
    }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('input[type="checkbox"], input[type="radio"]')) {
      if (!reduce() && typeof t.animate === 'function') {
        t.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      }
      const lbl = t.closest('label');
      if (lbl && !reduce()) {
        lbl.classList.remove('subfx-checkpulse');
        void lbl.offsetWidth;
        lbl.classList.add('subfx-checkpulse');
        setTimeout(() => lbl.classList.remove('subfx-checkpulse'), 520);
      }
    } else if (t.tagName === 'SELECT') {
      if (reduce()) return;
      const selId = t.id, selName = t.name;
      setTimeout(() => {
        let target = t.isConnected ? t : null;
        if (!target && selId) target = document.getElementById(selId);
        if (!target && selName) {
          const all = document.querySelectorAll('select');
          for (const s of all) if (s.name === selName && s.getBoundingClientRect().width > 0) { target = s; break; }
        }
        if (!target || !target.isConnected) return;
        target.classList.remove('subfx-selglow');
        void target.offsetWidth;
        target.classList.add('subfx-selglow');
        setTimeout(() => target.classList.remove('subfx-selglow'), 920);
      }, 30);
    }
  }, true);

  // check 子页弹窗内部换步过渡（只看直接子节点，避免内部按钮水波纹触发重播）
  const checkDlg = document.getElementById('dialog');
  if (checkDlg) {
    let hadOpen = checkDlg.open;
    new MutationObserver(() => {
      const isOpen = checkDlg.open;
      if (isOpen && hadOpen && checkDlg.children.length) {
        const inner = checkDlg.querySelector('.inner');
        if (inner) {
          inner.classList.remove('subfx-dlgswap');
          void inner.offsetWidth;
          inner.classList.add('subfx-dlgswap');
        }
      }
      hadOpen = isOpen;
    }).observe(checkDlg, { childList: true });
  }

  // check 子页 Toast 弹入
  const checkToast = document.getElementById('toast');
  if (checkToast) {
    let lastText = checkToast.textContent;
    new MutationObserver(() => {
      const nowTxt = checkToast.textContent;
      if (checkToast.classList.contains('on') && (nowTxt !== lastText || !checkToast.classList.contains('subfx-toastpop'))) {
        lastText = nowTxt;
        checkToast.classList.remove('subfx-toastpop');
        void checkToast.offsetWidth;
        checkToast.classList.add('subfx-toastpop');
      }
    }).observe(checkToast, { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true });
  }

  // trial.html：进度条 + 换组错落入场
  const trialRoot = document.getElementById('test');
  if (trialRoot) {
    function decorateTrial() {
      const h1 = trialRoot.querySelector('h1');
      const brand = trialRoot.querySelector('.lab-brand');
      if (!h1 || !brand) return;
      const txt = h1.textContent || '';
      const inQuiz = txt.includes('哪几项需要提醒队友再查');
      const inDone = txt.includes('这一次，哪些地方容易漏看');
      let bar = trialRoot.querySelector('.subfx-progress');
      if (inQuiz || inDone) {
        const gm = (brand.innerText || '').match(/第\s*(\d+)\s*\/\s*4/);
        const stepIdx = inDone ? 4 : Math.min(3, Math.max(0, (gm ? Number(gm[1]) : 1) - 1));
        if (!bar) {
          bar = document.createElement('div');
          bar.className = 'subfx-progress';
          bar.innerHTML = '<div class="subfx-phead"><span></span><b></b></div><div class="subfx-ptrack"><i></i><i></i><i></i><i></i></div>';
          brand.insertAdjacentElement('afterend', bar);
        }
        const label = inDone ? '四组对照已完成' : '作答进度';
        const headSpan = bar.querySelector('.subfx-phead span');
        const headB = bar.querySelector('.subfx-phead b');
        const wantB = inDone ? '4 / 4 已完成' : ((stepIdx + 1) + ' / 4 组');
        if (headSpan.textContent !== label) headSpan.textContent = label;
        if (headB.textContent !== wantB) headB.textContent = wantB;
        Array.from(bar.querySelectorAll('.subfx-ptrack i')).forEach((seg, i) => {
          seg.classList.toggle('done', i < stepIdx);
          seg.classList.toggle('now', !inDone && i === stepIdx);
        });
      } else if (bar) {
        bar.remove();
      }

      if (!reduce()) {
        Array.from(trialRoot.children).forEach(n => {
          if (n.classList.contains('lab-brand') || n.classList.contains('subfx-progress') || n.dataset.fxStepDone === '1') return;
          n.dataset.fxStepDone = '1';
          const kids = Array.from(trialRoot.children).filter(x => !x.classList.contains('lab-brand') && !x.classList.contains('subfx-progress'));
          const idx = Math.min(5, kids.indexOf(n));
          n.style.animationDelay = (idx > 0 ? idx * 30 : 0) + 'ms';
          n.classList.add('subfx-step');
          setTimeout(() => { n.classList.remove('subfx-step'); n.style.animationDelay = ''; }, 680);
        });
      }
    }
    let trialQueued = false;
    new MutationObserver(records => {
      const oursOnly = records.every(r => {
        const t = r.target;
        if (t && t.nodeType === 1 && t.closest && t.closest('.subfx-progress')) return true;
        const added = Array.from(r.addedNodes || []);
        return added.length > 0 && added.every(n => n.nodeType === 1 && (n.classList.contains('subfx-rip') || n.classList.contains('subfx-progress')));
      });
      if (oursOnly || trialQueued) return;
      trialQueued = true;
      requestAnimationFrame(() => { trialQueued = false; decorateTrial(); });
    }).observe(trialRoot, { childList: true, subtree: true });
  }

  // check/index.html：仅在顶部 Tab 或当前页主题切换时给 #main 柔和淡入（勾选复选框不重播）
  const checkMain = document.getElementById('main');
  if (checkMain) {
    let lastViewKey = '';
    let checkQueued = false;
    const getKey = () => {
      try {
        if (typeof page !== 'undefined') {
          const sch = (typeof d !== 'undefined' && d && d.school) ? d.school : '';
          return String(sch) + ':' + String(page);
        }
      } catch (err) {}
      const here = document.querySelector('#head .nav.here');
      const h = checkMain.querySelector('h1');
      return ((here && here.textContent.trim()) || '') + '|' + ((h && h.textContent.trim()) || '');
    };
    lastViewKey = getKey();
    new MutationObserver(records => {
      const onlyRip = records.every(r => {
        const added = Array.from(r.addedNodes || []);
        return added.length > 0 && added.every(n => n.nodeType === 1 && n.classList && n.classList.contains('subfx-rip'));
      });
      if (onlyRip || checkQueued) return;
      checkQueued = true;
      requestAnimationFrame(() => {
        checkQueued = false;
        const k = getKey();
        if (!k || k === lastViewKey) return;
        lastViewKey = k;
        if (!reduce()) {
          Array.from(checkMain.children).forEach((n, i) => {
            if (i > 3) return;
            n.style.animationDelay = (i * 36) + 'ms';
            n.classList.add('subfx-step');
            setTimeout(() => { n.classList.remove('subfx-step'); n.style.animationDelay = ''; }, 680);
          });
        }
      });
    }).observe(checkMain, { childList: true });
  }
})();
