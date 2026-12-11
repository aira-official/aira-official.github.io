/* AIRA official website — no secrets, no tokens, no trackers. */
(() => {
  'use strict';
  const REPO = 'aira-official/aira-official.github.io';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, v);
    }
    kids.flat().forEach(k => n.append(k));
    return n;
  };
  const svgUse = (id, cls) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    if (cls) s.setAttribute('class', cls);
    const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', '#' + id); s.append(u); return s;
  };
  const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3200); };
  const fmtSize = b => (b / 1048576).toFixed(1) + ' MB';
  const fmtDate = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const bind = (key, val) => $$(`[data-bind="${key}"]`).forEach(n => n.textContent = val);
  const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);

  let SITE = null;       // published content
  let WORK = null;       // dashboard working copy
  let RELEASE = null;    // live info from GitHub

  $('#year').textContent = new Date().getFullYear();

  /* ---------- Render ---------- */
  function render(site) {
    const a = site.app;
    bind('tagline', a.tagline); bind('intro', a.intro);
    bind('version', 'v' + a.versionName);
    const android = a.minAndroid ? `Android ${a.minAndroid}+` : (a.platform || 'Android');
    bind('android', android); bind('androidLabel', a.minAndroid ? 'Required' : 'Platform'); bind('androidFull', android);
    $$('#heroDownload,#mainDownload').forEach(b => b.href = a.apkUrl);

    // What's new
    const wn = site.whatsNew || {};
    $('#wnSummary').replaceChildren(...(wn.summary ? [el('p', { text: wn.summary })] : []));
    const fill = (ul, arr, empty) => ul.replaceChildren(...(arr && arr.length ? arr.map(t => el('li', { text: t })) : [el('li', { class: 'empty', text: empty })]));
    fill($('#wnFeatures'), wn.newFeatures, 'No details published for this build yet.');
    fill($('#wnFixes'), wn.bugFixes, 'No details published for this build yet.');

    // Features + explore tiles
    $('#featGrid').replaceChildren(...site.features.map(f => el('article', { class: 'feat' },
      el('div', { class: 'ic ic-' + f.icon }, svgUse('f-' + f.icon)),
      el('h3', { text: f.title }), el('p', { class: 'short', text: f.short }), el('p', { text: f.text }))));
    $('#exploreGrid').replaceChildren(...site.features.slice(0, 4).map(f =>
      el('a', { class: 'tile', href: '#features' }, svgUse('f-' + f.icon), el('span', { text: f.title }))));

    renderShots(site.screenshots);

    // About
    $('#aboutText').textContent = site.about.text;
    $('#missionText').textContent = site.about.mission;
    $('#capList').replaceChildren(...site.about.capabilities.map(c => el('li', { text: c })));
    $('#founderName').textContent = site.founder.name;
    $('#founderRole').textContent = site.founder.role;
    $('#founderIntro').textContent = site.founder.intro;
    $('#founderMotto').textContent = site.founder.motto;

    // Links
    $$('[data-link]').forEach(n => { const l = site.links[n.dataset.link]; if (l) n.href = l; });

    // FAQ
    $('#faqList').replaceChildren(...site.faq.map(f => el('details', {}, el('summary', { text: f.q }), el('p', { text: f.a }))));
    renderRelease();
  }

  function renderRelease() {
    const a = SITE.app, fb = a.fallback || {};
    const r = RELEASE;
    const build = r ? r.build : fb.build;
    bind('build', build ? '#' + build : '—');
    bind('size', r ? fmtSize(r.size) : (fb.sizeText || '—'));
    bind('date', fmtDate(r ? r.date : fb.releaseDate));
    bind('file', a.apkAssetName);
    bind('releaseName', r ? r.name : `AIRA APK (build #${fb.build})`);
    bind('releaseNotes', (r ? r.notes : fb.releaseNotes) || '');
    if (r && r.sha) { bind('sha', r.sha); $('#shaLine').hidden = false; }
    $('#releaseSource').textContent = r
      ? 'Size and date are read live from the official AIRA release on GitHub.'
      : 'Release information from the official AIRA release on GitHub.';
  }

  async function loadRelease() {
    try {
      const res = await fetch(SITE.app.releaseApi, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error(res.status);
      const j = await res.json();
      const asset = (j.assets || []).find(x => x.name === SITE.app.apkAssetName);
      if (!asset) throw new Error('asset missing');
      const m = /#\s*(\d+)/.exec(j.name || '');
      RELEASE = {
        name: j.name || 'AIRA APK', build: m ? m[1] : '', size: asset.size,
        date: asset.updated_at || j.published_at, notes: (j.body || '').trim(),
        sha: (asset.digest || '').replace(/^sha256:/, '')
      };
      renderRelease();
    } catch (e) { /* keep fallback values from site.json */ }
  }

  /* ---------- Screenshots gallery ---------- */
  let shotList = [], lbIndex = 0;
  function renderShots(list) {
    shotList = list;
    const track = $('#shotTrack'), dots = $('#shotDots');
    track.replaceChildren(...list.map((s, i) => {
      const b = el('button', { class: 'shot', type: 'button', 'aria-label': `Open ${s.title}` },
        el('div', { class: 'frame' }, el('img', { src: s.src, alt: s.title + ' of the AIRA app', loading: 'lazy', width: '540', height: '1156' })),
        el('span', { text: s.title }));
      b.addEventListener('click', () => openLb(i));
      return b;
    }));
    dots.replaceChildren(...list.map((s, i) => {
      const d = el('button', { type: 'button', role: 'tab', 'aria-label': s.title, 'aria-selected': i === 0 ? 'true' : 'false' });
      d.addEventListener('click', () => goShot(i));
      return d;
    }));
    updateShotUI();
  }
  const shotEls = () => $$('#shotTrack .shot');
  function currentShot() {
    const t = $('#shotTrack'), mid = t.scrollLeft + t.clientWidth / 2;
    let best = 0, bd = Infinity;
    shotEls().forEach((s, i) => { const c = s.offsetLeft + s.offsetWidth / 2, d = Math.abs(c - mid); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function goShot(i) {
    const s = shotEls()[Math.max(0, Math.min(i, shotList.length - 1))]; if (!s) return;
    const t = $('#shotTrack');
    t.scrollTo({ left: s.offsetLeft - (t.clientWidth - s.offsetWidth) / 2, behavior: 'smooth' });
  }
  function updateShotUI() {
    const i = currentShot();
    $$('#shotDots button').forEach((d, k) => d.setAttribute('aria-selected', k === i ? 'true' : 'false'));
    const t = $('#shotTrack');
    $('#shotPrev').disabled = t.scrollLeft <= 2;
    $('#shotNext').disabled = t.scrollLeft + t.clientWidth >= t.scrollWidth - 2;
  }
  let raf;
  $('#shotTrack').addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(updateShotUI); }, { passive: true });
  window.addEventListener('resize', updateShotUI);
  $('#shotPrev').addEventListener('click', () => goShot(currentShot() - 1));
  $('#shotNext').addEventListener('click', () => goShot(currentShot() + 1));
  $('#shotTrack').addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); goShot(currentShot() + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goShot(currentShot() - 1); }
  });

  let lastFocus = null;
  function openLb(i) {
    lastFocus = document.activeElement; lbIndex = i; showLb();
    $('#lightbox').hidden = false; document.body.classList.add('locked'); $('#lbClose').focus();
  }
  function showLb() { const s = shotList[lbIndex]; $('#lbImg').src = s.src; $('#lbImg').alt = s.title; $('#lbCap').textContent = `${s.title} (${lbIndex + 1}/${shotList.length})`; }
  function closeLb() { $('#lightbox').hidden = true; document.body.classList.remove('locked'); lastFocus && lastFocus.focus(); }
  const lbStep = d => { lbIndex = (lbIndex + d + shotList.length) % shotList.length; showLb(); };
  $('#lbClose').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', () => lbStep(-1));
  $('#lbNext').addEventListener('click', () => lbStep(1));
  $('#lightbox').addEventListener('click', e => { if (e.target.id === 'lightbox') closeLb(); });
  let tx = null;
  $('#lightbox').addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
  $('#lightbox').addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) lbStep(dx < 0 ? 1 : -1); tx = null; });

  /* ---------- Reviews ---------- */
  let rating = 0;
  const starRow = $('#starRow');
  for (let i = 1; i <= 5; i++) {
    const b = el('button', { type: 'button', 'aria-label': `${i} star${i > 1 ? 's' : ''}`, 'aria-pressed': 'false', text: '★' });
    b.addEventListener('click', () => { rating = i; $$('button', starRow).forEach((s, k) => { s.classList.toggle('on', k < i); s.setAttribute('aria-pressed', k < i ? 'true' : 'false'); }); });
    starRow.append(b);
  }
  $('#reviewForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#rvName').value.trim(), text = $('#rvText').value.trim(), msg = $('#rvMsg');
    msg.className = 'form-msg err';
    if (!rating) return msg.textContent = 'Please choose a star rating.';
    if (!name) return msg.textContent = 'Please enter your name.';
    if (text.length < 5) return msg.textContent = 'Please write a few words about AIRA.';
    const p = new URLSearchParams({
      template: 'review.yml', title: `Review: ${'★'.repeat(rating)} by ${name}`.slice(0, 120),
      rating: `${rating} star${rating > 1 ? 's' : ''}`, name, review: text
    });
    window.open(`https://github.com/${REPO}/issues/new?${p}`, '_blank', 'noopener');
    msg.className = 'form-msg ok';
    msg.textContent = 'GitHub opened in a new tab. Tap "Create" there to submit. Your review will show here after approval.';
  });

  function renderReviews(list) {
    const ul = $('#reviewList');
    const n = list.length;
    if (!n) {
      ul.replaceChildren(el('li', { class: 'empty', text: 'No reviews yet. Be the first to write one!' }));
      $('#avgRating').textContent = '–'; $('#avgStars').textContent = '☆☆☆☆☆'; $('#reviewCount').textContent = 'No reviews yet';
    } else {
      const avg = list.reduce((s, r) => s + r.rating, 0) / n;
      $('#avgRating').textContent = avg.toFixed(1);
      $('#avgStars').textContent = '★'.repeat(Math.round(avg)) + '☆'.repeat(5 - Math.round(avg));
      $('#reviewCount').textContent = `${n} review${n > 1 ? 's' : ''}`;
      ul.replaceChildren(...list.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(r => {
        const rep = el('a', { class: 'report', target: '_blank', rel: 'noopener', 'aria-label': `Report review by ${r.name}`,
          href: `https://github.com/${REPO}/issues/new?` + new URLSearchParams({ template: 'report_review.yml', title: `Report review #${r.id}`, review_id: '#' + r.id }) },
          svgUse('i-flag'), 'Report');
        return el('li', {},
          el('div', { class: 'avatar', 'aria-hidden': 'true', text: (r.name || '?').trim().charAt(0).toUpperCase() }),
          el('div', {}, el('b', { text: r.name }), el('div', { class: 'meta' },
            el('span', { class: 'stars', 'aria-label': `${r.rating} out of 5 stars`, text: '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating) }), ' · ' + (r.date ? fmtDate(r.date) : '')),
            el('p', { text: r.text })),
          rep);
      }));
    }
    const counts = [5, 4, 3, 2, 1].map(s => list.filter(r => r.rating === s).length);
    $('#ratingBars').replaceChildren(...counts.map((c, k) => {
      const pct = n ? Math.round(c / n * 100) : 0;
      return el('div', { class: 'bar' }, el('span', { text: `${5 - k} ★` }), el('i', {}, el('em', { style: `width:${pct}%` })), el('span', { text: pct + '%' }));
    }));
  }

  async function loadReviews() {
    try {
      const r = await fetch('data/reviews.json', { cache: 'no-cache' });
      const j = await r.json();
      renderReviews((j.reviews || []).filter(x => x && x.rating >= 1 && x.rating <= 5));
    } catch (e) { renderReviews([]); }
  }

  /* ---------- Nav active state ---------- */
  const navLinks = $$('.nav a');
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['home', 'features', 'screenshots', 'reviews', 'about', 'support'].forEach(id => { const s = document.getElementById(id); s && io.observe(s); });

  /* ---------- Settings menu + PIN ---------- */
  const sBtn = $('#settingsBtn'), sMenu = $('#settingsMenu');
  const closeMenu = () => { sMenu.hidden = true; sBtn.setAttribute('aria-expanded', 'false'); };
  sBtn.addEventListener('click', e => { e.stopPropagation(); const open = sMenu.hidden; sMenu.hidden = !open; sBtn.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('click', e => { if (!sMenu.contains(e.target)) closeMenu(); });

  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const sess = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { sessionStorage.removeItem(k); } catch (e) {} }
  };
  async function hash(pin, salt) {
    const data = new TextEncoder().encode(salt + ':' + pin);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let pinMode = 'unlock', fails = 0, lockUntil = 0;
  function openPin() {
    closeMenu();
    if (sess.get('aira_unlocked') === '1' && store.get('aira_pin')) return openDash();
    const has = !!store.get('aira_pin');
    pinMode = has ? 'unlock' : 'set';
    $('#pinSub').textContent = has ? 'Enter your PIN to unlock' : 'Create your own PIN (3–12 characters) for this device';
    $('#pinInput2').hidden = has; $('#pinSubmit').textContent = has ? 'Unlock' : 'Save PIN & Unlock';
    $('#pinReset').hidden = !has;
    $('#pinInput').value = ''; $('#pinInput2').value = ''; $('#pinMsg').textContent = '';
    $('#pinOverlay').hidden = false; document.body.classList.add('locked');
    setTimeout(() => $('#pinInput').focus(), 50);
  }
  function closePin() { $('#pinOverlay').hidden = true; document.body.classList.remove('locked'); sBtn.focus(); }
  $('#privateAccessBtn').addEventListener('click', openPin);
  $('#pinClose').addEventListener('click', closePin);
  $('#pinForm').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#pinMsg'); msg.className = 'form-msg err';
    if (!window.crypto || !crypto.subtle) return msg.textContent = 'This browser cannot open Private Access. Please use Chrome over https.';
    const p = $('#pinInput').value;
    if (Date.now() < lockUntil) return msg.textContent = `Too many tries. Wait ${Math.ceil((lockUntil - Date.now()) / 1000)} seconds.`;
    if (p.length < 3) return msg.textContent = 'PIN must be at least 3 characters.';
    if (pinMode === 'set') {
      if (p !== $('#pinInput2').value) return msg.textContent = 'The two PINs do not match.';
      const salt = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
      if (!store.set('aira_pin', JSON.stringify({ salt, h: await hash(p, salt) }))) return msg.textContent = 'Could not save the PIN in this browser.';
      unlock();
    } else {
      let rec; try { rec = JSON.parse(store.get('aira_pin')); } catch (x) { rec = null; }
      if (rec && await hash(p, rec.salt) === rec.h) { fails = 0; unlock(); }
      else {
        fails++; $('#pinInput').value = '';
        if (fails >= 5) { lockUntil = Date.now() + 30000; fails = 0; msg.textContent = 'Wrong PIN 5 times. Wait 30 seconds.'; }
        else msg.textContent = 'Wrong PIN. Try again.';
      }
    }
  });
  $('#pinReset').addEventListener('click', () => {
    if (!confirm('Reset the PIN on this device? You will create a new PIN next.')) return;
    store.del('aira_pin'); sess.del('aira_unlocked'); openPin();
  });
  function unlock() { sess.set('aira_unlocked', '1'); $('#pinOverlay').hidden = true; openDash(); }

  /* ---------- Dashboard ---------- */
  function openDash() {
    if (!SITE) return toast('Website content is still loading. Try again.');
    if (!WORK) WORK = JSON.parse(JSON.stringify(SITE));
    fillForms();
    $('#dash').hidden = false; document.body.classList.add('locked');
    showTab('apk');
  }
  function lockDash() {
    sess.del('aira_unlocked'); $('#dash').hidden = true; document.body.classList.remove('locked');
    WORK = null; render(SITE); loadReviews(); toast('Dashboard locked');
  }
  const hideDash = () => { $('#dash').hidden = true; document.body.classList.remove('locked'); toast('Tap Settings → Private Access to go back to the dashboard.'); };
  $('#lockBtn').addEventListener('click', lockDash);
  $('#hideDash').addEventListener('click', hideDash);
  function showTab(t) {
    if (t === 'lock') return lockDash();
    $$('.dash-nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
    $$('.dash-panels section').forEach(s => s.hidden = s.dataset.panel !== t);
    if (t === 'reviews') loadModList();
    if (t === 'content') $('#fJson').value = JSON.stringify(WORK, null, 2);
    if (t === 'release') showLiveRelease();
  }
  $$('.dash-nav button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

  function fillForms() {
    const a = WORK.app, wn = WORK.whatsNew;
    $('#fVersion').value = a.versionName; $('#fMinAndroid').value = a.minAndroid || '';
    $('#fSummary').value = wn.summary || ''; $('#fNew').value = (wn.newFeatures || []).join('\n'); $('#fFixes').value = (wn.bugFixes || []).join('\n');
    $('#fShots').value = WORK.screenshots.map(s => `${s.src} | ${s.title}`).join('\n');
    $('#fAbout').value = WORK.about.text; $('#fMission').value = WORK.about.mission;
    $('#fCaps').value = WORK.about.capabilities.join('\n'); $('#fFounder').value = WORK.founder.intro;
  }
  function showLiveRelease() {
    const r = RELEASE, box = $('#liveRelease');
    box.textContent = r
      ? `Live on GitHub now: ${r.name} · ${fmtSize(r.size)} · ${fmtDate(r.date)}. Size and date update automatically.`
      : 'Could not read the live release right now. The website shows the saved values.';
  }
  $('#apkFile').addEventListener('change', e => {
    const f = e.target.files[0], box = $('#apkPreview'); if (!f) return (box.hidden = true);
    const ok = f.name === 'AIRA.apk';
    box.hidden = false;
    box.textContent = `Selected: ${f.name} · ${fmtSize(f.size)}. ` + (ok ? 'Name is correct.' : 'Rename it to AIRA.apk before uploading, or the download link will break.');
  });

  function collect(form) {
    if (form === 'release') {
      WORK.app.versionName = $('#fVersion').value.trim().replace(/^v/i, '') || WORK.app.versionName;
      WORK.app.minAndroid = $('#fMinAndroid').value.trim();
      WORK.whatsNew = { summary: $('#fSummary').value.trim(), newFeatures: lines($('#fNew').value), bugFixes: lines($('#fFixes').value) };
    } else if (form === 'shots') {
      const list = lines($('#fShots').value).map(l => { const [src, ...t] = l.split('|'); return { src: src.trim(), title: (t.join('|').trim() || 'Screenshot') }; }).filter(s => s.src);
      if (!list.length) { toast('Add at least one screenshot'); return false; }
      WORK.screenshots = list;
    } else if (form === 'about') {
      WORK.about.text = $('#fAbout').value.trim(); WORK.about.mission = $('#fMission').value.trim();
      WORK.about.capabilities = lines($('#fCaps').value); WORK.founder.intro = $('#fFounder').value.trim();
    } else if (form === 'content') {
      const msg = $('#jsonMsg');
      try {
        const j = JSON.parse($('#fJson').value);
        if (!j.app || !j.app.apkUrl || !Array.isArray(j.features) || !Array.isArray(j.screenshots) || !Array.isArray(j.faq)) throw new Error('Required parts are missing (app, features, screenshots, faq).');
        WORK = j; msg.className = 'form-msg ok'; msg.textContent = 'Looks good.';
      } catch (err) { msg.className = 'form-msg err'; msg.textContent = 'Error: ' + err.message; return false; }
    }
    return true;
  }
  let returnTab = 'release';
  $$('[data-action]').forEach(b => b.addEventListener('click', () => {
    const form = b.dataset.form;
    if (!collect(form)) return;
    fillForms();
    if (b.dataset.action === 'preview') {
      render(WORK); toast('Preview ready. Tap "View site" to see it — only you see it until you publish.');
    } else {
      returnTab = form; $('#outJson').value = JSON.stringify(WORK, null, 2) + '\n'; $('#copyMsg').textContent = '';
      $$('.dash-panels section').forEach(s => s.hidden = s.dataset.panel !== 'publish');
    }
  }));
  $('#backFromPublish').addEventListener('click', () => showTab(returnTab));
  $('#copyJson').addEventListener('click', async () => {
    const t = $('#outJson').value, m = $('#copyMsg');
    try { await navigator.clipboard.writeText(t); m.className = 'form-msg ok'; m.textContent = 'Copied! Now open the editor on GitHub and paste.'; }
    catch (e) { $('#outJson').select(); m.className = 'form-msg err'; m.textContent = 'Copy blocked — the text is selected, copy it manually.'; }
  });
  // Close dashboard view temporarily to look at preview
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#lightbox').hidden) closeLb();
    else if (!$('#pinOverlay').hidden) closePin();
    else if (!$('#dash').hidden) hideDash();
    else closeMenu();
  });

  async function loadModList() {
    const ul = $('#modList');
    ul.replaceChildren(el('li', { text: 'Loading reviews from GitHub…' }));
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/issues?labels=review&state=all&per_page=50`, { headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error('GitHub said ' + r.status);
      const items = await r.json();
      if (!items.length) return ul.replaceChildren(el('li', { text: 'No reviews submitted yet.' }));
      ul.replaceChildren(...items.map(i => {
        const ap = i.labels.some(l => l.name === 'approved') && i.state === 'open';
        return el('li', {},
          el('b', { text: `#${i.number} ${i.title}` }),
          el('span', { class: 'st ' + (ap ? 'ap' : 'pe'), text: ap ? 'On website' : (i.state === 'closed' ? 'Closed' : 'Waiting') }),
          el('div', { class: 'row-btns' }, el('a', { class: 'btn btn-ghost', href: i.html_url, target: '_blank', rel: 'noopener', text: ap ? 'Open (remove "approved" to hide)' : 'Open to approve' })));
      }));
    } catch (e) { ul.replaceChildren(el('li', { text: 'Could not load reviews: ' + e.message + '. Use "Open all reviews on GitHub".' })); }
  }
  $('#loadReviews').addEventListener('click', loadModList);

  /* ---------- Boot ---------- */
  fetch('data/site.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(j => { SITE = j; render(SITE); loadRelease(); })
    .catch(() => { toast('Could not load website content. Please refresh.'); });
  loadReviews();
})();
