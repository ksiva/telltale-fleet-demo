/* Telltale engine: pure functions shared by the prototype (browser) and the document build (Node).
   Money is held in integer cents everywhere, never floats. Hours are held in tenths (0.1 h) as integers. */
(function (root) {
  'use strict';

  // ---------- money and hours ----------
  const fmtUSD = (cents) => {
    const neg = cents < 0; cents = Math.abs(Math.round(cents));
    const d = Math.floor(cents / 100), c = String(cents % 100).padStart(2, '0');
    return (neg ? '-' : '') + '$' + d.toLocaleString('en-US') + '.' + c;
  };
  const fmtH = (tenths) => (tenths / 10).toFixed(1);
  // cents * tenths-of-hour / 10, rounded half-up to the cent
  const mulRateHours = (rateCents, tenths) => Math.round(rateCents * tenths / 10);

  // ---------- SHA-256 (pure JS, same result in Node and browser) ----------
  function sha256(ascii) {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const bytes = [];
    const s = unescape(encodeURIComponent(ascii));
    for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 0xff);
    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const W = new Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < bytes.length; o += 64) {
      for (let t = 0; t < 16; t++) W[t] = (bytes[o+4*t]<<24)|(bytes[o+4*t+1]<<16)|(bytes[o+4*t+2]<<8)|bytes[o+4*t+3];
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(W[t-15],7)^rotr(W[t-15],18)^(W[t-15]>>>3);
        const s1 = rotr(W[t-2],17)^rotr(W[t-2],19)^(W[t-2]>>>10);
        W[t] = (W[t-16]+s0+W[t-7]+s1)|0;
      }
      let [a,b,c,d,e,f,g,h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(e,6)^rotr(e,11)^rotr(e,25), ch = (e&f)^(~e&g);
        const t1 = (h+S1+ch+K[t]+W[t])|0;
        const S0 = rotr(a,2)^rotr(a,13)^rotr(a,22), mj = (a&b)^(a&c)^(b&c);
        const t2 = (S0+mj)|0;
        h=g; g=f; f=e; e=(d+t1)|0; d=c; c=b; b=a; a=(t1+t2)|0;
      }
      H = [H[0]+a,H[1]+b,H[2]+c,H[3]+d,H[4]+e,H[5]+f,H[6]+g,H[7]+h].map(x=>x|0);
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  // ---------- immutable hours ledger ----------
  // canonical row text -> hash = sha256(prev_hash | canonical)
  const canon = (r) => [r.seq, r.tenant, r.asset, r.contract || '-', r.day, r.type, r.tenths, r.reverses || '-', r.evidence].join('|');
  function chainLedger(rows, genesis) {
    let prev = genesis || '0'.repeat(64);
    return rows.map(r => { const hash = sha256(prev + '|' + canon(r)); const out = Object.assign({}, r, { prev, hash }); prev = hash; return out; });
  }
  function verifyLedger(rows, genesis) {
    let prev = genesis || '0'.repeat(64);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.prev !== prev) return { ok: false, at: i, why: 'prev_hash does not match row ' + (i ? rows[i-1].seq : 'genesis') };
      const h = sha256(prev + '|' + canon(r));
      if (h !== r.hash) return { ok: false, at: i, why: 'row ' + r.seq + ' content changed after it was written' };
      prev = r.hash;
    }
    return { ok: true, at: -1, why: rows.length + ' rows verified' };
  }

  // ---------- rental rating engine (rented-out) ----------
  // contract: { dayRate, minTenths, otRate, standbyPct, weeklyCap, idleAllowTenths, weekendRule:'ot' }
  // day input: { date, dow, prodT, idleT, standby:bool, adjT }  (tenths)
  function rateWeek(contract, days, extras) {
    const lines = [];
    let daySum = 0, otTenths = 0, weekdayCount = 0;
    for (const d of days) {
      const prod = d.prodT + (d.adjT || 0);
      const idleBilled = Math.min(d.idleT, contract.idleAllowTenths);
      const idleExcluded = d.idleT - idleBilled;
      const billable = prod + idleBilled;
      const weekend = d.dow === 'Sat' || d.dow === 'Sun';
      let dayCharge = 0, ot = 0, basis;
      if (d.standby) {
        dayCharge = Math.round(contract.dayRate * contract.standbyPct / 100);
        basis = 'standby (client stop order) ' + contract.standbyPct + '% of day rate';
      } else if (weekend) {
        ot = billable; basis = 'weekend: all hours at overtime rate';
      } else {
        dayCharge = contract.dayRate;
        ot = Math.max(0, billable - contract.minTenths);
        basis = billable < contract.minTenths ? 'minimum ' + fmtH(contract.minTenths) + ' h applies' : 'day rate + overtime above ' + fmtH(contract.minTenths) + ' h';
      }
      if (!weekend) weekdayCount++;
      daySum += dayCharge; otTenths += ot;
      lines.push({ date: d.date, dow: d.dow, prod, idle: d.idleT, idleBilled, idleExcluded, billable, dayCharge, ot, basis, seqs: d.seqs || [] , adjT: d.adjT || 0, standby: !!d.standby});
    }
    const capApplied = contract.weeklyCap && daySum > contract.weeklyCap;
    const dayTotal = capApplied ? contract.weeklyCap : daySum;
    const otAmount = mulRateHours(contract.otRate, otTenths);
    const extrasTotal = (extras || []).reduce((s, e) => s + e.amount, 0);
    return { lines, daySum, capApplied, dayTotal, otTenths, otAmount, extras: extras || [], extrasTotal, total: dayTotal + otAmount + extrasTotal };
  }

  // ---------- supplier invoice reconciliation (rented-in) ----------
  function reconcile(inv, ledger) {
    const rows = inv.items.map(it => {
      const l = ledger[it.key];
      const billed = it.qty * it.rate, recorded = l.qty * it.rate;
      return { label: it.label, unit: it.unit, rate: it.rate, billedQty: it.qty, recQty: l.qty, billed, recorded, diff: billed - recorded, evidence: l.evidence };
    });
    const billed = rows.reduce((s, r) => s + r.billed, 0), recorded = rows.reduce((s, r) => s + r.recorded, 0);
    return { rows, billed, recorded, diff: billed - recorded };
  }
  // quantities in tenths for hours: helper for display
  // ---------- internal chargebacks ----------
  function chargebacks(entries) {
    // entries: { code, asset, kind:'prod'|'idle'|'rent', tenths?, rate?, amount? }
    const out = entries.map(e => Object.assign({}, e, { amount: e.amount != null ? e.amount : mulRateHours(e.rate, e.tenths) }));
    const byCode = {};
    for (const e of out) byCode[e.code] = (byCode[e.code] || 0) + e.amount;
    return { rows: out, byCode, total: out.reduce((s, e) => s + e.amount, 0) };
  }

  // ---------- alternative-plan engine ----------
  // option: { id, kind, title, tTenths (hours until task resumes, tenths), rental, haul, crewRate (cents/h), penalty, risk (0..100) }
  function scorePlans(options, w) {
    const live = options.filter(o => !o.excluded);
    const withCost = live.map(o => {
      const idleCrew = mulRateHours(o.crewRate, o.idleTenths);
      const total = o.rental + o.haul + idleCrew + o.penalty;
      return Object.assign({}, o, { idleCrew, total });
    });
    const tMax = Math.max(...withCost.map(o => o.tTenths));
    const cMax = Math.max(...withCost.map(o => o.total));
    const ws = w.time + w.cost + w.risk;
    const scored = withCost.map(o => {
      const nT = o.tTenths / tMax, nC = o.total / cMax, nR = o.risk / 100;
      const score = Math.round(100 * (1 - (w.time * nT + w.cost * nC + w.risk * nR) / ws));
      return Object.assign(o, { nT, nC, nR, score });
    }).sort((a, b) => b.score - a.score || a.total - b.total);
    return { ranked: scored, excluded: options.filter(o => o.excluded), tMax, cMax };
  }

  // ---------- productive / idle classifier (configurable rule) ----------
  // sample: { ign, rpm, speed, load, pto }  rule: { idleRpmMax, loadMin, speedMin, minIdleSec }
  function classify(s, rule) {
    if (!s.ign || s.rpm === 0) return 'off';
    if (s.quality && s.quality !== 'ok') return 'excluded';
    const working = s.pto || s.load >= rule.loadMin || s.speed >= rule.speedMin;
    return working ? 'productive' : 'idle';
  }

  // ---------- J1939 / OBD-II decoders ----------
  const hexBytes = (str) => str.replace(/[^0-9a-fA-F ]/g, ' ').trim().split(/\s+/).filter(Boolean).map(h => parseInt(h, 16));
  function parseId29(id) {
    const prio = (id >>> 26) & 0x7, edp = (id >>> 25) & 1, dp = (id >>> 24) & 1, pf = (id >>> 16) & 0xff, ps = (id >>> 8) & 0xff, sa = id & 0xff;
    const pdu1 = pf < 240;
    const pgn = (edp << 17) | (dp << 16) | (pf << 8) | (pdu1 ? 0 : ps);
    return { prio, edp, dp, pf, ps, sa, pdu1, da: pdu1 ? ps : 0xff, pgn };
  }
  // value status per SAE J1939-71 ranges
  function status(raw, nBytes) {
    if (nBytes === 1) return raw <= 0xFA ? 'ok' : raw === 0xFE ? 'error' : raw === 0xFF ? 'n/a' : 'reserved';
    if (nBytes === 2) return raw <= 0xFAFF ? 'ok' : (raw >= 0xFE00 && raw <= 0xFEFF) ? 'error' : raw >= 0xFF00 ? 'n/a' : 'reserved';
    return raw <= 0xFAFFFFFF ? 'ok' : (raw >>> 24) === 0xFE ? 'error' : (raw >>> 24) === 0xFF ? 'n/a' : 'reserved';
  }
  const le = (b, i, n) => { let v = 0; for (let k = n - 1; k >= 0; k--) v = v * 256 + (b[i + k] || 0); return v; };
  // signal table: pgn -> [ {spn, name, byte (1-based), n, scale, offset, unit} ]
  const J1939 = {
    61443: { name: 'EEC2 Electronic Engine Controller 2', sig: [{ spn: 92, name: 'Engine percent load at current speed', byte: 3, n: 1, scale: 1, offset: 0, unit: '%' }] },
    61444: { name: 'EEC1 Electronic Engine Controller 1', sig: [{ spn: 513, name: 'Actual engine percent torque', byte: 3, n: 1, scale: 1, offset: -125, unit: '%' }, { spn: 190, name: 'Engine speed', byte: 4, n: 2, scale: 0.125, offset: 0, unit: 'rpm' }] },
    65253: { name: 'HOURS Engine Hours, Revolutions', sig: [{ spn: 247, name: 'Engine total hours of operation', byte: 1, n: 4, scale: 0.05, offset: 0, unit: 'h' }] },
    65262: { name: 'ET1 Engine Temperature 1', sig: [{ spn: 110, name: 'Engine coolant temperature', byte: 1, n: 1, scale: 1, offset: -40, unit: '°C' }] },
    65263: { name: 'EFL/P1 Engine Fluid Level/Pressure 1', sig: [{ spn: 100, name: 'Engine oil pressure', byte: 4, n: 1, scale: 4, offset: 0, unit: 'kPa' }] },
    65266: { name: 'LFE1 Fuel Economy (Liquid)', sig: [{ spn: 183, name: 'Engine fuel rate', byte: 1, n: 2, scale: 0.05, offset: 0, unit: 'L/h' }] },
    65276: { name: 'DD1 Dash Display 1', sig: [{ spn: 96, name: 'Fuel level 1', byte: 2, n: 1, scale: 0.4, offset: 0, unit: '%' }] },
    65265: { name: 'CCVS1 Cruise Control/Vehicle Speed 1', sig: [{ spn: 84, name: 'Wheel-based vehicle speed', byte: 2, n: 2, scale: 1 / 256, offset: 0, unit: 'km/h' }] },
    65217: { name: 'VDHR High Resolution Vehicle Distance', sig: [{ spn: 917, name: 'High resolution total vehicle distance', byte: 1, n: 4, scale: 0.005, offset: 0, unit: 'km' }] },
    65271: { name: 'VEP1 Vehicle Electrical Power 1', sig: [{ spn: 168, name: 'Battery potential / power input 1', byte: 5, n: 2, scale: 0.05, offset: 0, unit: 'V' }] },
    65110: { name: 'AT1T1I Aftertreatment 1 DEF Tank 1 Info', sig: [{ spn: 1761, name: 'DEF tank 1 level', byte: 1, n: 1, scale: 0.4, offset: 0, unit: '%' }] }
  };
  const LAMP = ['off', 'on', 'error', 'n/a'];
  function decodeDM1(b) {
    const lamps = { MIL: LAMP[(b[0] >> 6) & 3], RSL: LAMP[(b[0] >> 4) & 3], AWL: LAMP[(b[0] >> 2) & 3], PL: LAMP[b[0] & 3] };
    const dtcs = [];
    for (let i = 2; i + 3 < b.length; i += 4) {
      const spn = b[i] | (b[i + 1] << 8) | ((b[i + 2] >> 5) << 16), fmi = b[i + 2] & 0x1f, cm = b[i + 3] >> 7, oc = b[i + 3] & 0x7f;
      if (spn === 0 && fmi === 0) continue;
      if (b[i] === 0xff && b[i + 1] === 0xff) continue;
      dtcs.push({ spn, fmi, oc, cm });
    }
    return { lamps, dtcs };
  }
  const FMI = { 0: 'data valid but above normal range, most severe', 1: 'data valid but below normal range, most severe', 2: 'data erratic, intermittent or incorrect', 3: 'voltage above normal or shorted high', 4: 'voltage below normal or shorted low', 5: 'current below normal or open circuit', 7: 'mechanical system not responding', 9: 'abnormal update rate', 15: 'data valid but above normal range, least severe', 16: 'data valid but above normal range, moderately severe', 17: 'data valid but below normal range, least severe', 18: 'data valid but below normal range, moderately severe', 31: 'condition exists' };
  const SPN_NAMES = { 110: 'Engine coolant temperature', 100: 'Engine oil pressure', 190: 'Engine speed', 1761: 'DEF tank level', 168: 'Battery potential', 96: 'Fuel level', 3364: 'DEF quality' };
  function decodeJ1939(idHex, dataHex) {
    const id = parseInt(idHex, 16), b = hexBytes(dataHex), h = parseId29(id);
    const out = { id: h, bytes: b, pgnName: null, signals: [], dm1: null, note: '' };
    if (h.pgn === 65226) { out.pgnName = 'DM1 Active Diagnostic Trouble Codes'; out.dm1 = decodeDM1(b); out.dm1.dtcs.forEach(d => { d.spnName = SPN_NAMES[d.spn] || 'manufacturer / other SPN'; d.fmiText = FMI[d.fmi] || 'see J1939-73 FMI table'; }); return out; }
    if (h.pgn === 60416) { out.pgnName = 'TP.CM Transport Protocol connection management'; const ctl = b[0]; out.note = (ctl === 32 ? 'BAM' : ctl === 16 ? 'RTS' : 'control ' + ctl) + ': ' + le(b, 1, 2) + ' bytes in ' + b[3] + ' packets for PGN ' + le(b, 5, 3); return out; }
    if (h.pgn === 60160) { out.pgnName = 'TP.DT Transport Protocol data transfer'; out.note = 'packet ' + b[0] + ' of a multi-packet message; reassembled per source address before decoding'; return out; }
    const def = J1939[h.pgn];
    if (!def) { out.pgnName = h.pgn >= 0xFF00 && h.pgn <= 0xFFFF ? 'Proprietary B (manufacturer-specific)' : h.pgn === 0xEF00 ? 'Proprietary A' : 'not in this demo table'; out.note = 'kept raw; decoded later by a manufacturer decoder profile'; return out; }
    out.pgnName = def.name;
    for (const s of def.sig) {
      const raw = le(b, s.byte - 1, s.n), st = status(raw, s.n);
      out.signals.push({ spn: s.spn, name: s.name, raw, rawHex: raw.toString(16).toUpperCase(), status: st, value: st === 'ok' ? +(raw * s.scale + s.offset).toFixed(3) : null, unit: s.unit, rule: (s.scale === 1 ? 'raw' : 'raw × ' + (s.scale === 1/256 ? '1/256' : s.scale)) + (s.offset ? ' ' + (s.offset < 0 ? '− ' + (-s.offset) : '+ ' + s.offset) : '') });
    }
    return out;
  }
  const OBD = {
    0x04: { name: 'Calculated engine load', f: (A) => A * 100 / 255, unit: '%', n: 1 },
    0x05: { name: 'Engine coolant temperature', f: (A) => A - 40, unit: '°C', n: 1 },
    0x0C: { name: 'Engine speed', f: (A, B) => (256 * A + B) / 4, unit: 'rpm', n: 2 },
    0x0D: { name: 'Vehicle speed', f: (A) => A, unit: 'km/h', n: 1 },
    0x1F: { name: 'Run time since engine start', f: (A, B) => 256 * A + B, unit: 's', n: 2 },
    0x2F: { name: 'Fuel tank level input', f: (A) => A * 100 / 255, unit: '%', n: 1 },
    0x42: { name: 'Control module voltage', f: (A, B) => (256 * A + B) / 1000, unit: 'V', n: 2 },
    0x5E: { name: 'Engine fuel rate', f: (A, B) => (256 * A + B) / 20, unit: 'L/h', n: 2 }
  };
  function decodeOBD(idHex, dataHex) {
    const b = hexBytes(dataHex); // ISO-TP single frame: [PCI len][0x41][PID][A][B]...
    const len = b[0] & 0x0f, mode = b[1], pid = b[2];
    const out = { id: idHex.toUpperCase(), pciLen: len, mode, pid, name: null, value: null, unit: '', note: '' };
    if (mode === 0x41 && (pid === 0x00 || pid === 0x20 || pid === 0x40)) {
      const bits = le([b[6], b[5], b[4], b[3]], 0, 4); const sup = [];
      for (let i = 0; i < 32; i++) if ((b[3 + (i >> 3)] >> (7 - (i & 7))) & 1) sup.push('0x' + (pid + i + 1).toString(16).toUpperCase().padStart(2, '0'));
      out.name = 'Supported PIDs ' + (pid + 1).toString(16).toUpperCase() + '-' + (pid + 32).toString(16).toUpperCase(); out.value = sup.join(' '); out.note = 'bitmask: discovery runs once per vehicle, polling only what the ECU reports'; return out;
    }
    if (mode === 0x43) { out.name = 'Mode 03 stored DTCs'; const codes = []; for (let i = 3; i + 1 < b.length; i += 2) { const A = b[i], B = b[i + 1]; if (!A && !B) continue; codes.push('PCBU'[A >> 6] + ((A >> 4) & 3) + (A & 0xf).toString(16).toUpperCase() + B.toString(16).toUpperCase().padStart(2, '0')); } out.value = codes.join(', ') || 'none'; return out; }
    const def = OBD[pid];
    if (mode !== 0x41 || !def) { out.name = 'not in this demo table'; return out; }
    out.name = def.name; out.value = +def.f(b[3], b[4]).toFixed(2); out.unit = def.unit; return out;
  }

  // ---------- alert rule back-test (deterministic synthetic history) ----------
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // returns idle episodes for 7 days x N assets: { day, asset, startMin, durMin }
  function idleHistory(nAssets, seed) {
    const rnd = mulberry32(seed || 42), eps = [];
    for (let day = 0; day < 7; day++) for (let a = 0; a < nAssets; a++) {
      const n = (day === 2 || day === 3) ? Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 6);
      for (let k = 0; k < n; k++) { const startMin = 360 + Math.floor(rnd() * 660); const durMin = Math.max(2, Math.round(-Math.log(1 - rnd()) * 14)); eps.push({ day, asset: a, startMin, durMin }); }
    }
    return eps.sort((x, y) => x.day - y.day || x.asset - y.asset || x.startMin - y.startMin);
  }
  function backtest(eps, rule) {
    // rule: { minMin, cooldownMin, dedupe:bool, schedule:[startMin,endMin], suppressAssets:Set }
    const perDay = [0, 0, 0, 0, 0, 0, 0], raw = [0, 0, 0, 0, 0, 0, 0];
    const lastFire = {};
    let costCents = 0;
    for (const e of eps) {
      if (e.durMin < rule.minMin) continue;
      if (rule.schedule && (e.startMin < rule.schedule[0] || e.startMin > rule.schedule[1])) continue;
      if (rule.suppress && rule.suppress.has(e.asset)) continue;
      raw[e.day]++;
      const key = e.day + ':' + e.asset, t = e.startMin;
      if (rule.dedupe && lastFire[key] != null && t - lastFire[key] < rule.cooldownMin) continue;
      lastFire[key] = t; perDay[e.day]++;
      costCents += Math.round(e.durMin * rule.idleRateCents / 60);
    }
    return { perDay, raw, total: perDay.reduce((a, b) => a + b, 0), rawTotal: raw.reduce((a, b) => a + b, 0), costCents };
  }

  const api = { fmtUSD, fmtH, mulRateHours, sha256, canon, chainLedger, verifyLedger, rateWeek, reconcile, chargebacks, scorePlans, classify, parseId29, decodeJ1939, decodeOBD, J1939, idleHistory, backtest, status };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TT = api;
})(this);
