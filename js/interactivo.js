/* =====================================================================
   PARTES INTERACTIVAS: gráficos, diagrama causal, tabla, simulador…
   Cada diapositiva con data-init="nombre" usa el módulo del mismo nombre.
   ===================================================================== */
(function () {
  const M = window.Modelo;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------------- Gráfico de líneas en SVG ---------------- */
  function chart(svg, o) {
    const vb = svg.viewBox.baseVal;
    const W = svg.clientWidth || vb.width, H = svg.clientHeight || vb.height;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const P = { l: 62, r: 14, t: 10, b: 36 };
    const t = o.t, x0 = o.xr ? o.xr[0] : 0, x1 = o.xr ? o.xr[1] : 72;
    const ymin = o.ymin, ymax = o.ymax;
    const X = v => P.l + (v - x0) / (x1 - x0) * (W - P.l - P.r);
    const Y = v => P.t + (1 - (v - ymin) / (ymax - ymin)) * (H - P.t - P.b);
    const fs = o.fs || 20;
    let s = '';
    if (o.rain) s += `<rect x="${X(o.rain[0])}" y="${P.t}" width="${X(o.rain[1]) - X(o.rain[0])}" height="${H - P.t - P.b}" fill="#E3ECF7"/>`;
    if (o.band) s += `<rect x="${P.l}" y="${Y(Math.min(o.band[1], ymax))}" width="${W - P.l - P.r}" height="${Y(Math.max(o.band[0], ymin)) - Y(Math.min(o.band[1], ymax))}" fill="#DDF0EA"/>`;
    const nt = o.yticks || 4;
    for (let i = 0; i <= nt; i++) {
      const v = ymin + (ymax - ymin) * i / nt, y = Y(v);
      s += `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" stroke="#E6E9EA"/>`;
      s += `<text x="${P.l - 8}" y="${y + fs * .35}" font-size="${fs}" text-anchor="end">${fmt(v, o.yd ?? 1)}</text>`;
    }
    const xs = o.xt || 12;
    for (let v = x0; v <= x1 + 1e-9; v += xs) s += `<text x="${X(v)}" y="${H - 8}" font-size="${fs}" text-anchor="middle">${fmt(v, xs < 1 ? 1 : 0)}</text>`;
    if (o.vline != null) s += `<line x1="${X(o.vline)}" x2="${X(o.vline)}" y1="${P.t}" y2="${H - P.b}" stroke="#10293B" stroke-width="3"/>`;
    if (o.lines) for (const L of o.lines) {
      const y = Y(L.y);
      s += `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" stroke="#C2410C" stroke-width="2" stroke-dasharray="8 6"/>`;
    }
    for (const se of o.series) {
      let d = '';
      for (let i = 0; i < t.length; i++) {
        const yv = Math.max(ymin, Math.min(ymax, se.y[i]));
        d += (i ? 'L' : 'M') + X(t[i]).toFixed(1) + ' ' + Y(yv).toFixed(1);
      }
      s += `<path d="${d}" fill="none" stroke="${se.color}" stroke-width="${se.w || 3.5}" ${se.dash ? `stroke-dasharray="${se.dash}"` : ''} stroke-linejoin="round"/>`;
    }
    s += `<line x1="${P.l}" x2="${P.l}" y1="${P.t}" y2="${H - P.b}" stroke="#9AA9B2"/><line x1="${P.l}" x2="${W - P.r}" y1="${H - P.b}" y2="${H - P.b}" stroke="#9AA9B2"/>`;
    svg.innerHTML = s;
  }
  const niceMax = (arr, lim) => { const m = Math.max(...arr, lim || 0); const p = Math.pow(10, Math.floor(Math.log10(m))); return Math.ceil(m / p * 2) / 2 * p; };

  /* ---------------- 6. Descripción: tanque seco / lluvia ---------------- */
  const base = M.simular();
  const descripcion = {
    init(el) {
      $$('[data-modo]', el).forEach(b => b.onclick = () => this.modo(el, b.dataset.modo));
      const g = $('.parts', el); let h = '';
      for (let i = 0; i < 46; i++) {
        const x = 350 + Math.random() * 320, y = 260 + Math.random() * 200, r = 3 + Math.random() * 5;
        h += `<circle class="part" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#8A6A4A" style="animation-delay:${(-Math.random() * 3).toFixed(2)}s; ${i >= 10 ? 'display:none' : ''}"/>`;
      }
      g.innerHTML = h;
    },
    enter(el) { this.modo(el, el.dataset.modo || 'seco', true); },
    modo(el, m) {
      el.dataset.modo = m;
      $$('[data-modo]', el).forEach(b => b.classList.toggle('on', b.dataset.modo === m));
      const ll = m === 'lluvia';
      $('.rio', el).setAttribute('stroke', ll ? '#A98457' : '#7FB6D6');
      $('.tq', el).setAttribute('fill', ll ? '#BFC5A4' : '#9CCFE0');
      $('.nube', el).setAttribute('opacity', ll ? 1 : 0);
      $$('.part', el).forEach((c, i) => c.style.display = (i < (ll ? 46 : 10)) ? '' : 'none');
      $('.t-cruda', el).textContent = ll ? '200 NTU · 400 coliformes' : '60 NTU · 120 coliformes';
      $('.t-coag', el).textContent = ll ? '70 mg/L' : '21 mg/L';
      $('.k-t', el).textContent = ll ? '200' : '60'; $('.k-t', el).style.color = ll ? '#C2410C' : '';
      $('.k-c', el).textContent = ll ? '70' : '21'; $('.k-c', el).style.color = ll ? '#C2410C' : '';
      chart($('#chRef', el), { t: base.t, ymin: 0, ymax: 220, yd: 0, rain: [24, 36], series: [{ y: base.Tcr, color: ll ? '#C2410C' : '#2A78D6' }] });
    }
  };

  /* ---------------- 7-8. Diagrama causal interactivo ---------------- */
  const NODOS = [
    ['Lluvia', 90, 70, 1], ['Turbidez del agua cruda', 450, 70, 1], ['Dosis de coagulante', 250, 250, 0], ['Coliformes', 1100, 250, 0],
    ['Dosis de cloro', 1460, 330, 0], ['Eficiencia de coagulación', 150, 450, 1], ['pH del agua', 760, 370, 0], ['Desinfección', 1100, 480, 1],
    ['Sedimentación', 150, 650, 1], ['Turbidez', 600, 650, 0], ['Dosis de cal', 760, 640, 0], ['Cloro residual', 1460, 590, 0], ['Consumo de cloro', 1460, 840, 1]];
  // [origen, destino, signo, nuevo]  ·  nuevo = 2 → solo en el diagrama inicial
  const LINKS = [
    ['Lluvia', 'Turbidez del agua cruda', '+', 1], ['Turbidez del agua cruda', 'Turbidez', '+', 1], ['Turbidez del agua cruda', 'Dosis de coagulante', '+', 1],
    ['Turbidez del agua cruda', 'Coliformes', '+', 1], ['Dosis de coagulante', 'Eficiencia de coagulación', '+', 1], ['Eficiencia de coagulación', 'Sedimentación', '+', 1],
    ['Turbidez', 'Sedimentación', '+', 1], ['Sedimentación', 'Turbidez', '-', 1], ['Dosis de coagulante', 'pH del agua', '-', 0], ['pH del agua', 'Eficiencia de coagulación', '+', 1],
    ['pH del agua', 'Dosis de cal', '-', 0], ['Dosis de cal', 'pH del agua', '+', 0], ['Coliformes', 'Desinfección', '+', 1], ['Desinfección', 'Coliformes', '-', 1],
    ['Cloro residual', 'Desinfección', '+', 1], ['pH del agua', 'Desinfección', '-', 1], ['Turbidez', 'Consumo de cloro', '+', 1], ['Cloro residual', 'Consumo de cloro', '+', 1],
    ['Consumo de cloro', 'Cloro residual', '-', 1], ['Cloro residual', 'Dosis de cloro', '-', 0], ['Dosis de cloro', 'Cloro residual', '+', 0],
    ['Dosis de coagulante', 'Turbidez', '-', 2], ['Cloro residual', 'Coliformes', '-', 2]];
  const RAD = { 'Lluvia>Turbidez del agua cruda': -0.15, 'pH del agua>Eficiencia de coagulación': 0.08, 'Dosis de coagulante>pH del agua': -0.15, 'Dosis de coagulante>Turbidez': 0.1, 'Cloro residual>Coliformes': -0.12 };
  const LOOPS = { B1: [375, 650], B2: [840, 505], B3: [1170, 365], B4: [1535, 715], B5: [1535, 460] };
  const LOOPSET = {
    B1: { l: ['Turbidez>Sedimentación', 'Sedimentación>Turbidez'], t: 'B1 · Turbidez ⇄ Sedimentación', x: 'Más turbidez → más sedimentación → menos turbidez. La sedimentación controla la turbidez.', s: '(+)(−): 1 signo negativo → depresivo' },
    B2: { l: ['pH del agua>Dosis de cal', 'Dosis de cal>pH del agua'], t: 'B2 · pH ⇄ Dosis de cal', x: 'Si el pH baja, se dosifica más cal y el pH vuelve a subir.', s: '(−)(+): 1 signo negativo → depresivo' },
    B3: { l: ['Coliformes>Desinfección', 'Desinfección>Coliformes'], t: 'B3 · Coliformes ⇄ Desinfección', x: 'Más bacterias → más desinfección → menos bacterias. El cloro controla los coliformes.', s: '(+)(−): 1 signo negativo → depresivo' },
    B4: { l: ['Cloro residual>Consumo de cloro', 'Consumo de cloro>Cloro residual'], t: 'B4 · Cloro ⇄ Consumo de cloro', x: 'Más cloro → más cloro se consume (más aún con turbidez) → menos cloro.', s: '(+)(−): 1 signo negativo → depresivo' },
    B5: { l: ['Cloro residual>Dosis de cloro', 'Dosis de cloro>Cloro residual'], t: 'B5 · Cloro ⇄ Dosis de cloro', x: 'Si el cloro baja de 0,8 mg/L, el operador sube la dosis y el cloro vuelve a subir.', s: '(−)(+): 1 signo negativo → depresivo' },
    PH: { l: ['Lluvia>Turbidez del agua cruda', 'Turbidez del agua cruda>Dosis de coagulante', 'Dosis de coagulante>pH del agua', 'pH del agua>Eficiencia de coagulación', 'pH del agua>Desinfección', 'pH del agua>Dosis de cal'], t: 'El pH conecta los subsistemas', x: 'La lluvia sube el coagulante, el coagulante baja el pH, y el pH cambia a la vez la coagulación (B1) y la desinfección (B3).', s: 'Por eso el modelo no es trivial' }
  };

  function drawCausal(box) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 1620 900');
    svg.innerHTML = `<defs>
      <marker id="mb${box.id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#2A78D6"/></marker>
      <marker id="mo${box.id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#E0692B"/></marker></defs>
      <g class="links"></g><g class="loops"></g><g class="nodes"></g>`;
    box.appendChild(svg);
    const pos = {}, bb = {};
    const gN = svg.querySelector('.nodes');
    for (const [n, x, y, nw] of NODOS) {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'nd' + (nw ? ' nw' : '')); g.dataset.n = n;
      g.innerHTML = `<rect rx="8"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${n}</text>`;
      gN.appendChild(g);
      const b = g.querySelector('text').getBBox();
      const r = g.querySelector('rect');
      r.setAttribute('x', b.x - 8); r.setAttribute('y', b.y - 4); r.setAttribute('width', b.width + 16); r.setAttribute('height', b.height + 8);
      pos[n] = [x, y]; bb[n] = { x0: b.x - 12, x1: b.x + b.width + 12, y0: b.y - 10, y1: b.y + b.height + 10 };
    }
    const inside = (n, p) => p[0] > bb[n].x0 && p[0] < bb[n].x1 && p[1] > bb[n].y0 && p[1] < bb[n].y1;
    const gL = svg.querySelector('.links');
    for (const [a, b, sg, nw] of LINKS) {
      const key = a + '>' + b, rad = RAD[key] ?? 0.18;
      const [x0, y0] = pos[a], [x2, y2] = pos[b];
      const cx = (x0 + x2) / 2 - rad * (y2 - y0), cy = (y0 + y2) / 2 + rad * (x2 - x0);
      const pts = [];
      for (let i = 0; i <= 300; i++) { const t = i / 300; pts.push([(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x2, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y2]); }
      let i0 = pts.findIndex(p => !inside(a, p)); let i1 = pts.length - 1; while (i1 > 0 && inside(b, pts[i1])) i1--;
      const seg = pts.slice(i0, i1 + 1);
      const col = nw === 1 ? 'nw' : 'ol';
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', 'M' + seg.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L'));
      path.setAttribute('class', 'lk ' + col + (nw === 1 ? ' amp' : nw === 2 ? ' ini' : ''));
      path.setAttribute('marker-end', `url(#${nw === 1 ? 'mo' : 'mb'}${box.id})`);
      path.dataset.k = key;
      gL.appendChild(path);
      const k = Math.max(0, seg.length - 1 - Math.floor(seg.length * 0.16));
      const q = seg[k], q2 = seg[Math.min(k + 3, seg.length - 1)];
      const dx = q2[0] - q[0], dy = q2[1] - q[1], L = Math.hypot(dx, dy) || 1;
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', q[0] - dy / L * 20); t.setAttribute('y', q[1] + dx / L * 20 + 10); t.setAttribute('text-anchor', 'middle');
      t.setAttribute('class', 'sg' + (nw === 1 ? ' amp' : nw === 2 ? ' ini' : '')); t.dataset.k = key;
      t.setAttribute('fill', nw === 1 ? '#E0692B' : '#2A78D6'); t.textContent = sg === '+' ? '+' : '−';
      gL.appendChild(t);
    }
    const gP = svg.querySelector('.loops');
    for (const [n, [x, y]] of Object.entries(LOOPS)) {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'lp' + (n === 'B2' || n === 'B5' ? '' : ' amp')); g.dataset.loop = n;
      g.innerHTML = `<circle cx="${x}" cy="${y}" r="27"/><text x="${x}" y="${y}">${n}</text>`; gP.appendChild(g);
    }
    return svg;
  }
  function causalMode(svg, mode) {
    const ini = mode === 'ini';
    svg.querySelectorAll('.amp').forEach(e => e.classList.toggle('hide', ini));
    svg.querySelectorAll('.ini').forEach(e => e.classList.toggle('hide', !ini));
    svg.querySelectorAll('.nd.nw').forEach(e => e.classList.toggle('hide', ini));
  }
  function causalLoop(svg, key) {
    const set = key ? new Set(LOOPSET[key].l) : null;
    const nodes = new Set(); if (set) set.forEach(k => k.split('>').forEach(n => nodes.add(n)));
    svg.querySelectorAll('.lk, .sg').forEach(e => { const on = !set || set.has(e.dataset.k); e.classList.toggle('dim', !on); if (e.classList.contains('lk')) e.classList.toggle('hl', !!set && on); });
    svg.querySelectorAll('.nd').forEach(e => e.classList.toggle('dim', !!set && !nodes.has(e.dataset.n)));
    svg.querySelectorAll('.lp').forEach(e => { e.classList.toggle('hot', e.dataset.loop === key); e.classList.toggle('dim', !!set && e.dataset.loop !== key); });
  }
  const causal = {
    init(el) { this.svg = drawCausal($('#causal1', el)); $$('[data-cmode]', el).forEach(b => b.onclick = () => this.mode(el, b.dataset.cmode)); },
    reset(el) { this.mode(el, 'ini'); },
    mode(el, m) { causalMode(this.svg, m); $$('[data-cmode]', el).forEach(b => b.classList.toggle('on', b.dataset.cmode === m)); },
    action(el, a) { if (a === 'causalAmp') this.mode(el, 'amp'); }
  };
  const bucles = {
    init(el) { this.svg = drawCausal($('#causal2', el)); causalMode(this.svg, 'amp'); $$('[data-loop]', el).forEach(b => b.onclick = () => this.loop(el, b.dataset.loop)); },
    reset(el) { this.loop(el, ''); },
    loop(el, k) {
      causalLoop(this.svg, k);
      $$('[data-loop]', el).forEach(b => b.classList.toggle('on', b.dataset.loop === k && k !== ''));
      const d = LOOPSET[k];
      $('#loopTitle', el).textContent = d ? d.t : '5 bucles, todos depresivos';
      $('#loopText', el).innerHTML = d ? d.x : 'Cada bucle tiene un número impar de signos (−), así que es <b>depresivo</b>: lleva al sistema hacia el equilibrio.';
      $('#loopSigns', el).textContent = d ? d.s : 'Regla: impar de (−) → depresivo';
    },
    action(el, a) { if (a.startsWith('loop:')) this.loop(el, a.slice(5)); }
  };

  /* ---------------- 9. Tabla de magnitudes ---------------- */
  const MAG = [
    ['N', 'TUR', 'Turbidez', 'Turbidez del agua en el tanque', 'NTU', 'NB 512: ≤ 5'], ['N', 'COL', 'Coliformes', 'Coliformes en el agua en tratamiento', 'UFC/100 mL', 'NB 512: 0'],
    ['N', 'CLR', 'Cloro residual', 'Cloro libre que queda en el agua', 'mg/L', '0,2 – 1,0'], ['N', 'PH', 'pH del agua', 'pH del agua en tratamiento', 'Dmnl', '6,5 – 9,0'],
    ['F', 'ING_TUR', 'Ingreso de turbidez', 'Turbidez que entra con el agua cruda', 'NTU/Hora', ''], ['F', 'SED', 'Sedimentación', 'Turbidez removida por los flóculos', 'NTU/Hora', ''],
    ['F', 'SAL_TUR', 'Salida de turbidez', 'Turbidez que sale con el agua tratada', 'NTU/Hora', ''], ['F', 'ING_COL', 'Ingreso de coliformes', 'Coliformes que entran con el agua cruda', 'UFC/Hora', ''],
    ['F', 'DES', 'Desinfección', 'Coliformes eliminados por el cloro', 'UFC/Hora', 'Chick–Watson'], ['F', 'SAL_COL', 'Salida de coliformes', 'Coliformes que salen con el agua', 'UFC/Hora', ''],
    ['F', 'DOS_CLR', 'Dosificación de cloro', 'Cloro aplicado', 'mg/(L·Hora)', ''], ['F', 'CON_CLR', 'Consumo de cloro', 'Cloro gastado por la turbidez', 'mg/(L·Hora)', ''],
    ['F', 'SAL_CLR', 'Salida de cloro', 'Cloro que sale hacia la red', 'mg/(L·Hora)', ''], ['F', 'INC_PH', 'Incremento de pH', 'Subida de pH por el agua cruda y la cal', '1/Hora', ''],
    ['F', 'DESC_PH', 'Descenso de pH', 'Bajada de pH por la salida y el coagulante', '1/Hora', ''], ['A', 'TUR_CR', 'Turbidez del agua cruda', 'Turbidez de la fuente (sube con lluvia)', 'NTU', 'PULSE'],
    ['A', 'D_COAG', 'Dosis de coagulante', 'Sulfato de aluminio aplicado', 'mg/L', 'Prueba de jarras'], ['A', 'EF_PHC', 'Efecto del pH en la coagulación', 'Efecto (0–1) del pH', 'Dmnl', 'Lookup'],
    ['A', 'EF_COAG', 'Eficiencia de coagulación', 'Qué tan bien coagula (0–1)', 'Dmnl', ''], ['A', 'COL_CR', 'Coliformes en agua cruda', 'Coliformes de la fuente', 'UFC', ''],
    ['A', 'EF_PHCL', 'Efecto del pH en el cloro', 'Fracción de HOCl según el pH', 'Dmnl', 'Lookup'], ['A', 'D_CLR', 'Dosis de cloro', 'Cloro aplicado con corrección', 'mg/L', 'Control'],
    ['A', 'D_CAL', 'Dosis de cal', 'Cal aplicada', 'mg/L', 'Control'], ['T', 'TRH', 'Tiempo de retención hidráulica', 'Tiempo del agua en el tanque', 'Hora', '4'],
    ['T', 'T_BASE', 'Turbidez base del agua cruda', 'Turbidez en época seca', 'NTU', '60'], ['T', 'T_LLUV', 'Incremento de turbidez por lluvia', 'Aumento con la lluvia', 'NTU', '140'],
    ['T', 'INI_LL', 'Inicio de la lluvia', 'Hora en que empieza', 'Hora', '24'], ['T', 'DUR_LL', 'Duración de la lluvia', 'Horas que dura', 'Hora', '12'],
    ['T', 'F_DOS', 'Factor de dosis de coagulante', 'mg/L por cada NTU', 'mg/(L·NTU)', '0,35'], ['T', 'K_COAG', 'Constante de saturación del coagulante', 'Dosis para la mitad del efecto', 'mg/L', '6'],
    ['T', 'T_SED', 'Tasa máxima de sedimentación', 'Rapidez máxima de remoción', '1/Hora', '5'], ['T', 'COL_NTU', 'Coliformes por unidad de turbidez', 'Coliformes por NTU', 'UFC/NTU', '2'],
    ['T', 'K_DES', 'Constante de desinfección', 'Rapidez del cloro', 'L/(mg·Hora)', '80'], ['T', 'D_CLR_B', 'Dosis base de cloro', 'Dosis normal', 'mg/L', '1,4'],
    ['T', 'G_CLR', 'Ganancia de control de cloro', 'Fuerza de la corrección', 'Dmnl', '2'], ['T', 'CLR_OBJ', 'Cloro residual objetivo', 'Residual deseado', 'mg/L', '0,8'],
    ['T', 'C_DEM', 'Coeficiente de demanda por turbidez', 'Cloro gastado por NTU', '1/(NTU·Hora)', '0,045'], ['T', 'PH_CR', 'pH del agua cruda', 'pH de la fuente', 'Dmnl', '7,6'],
    ['T', 'F_ALC', 'Factor de alcalinización', 'Subida de pH por mg/L de cal', 'L/(mg·Hora)', '0,01'], ['T', 'G_CAL', 'Ganancia de dosificación de cal', 'Cal por unidad de pH faltante', 'mg/L', '20'],
    ['T', 'PH_OBJ', 'pH objetivo', 'pH deseado', 'Dmnl', '7,5'], ['T', 'F_AC_CO', 'Factor de acidez del coagulante', 'Bajada de pH por mg/L', 'L/(mg·Hora)', '0,0075']];
  const magnitudes = {
    init(el) {
      const info = [['N', 'Niveles', 'lo que se acumula'], ['F', 'Flujos', 'cambian los niveles'], ['A', 'Auxiliares', 'ayudan a calcular'], ['T', 'Tasas', 'valores constantes']];
      $('#magTiles', el).innerHTML = info.map(([c, n, d], i) =>
        `<div class="card ok p grow" data-cls="${c}" style="--i:${i + 2}; cursor:pointer; flex-direction:row; align-items:center; gap:20px">
          <p class="big" data-count="${MAG.filter(r => r[0] === c).length}" style="font-size:96px">0</p>
          <div class="col" style="gap:2px"><p class="ct"><span class="cls ${c}">${c}</span> ${n}</p><p class="cx">${d}</p></div></div>`).join('');
      $$('[data-cls]', el).forEach(t => t.onclick = () => this.filter(el, this.f === t.dataset.cls ? '' : t.dataset.cls));
      this.filter(el, '');
    },
    enter(el) {
      $$('[data-count]', el).forEach(p => { const n = +p.dataset.count; let k = 0; clearInterval(p._t); p._t = setInterval(() => { k++; p.textContent = Math.min(k, n); if (k >= n) clearInterval(p._t); }, 900 / n); });
    },
    filter(el, c) {
      this.f = c;
      $$('[data-cls]', el).forEach(t => t.style.outline = t.dataset.cls === c ? '4px solid var(--teal)' : 'none');
      const rows = MAG.map((r, i) => [i + 1, ...r]).filter(r => !c || r[1] === c);
      $('#magTable', el).innerHTML = '<tr><th>Nº</th><th>CLASE</th><th>SÍMBOLO</th><th>DEFINICIÓN</th><th>UNIDADES</th><th>OBSERVACIÓN</th></tr>' +
        rows.map(r => `<tr><td class="c">${r[0]}</td><td class="c"><span class="cls ${r[1]}">${r[1]}</span></td><td>${r[2]}</td><td><b>${r[3]}</b>: ${r[4]}</td><td>${r[5]}</td><td>${r[6]}</td></tr>`).join('');
    }
  };

  /* ---------------- 10. Forrester por pasos ---------------- */
  const FIMG = ['img/fig_forrester_niveles.png', 'img/fig_forrester_flujos.png', 'img/fig_forrester_vensim.png'];
  const forrester = {
    init(el) { $$('[data-fstep]', el).forEach(b => b.onclick = () => this.step(el, +b.dataset.fstep)); },
    reset(el) { this.step(el, 0); },
    step(el, k) { $('#forrImg', el).src = FIMG[k]; $$('[data-fstep]', el).forEach(b => b.classList.toggle('on', +b.dataset.fstep === k)); },
    action(el, a) { if (a.startsWith('fstep:')) this.step(el, +a.slice(6)); }
  };

  /* ---------------- 11. Ecuaciones por nivel ---------------- */
  const EQ = {
    T: { n: 'Turbidez', u: 'NTU', in: 'Ingreso de turbidez', out: 'Salida de turbidez', down: 'Sedimentación',
      e: ['<b>Turbidez</b>(t) = Turbidez(t−Dt) + Dt·[Ingreso − Sedimentación − Salida]', 'Ingreso = Turbidez cruda / TRH', 'Sedimentación = Turbidez · 5 · Eficiencia', 'Salida = Turbidez / TRH',
        'Eficiencia = Dosis / (Dosis + 6) · Efecto del pH', 'Turbidez cruda = 60 + 140 · PULSE(24, 12)'], un: 'NTU/Hora = NTU · 1/Hora · Dmnl' },
    C: { n: 'Coliformes', u: 'UFC', in: 'Ingreso de coliformes', out: 'Salida de coliformes', down: 'Desinfección',
      e: ['<b>Coliformes</b>(t) = Coliformes(t−Dt) + Dt·[Ingreso − Desinfección − Salida]', 'Ingreso = Coliformes cruda / TRH', 'Desinfección = Coliformes · 80 · Cloro · Efecto pH <span style="color:var(--teal)">(Chick–Watson)</span>',
        'Salida = Coliformes / TRH', 'Coliformes cruda = Turbidez cruda · 2', 'Efecto del pH en el cloro = LOOKUP (fracción HOCl)'], un: 'UFC/Hora = UFC · L/(mg·Hora) · mg/L · Dmnl' },
    Cl: { n: 'Cloro residual', u: 'mg/L', in: 'Dosificación de cloro', out: 'Salida de cloro', down: 'Consumo de cloro',
      e: ['<b>Cloro</b>(t) = Cloro(t−Dt) + Dt·[Dosificación − Consumo − Salida]', 'Dosificación = Dosis de cloro / TRH', 'Consumo = Cloro · 0,045 · Turbidez', 'Salida = Cloro / TRH',
        'Dosis de cloro = 1,4 + 2 · 0,8 · MAX(0, 1 − Cloro / 0,8)'], un: 'mg/(L·Hora) = mg/L · 1/(NTU·Hora) · NTU' },
    pH: { n: 'pH del agua', u: 'Dmnl', in: 'Incremento de pH', out: 'Descenso de pH', down: null,
      e: ['<b>pH</b>(t) = pH(t−Dt) + Dt·[Incremento − Descenso]', 'Incremento = 7,6 / TRH + Dosis de cal · 0,01', 'Descenso = pH / TRH + Dosis de coagulante · 0,0075',
        'Dosis de cal = 20 · MAX(0, 7,5 − pH)'], un: '1/Hora = Dmnl/Hora + mg/L · L/(mg·Hora)' }
  };
  const ecuaciones = {
    init(el) { $$('[data-eq]', el).forEach(b => b.onclick = () => this.show(el, b.dataset.eq)); },
    enter(el) { this.show(el, this.k || 'T'); },
    show(el, k) {
      this.k = k;
      if (k === 'LK') return this.lookups(el);
      const q = EQ[k];
      $$('[data-eq]', el).forEach(b => b.classList.toggle('on', b.dataset.eq === k));
      const valve = (t) => `<div style="display:flex; flex-direction:column; align-items:center; gap:6px"><div style="font-size:44px; color:var(--ink)">${ICON('valve')}</div><p class="small" style="width:160px; text-align:center"><b>${t}</b></p></div>`;
      const pipe = '<div style="height:12px; flex:1; min-width:16px; background:#10293B; border-radius:6px"></div>';
      $('#eqFlow', el).innerHTML = `
        <div class="row a" style="align-items:center; gap:10px">
          <p style="font-size:52px; color:#6B7C8C">${ICON('cloud')}</p>${pipe}${valve(q.in)}${pipe}
          <div style="border:4px solid var(--ink); border-radius:10px; padding:26px 30px; background:#fff; text-align:center"><p class="ct" style="font-size:36px">${q.n}</p><p class="small">${q.u}</p></div>
          ${pipe}${valve(q.out)}${pipe}<p style="font-size:52px; color:#6B7C8C">${ICON('cloud')}</p></div>
        ${q.down ? `<div class="col a" style="align-items:center; gap:4px; --i:2"><div style="width:12px; height:36px; background:#10293B; border-radius:6px"></div>${valve(q.down)}<p style="font-size:52px; color:#6B7C8C">${ICON('cloud')}</p></div>` : '<p class="hint" style="text-align:center">El pH tiene un flujo de subida y otro de bajada</p>'}`;
      $('#eqList', el).innerHTML = q.e.map((s, i) => `<p class="cx s" style="--i:${i}; color:var(--ink); font-size:${i ? 24 : 26}px; ${i ? '' : 'padding-bottom:8px; border-bottom:1px solid var(--line)'}">${s}</p>`).join('') +
        `<p class="small" style="margin-top:auto; color:var(--teal); font-weight:800">Unidades: ${q.un}</p>`;
    }
  };

  /* Explorador del pH: mueve el pH y mira cómo cambian los dos efectos (lookups) */
  ecuaciones.lookups = function (el) {
    $$('[data-eq]', el).forEach(b => b.classList.toggle('on', b.dataset.eq === 'LK'));
    const xs = [], yc = [], yh = [];
    for (let x = 5; x <= 9.0001; x += 0.05) { xs.push(x); yc.push(M.lookup(M.PH_COAG, x)); yh.push(M.lookup(M.PH_CLORO, x)); }
    $('#eqFlow', el).innerHTML = `<div class="legend"><span><i style="background:#2A78D6"></i>Efecto del pH en la coagulación</span><span><i style="background:#C2410C"></i>Efecto del pH en el cloro (fracción HOCl)</span></div>
      <svg class="chart" id="chLK" viewBox="0 0 800 330" style="flex:1; min-height:0"></svg>`;
    $('#eqList', el).innerHTML = `<div class="phx col" style="gap:14px; height:100%">
      <p class="ct">${ICON('sliders')} Mueve el pH del agua</p>
      <div class="row" style="align-items:baseline; gap:14px"><p class="small">pH =</p><p class="val" id="lkV">7,2</p></div>
      <input type="range" id="lkS" min="5" max="9" step="0.05" value="7.2">
      <div class="row" style="gap:14px"><div class="card grow" style="padding:14px 18px"><p class="mid" id="lkC" style="font-size:44px; color:#2A78D6">0</p><p class="cx" style="font-size:22px">coagulación</p></div>
        <div class="card grow" style="padding:14px 18px"><p class="mid" id="lkH" style="font-size:44px; color:#C2410C">0</p><p class="cx" style="font-size:22px">cloro (HOCl)</p></div></div>
      <p class="cx" id="lkT" style="font-size:24px; color:var(--ink)"></p></div>`;
    const upd = () => {
      const v = +$('#lkS', el).value, c = M.lookup(M.PH_COAG, v), h = M.lookup(M.PH_CLORO, v);
      $('#lkV', el).textContent = fmt(v); $('#lkC', el).textContent = Math.round(c * 100) + ' %'; $('#lkH', el).textContent = Math.round(h * 100) + ' %';
      $('#lkT', el).innerHTML = v < 6.5 ? '<b class="warn-txt">pH bajo:</b> el cloro funciona muy bien, pero la coagulación empeora y no cumple la NB 512.'
        : v <= 7.5 ? '<b>Zona buena:</b> coagulación casi máxima y cloro todavía eficaz. Por eso el pH objetivo es 7,5.'
        : '<b class="warn-txt">pH alto:</b> predomina el OCl⁻, el cloro desinfecta mucho peor.';
      chart($('#chLK', el), { t: xs, xr: [5, 9], xt: 0.5, ymin: 0, ymax: 1, yd: 2, band: [0, 1], vline: v, series: [{ y: yc, color: '#2A78D6' }, { y: yh, color: '#C2410C' }] });
    };
    $('#lkS', el).oninput = upd; upd();
  };

  /* ---------------- 12. Calibrado (medidores) ---------------- */
  const calibrado = {
    init(el) {
      const a = base.at24;
      this.g = [['Turbidez', a.T, 'NTU', 0, 12, 0, 5, 'Límite ≤ 5 NTU'], ['Coliformes', a.C, 'UFC/100 mL', 0, 3, 0, 1, 'Meta < 1'],
        ['Cloro residual', a.Cl, 'mg/L', 0, 2, 0.2, 1.0, 'Rango 0,2 – 1,0'], ['pH', a.pH, '', 5, 10, 6.5, 9.0, 'Rango 6,5 – 9,0']];
      $('#gauges', el).innerHTML = this.g.map(([n, v, u, lo, hi, a0, a1, lab], i) => {
        const P = x => (x - lo) / (hi - lo) * 100;
        return `<div class="card ok p" style="--i:${i + 2}"><div class="row" style="align-items:baseline; gap:18px"><p class="mid" style="color:var(--teal)">${fmt(v)}</p><p class="ct">${n} <span class="small">${u}</span></p>
          <span class="pill" style="margin-left:auto">${ICON('check')} ${lab}</span></div>
          <div class="gauge"><div class="ok" style="left:${P(a0)}%; width:${P(a1) - P(a0)}%"></div><div class="mark" data-v="${P(v)}" style="left:0%"></div>
          <span class="scale" style="left:0%">${fmt(lo, 0)}</span><span class="scale" style="left:${P(a0)}%">${fmt(a0, a0 % 1 ? 1 : 0)}</span><span class="scale" style="left:${P(a1)}%">${fmt(a1, a1 % 1 ? 1 : 0)}</span><span class="scale" style="left:100%">${fmt(hi, 0)}</span></div>
          <div style="height:20px"></div></div>`;
      }).join('');
    },
    enter(el) { const ms = $$('.mark', el); ms.forEach(m => m.style.left = '0%'); setTimeout(() => ms.forEach(m => m.style.left = m.dataset.v + '%'), 300); }
  };

  /* ---------------- 13. Sensibilidad ±20 % ---------------- */
  const SENS = { lluvia: ['Intensidad de la lluvia', [112, 140, 168], 'NTU'], gCal: ['Ganancia de cal', [16, 20, 24], 'mg/L'], fdos: ['Factor de coagulante', [0.28, 0.35, 0.42], ''] };
  const SCOL = ['#9EC5F0', '#2A78D6', '#0D3F80'];
  const sensibilidad = {
    init(el) { $$('[data-sens]', el).forEach(b => b.onclick = () => this.show(el, b.dataset.sens)); this.cache = {}; },
    enter(el) { this.show(el, this.k || 'lluvia'); },
    reset(el) { this.show(el, 'lluvia'); },
    action(el, a) { if (a.startsWith('sens:')) this.show(el, a.slice(5)); },
    show(el, k) {
      this.k = k;
      $$('[data-sens]', el).forEach(b => b.classList.toggle('on', b.dataset.sens === k));
      const [nm, vals] = SENS[k];
      const runs = this.cache[k] || (this.cache[k] = vals.map(v => M.simular({ [k]: v })));
      chart($('#chSensT', el), { t: base.t, ymin: 0, ymax: 16, yd: 0, rain: [24, 36], lines: [{ y: 5 }], series: runs.map((r, i) => ({ y: r.T, color: SCOL[i], w: i === 1 ? 4 : 3 })) });
      chart($('#chSensP', el), { t: base.t, ymin: 5.8, ymax: 7.4, rain: [24, 36], lines: [{ y: 6.5 }], series: runs.map((r, i) => ({ y: r.pH, color: SCOL[i], w: i === 1 ? 4 : 3 })) });
      const lab = ['−20 %', 'Base', '+20 %'];
      $('#sensTable', el).innerHTML = `<p class="ct">${nm}</p><table class="t"><tr><th>Caso</th><th>Turb. máx.</th><th>pH mín.</th></tr>` +
        runs.map((r, i) => `<tr><td><span style="display:inline-block; width:14px; height:14px; border-radius:3px; background:${SCOL[i]}"></span> ${lab[i]} (${fmt(vals[i], vals[i] < 1 ? 2 : 0)})</td><td>${fmt(r.m.Tmax)}</td><td>${fmt(r.m.pHmin)}</td></tr>`).join('') + '</table>' +
        `<p class="cx" style="margin-top:8px">${k === 'lluvia' ? 'La lluvia es lo que <b>más afecta</b> a la turbidez.' : k === 'gCal' ? 'La cal <b>controla el pH</b>: más ganancia, pH mínimo más alto.' : '<b class="warn-txt">¡Contraintuitivo!</b> Más coagulante → <b>más</b> turbidez.'}</p>`;
    }
  };

  /* ---------------- 14. Evaluación: error relativo ---------------- */
  const evaluacion = {
    init(el) {
      const e1 = M.equilibrio(60), e2 = M.equilibrio(200), s1 = base.at24, s2 = base.at36;
      let mx = 0, rows = '';
      for (const [n, k] of [['Turbidez', 'T'], ['Coliformes', 'C'], ['Cloro residual', 'Cl'], ['pH', 'pH']]) {
        for (const [c, r, s] of [['Seco', e1, s1], ['Lluvia', e2, s2]]) {
          const err = Math.abs(r[k] - s[k]) / r[k] * 100; mx = Math.max(mx, err);
          rows += `<tr><td>${n}</td><td>${c}</td><td>${fmt(r[k], 3)}</td><td>${fmt(s[k], 3)}</td><td><b>${fmt(err, 3)} %</b></td></tr>`;
        }
      }
      $('#errTable', el).innerHTML = '<tr><th>Variable</th><th>Condición</th><th>Referencia</th><th>Modelo</th><th>Error</th></tr>' + rows;
      $('#errMax', el).textContent = fmt(mx, 2) + ' %';
    }
  };

  /* ---------------- 15. Simulador y escenarios ---------------- */
  const SL = ['lluvia', 'fdos', 'gCal', 'clBase', 'TRH'];
  const ETXT = {
    E1: 'Parámetros calibrados. Con la lluvia todo empeora, pero los controles lo recuperan.',
    E2: '<b>Sin cal:</b> el pH cae muy por debajo de 6,5 y la coagulación empeora. <b>La cal es indispensable.</b>',
    E3: '<b>Dosis base de cloro 3 mg/L:</b> menos coliformes, pero el cloro supera 1,0 mg/L casi todo el tiempo.',
    E4: '<b>Más cal, mejor control del cloro y TRH 6 h:</b> pH y cloro en rango, pero la turbidez sigue sobre 5 NTU → <b>hace falta filtración</b>.',
    X: 'Valores personalizados: mueve los deslizadores y mira cómo responde el modelo.'
  };
  const simulador = {
    init(el) {
      $$('[data-esc]', el).forEach(b => b.onclick = () => this.esc(el, b.dataset.esc));
      SL.forEach(k => $('#s_' + k, el).oninput = e => { this.p[k] = +e.target.value; this.cur = 'X'; this.run(el); });
      this.esc(el, 'E1', true);
    },
    enter(el) { this.run(el); },
    esc(el, k, silent) {
      this.cur = k; this.p = Object.assign({}, M.BASE, M.ESCENARIOS[k].cambios);
      SL.forEach(s => $('#s_' + s, el).value = this.p[s]);
      if (!silent) this.run(el);
    },
    run(el) {
      const p = this.p, r = M.simular(p), m = r.m;
      $$('[data-esc]', el).forEach(b => b.classList.toggle('on', b.dataset.esc === this.cur));
      $('#escText', el).innerHTML = ETXT[this.cur];
      SL.forEach(s => $('#v_' + s, el).textContent = fmt(p[s], s === 'fdos' ? 2 : s === 'clBase' || s === 'TRH' ? 1 : 0));
      const ref = this.cur === 'E1' ? null : base;
      const ser = (key, col) => (ref ? [{ y: ref[key], color: '#B9C4CC', w: 2.5, dash: '6 5' }] : []).concat([{ y: r[key], color: col, w: 3.5 }]);
      chart($('#sT', el), { t: r.t, ymin: 0, ymax: niceMax(r.T.concat(base.T), 6), yd: 0, rain: [p.ini, p.ini + p.dur], lines: [{ y: 5 }], series: ser('T', '#2A78D6'), fs: 17 });
      chart($('#sC', el), { t: r.t, ymin: 0, ymax: niceMax(r.C.concat(base.C), 1.2), yd: 1, rain: [p.ini, p.ini + p.dur], lines: [{ y: 1 }], series: ser('C', '#7446B0'), fs: 17 });
      chart($('#sCl', el), { t: r.t, ymin: 0, ymax: Math.max(2, niceMax(r.Cl, 1.2)), yd: 1, rain: [p.ini, p.ini + p.dur], band: [0.2, 1.0], series: ser('Cl', '#0B7B7A'), fs: 17 });
      chart($('#sP', el), { t: r.t, ymin: Math.min(5, Math.floor(Math.min(...r.pH) * 2) / 2), ymax: 8, yd: 1, rain: [p.ini, p.ini + p.dur], lines: [{ y: 6.5 }], series: ser('pH', '#C2410C'), fs: 17 });
      $('#normStrip', el).innerHTML = r.ok.map(o => `<div style="background:${o ? '#3FA56B' : '#E0692B'}"></div>`).join('');
      const k = (v, l, bad) => `<div class="k ${bad ? 'bad' : 'good'}"><p class="v">${v}</p><p class="l">${l}</p></div>`;
      $('#kpis', el).innerHTML = k(fmt(m.Tmax, 1), 'Turbidez máx. (NTU)', m.Tmax > 5) + k(fmt(m.pHmin), 'pH mínimo', m.pHmin < 6.5) +
        k(fmt(m.Clmin) + '–' + fmt(m.Clmax), 'Cloro (mg/L)', m.Clmin < 0.2 || m.Clmax > 1.0) + k(fmt(m.Cmax), 'Coliformes máx.', m.Cmax >= 1) + k(fmt(m.apta, 1) + ' %', 'tiempo en norma', m.apta < 80);
    }
  };

  const MODS = { descripcion, causal, bucles, magnitudes, forrester, ecuaciones, calibrado, sensibilidad, evaluacion, simulador };
  window.Interactivo = {
    enter(el) {
      const m = MODS[el.dataset.init]; if (!m) return;
      if (!el._init) { el._init = true; m.init && m.init(el); }
      m.enter && m.enter(el);
    },
    steps(el, n) {   // vuelve al estado inicial y aplica las acciones de los pasos ya mostrados
      const m = MODS[el.dataset.init]; if (!m) return;
      if (!el._init) this.enter(el);
      m.reset && m.reset(el);
      [...el.querySelectorAll('[data-step][data-action]')].filter(s => +s.dataset.step <= n).sort((a, b) => a.dataset.step - b.dataset.step)
        .forEach(s => m.action && m.action(el, s.dataset.action));
    }
  };
})();
