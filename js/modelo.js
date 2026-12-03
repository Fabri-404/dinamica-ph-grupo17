/* =====================================================================
   MODELO SIMPLE DE POTABILIZACIÓN (copia exacta del .mdl de Vensim)
   3 niveles: Turbidez, pH del agua, Cloro residual.
   Euler, DT = 1/64 h, 72 horas.
   ===================================================================== */
(function (global) {
  // Eficiencia de coagulación según el pH (lookup)
  const PH_COAG = [[5, .40], [5.5, .62], [6, .82], [6.5, .95], [7, 1], [7.5, .97], [8, .85], [8.5, .65], [9, .45]];

  const BASE = {
    TRH: 4,            // Tiempo de retención (h)
    Tbase: 60,         // Turbidez base del agua cruda (NTU)
    lluvia: 140,       // Turbidez por lluvia (NTU)
    ini: 24, dur: 12,  // Inicio y duración de la lluvia (h)
    fdos: 0.35,        // Factor de coagulante (mg/L por NTU)
    tsed: 5,           // Tasa de sedimentación (1/h)
    phCruda: 7.6,      // pH del agua cruda
    fAc: 0.0075,       // Factor de acidez del coagulante
    fAlc: 0.01,        // Factor de alcalinización (cal)
    gCal: 20,          // Ganancia de cal (mg/L por unidad de pH)
    phObj: 7.5,        // pH objetivo
    clDosis: 1.4,      // Dosis de cloro (mg/L)
    cDem: 0.045,       // Demanda de cloro por turbidez
    T0: 3.037, pH0: 7.206, Cl0: 0.905, // valores iniciales (equilibrio en época seca)
    FINAL: 72, DT: 0.015625
  };

  const LIM = { T: 5, ClMin: 0.2, ClMax: 1.0, pHMin: 6.5, pHMax: 9.0 };

  function lookup(tab, x) {
    if (x <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) {
      if (x <= tab[i][0]) {
        const [x0, y0] = tab[i - 1], [x1, y1] = tab[i];
        return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
      }
    }
    return tab[tab.length - 1][1];
  }

  function simular(over) {
    const p = Object.assign({}, BASE, over || {});
    const n = Math.round(p.FINAL / p.DT) + 1;
    const every = Math.round(0.25 / p.DT);         // SAVEPER = 0,25 h
    let T = p.T0, pH = p.pH0, Cl = p.Cl0;
    const out = { t: [], T: [], pH: [], Cl: [], Dc: [], Dcal: [], Tcr: [], Ef: [], ok: [], p };
    const m = { Tmax: -1e9, Clmin: 1e9, Clmax: -1e9, pHmin: 1e9, pHmax: -1e9, calMax: 0, okSteps: 0, n };
    for (let i = 0; i < n; i++) {
      const t = i * p.DT;
      const pulse = (t >= p.ini && t < p.ini + p.dur) ? 1 : 0;
      const Tcr = p.Tbase + p.lluvia * pulse;          // Turbidez del agua cruda
      const Dc = Tcr * p.fdos;                          // Dosis de coagulante
      const ef = lookup(PH_COAG, pH);                   // Eficiencia de coagulación
      const Dcal = p.gCal * Math.max(0, p.phObj - pH);  // Dosis de cal
      const ok = T <= LIM.T && Cl >= LIM.ClMin && Cl <= LIM.ClMax && pH >= LIM.pHMin && pH <= LIM.pHMax;
      if (T > m.Tmax) m.Tmax = T;
      if (Cl < m.Clmin) m.Clmin = Cl; if (Cl > m.Clmax) m.Clmax = Cl;
      if (pH < m.pHmin) m.pHmin = pH; if (pH > m.pHmax) m.pHmax = pH;
      if (Dcal > m.calMax) m.calMax = Dcal;
      if (ok) m.okSteps++;
      if (i % every === 0) {
        out.t.push(t); out.T.push(T); out.pH.push(pH); out.Cl.push(Cl);
        out.Dc.push(Dc); out.Dcal.push(Dcal); out.Tcr.push(Tcr); out.Ef.push(ef); out.ok.push(ok);
      }
      if (i === Math.round(24 / p.DT) - 1) out.at24 = { T, pH, Cl, Dc, Dcal, ef };
      if (i === Math.round(36 / p.DT) - 1) out.at36 = { T, pH, Cl, Dc, Dcal, ef };
      // flujos (Euler)
      const ingreso = Tcr / p.TRH, sed = T * p.tsed * ef;
      const inc = p.phCruda / p.TRH + Dcal * p.fAlc, desc = pH / p.TRH + Dc * p.fAc;
      const dosif = p.clDosis / p.TRH, cons = Cl * (1 / p.TRH + p.cDem * T);
      T += p.DT * (ingreso - sed); pH += p.DT * (inc - desc); Cl += p.DT * (dosif - cons);
    }
    m.apta = 100 * m.okSteps / n;
    out.m = m;
    return out;
  }

  /* Equilibrio calculado "a mano" (entradas = salidas): sirve para el error relativo */
  function equilibrio(Tc, over) {
    const p = Object.assign({}, BASE, over || {});
    const Dc = Tc * p.fdos;
    // pH: pHcr/TRH + gCal·(pHobj − pH)·fAlc = pH/TRH + Dc·fAc
    let pH = (p.phCruda / p.TRH + p.gCal * p.phObj * p.fAlc - Dc * p.fAc) / (1 / p.TRH + p.gCal * p.fAlc);
    if (pH > p.phObj) pH = p.phCruda - p.TRH * Dc * p.fAc;
    const T = (Tc / p.TRH) / (p.tsed * lookup(PH_COAG, pH));
    const Cl = (p.clDosis / p.TRH) / (1 / p.TRH + p.cDem * T);
    return { T, pH, Cl };
  }

  const ESCENARIOS = {
    E1: { nombre: 'E1 · Base', cambios: {} },
    E2: { nombre: 'E2 · Sin cal', cambios: { gCal: 0 } },
    E3: { nombre: 'E3 · Exceso de cloro', cambios: { clDosis: 3.0 } },
    E4: { nombre: 'E4 · Control reforzado', cambios: { gCal: 50, TRH: 6 } }
  };

  global.Modelo = { BASE, LIM, PH_COAG, lookup, simular, equilibrio, ESCENARIOS };
  if (typeof module !== 'undefined') module.exports = global.Modelo;
})(typeof window !== 'undefined' ? window : globalThis);
