/* =====================================================================
   MODELO DE POTABILIZACIÓN (copia exacta del .mdl de Vensim)
   Euler, DT = 1/64 h, 72 horas. Si cambias el modelo en Vensim,
   cambia también estos valores para que la presentación coincida.
   ===================================================================== */
(function (global) {
  const PH_COAG = [[5, .40], [5.5, .62], [6, .82], [6.5, .95], [7, 1], [7.5, .97], [8, .85], [8.5, .65], [9, .45]];
  const PH_CLORO = [[6, .97], [6.5, .91], [7, .76], [7.5, .50], [8, .24], [8.5, .09], [9, .03]];

  const BASE = {
    TRH: 4,            // Tiempo de retención hidráulica (h)
    Tbase: 60,         // Turbidez base del agua cruda (NTU)
    lluvia: 140,       // Incremento de turbidez por lluvia (NTU)
    ini: 24, dur: 12,  // Inicio y duración de la lluvia (h)
    fdos: 0.35,        // Factor de dosis de coagulante (mg/L por NTU)
    kcoag: 6,          // Constante de saturación del coagulante (mg/L)
    tsed: 5,           // Tasa máxima de sedimentación (1/h)
    colNTU: 2,         // Coliformes por unidad de turbidez
    kdes: 80,          // Constante de desinfección (L/(mg·h))
    clBase: 1.4,       // Dosis base de cloro (mg/L)
    gCl: 2,            // Ganancia de control de cloro
    clObj: 0.8,        // Cloro residual objetivo (mg/L)
    cDem: 0.045,       // Coeficiente de demanda por turbidez
    phCruda: 7.6,      // pH del agua cruda
    fAlc: 0.01,        // Factor de alcalinización
    gCal: 20,          // Ganancia de dosificación de cal (mg/L)
    phObj: 7.5,        // pH objetivo
    fAc: 0.0075,       // Factor de acidez del coagulante
    T0: 3.667, C0: 0.677, Cl0: 0.843, pH0: 7.206,  // valores iniciales
    FINAL: 72, DT: 0.015625
  };

  const LIM = { T: 5, C: 1, ClMin: 0.2, ClMax: 1.0, pHMin: 6.5, pHMax: 9.0 };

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
    let T = p.T0, C = p.C0, Cl = p.Cl0, pH = p.pH0;
    const out = { t: [], T: [], C: [], Cl: [], pH: [], Dc: [], Dcal: [], Dcl: [], Tcr: [], Ccr: [], ok: [], p };
    const m = { Tmax: -1e9, Cmax: -1e9, Clmin: 1e9, Clmax: -1e9, pHmin: 1e9, pHmax: -1e9, calMax: 0, clMaxDosis: 0, okSteps: 0, n };
    for (let i = 0; i < n; i++) {
      const t = i * p.DT;
      const pulse = (t >= p.ini && t < p.ini + p.dur) ? 1 : 0;
      const Tcr = p.Tbase + p.lluvia * pulse;
      const Dc = Tcr * p.fdos;
      const efic = Dc / (Dc + p.kcoag) * lookup(PH_COAG, pH);
      const Ccr = Tcr * p.colNTU;
      const fHOCl = lookup(PH_CLORO, pH);
      const Dcl = p.clBase + p.gCl * p.clObj * Math.max(0, 1 - Cl / p.clObj);
      const Dcal = p.gCal * Math.max(0, p.phObj - pH);
      const ok = T <= LIM.T && C < LIM.C && Cl >= LIM.ClMin && Cl <= LIM.ClMax && pH >= LIM.pHMin && pH <= LIM.pHMax;
      // métricas
      if (T > m.Tmax) m.Tmax = T; if (C > m.Cmax) m.Cmax = C;
      if (Cl < m.Clmin) m.Clmin = Cl; if (Cl > m.Clmax) m.Clmax = Cl;
      if (pH < m.pHmin) m.pHmin = pH; if (pH > m.pHmax) m.pHmax = pH;
      if (Dcal > m.calMax) m.calMax = Dcal; if (Dcl > m.clMaxDosis) m.clMaxDosis = Dcl;
      if (ok) m.okSteps++;
      if (i % every === 0) {
        out.t.push(t); out.T.push(T); out.C.push(C); out.Cl.push(Cl); out.pH.push(pH);
        out.Dc.push(Dc); out.Dcal.push(Dcal); out.Dcl.push(Dcl); out.Tcr.push(Tcr); out.Ccr.push(Ccr); out.ok.push(ok);
      }
      if (i === Math.round(24 / p.DT) - 1) out.at24 = { T, C, Cl, pH, Dc, Dcal, Dcl };
      if (i === Math.round(36 / p.DT) - 1) out.at36 = { T, C, Cl, pH };
      // flujos (Euler)
      const dT = Tcr / p.TRH - T * p.tsed * efic - T / p.TRH;
      const dC = Ccr / p.TRH - C * p.kdes * Cl * fHOCl - C / p.TRH;
      const dCl = Dcl / p.TRH - Cl * p.cDem * T - Cl / p.TRH;
      const dpH = (p.phCruda / p.TRH + Dcal * p.fAlc) - (pH / p.TRH + Dc * p.fAc);
      T += p.DT * dT; C += p.DT * dC; Cl += p.DT * dCl; pH += p.DT * dpH;
    }
    m.apta = 100 * m.okSteps / n;
    out.m = m;
    return out;
  }

  /* Equilibrio calculado "a mano" (todos los flujos igualados): sirve para el error relativo */
  function equilibrio(Tc, over) {
    const p = Object.assign({}, BASE, over || {});
    const Dc = Tc * p.fdos;
    let pH = 7;
    for (let k = 0; k < 2000; k++) {
      let nw = (p.phCruda / p.TRH + p.gCal * p.phObj * p.fAlc - Dc * p.fAc) / (1 / p.TRH + p.gCal * p.fAlc);
      if (nw > p.phObj) nw = p.phCruda - p.TRH * Dc * p.fAc;
      if (Math.abs(nw - pH) < 1e-13) { pH = nw; break; }
      pH = 0.5 * pH + 0.5 * nw;
    }
    const efic = Dc / (Dc + p.kcoag) * lookup(PH_COAG, pH);
    const T = (Tc / p.TRH) / (1 / p.TRH + p.tsed * efic);
    const a = 1 / p.TRH + p.cDem * T;
    let Cl = (p.clBase + p.gCl * p.clObj) / p.TRH / (a + p.gCl / p.TRH);
    if (Cl >= p.clObj) Cl = p.clBase / p.TRH / a;
    const C = (Tc * p.colNTU / p.TRH) / (1 / p.TRH + p.kdes * Cl * lookup(PH_CLORO, pH));
    return { T, C, Cl, pH };
  }

  const ESCENARIOS = {
    E1: { nombre: 'E1 · Base', cambios: {} },
    E2: { nombre: 'E2 · Sin cal', cambios: { gCal: 0 } },
    E3: { nombre: 'E3 · Exceso de cloro', cambios: { clBase: 3.0 } },
    E4: { nombre: 'E4 · Control reforzado', cambios: { gCal: 50, gCl: 6, TRH: 6, clBase: 1.6, clObj: 1.0 } }
  };

  global.Modelo = { BASE, LIM, PH_COAG, PH_CLORO, lookup, simular, equilibrio, ESCENARIOS };
  if (typeof module !== 'undefined') module.exports = global.Modelo;
})(typeof window !== 'undefined' ? window : globalThis);
