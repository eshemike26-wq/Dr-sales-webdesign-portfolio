// 3D work showcase: website frames arranged on a spiral that turns as you scroll.
(function () {
  const section = document.querySelector('.showcase');
  const projects = window.PROJECTS || [];
  if (!section || !projects.length) return;

  const N = projects.length;
  const $ = (sel) => section.querySelector(sel);
  const $$ = (sel) => section.querySelectorAll(sel);
  const helix = $('[data-sc-helix]');
  const select = $('[data-sc-select]');
  const visit = $('[data-sc-visit]');
  const bar = $('[data-sc-bar]');
  const prevBtn = $('[data-sc-prev]');
  const nextBtn = $('[data-sc-next]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const pad = (n) => String(n).padStart(2, '0');
  const host = (url) => (/^https?:/.test(url) ? new URL(url).host : 'concept / ' + url.replace(/^work\//, '').replace(/\/$/, ''));
  const industries = [...new Set(projects.map((p) => p.industry))];

  section.style.setProperty('--n', N);
  $$('[data-sc-total]').forEach((el) => (el.textContent = N));
  $$('[data-sc-industries]').forEach((el) => (el.textContent = industries.length));

  // ---------- Build the frames ----------
  const frames = projects.map((p, i) => {
    const el = document.createElement('a');
    el.className = 'sc-frame';
    el.href = p.url;
    el.target = '_blank';
    el.rel = 'noopener';
    el.tabIndex = -1;
    el.dataset.i = i;
    el.innerHTML =
      '<span class="sc-bar"><i></i><i></i><i></i><span>' + host(p.url) + '</span></span>' +
      '<img alt="" width="1200" height="750" decoding="async" data-src="assets/img/work/' + p.slug + '.webp?v=2">';
    helix.appendChild(el);
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = pad(i + 1) + ' · ' + p.name;
    select.appendChild(opt);
    return el;
  });

  const loadImg = (i) => {
    const img = frames[i] && frames[i].querySelector('img');
    if (img && img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
  };

  // ---------- Geometry ----------
  let geo = {};
  const measure = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const mobile = w < 760;
    const fw = mobile ? Math.min(w * 0.86, 520) : Math.min(w * 0.47, h * 0.85, 860);
    geo = {
      fw,
      fh: fw * 0.625 + 26,
      radius: fw * (mobile ? 1.05 : 1.15),
      angle: mobile ? 36 : 40,     // degrees between neighbours
      rise: fw * (mobile ? 0.42 : 0.36), // vertical drop between neighbours
      mobile,
    };
    section.style.setProperty('--fw', fw + 'px');
    section.style.setProperty('--fh', geo.fh + 'px');
    helix.style.transform = 'translateZ(' + (-geo.radius) + 'px)';
  };

  // ---------- Scroll → position ----------
  let target = 0, current = 0, active = -1, rafId = null;
  const range = () => section.offsetHeight - window.innerHeight;
  const progressFromScroll = () => {
    const top = section.getBoundingClientRect().top;
    const p = Math.min(Math.max(-top / Math.max(range(), 1), 0), 1);
    return p * (N - 1);
  };
  const scrollToIndex = (i) => {
    i = Math.max(0, Math.min(N - 1, i));
    const y = section.getBoundingClientRect().top + window.scrollY + (i / (N - 1)) * range() + 1;
    window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
  };

  const render = (pos) => {
    const { radius, angle, rise } = geo;
    for (let i = 0; i < N; i++) {
      const d = i - pos;
      const ad = Math.abs(d);
      const el = frames[i];
      if (ad > 4.5) {
        if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden';
        continue;
      }
      if (ad < 3.5) loadImg(i);
      el.style.visibility = 'visible';
      // Frames already passed fade out fast so they never cover the heading
      const fade = d < 0 ? Math.max(ad - 0.1, 0) / 1.1 : Math.max(ad - 0.6, 0) / 3.6;
      el.style.opacity = Math.max(0, 1 - fade).toFixed(3);
      el.style.transform =
        'rotateY(' + (d * angle).toFixed(2) + 'deg) translateZ(' + radius.toFixed(1) + 'px) translateY(' + (d * rise).toFixed(1) + 'px) scale(' + (1 - Math.min(ad, 1) * 0.08).toFixed(3) + ')';
      el.style.zIndex = String(100 - Math.round(ad * 10));
    }
    const idx = Math.round(pos);
    if (idx !== active) setActive(idx);
    bar.style.transform = 'scaleX(' + ((pos + 1) / N).toFixed(4) + ')';
  };

  const setActive = (idx) => {
    if (frames[active]) { frames[active].classList.remove('is-active'); frames[active].dataset.cursor = 'View'; }
    active = idx;
    const p = projects[idx];
    frames[idx].classList.add('is-active');
    frames[idx].dataset.cursor = 'Open site';
    $('[data-sc-index]').textContent = pad(idx + 1);
    $('[data-sc-bignum]').textContent = pad(idx + 1);
    $('[data-sc-name]').textContent = p.name;
    $('[data-sc-kind]').textContent = p.kind;
    $('[data-sc-style]').textContent = p.style;
    const type = $('[data-sc-type]');
    type.textContent = p.type === 'client' ? 'Live client site' : 'Concept design';
    type.classList.toggle('is-client', p.type === 'client');
    visit.href = p.url;
    visit.setAttribute('aria-label', 'Visit ' + p.name + ' (opens in a new tab)');
    select.value = idx;
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === N - 1;
    const caption = $('.sc-caption');
    caption.classList.remove('is-swap');
    void caption.offsetWidth;
    caption.classList.add('is-swap');
  };

  const tick = () => {
    current += (target - current) * 0.12;
    if (Math.abs(target - current) < 0.001) current = target;
    render(current);
    rafId = current === target ? null : requestAnimationFrame(tick);
  };
  const onScroll = () => {
    target = progressFromScroll();
    if (reduce.matches || document.hidden) { current = target; render(current); return; }
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  // ---------- Controls ----------
  prevBtn.addEventListener('click', () => scrollToIndex(active - 1));
  nextBtn.addEventListener('click', () => scrollToIndex(active + 1));
  select.addEventListener('change', () => scrollToIndex(+select.value));

  // Clicking a side frame brings it to the front; the front frame opens the site
  helix.addEventListener('click', (e) => {
    const frame = e.target.closest('.sc-frame');
    if (!frame) return;
    const i = +frame.dataset.i;
    if (i !== active) { e.preventDefault(); scrollToIndex(i); }
  });

  section.addEventListener('keydown', (e) => {
    if (e.target.closest('select, dialog')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); scrollToIndex(active + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); scrollToIndex(active - 1); }
  });

  // Mouse tilt on desktop for a bit of depth
  const stage = $('.sc-stage');
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce.matches) {
    section.addEventListener('pointermove', (e) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      stage.style.setProperty('--tx', (y * -4).toFixed(2) + 'deg');
      stage.style.setProperty('--ty', (x * 6).toFixed(2) + 'deg');
    });
  }

  // ---------- Index dialog with filters ----------
  const dialog = $('[data-sc-index-dialog]');
  const grid = $('[data-sc-grid]');
  const filters = $('[data-sc-filters]');
  let built = false;
  const buildIndex = () => {
    if (built) return;
    built = true;
    ['All', ...industries].forEach((name, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sc-chip';
      b.textContent = name;
      b.setAttribute('aria-pressed', k === 0 ? 'true' : 'false');
      b.addEventListener('click', () => {
        filters.querySelectorAll('.sc-chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
        grid.querySelectorAll('li').forEach((li) => { li.hidden = name !== 'All' && li.dataset.industry !== name; });
      });
      filters.appendChild(b);
    });
    projects.forEach((p, i) => {
      const li = document.createElement('li');
      li.dataset.industry = p.industry;
      li.innerHTML =
        '<a class="sc-card" href="' + p.url + '" target="_blank" rel="noopener">' +
        '<span class="sc-thumb"><img src="assets/img/work/' + p.slug + '.webp?v=2" alt="" loading="lazy" width="1200" height="750"></span>' +
        '<span class="sc-card-num">' + pad(i + 1) + '</span>' +
        '<span class="sc-card-name">' + p.name + '</span>' +
        '<span class="sc-card-meta">' + p.industry + ' · ' + p.style + '</span>' +
        (p.type === 'client' ? '<span class="sc-card-tag">Live client site</span>' : '') +
        '<span class="sr-only"> (opens in a new tab)</span></a>';
      grid.appendChild(li);
    });
  };
  $$('[data-sc-open-index]').forEach((b) => b.addEventListener('click', () => {
    buildIndex();
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
  }));
  $('[data-sc-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  // ---------- Start ----------
  // Reduced motion: skip the spiral and show the filterable grid right in the page
  if (reduce.matches) {
    buildIndex();
    const ui = $('.sc-ui');
    ui.append(filters, grid);
    $$('[data-sc-open-index]').forEach((b) => (b.hidden = true));
    section.classList.add('is-static');
    return;
  }
  measure();
  section.classList.add('is-ready');
  target = current = progressFromScroll();
  render(current);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { measure(); onScroll(); render(current); });
})();
