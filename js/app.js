/* =====================================================================
   MOTOR DE LA PRESENTACIÓN + TELEPROMPTER (tecla P)
   ===================================================================== */

/* CAMBIA AQUÍ LOS NOMBRES DE LOS INTEGRANTES */
// Orden de exposición sorteado al azar: 1 Benjamin · 2 Fabricio · 3 David · 4 Fabian
const INTEGRANTES = ['Benjamin', 'Fabricio', 'David', 'Fabian'];
const COLORES = ['#0B7B7A', '#2B63B0', '#7446B0', '#B4530A'];
const SECCIONES = { ref: 'Marco referencial', teo: 'Marco teórico', apl: 'Marco aplicativo', con: 'Conclusiones y recomendaciones' };
const DURACION_TOTAL = 600;   // 10 minutos

(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const stage = $('#stage');
  const S = [...document.querySelectorAll('.slide')].map((el, i) => ({
    el, i, who: +el.dataset.who, time: +el.dataset.time, sec: el.dataset.sec, title: el.dataset.title,
    notes: (el.querySelector('aside.notes') || {}).textContent?.trim() || '',
    nSteps: Math.max(0, ...[...el.querySelectorAll('[data-step]')].map(s => +s.dataset.step))
  }));
  let plan = 0; S.forEach(s => { s.start = plan; plan += s.time; });
  let cur = 0, step = 0;
  const mmss = s => { s = Math.round(s); const neg = s < 0; s = Math.abs(s); return (neg ? '−' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- escalar el lienzo 1920×1080 a la pantalla ---------- */
  function fit() { const k = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `translate(-50%, -50%) scale(${k})`; stage.style.transformOrigin = '50% 50%'; }
  addEventListener('resize', fit); fit();

  /* ---------- nombres, etiqueta de expositor e índice ---------- */
  S.forEach(s => {
    if (s.i === 0) return;
    if (s.i < S.length - 1) { const b = document.createElement('div'); b.className = 'brand';
      b.innerHTML = '<img src="img/logo_umsa.png" alt="UMSA"><span>UMSA · Informática<br>Grupo 17</span>'; s.el.appendChild(b); }
    const p = document.createElement('p'); p.className = 'who'; p.style.background = COLORES[s.who - 1];
    p.textContent = 'Expone: ' + INTEGRANTES[s.who - 1]; s.el.appendChild(p);
  });
  $('#coverNames').innerHTML = INTEGRANTES.map((n, i) => `<span style="background:${COLORES[i]}">${n}</span>`).join('');
  const porWho = [1, 2, 3, 4].map(w => S.filter(s => s.who === w));
  if ($('#whoBar')) $('#whoBar').innerHTML = porWho.map((l, i) => { const t = l.reduce((a, s) => a + s.time, 0);
    return `<div style="width:${t / DURACION_TOTAL * 100}%; background:${COLORES[i]}; border-right:3px solid #fff"><p style="padding:10px 16px; font-size:24px; font-weight:700; color:#fff">${INTEGRANTES[i]} · ${mmss(t)}</p></div>`; }).join('');
  if ($('#whoCards')) $('#whoCards').innerHTML = porWho.map((l, i) => `<div class="card p" style="flex:1; --i:${i + 4}; border-top:8px solid ${COLORES[i]}">
      <p class="ct" style="color:${COLORES[i]}">${INTEGRANTES[i]}</p>
      <p class="cx" style="font-size:24px">${l.map(s => s.title).join(' · ')}</p></div>`).join('');

  /* ---------- barra de progreso ---------- */
  $('#progress').innerHTML = S.map(s => `<div style="width:${s.time / plan * 100}%; background:${COLORES[s.who - 1]}"></div>`).join('');
  const bars = [...$('#progress').children];

  /* ---------- cronómetro ---------- */
  const T = { run: false, t0: 0, acc: 0, started: false, enter: 0, whoAcc: [0, 0, 0, 0] };
  const elapsed = () => T.acc + (T.run ? (performance.now() - T.t0) / 1000 : 0);
  function timer(toggle) {
    if (toggle === 'reset') { T.run = false; T.acc = 0; T.started = false; T.enter = 0; T.whoAcc = [0, 0, 0, 0]; toast('Cronómetro reiniciado'); }
    else if (T.run) { T.acc = elapsed(); T.run = false; toast('Cronómetro en pausa'); }
    else { T.t0 = performance.now(); T.run = true; T.started = true; toast('Cronómetro iniciado'); }
    tpUpdate();
  }

  /* ---------- navegación ---------- */
  function showSteps(s, n) {
    s.el.querySelectorAll('[data-step]').forEach(e => e.classList.toggle('shown', +e.dataset.step <= n));
    if (s.el.dataset.init) window.Interactivo.steps(s.el, n);
  }
  function go(n, st = 0) {
    n = Math.max(0, Math.min(S.length - 1, n));
    const now = elapsed();
    if (n !== cur) { T.whoAcc[S[cur].who - 1] += now - T.enter; T.enter = now; }
    S.forEach(s => s.el.classList.remove('active'));
    const s = S[n]; void s.el.offsetWidth; s.el.classList.add('active');
    cur = n; step = Math.min(st, s.nSteps);
    if (s.el.dataset.init) window.Interactivo.enter(s.el);
    showSteps(s, step);
    bars.forEach((b, i) => b.style.opacity = i <= n ? 1 : .3);
    $('#counter').textContent = `${n + 1} / ${S.length}`;
    try { history.replaceState(null, '', '#' + (n + 1)); } catch (e) { /* algunos navegadores lo bloquean en archivos locales */ }
    if ($('#notesbar').classList.contains('show')) notesbar();
    tpUpdate();
  }
  function next() {
    if (!T.started && cur === 0) timer();
    const s = S[cur];
    if (step < s.nSteps) { step++; showSteps(s, step); tpUpdate(); } else go(cur + 1);
  }
  function prev() {
    const s = S[cur];
    if (step > 0) { step--; showSteps(s, step); tpUpdate(); } else if (cur > 0) go(cur - 1, S[cur - 1].nSteps);
  }

  /* ---------- notas en la misma pantalla (N) ---------- */
  function notesbar(toggle) {
    const nb = $('#notesbar'); if (toggle) nb.classList.toggle('show');
    const s = S[cur];
    nb.innerHTML = `<b style="color:${COLORES[s.who - 1]}; filter:brightness(1.6)">${INTEGRANTES[s.who - 1]}</b> · ${s.title} · ${mmss(s.time)}<br>${cueHTML(s.notes)}`;
  }
  const cueHTML = t => t.replace(/\(([^)]*)\)/g, '<span class="cue">($1)</span>');

  /* ---------- lista de diapositivas (O) ---------- */
  function overview() {
    let h = '<h3>Diapositivas · clic para ir</h3>', last = '';
    S.forEach(s => {
      if (s.sec !== last) { last = s.sec; h += `<p class="ov-sec">${SECCIONES[s.sec]}</p>`; }
      h += `<div class="ov-item" data-go="${s.i}"><b>${s.i + 1}</b><span>${s.title}</span><span style="color:${COLORES[s.who - 1]}; font-weight:700"><span class="dot" style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${COLORES[s.who - 1]};margin-right:6px"></span>${INTEGRANTES[s.who - 1]}</span><span>${mmss(s.time)}</span></div>`;
    });
    $('#ovList').innerHTML = h; $('#overview').classList.add('show');
    $('#ovList').querySelectorAll('[data-go]').forEach(d => d.onclick = () => { $('#overview').classList.remove('show'); go(+d.dataset.go); });
  }

  /* ---------- TELEPROMPTER en ventana nueva (P) ---------- */
  let tp = null;
  const TP_HTML = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Teleprompter – Grupo 17</title>
  <style>
   *{box-sizing:border-box;margin:0;padding:0} body{background:#0E1B24;color:#EAF2F1;font-family:'Segoe UI',Arial,sans-serif;display:flex;flex-direction:column;height:100vh}
   header{display:flex;align-items:center;gap:14px;padding:14px 22px;background:#132733;flex-wrap:wrap}
   #who{font-weight:800;font-size:22px;padding:6px 16px;border-radius:30px;color:#fff}
   #slide{font-size:20px;color:#BFD8D5} #sec{font-size:15px;color:#8FB0AE;text-transform:uppercase;letter-spacing:2px;margin-left:auto}
   .timers{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:12px 22px;background:#10222D}
   .tm{background:#17303D;border-radius:12px;padding:10px 14px} .tm .l{font-size:13px;color:#8FB0AE;text-transform:uppercase;letter-spacing:1px}
   .tm .v{font-size:30px;font-weight:800;font-variant-numeric:tabular-nums} .tm .bar{height:6px;background:#0B1620;border-radius:3px;margin-top:6px;overflow:hidden}
   .tm .bar i{display:block;height:100%;background:#3FA56B;width:0}
   .over .v{color:#FF9A5C} .over .bar i{background:#FF7A3D}
   #script{flex:1;overflow:auto;padding:26px 34px;line-height:1.5;font-size:var(--fs,34px)}
   #script .seg{opacity:.38;transition:opacity .3s} #script .seg.now{opacity:1} #script .seg.past{opacity:.25}
   .cue{display:inline-block;background:#F2C14E;color:#10293B;font-weight:800;border-radius:8px;padding:0 10px;font-size:.75em;margin:0 4px}
   #steps{font-size:16px;color:#F2C14E;padding:0 34px 6px}
   footer{padding:12px 22px;background:#132733;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
   #next{font-size:18px;color:#BFD8D5;flex:1;min-width:300px} #next b{color:#fff} .chg{color:#FFB27A;font-weight:800}
   button{font-size:17px;font-weight:700;background:#1F3B4A;color:#fff;border:0;border-radius:10px;padding:10px 16px;cursor:pointer} button:hover{background:#2A5568}
   #plan{display:none;position:fixed;inset:60px 40px;background:#132733;border-radius:16px;padding:20px 26px;overflow:auto;font-size:16px;box-shadow:0 10px 40px #000}
   #plan.show{display:block} #plan table{width:100%;border-collapse:collapse} #plan td{padding:5px 8px;border-bottom:1px solid #22414F} #plan tr.cur td{background:#24485A}
   #bClose{background:#0B7B7A}
   @media (max-width:900px){
    header{padding:10px 14px;gap:8px} #who{font-size:17px;padding:4px 12px} #slide{font-size:15px} #sec{display:none}
    .timers{grid-template-columns:repeat(2,1fr);gap:8px;padding:8px 14px} .tm{padding:6px 10px} .tm .l{font-size:11px} .tm .v{font-size:20px}
    #script{padding:16px 18px;font-size:var(--fs,24px)} #steps{padding:0 18px 4px;font-size:14px}
    footer{padding:8px 10px;gap:6px} #next{min-width:100%;font-size:14px} button{font-size:14px;padding:10px 10px;flex:1}
    #bPrev,#bNext{flex:2;padding:14px 10px;font-size:16px} #plan{inset:10px;font-size:13px}
   }
   @media (max-height:560px){
    header{padding:6px 12px} .timers{grid-template-columns:repeat(4,1fr);gap:6px;padding:6px 12px} .tm{padding:4px 8px}
    .tm .l{font-size:10px;letter-spacing:0} .tm .v{font-size:15px} .tm .bar{height:4px;margin-top:3px}
    #script{padding:10px 16px;font-size:var(--fs,22px)} #next{display:none} footer{padding:6px 8px;flex-wrap:nowrap} button{padding:8px 6px;font-size:13px}
    #bPrev,#bNext{padding:10px 8px;font-size:15px}
   }
  </style></head><body>
  <header><span id="who"></span><span id="slide"></span><span id="sec"></span></header>
  <div class="timers">
   <div class="tm" id="tTot"><p class="l">Total (10:00)</p><p class="v">0:00</p><div class="bar"><i></i></div></div>
   <div class="tm" id="tSl"><p class="l">Esta diapositiva</p><p class="v">0:00</p><div class="bar"><i></i></div></div>
   <div class="tm" id="tWho"><p class="l">Bloque del integrante</p><p class="v">0:00</p><div class="bar"><i></i></div></div>
   <div class="tm" id="tPace"><p class="l">Ritmo</p><p class="v">—</p><div class="bar"><i></i></div></div>
  </div>
  <div id="script"></div><p id="steps"></p>
  <footer><div id="next"></div>
   <button id="bClose" style="display:none">Ver diapositiva</button><button id="bPrev">← Anterior</button><button id="bNext">Siguiente →</button><button id="bTimer">Cronómetro (T)</button><button id="bReset">Reiniciar</button>
   <button id="bMinus">A−</button><button id="bPlus">A+</button><button id="bPlan">Plan (L)</button></footer>
  <div id="plan"></div></body></html>`;

  const esMovil = () => matchMedia('(pointer: coarse)').matches || innerWidth < 900;
  let tpFrame = null;
  function closeTP() {
    if (tpFrame) { tpFrame.remove(); tpFrame = null; tp = null; }
    else if (tp && !tp.closed) tp.close();
  }
  function openTP() {
    if (!tp || tp.closed) {
      if (esMovil()) {
        // celular / tablet: el teleprompter ocupa la pantalla y se cierra con "Ver diapositiva"
        tpFrame = document.createElement('iframe'); tpFrame.id = 'tpFrame'; tpFrame.title = 'Teleprompter';
        document.body.appendChild(tpFrame); tp = tpFrame.contentWindow;
      } else {
        tp = window.open('', 'g17_teleprompter', 'width=1150,height=820');
        if (!tp) { toast('El navegador bloqueó la ventana: permite ventanas emergentes y vuelve a presionar P'); return; }
      }
      tp.document.open(); tp.document.write(TP_HTML); tp.document.close();   // siempre limpio (evita atajos duplicados)
      const d = tp.document;
      const bc = d.getElementById('bClose');
      if (tpFrame) { bc.style.display = ''; bc.onclick = closeTP; d.body.classList.add('embebido'); }
      d.getElementById('bPrev').onclick = prev; d.getElementById('bNext').onclick = next;
      d.getElementById('bTimer').onclick = () => timer(); d.getElementById('bReset').onclick = () => timer('reset');
      const fs = k => { const s = d.getElementById('script'); const v = Math.max(20, Math.min(64, (parseFloat(s.style.getPropertyValue('--fs')) || 34) + k)); s.style.setProperty('--fs', v + 'px'); };
      d.getElementById('bMinus').onclick = () => fs(-3); d.getElementById('bPlus').onclick = () => fs(3);
      d.getElementById('bPlan').onclick = () => d.getElementById('plan').classList.toggle('show');
      swipe(d, next, prev);
      d.addEventListener('keydown', e => {
        if (e.key === '+') return fs(3); if (e.key === '-') return fs(-3);
        if (e.key.toLowerCase() === 'l') return d.getElementById('plan').classList.toggle('show');
        onKey(e, true);
      });
    }
    tp.focus(); tpUpdate(true);
  }
  function tpUpdate(full) {
    if (!tp || tp.closed) return;
    const d = tp.document, s = S[cur], nx = S[cur + 1], col = COLORES[s.who - 1];
    if (full || d.body.dataset.slide !== String(cur)) {
      d.body.dataset.slide = cur;
      const w = d.getElementById('who'); w.textContent = INTEGRANTES[s.who - 1].toUpperCase(); w.style.background = col;
      d.getElementById('slide').textContent = `Diapositiva ${cur + 1} de ${S.length} · ${s.title}`;
      d.getElementById('sec').textContent = SECCIONES[s.sec];
      const segs = s.notes.split(/\(CLIC\)/);
      d.getElementById('script').innerHTML = segs.map((t, i) => `<span class="seg" data-i="${i}">${i ? '<span class="cue">CLIC →</span>' : ''}${cueHTML(t.trim())} </span>`).join('');
      d.getElementById('next').innerHTML = nx ? `Siguiente: <b>${nx.i + 1}. ${nx.title}</b> (${mmss(nx.time)})${nx.who !== s.who ? ` · <span class="chg">CAMBIO DE EXPOSITOR → ${INTEGRANTES[nx.who - 1]}</span>` : ''}` : '<b>Última diapositiva</b> · preguntas';
      d.getElementById('plan').innerHTML = '<table>' + S.map(x => `<tr class="${x.i === cur ? 'cur' : ''}"><td>${x.i + 1}</td><td>${x.title}</td><td style="color:${COLORES[x.who - 1]};filter:brightness(1.5);font-weight:700">${INTEGRANTES[x.who - 1]}</td><td>${mmss(x.time)}</td><td>empieza ${mmss(x.start)}</td></tr>`).join('') + '</table>';
    }
    const segs = d.querySelectorAll('#script .seg');
    segs.forEach(g => { const i = +g.dataset.i; g.className = 'seg' + (i === step ? ' now' : i < step ? ' past' : ''); });
    if (segs.length === 1) segs[0].className = 'seg now';
    d.getElementById('steps').textContent = s.nSteps ? `Paso ${step} de ${s.nSteps} en esta diapositiva (→ para avanzar)` : '';
    // tiempos
    const tot = elapsed(), sl = tot - T.enter, wt = T.whoAcc[s.who - 1] + sl, wb = porWho[s.who - 1].reduce((a, x) => a + x.time, 0);
    const pace = T.enter - s.start;
    const set = (id, v, frac, over) => { const e = d.getElementById(id); e.querySelector('.v').textContent = v; e.querySelector('i').style.width = Math.min(100, frac * 100) + '%'; e.classList.toggle('over', over); };
    set('tTot', mmss(tot) + ' / ' + mmss(DURACION_TOTAL), tot / DURACION_TOTAL, tot > DURACION_TOTAL);
    set('tSl', mmss(sl) + ' / ' + mmss(s.time), sl / s.time, sl > s.time + 3);
    set('tWho', mmss(wt) + ' / ' + mmss(wb), wt / wb, wt > wb + 3);
    set('tPace', !T.started ? 'sin iniciar' : Math.abs(pace) < 5 ? 'a tiempo' : pace > 0 ? '+' + mmss(pace) + ' tarde' : mmss(-pace) + ' antes', 0, pace > 10);
    d.getElementById('bTimer').textContent = T.run ? 'Pausar (T)' : 'Iniciar cronómetro (T)';
  }
  setInterval(() => tpUpdate(), 250);
  addEventListener('beforeunload', () => { if (tp && !tp.closed) tp.close(); });

  /* ---------- teclado ---------- */
  function onKey(e, fromTP) {
    const tag = (e.target.tagName || '').toLowerCase();
    if (!fromTP && tag === 'input') return;           // deja usar los deslizadores
    const k = e.key;
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0); else if (k === 'End') go(S.length - 1);
    else if (k === 'p' || k === 'P') openTP();
    else if (k === 'n' || k === 'N') notesbar(true);
    else if (k === 't' || k === 'T') timer();
    else if (k === 'r' || k === 'R') timer('reset');
    else if (k === 'o' || k === 'O') overview();
    else if (k === 'f' || k === 'F') fullscreen();
    else if (k === '?' || k === 'h' || k === 'H') $('#help').classList.toggle('show');
    else if (k === 'Escape') { document.querySelectorAll('.overlay').forEach(o => o.classList.remove('show')); if (tpFrame) closeTP(); }
  }
  document.addEventListener('keydown', e => onKey(e, false));
  document.querySelectorAll('.overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o || o.id === 'lightbox') o.classList.remove('show'); }));
  document.addEventListener('click', e => {
    const z = e.target.closest('.zoomable'); if (!z) return;
    const lb = $('#lightbox'); lb.querySelector('img').src = z.src; lb.classList.add('show');
  });
  // los botones no deben quedarse con el foco (si no, Espacio los volvería a pulsar)
  // pasos de la demo: clic para marcarlos como hechos
  document.querySelectorAll('.step-chk').forEach(r => r.addEventListener('click', () => r.classList.toggle('step-done')));
  document.addEventListener('mouseup', e => { if (e.target.closest('button')) e.target.closest('button').blur(); });

  /* ---------- pantalla completa (también en celular) ---------- */
  function fullscreen() {
    const de = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (de.requestFullscreen) de.requestFullscreen().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
    else if (de.webkitRequestFullscreen) de.webkitRequestFullscreen();
    else toast('Este navegador no permite pantalla completa');
  }

  /* ---------- botones en pantalla ---------- */
  const ACC = { prev, next, tp: openTP, ov: overview, fs: fullscreen, help: () => $('#help').classList.toggle('show') };
  document.querySelectorAll('#ctrl [data-c]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); ACC[b.dataset.c](); b.blur(); }));

  /* ---------- deslizar el dedo: izquierda = siguiente, derecha = anterior ---------- */
  function swipe(doc, fwd, back) {
    let x0 = null, y0 = 0, t0 = 0;
    doc.addEventListener('touchstart', e => {
      const t = e.target; if (t.closest && t.closest('input, button, .overlay, #ctrl, #plan')) { x0 = null; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
    }, { passive: true });
    doc.addEventListener('touchend', e => {
      if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy) && Date.now() - t0 < 800) (dx < 0 ? fwd : back)();
    }, { passive: true });
  }
  swipe(document, next, prev);

  /* ---------- en computadora los botones se ocultan si no se mueve el mouse ---------- */
  let idleT; const wake = () => { document.body.classList.remove('idle'); clearTimeout(idleT);
    if (!esMovil()) idleT = setTimeout(() => document.body.classList.add('idle'), 3000); };
  ['mousemove', 'touchstart'].forEach(ev => addEventListener(ev, wake, { passive: true })); wake();

  let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200); }

  const h = parseInt(location.hash.slice(1)); go(isNaN(h) ? 0 : h - 1);
  setTimeout(() => toast(esMovil() ? 'Desliza para avanzar · botón Teleprompter abajo' : 'P = teleprompter · → avanzar · ? = ayuda'), 600);
})();
