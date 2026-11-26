/* Green Solutions Energy — rendering behaviour */
(() => {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── theme switch ───────────────────────────────── */
  const root = document.documentElement;
  const toggle = document.getElementById('themeToggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const themeColours = { dark: '#050b14', light: '#f1f4ee' };

  const applyTheme = (theme, persist) => {
    root.setAttribute('data-theme', theme);
    const isLight = theme === 'light';
    toggle.setAttribute('aria-pressed', String(isLight));
    const label = isLight ? 'Passa al tema scuro' : 'Passa al tema chiaro';
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('title', label);
    const sr = toggle.querySelector('[data-theme-label]');
    if (sr) sr.textContent = isLight ? 'Tema chiaro attivo' : 'Tema scuro attivo';
    if (metaTheme) metaTheme.setAttribute('content', themeColours[theme]);
    if (persist) {
      try { localStorage.setItem('gse-theme', theme); } catch (e) { /* private mode */ }
    }
  };

  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);

  toggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(next, true);
  });

  // smooth the crossfade only when the switch comes from the button
  toggle.addEventListener('click', () => {
    root.classList.add('is-theming');
    window.setTimeout(() => root.classList.remove('is-theming'), 520);
  });

  /* ── sticky nav state ───────────────────────────── */
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('is-stuck', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ── mobile menu ────────────────────────────────── */
  const burger = document.getElementById('burger');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
  });
  document.getElementById('navLinks').addEventListener('click', (e) => {
    if (e.target.closest('a') && nav.classList.contains('is-open')) burger.click();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) burger.click();
  });

  /* ── reveal on enter ────────────────────────────── */
  const revealables = document.querySelectorAll('[data-reveal]');
  if (reduced || !('IntersectionObserver' in window)) {
    revealables.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealables.forEach((el) => io.observe(el));
  }

  /* ── stat counters ──────────────────────────────── */
  const counters = document.querySelectorAll('[data-count]');
  const runCounter = (el) => {
    const target = Number(el.dataset.count);
    if (reduced) { el.textContent = target.toLocaleString('it-IT'); return; }
    const dur = 1500;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * eased).toLocaleString('it-IT');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { runCounter(entry.target); cio.unobserve(entry.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach((el) => cio.observe(el));
  }

  /* ── Italy map ──────────────────────────────────── */
  const mapEl = document.getElementById('italyMap');
  const MAP = window.GSE_MAP;
  if (mapEl && MAP) {
    const NS = 'http://www.w3.org/2000/svg';
    const [minX, minY, w, h] = MAP.viewBox.split(' ').map(Number);
    mapEl.setAttribute('viewBox', `${minX - 14} ${minY - 14} ${w + 28} ${h + 28}`);

    const make = (tag, attrs) => {
      const node = document.createElementNS(NS, tag);
      for (const k in attrs) node.setAttribute(k, attrs[k]);
      return node;
    };

    // land
    const gLand = make('g', { class: 'map__land-group' });
    gLand.appendChild(make('path', { d: MAP.path, class: 'map__land' }));
    gLand.appendChild(make('path', { d: MAP.path, class: 'map__land-hi' }));
    mapEl.appendChild(gLand);

    // connection arcs from the operating base
    const hub = MAP.spots.find((s) => s.k === 'sede') || MAP.spots[0];
    const gLinks = make('g', { class: 'map__links' });
    MAP.spots.forEach((s, i) => {
      if (s === hub) return;
      if (i % 2) return; // fewer, calmer arcs
      const mx = (hub.x + s.x) / 2;
      const my = (hub.y + s.y) / 2 - Math.hypot(s.x - hub.x, s.y - hub.y) * 0.22;
      gLinks.appendChild(make('path', { d: `M${hub.x},${hub.y} Q${mx},${my} ${s.x},${s.y}` }));
    });
    mapEl.appendChild(gLinks);

    // spots
    MAP.spots.forEach((s, i) => {
      const g = make('g', {});
      if (s.k === 'sede') {
        g.appendChild(make('circle', { cx: s.x, cy: s.y, r: 17, class: 'map__halo', style: `animation-delay:${(i * 0.3) % 3}s` }));
        g.appendChild(make('circle', { cx: s.x, cy: s.y, r: 4.2, class: 'map__hub' }));
      } else {
        const sg = make('g', { class: 'map__spot-g', style: `animation-delay:${((i * 0.41) % 3).toFixed(2)}s` });
        sg.appendChild(make('circle', { cx: s.x, cy: s.y, r: 2.4, class: 'map__spot' }));
        g.appendChild(sg);
      }
      mapEl.appendChild(g);
    });

    // labels: the two seats + the biggest cities
    const labelled = new Set(['Milano', 'Roma', 'Napoli', 'Palermo', 'Bari']);
    const offsets = { Occhiobello: [12, -6], Bologna: [-12, 14], Milano: [-9, 4], Roma: [8, 4], Napoli: [8, 4], Palermo: [-9, 4], Bari: [8, 4] };
    MAP.spots.forEach((s) => {
      const isHub = s.k === 'sede';
      if (!isHub && !labelled.has(s.n)) return;
      const [dx, dy] = offsets[s.n] || [8, 4];
      const label = make('text', {
        x: s.x + dx,
        y: s.y + dy,
        class: `map__label${isHub ? ' map__label--hub' : ''}`,
        'text-anchor': dx < 0 ? 'end' : 'start'
      });
      label.textContent = s.n;
      mapEl.appendChild(label);
    });
  }
})();