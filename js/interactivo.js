/* =====================================================================
   PARTES INTERACTIVAS (modelo simple de 3 niveles)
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
      $('.t-cruda', el).textContent = ll ? '200 NTU (con lluvia)' : '60 NTU · pH 7,6';
      $('.t-coag', el).textContent = ll ? '70 mg/L' : '21 mg/L';
      $('.k-t', el).textContent = ll ? '200' : '60'; $('.k-t', el).style.color = ll ? '#C2410C' : '';
      $('.k-c', el).textContent = ll ? '70' : '21'; $('.k-c', el).style.color = ll ? '#C2410C' : '';
      chart($('#chRef', el), { t: base.t, ymin: 0, ymax: 220, yd: 0, rain: [24, 36], series: [{ y: base.Tcr, color: ll ? '#C2410C' : '#2A78D6' }] });
    }
  };

  /* ---------------- 7-8. Diagrama causal (10 elementos, 3 bucles) ---------------- */
  // [nombre, x, y, nuevo en el ampliado]
  const NODOS = [
    ['Lluvia', 130, 90, 0], ['Turbidez del agua cruda', 560, 90, 0], ['Dosis de coagulante', 300, 300, 0], ['pH del agua', 850, 300, 0],
    ['Dosis de cal', 1380, 300, 0], ['Eficiencia de coagulación', 850, 500, 1], ['Turbidez', 300, 690, 0], ['Sedimentación', 850, 690, 1],
    ['Consumo de cloro', 300, 860, 1], ['Cloro residual', 850, 860, 0]];
  // [origen, destino, signo, tipo, curvatura] · tipo 0 = siempre, 1 = nuevo (ampliado), 2 = solo en el inicial
  const LINKS = [
    ['Lluvia', 'Turbidez del agua cruda', '+', 0, -0.12], ['Turbidez del agua cruda', 'Dosis de coagulante', '+', 0, 0.12],
    ['Turbidez del agua cruda', 'Turbidez', '+', 0, 0.1], ['Dosis de coagulante', 'pH del agua', '-', 0, -0.12],
    ['pH del agua', 'Dosis de cal', '-', 0, 0.2], ['Dosis de cal', 'pH del agua', '+', 0, 0.2],
    ['pH del agua', 'Eficiencia de coagulación', '+', 1, 0], ['Eficiencia de coagulación', 'Sedimentación', '+', 1, 0],
    ['Turbidez', 'Sedimentación', '+', 1, 0.14], ['Sedimentación', 'Turbidez', '-', 1, 0.14],
    ['Turbidez', 'Consumo de cloro', '+', 1, 0], ['Cloro residual', 'Consumo de cloro', '+', 1, 0.12], ['Consumo de cloro', 'Cloro residual', '-', 1, 0.12],
    ['pH del agua', 'Turbidez', '-', 2, 0.08], ['Turbidez', 'Cloro residual', '-', 2, 0.1]];
  const LOOPS = { B1: [575, 690], B2: [1115, 300], B3: [575, 860] };
  const LOOPSET = {
    B1: { l: ['Turbidez>Sedimentación', 'Sedimentación>Turbidez'], t: 'B1 · Turbidez ⇄ Sedimentación', x: 'Más turbidez → más sedimentación → menos turbidez.', s: '(+)(−): 1 signo negativo → depresivo' },
    B2: { l: ['pH del agua>Dosis de cal', 'Dosis de cal>pH del agua'], t: 'B2 · pH ⇄ Dosis de cal', x: 'Si el pH baja, se pone más cal y el pH vuelve a subir.', s: '(−)(+): 1 signo negativo → depresivo' },
    B3: { l: ['Cloro residual>Consumo de cloro', 'Consumo de cloro>Cloro residual'], t: 'B3 · Cloro ⇄ Consumo de cloro', x: 'Más cloro → se consume más cloro → baja el cloro. La turbidez aumenta el consumo.', s: '(+)(−): 1 signo negativo → depresivo' },
    PH: { l: ['Lluvia>Turbidez del agua cruda', 'Turbidez del agua cruda>Dosis de coagulante', 'Dosis de coagulante>pH del agua', 'pH del agua>Eficiencia de coagulación', 'Eficiencia de coagulación>Sedimentación'], t: 'El pH conecta todo', x: 'La lluvia sube el coagulante, el coagulante baja el pH y, con pH bajo, coagula y sedimenta peor (B1).', s: 'Por eso el pH es la variable clave' }
  };

  function drawCausal(box) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 1620 920');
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
    for (const [a, b, sg, tp, rad] of LINKS) {
      const key = a + '>' + b;
      const [x0, y0] = pos[a], [x2, y2] = pos[b];
      const cx = (x0 + x2) / 2 - rad * (y2 - y0), cy = (y0 + y2) / 2 + rad * (x2 - x0);
      const pts = [];
      for (let i = 0; i <= 300; i++) { const t = i / 300; pts.push([(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x2, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y2]); }
      const i0 = pts.findIndex(p => !inside(a, p)); let i1 = pts.length - 1; while (i1 > 0 && inside(b, pts[i1])) i1--;
      const seg = pts.slice(i0, i1 + 1);
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', 'M' + seg.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L'));
      path.setAttribute('class', 'lk ' + (tp === 1 ? 'nw amp' : tp === 2 ? 'ol ini' : 'ol'));
      path.setAttribute('marker-end', `url(#${tp === 1 ? 'mo' : 'mb'}${box.id})`);
      path.dataset.k = key;
      gL.appendChild(path);
      const k = Math.max(0, seg.length - 1 - Math.floor(seg.length * 0.16));
      const q = seg[k], q2 = seg[Math.min(k + 3, seg.length - 1)];
      const dx = q2[0] - q[0], dy = q2[1] - q[1], L = Math.hypot(dx, dy) || 1;
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', q[0] - dy / L * 20); t.setAttribute('y', q[1] + dx / L * 20 + 10); t.setAttribute('text-anchor', 'middle');
      t.setAttribute('class', 'sg' + (tp === 1 ? ' amp' : tp === 2 ? ' ini' : '')); t.dataset.k = key;
      t.setAttribute('fill', tp === 1 ? '#E0692B' : '#2A78D6'); t.textContent = sg === '+' ? '+' : '−';
      gL.appendChild(t);
    }
    const gP = svg.querySelector('.loops');
    for (const [n, [x, y]] of Object.entries(LOOPS)) {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'lp' + (n === 'B2' ? '' : ' amp')); g.dataset.loop = n;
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
      $('#loopTitle', el).textContent = d ? d.t : '3 bucles, todos depresivos';
      $('#loopText', el).innerHTML = d ? d.x : 'Cada bucle tiene un número impar de signos (−), así que es <b>depresivo</b>: lleva al sistema hacia el equilibrio.';
      $('#loopSigns', el).textContent = d ? d.s : 'Regla: impar de (−) → depresivo';
    },
    action(el, a) { if (a.startsWith('loop:')) this.loop(el, a.slice(5)); }
  };

  /* ---------------- 9. Tabla de magnitudes (27) ---------------- */
  const MAG = [
    ['N', 'TUR', 'Turbidez', 'Turbidez del agua en el tanque', 'NTU', 'NB 512: ≤ 5'], ['N', 'PH', 'pH del agua', 'pH del agua en tratamiento', 'Dmnl', '6,5 – 9,0'],
    ['N', 'CLR', 'Cloro residual', 'Cloro libre que queda en el agua', 'mg/L', '0,2 – 1,0'],
    ['F', 'ING_TUR', 'Ingreso de turbidez', 'Turbidez que entra con el agua cruda', 'NTU/Hora', 'Entrada'], ['F', 'SED', 'Sedimentación', 'Turbidez que se va al fondo', 'NTU/Hora', 'Salida'],
    ['F', 'INC_PH', 'Incremento de pH', 'Subida por el agua cruda y la cal', '1/Hora', 'Entrada'], ['F', 'DESC_PH', 'Descenso de pH', 'Bajada por la salida y el coagulante', '1/Hora', 'Salida'],
    ['F', 'DOS_CLR', 'Dosificación de cloro', 'Cloro que se aplica', 'mg/(L·Hora)', 'Entrada'], ['F', 'CON_CLR', 'Consumo de cloro', 'Cloro que sale y que gasta la turbidez', 'mg/(L·Hora)', 'Salida'],
    ['A', 'TUR_CR', 'Turbidez del agua cruda', 'Turbidez del río (sube con lluvia)', 'NTU', 'PULSE'], ['A', 'D_COAG', 'Dosis de coagulante', 'Sulfato de aluminio aplicado', 'mg/L', 'Prueba de jarras'],
    ['A', 'EF_COAG', 'Eficiencia de coagulación', 'Qué tan bien coagula según el pH', 'Dmnl', 'Lookup'], ['A', 'D_CAL', 'Dosis de cal', 'Cal que se aplica si falta pH', 'mg/L', 'Control'],
    ['T', 'TRH', 'Tiempo de retención', 'Horas del agua en el tanque', 'Hora', '4'], ['T', 'T_BASE', 'Turbidez base del agua cruda', 'Turbidez en época seca', 'NTU', '60'],
    ['T', 'T_LLUV', 'Turbidez por lluvia', 'Turbidez extra con lluvia', 'NTU', '140'], ['T', 'INI_LL', 'Inicio de la lluvia', 'Hora en que empieza', 'Hora', '24'],
    ['T', 'DUR_LL', 'Duración de la lluvia', 'Horas que dura', 'Hora', '12'], ['T', 'F_COAG', 'Factor de coagulante', 'mg/L por cada NTU', 'mg/(L·NTU)', '0,35'],
    ['T', 'T_SED', 'Tasa de sedimentación', 'Rapidez de sedimentación', '1/Hora', '5'], ['T', 'PH_CR', 'pH del agua cruda', 'pH del río', 'Dmnl', '7,6'],
    ['T', 'F_AC', 'Factor de acidez del coagulante', 'Bajada de pH por mg/L', 'L/(mg·Hora)', '0,0075'], ['T', 'F_ALC', 'Factor de alcalinización', 'Subida de pH por mg/L de cal', 'L/(mg·Hora)', '0,01'],
    ['T', 'G_CAL', 'Ganancia de cal', 'Cal por unidad de pH que falta', 'mg/L', '20'], ['T', 'PH_OBJ', 'pH objetivo', 'pH deseado', 'Dmnl', '7,5'],
    ['T', 'D_CLR', 'Dosis de cloro', 'Cloro aplicado', 'mg/L', '1,4'], ['T', 'DEM_CLR', 'Demanda de cloro por turbidez', 'Cloro que gasta cada NTU', '1/(NTU·Hora)', '0,045']];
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

  /* ---------------- 10. Forrester dibujado igual que en Vensim ---------------- */
  // Misma posición que en Modelo_Potabilizacion_pH_Forrester.mdl
  const FG = {
    levels: [['Turbidez', 380, 190], ['pH del agua', 380, 500], ['Cloro residual', 1200, 190]],
    clouds: [[60, 190], [720, 190], [60, 500], [720, 500], [880, 190], [1540, 190]],
    pipes: [[72, 190, 334, 190], [426, 190, 708, 190], [72, 500, 334, 500], [426, 500, 708, 500], [892, 190, 1154, 190], [1246, 190, 1528, 190]],
    valves: [['Ingreso de turbidez', 210, 190], ['Sedimentación', 560, 190], ['Incremento de pH', 210, 500], ['Descenso de pH', 560, 500], ['Dosificación de cloro', 1030, 190], ['Consumo de cloro', 1380, 190]],
    // [nombre, x, y, sombra, clave]
    vars: [['Turbidez del agua cruda', 210, 95], ['Turbidez base del agua cruda', 60, 40], ['Turbidez por lluvia', 240, 25], ['Inicio de la lluvia', 400, 35],
      ['Duración de la lluvia', 400, 105], ['Tiempo de retención', 95, 275], ['Eficiencia de coagulación', 560, 300], ['Tasa de sedimentación', 730, 280],
      ['pH del agua cruda', 90, 410], ['Tiempo de retención', 300, 405, 1, 'TRH2'], ['Factor de alcalinización', 75, 600], ['Dosis de cal', 250, 625],
      ['pH objetivo', 140, 715], ['Ganancia de cal', 340, 720], ['Dosis de coagulante', 590, 625], ['Factor de acidez del coagulante', 750, 595],
      ['Factor de coagulante', 735, 715], ['Turbidez del agua cruda', 520, 725, 1, 'TCR2'], ['Dosis de cloro', 1030, 90], ['Tiempo de retención', 1210, 80, 1, 'TRH3'],
      ['Turbidez', 1390, 305, 1, 'TUR2'], ['Demanda de cloro por turbidez', 1215, 310]],
    arrows: [['Turbidez base del agua cruda', 'Turbidez del agua cruda'], ['Turbidez por lluvia', 'Turbidez del agua cruda'], ['Inicio de la lluvia', 'Turbidez del agua cruda'],
      ['Duración de la lluvia', 'Turbidez del agua cruda'], ['Turbidez del agua cruda', 'Ingreso de turbidez'], ['Tiempo de retención', 'Ingreso de turbidez'],
      ['Eficiencia de coagulación', 'Sedimentación'], ['Tasa de sedimentación', 'Sedimentación'], ['Turbidez', 'Sedimentación', [470, 140]], ['pH del agua', 'Eficiencia de coagulación'],
      ['pH del agua cruda', 'Incremento de pH'], ['TRH2', 'Incremento de pH'], ['TRH2', 'Descenso de pH'], ['Factor de alcalinización', 'Incremento de pH'],
      ['Dosis de cal', 'Incremento de pH'], ['pH objetivo', 'Dosis de cal'], ['Ganancia de cal', 'Dosis de cal'], ['pH del agua', 'Dosis de cal', [330, 580]],
      ['pH del agua', 'Descenso de pH', [470, 455]], ['Dosis de coagulante', 'Descenso de pH'], ['Factor de acidez del coagulante', 'Descenso de pH'],
      ['Factor de coagulante', 'Dosis de coagulante'], ['TCR2', 'Dosis de coagulante'], ['Dosis de cloro', 'Dosificación de cloro'], ['TRH3', 'Dosificación de cloro'],
      ['TRH3', 'Consumo de cloro'], ['Cloro residual', 'Consumo de cloro', [1290, 245]], ['TUR2', 'Consumo de cloro'], ['Demanda de cloro por turbidez', 'Consumo de cloro']]
  };
  const wrap = (s, n = 15) => { const w = s.split(' '), L = ['']; for (const x of w) { if ((L[L.length - 1] + ' ' + x).trim().length > n && L[L.length - 1]) L.push(x); else L[L.length - 1] = (L[L.length - 1] + ' ' + x).trim(); } return L; };
  function drawForrester(box, uid) {
    const C = { ink: '#10293B', lvl: '#0B7B7A', flow: '#2B63B0', aux: '#45586A', sh: '#8C99A3', ar: '#C2410C' };
    const P = {}; // posiciones y tamaños para recortar flechas
    let s = `<defs><marker id="fa${uid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.ar}"/></marker>
      <marker id="fp${uid}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.ink}"/></marker></defs>`;
    let g1 = '', g2 = '', g3 = '', g4 = '', gA = '';
    for (const [n, x, y] of FG.levels) { g1 += `<g class="fl"><rect x="${x - 92}" y="${y - 36}" width="184" height="72" fill="#fff" stroke="${C.lvl}" stroke-width="4" rx="4"/><text x="${x}" y="${y + 9}" text-anchor="middle" font-size="25" font-weight="800" fill="${C.ink}">${n}</text></g>`; P[n] = [x, y, 96, 40]; }
    const LX = FG.levels.map(l => l[1]);
    for (let [x1, y1, x2, y2] of FG.pipes) {
      if (LX.includes(x2 + 46)) x2 = x2 + 46 - 94; if (LX.includes(x1 - 46)) x1 = x1 - 46 + 94;
      g2 += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.ink}" stroke-width="11"/><line x1="${x1}" y1="${y1}" x2="${x2 - 4}" y2="${y2}" stroke="#fff" stroke-width="5" marker-end="url(#fp${uid})"/>`;
    }
    for (const [x, y] of FG.clouds) g2 += `<g transform="translate(${x - 24},${y - 20}) scale(2)" fill="#fff" stroke="${C.aux}" stroke-width="1.5"><path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z"/></g>`;
    for (const [n, x, y] of FG.valves) {
      g2 += `<path d="M${x - 16} ${y - 18} L${x + 16} ${y + 18} L${x + 16} ${y - 18} L${x - 16} ${y + 18} Z" fill="#fff" stroke="${C.flow}" stroke-width="3.5"/>`;
      wrap(n, 14).forEach((t, i) => g4 += `<text x="${x}" y="${y + 44 + i * 23}" text-anchor="middle" font-size="21" font-weight="700" fill="${C.flow}" stroke="#fff" stroke-width="6" paint-order="stroke">${t}</text>`);
      P[n] = [x, y, 20, 20];
    }
    for (const [n, x, y, sh, key] of FG.vars) {
      const L = wrap(sh ? `<${n}>` : n), h = L.length * 22;
      L.forEach((t, i) => g3 += `<text x="${x}" y="${y - h / 2 + 17 + i * 22}" text-anchor="middle" font-size="20" fill="${sh ? C.sh : C.aux}" stroke="#fff" stroke-width="5" paint-order="stroke">${t.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>`);
      P[key || n] = [x, y, Math.max(...L.map(t => t.length)) * 5.4 + 6, h / 2 + 4];
    }
    const clip = (k, p) => { const [x, y, w, h] = P[k]; return Math.abs(p[0] - x) < w && Math.abs(p[1] - y) < h; };
    for (const [a, b, pt] of FG.arrows) {
      const [x0, y0] = P[a], [x2, y2] = P[b];
      const c = pt || [(x0 + x2) / 2, (y0 + y2) / 2];
      const pts = []; for (let i = 0; i <= 200; i++) { const t = i / 200; pts.push([(1 - t) ** 2 * x0 + 2 * (1 - t) * t * c[0] + t * t * x2, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * c[1] + t * t * y2]); }
      const i0 = pts.findIndex(p => !clip(a, p)); let i1 = pts.length - 1; while (i1 > 0 && clip(b, pts[i1])) i1--;
      if (i0 < 0 || i1 <= i0) continue;
      gA += `<path d="M${pts.slice(i0, i1 + 1).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L')}" fill="none" stroke="${C.ar}" stroke-width="2.4" marker-end="url(#fa${uid})"/>`;
    }
    box.innerHTML = `<svg viewBox="-40 -10 1640 775" style="width:100%; height:100%">${s}<g class="fs2">${g2}</g><g class="fs1">${g1}</g><g class="fs3">${gA}${g3}</g><g class="fs2">${g4}</g></svg>`;
    return box.firstChild;
  }
  const forrester = {
    init(el) { this.svg = drawForrester($('#forrSvg', el), 'f'); $$('[data-fstep]', el).forEach(b => b.onclick = () => this.step(el, +b.dataset.fstep)); },
    reset(el) { this.step(el, 0); },
    step(el, k) {
      this.svg.querySelectorAll('.fs2').forEach(g => g.style.opacity = k >= 1 ? 1 : 0);
      this.svg.querySelector('.fs3').style.opacity = k >= 2 ? 1 : 0;
      $$('[data-fstep]', el).forEach(b => b.classList.toggle('on', +b.dataset.fstep === k));
    },
    action(el, a) { if (a.startsWith('fstep:')) this.step(el, +a.slice(6)); }
  };

  /* ---------------- 11. Ecuaciones por nivel ---------------- */
  const EQ = {
    T: { n: 'Turbidez', u: 'NTU', in: 'Ingreso de turbidez', out: 'Sedimentación',
      e: ['<b>Turbidez</b>(t) = Turbidez(t−Dt) + Dt·[Ingreso − Sedimentación]', 'Ingreso = Turbidez cruda / Tiempo de retención', 'Sedimentación = Turbidez · 5 · Eficiencia',
        'Eficiencia = LOOKUP del pH (100 % con pH 7)', 'Turbidez cruda = 60 + 140 · PULSE(24, 12)'], un: 'NTU/Hora = NTU · 1/Hora · Dmnl' },
    pH: { n: 'pH del agua', u: 'Dmnl', in: 'Incremento de pH', out: 'Descenso de pH',
      e: ['<b>pH</b>(t) = pH(t−Dt) + Dt·[Incremento − Descenso]', 'Incremento = 7,6 / TRH + Dosis de cal · 0,01', 'Descenso = pH / TRH + Dosis de coagulante · 0,0075',
        'Dosis de cal = 20 · MAX(0, 7,5 − pH)', 'Dosis de coagulante = Turbidez cruda · 0,35'], un: '1/Hora = Dmnl/Hora + mg/L · L/(mg·Hora)' },
    Cl: { n: 'Cloro residual', u: 'mg/L', in: 'Dosificación de cloro', out: 'Consumo de cloro',
      e: ['<b>Cloro</b>(t) = Cloro(t−Dt) + Dt·[Dosificación − Consumo]', 'Dosificación = Dosis de cloro / TRH = 1,4 / 4', 'Consumo = Cloro · (1 / TRH + 0,045 · Turbidez)',
        'Más turbidez → se gasta más cloro'], un: 'mg/(L·Hora) = mg/L · (1/Hora + 1/(NTU·Hora) · NTU)' }
  };
  const ecuaciones = {
    init(el) { $$('[data-eq]', el).forEach(b => b.onclick = () => this.show(el, b.dataset.eq)); },
    enter(el) { this.show(el, this.k || 'T'); },
    show(el, k) {
      this.k = k;
      if (k === 'LK') return this.lookups(el);
      const q = EQ[k];
      $$('[data-eq]', el).forEach(b => b.classList.toggle('on', b.dataset.eq === k));
      const valve = (t) => `<div style="display:flex; flex-direction:column; align-items:center; gap:6px"><div style="font-size:44px; color:var(--ink)">${ICON('valve')}</div><p class="small" style="width:170px; text-align:center"><b>${t}</b></p></div>`;
      const pipe = '<div style="height:12px; flex:1; min-width:16px; background:#10293B; border-radius:6px"></div>';
      $('#eqFlow', el).innerHTML = `
        <div class="row a" style="align-items:center; gap:10px">
          <p style="font-size:52px; color:#6B7C8C">${ICON('cloud')}</p>${pipe}${valve(q.in)}${pipe}
          <div style="border:4px solid var(--ink); border-radius:10px; padding:26px 30px; background:#fff; text-align:center"><p class="ct" style="font-size:36px">${q.n}</p><p class="small">${q.u}</p></div>
          ${pipe}${valve(q.out)}${pipe}<p style="font-size:52px; color:#6B7C8C">${ICON('cloud')}</p></div>
        <p class="hint" style="text-align:center">Una entrada y una salida: así de simple es cada nivel</p>`;
      $('#eqList', el).innerHTML = q.e.map((s, i) => `<p class="cx s" style="--i:${i}; color:var(--ink); font-size:${i ? 24 : 26}px; ${i ? '' : 'padding-bottom:8px; border-bottom:1px solid var(--line)'}">${s}</p>`).join('') +
        `<p class="small" style="margin-top:auto; color:var(--teal); font-weight:800">Unidades: ${q.un}</p>`;
    }
  };

  /* Explorador del pH: mueve el pH y mira cuánto coagula (la tabla lookup) */
  ecuaciones.lookups = function (el) {
    $$('[data-eq]', el).forEach(b => b.classList.toggle('on', b.dataset.eq === 'LK'));
    const xs = [], yc = [];
    for (let x = 5; x <= 9.0001; x += 0.05) { xs.push(x); yc.push(M.lookup(M.PH_COAG, x)); }
    $('#eqFlow', el).innerHTML = `<div class="legend"><span><i style="background:#2A78D6"></i>Eficiencia de coagulación (tabla lookup)</span><span><i style="background:#DDF0EA"></i>Rango NB 512 del pH desde 6,5</span></div>
      <svg class="chart" id="chLK" viewBox="0 0 800 330" style="flex:1; min-height:0"></svg>`;
    $('#eqList', el).innerHTML = `<div class="phx col" style="gap:14px; height:100%">
      <p class="ct">${ICON('sliders')} Mueve el pH del agua</p>
      <div class="row" style="align-items:baseline; gap:14px"><p class="small">pH =</p><p class="val" id="lkV">7,2</p></div>
      <input type="range" id="lkS" min="5" max="9" step="0.05" value="7.2">
      <div class="card" style="padding:14px 18px"><p class="mid" id="lkC" style="font-size:52px; color:#2A78D6">0</p><p class="cx" style="font-size:22px">de eficiencia de coagulación</p></div>
      <p class="cx" id="lkT" style="font-size:24px; color:var(--ink)"></p></div>`;
    const upd = () => {
      const v = +$('#lkS', el).value, c = M.lookup(M.PH_COAG, v);
      $('#lkV', el).textContent = fmt(v); $('#lkC', el).textContent = Math.round(c * 100) + ' %';
      $('#lkT', el).innerHTML = v < 6.5 ? '<b class="warn-txt">pH bajo:</b> el coagulante acidificó el agua, coagula peor y queda más turbidez.'
        : v <= 7.5 ? '<b>Zona buena:</b> la coagulación está casi al máximo. Por eso el pH objetivo es 7,5.'
        : '<b class="warn-txt">pH alto:</b> también coagula peor. No conviene poner cal de más.';
      chart($('#chLK', el), { t: xs, xr: [5, 9], xt: 0.5, ymin: 0, ymax: 1, yd: 2, band: [0, 1], vline: v, series: [{ y: yc, color: '#2A78D6' }] });
    };
    $('#lkS', el).oninput = upd; upd();
  };

  /* ---------------- 12. Calibrado (medidores) ---------------- */
  const calibrado = {
    init(el) {
      const a = base.at24;
      this.g = [['Turbidez', a.T, 'NTU', 0, 12, 0, 5, 'Máx. 5 NTU'], ['pH', a.pH, '', 5, 10, 6.5, 9.0, '6,5 – 9,0'], ['Cloro residual', a.Cl, 'mg/L', 0, 2, 0.2, 1.0, '0,2 – 1,0']];
      $('#gauges', el).innerHTML = this.g.map(([n, v, u, lo, hi, a0, a1, lab], i) => {
        const P = x => (x - lo) / (hi - lo) * 100;
        return `<div class="card ok p" style="--i:${i + 2}"><div class="row" style="align-items:baseline; gap:14px; flex-wrap:wrap"><p class="mid" style="color:var(--teal)">${fmt(v)}</p><p class="ct">${n} <span class="small">${u}</span></p></div>
          <span class="pill" style="align-self:flex-start">${ICON('check')} ${lab}</span>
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
        `<p class="cx" style="margin-top:8px">${k === 'lluvia' ? 'La lluvia es lo que <b>más afecta</b> a la turbidez.' : k === 'gCal' ? 'La cal <b>controla el pH</b>: más ganancia, pH mínimo más alto.' : '<b class="warn-txt">¡Sorpresa!</b> Más coagulante → <b>más</b> turbidez.'}</p>`;
    }
  };

  /* ---------------- 14. Evaluación: error relativo ---------------- */
  const evaluacion = {
    init(el) {
      const e1 = M.equilibrio(60), e2 = M.equilibrio(200), s1 = base.at24, s2 = base.at36;
      let mx = 0, rows = '';
      for (const [n, k] of [['Turbidez', 'T'], ['pH', 'pH'], ['Cloro residual', 'Cl']]) {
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
  const SL = ['lluvia', 'fdos', 'gCal', 'clDosis', 'TRH'];
  const ETXT = {
    E1: 'Parámetros calibrados. Con la lluvia todo empeora, pero la cal y la sedimentación lo recuperan.',
    E2: '<b>Sin cal:</b> el pH cae muy por debajo de 6,5 y coagula peor. <b>La cal es indispensable.</b>',
    E3: '<b>Dosis de cloro 3 mg/L:</b> el cloro supera 1,0 mg/L casi todo el tiempo. <b>Más cloro no es mejor.</b>',
    E4: '<b>Más cal (ganancia 50) y tanque de 6 h:</b> pH y cloro en rango, pero la turbidez sigue sobre 5 NTU → <b>hace falta filtración</b>.',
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
      SL.forEach(s => $('#v_' + s, el).textContent = fmt(p[s], s === 'fdos' ? 2 : s === 'clDosis' || s === 'TRH' ? 1 : 0));
      const ref = this.cur === 'E1' ? null : base;
      const ser = (key, col) => (ref ? [{ y: ref[key], color: '#B9C4CC', w: 2.5, dash: '6 5' }] : []).concat([{ y: r[key], color: col, w: 3.5 }]);
      const rain = [p.ini, p.ini + p.dur];
      chart($('#sT', el), { t: r.t, ymin: 0, ymax: niceMax(r.T.concat(base.T), 6), yd: 0, rain, lines: [{ y: 5 }], series: ser('T', '#2A78D6'), fs: 17 });
      chart($('#sP', el), { t: r.t, ymin: Math.min(5, Math.floor(Math.min(...r.pH) * 2) / 2), ymax: 8, yd: 1, rain, lines: [{ y: 6.5 }], series: ser('pH', '#C2410C'), fs: 17 });
      chart($('#sCl', el), { t: r.t, ymin: 0, ymax: Math.max(2, niceMax(r.Cl, 1.2)), yd: 1, rain, band: [0.2, 1.0], series: ser('Cl', '#0B7B7A'), fs: 17 });
      chart($('#sD', el), { t: r.t, ymin: 0, ymax: niceMax(r.Dc.concat(r.Dcal), 10), yd: 0, rain, series: [{ y: r.Dc, color: '#B4530A', w: 3.5 }, { y: r.Dcal, color: '#7446B0', w: 3.5 }], fs: 17 });
      $('#normStrip', el).innerHTML = r.ok.map(o => `<div style="background:${o ? '#3FA56B' : '#E0692B'}"></div>`).join('');
      const k = (v, l, bad) => `<div class="k ${bad ? 'bad' : 'good'}"><p class="v">${v}</p><p class="l">${l}</p></div>`;
      $('#kpis', el).innerHTML = k(fmt(m.Tmax, 1), 'Turbidez máx. (NTU)', m.Tmax > 5) + k(fmt(m.pHmin), 'pH mínimo', m.pHmin < 6.5) +
        k(fmt(m.Clmin) + '–' + fmt(m.Clmax), 'Cloro (mg/L)', m.Clmin < 0.2 || m.Clmax > 1.0) + k(fmt(m.apta, 1) + ' %', 'tiempo en norma', m.apta < 80);
    }
  };

  /* ---------------- 16. Software: Forrester y gráfico del pH ---------------- */
  const software = {
    init(el) {
      const f = drawForrester($('#softForr', el), 's'); f.querySelectorAll('g').forEach(g => g.style.opacity = 1);
      const box = $('#softPH', el);
      chart($('svg', box), { t: base.t, ymin: 6, ymax: 7.5, yd: 1, rain: [24, 36], lines: [{ y: 6.5 }], series: [{ y: base.pH, color: '#1F4FB4', w: 3 }], fs: 18 });
    }
  };

  const MODS = { descripcion, causal, bucles, magnitudes, forrester, ecuaciones, calibrado, sensibilidad, evaluacion, simulador, software };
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
