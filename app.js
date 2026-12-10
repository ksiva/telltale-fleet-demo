/* Telltale prototype: one file of views over the shared engine (engine.js) and demo data (data.js). */
(function () {
  'use strict';
  const D = window.DEMO, T = window.TT, CAT = window.CAT, $ = (s, r) => (r || document).querySelector(s);
  const f = T.fmtUSD, h1 = (t) => T.fmtH(t);
  const ICON = {
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/></svg>',
    asset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 17h11l2-6h3l2 6"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M6 17V9h6l2 2"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2Z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
    plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h10M4 12h16M4 18h7"/><circle cx="18" cy="6" r="2"/><circle cx="15" cy="18" r="2"/></svg>',
    bill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
    dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/></svg>',
    chip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>',
    trace: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16M4 12h16M4 19h10"/><path d="m16 17 2 2 4-4"/></svg>',
    portal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
  };
  const NAV = [['map', 'Live map', 'map'], ['asset', 'Asset', 'asset'], ['alerts', 'Alerts', 'bell'], ['plans', 'Plans', 'plan'], ['billing', 'Billing', 'bill'], ['logistics', 'Logistics', 'truck'], ['dash', 'Dashboards', 'dash'], ['mobile', 'Mobile', 'phone'], ['decoder', 'Decoder', 'chip'], ['trace', 'Brief trace', 'trace']];
  const ROLES = { fleet: 'Fleet manager', project: 'Project manager', dispatch: 'Dispatcher', operator: 'Operator', finance: 'Finance', admin: 'Administrator', customer: 'Customer · Harlow Paving' };

  const S = {
    view: 'map', role: 'fleet', zoom: 1, center: [500, 320], f: { project: 'all', cls: 'all', status: 'all' }, sel: 'EX-214', alert: 'AL-9902', atab: 'inbox', btab: 'invoice', w: { time: 40, cost: 40, risk: 20 }, chosen: null,
    contract: Object.assign({}, D.rentalContract), ledger: T.chainLedger(D.ledgerRows), ledgerHi: null, verify: null, play: 0.64, tick: 0, dl: 'DL-5526', dtab: 'fleet',
    rule: { minMin: 20, cooldownMin: 60, dedupe: true, maint: true, sched: true }, idle: { loadMin: 20, speedMin: 1, minIdle: 2 },
    dec: { mode: 'j1939', id: '18FECA00', data: '14 FF 6E 00 00 01 FF FF' }, acked: {}, audit: {}
  };
  const eps = T.idleHistory(12, 42);
  const asset = (id) => D.assets.find(a => a.id === id);
  const site = (id) => D.sites.find(s => s.id === id);
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2800); };
  const ticks = (vals, hi) => { const mx = Math.max(...vals); return '<svg width="84" height="30" viewBox="0 0 84 30">' + vals.map((v, i) => `<rect x="${i * 7}" y="${30 - Math.max(2, v / mx * 28)}" width="4" height="${Math.max(2, v / mx * 28)}" rx="1.5" fill="${i === vals.length - 1 ? (hi || '#0E1013') : '#D3D7DC'}"/>`).join('') + '</svg>'; };

  // ---------- shell ----------
  function shell() {
    const cust = S.role === 'customer';
    const nav = cust ? [['portal', 'Portal', 'portal']] : NAV;
    if (cust) S.view = 'portal'; else if (S.view === 'portal') S.view = 'map';
    const open = D.alerts.filter(a => a.state !== 'resolved' && !S.acked[a.id] && a.sev !== 'info').length;
    $('#rail').innerHTML = `<div class="logo"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 3 2 20h20L12 3Z" fill="#0E1013"/><rect x="11" y="9" width="2" height="6" rx="1" fill="#D6F23A"/><circle cx="12" cy="17.2" r="1.2" fill="#D6F23A"/></svg></div>` +
      nav.map(([v, l, i]) => `<button data-nav="${v}" class="${S.view === v ? 'on' : ''}">${ICON[i]}<span>${l}</span>${v === 'alerts' && open ? `<b class="badge">${open}</b>` : ''}</button>`).join('') + '<div class="sp"></div>';
    $('#top').innerHTML = `<h1>${titleOf(S.view)}</h1><span class="ten">${cust ? 'Harlow Paving · customer portal' : D.tenant.name + ' · demo data, fictitious'}</span><div class="grow"></div>
      <span class="pill"><span class="dot live"></span>Live · 5 s updates</span><span class="pill" title="MapLibre offline pack">Offline pack: 4 sites</span><span class="pill">${D.NOW}</span>
      <select class="role" id="role">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${S.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
    render();
  }
  const titleOf = (v) => ({ map: 'Live map', asset: 'Asset · EX-214', alerts: 'Alerts', plans: 'Alternative-plan engine', billing: 'Billing and ledger', logistics: 'Delivery and logistics', dash: 'Dashboards', mobile: 'Mobile apps', decoder: 'J1939 / OBD-II decoder', trace: 'Brief trace', portal: 'Customer portal' })[v];
  function render() {
    const v = $('#view'); v.className = 'view' + (S.view === 'map' ? ' full' : '');
    v.innerHTML = ({ map: vMap, asset: vAsset, alerts: vAlerts, plans: vPlans, billing: vBilling, logistics: vLogistics, dash: vDash, mobile: vMobile, decoder: vDecoder, trace: vTrace, portal: vPortal })[S.view]();
    if (S.view === 'map') drawMap();
  }

  // ---------- live map ----------
  const STAT = { working: 'Working', idle: 'Idle', off: 'Off', alert: 'Alert', transit: 'In transit' };
  const SCOL = { working: '#8DB000', idle: '#E79A0E', off: '#A9AFB7', alert: '#E2412B', transit: '#2C6BE0' };
  const visible = () => D.assets.filter(a => (S.f.project === 'all' || site(a.site).project === S.f.project) && (S.f.cls === 'all' || a.cls === S.f.cls) && (S.f.status === 'all' || a.status === S.f.status));
  function vMap() {
    const vis = visible(), cnt = (st) => D.assets.filter(a => a.status === st).length;
    const classes = [...new Set(D.assets.map(a => a.cls))];
    return `<div class="mapwrap"><div class="mlist">
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">${['working', 'idle', 'alert', 'transit', 'off'].map(s => `<button class="chip ${S.f.status === s ? 'on' : ''}" data-fs="${s}"><span class="sw st-${s}" style="display:inline-block;width:8px;height:8px;margin-right:5px"></span>${STAT[s]} ${cnt(s)}</button>`).join('')}</div>
      <div class="row" style="gap:6px;margin-bottom:8px"><select class="role" data-fp style="flex:1;min-width:0"><option value="all">All projects</option>${D.projects.map(p => `<option value="${p.id}" ${S.f.project === p.id ? 'selected' : ''}>${p.id} ${p.name}</option>`).join('')}</select>
      <select class="role" data-fc style="flex:1;min-width:0"><option value="all">All classes</option>${classes.map(c => `<option ${S.f.cls === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div class="muted" style="margin:6px 0">${vis.length} of ${D.assets.length} assets · ${D.tenant.assetsOnPlan} on plan</div>
      <div class="alist">${vis.map(a => `<div class="it ${S.sel === a.id ? 'on' : ''}" data-sel="${a.id}"><span class="sw st-${a.status}"></span><b>${a.id}</b><span class="ink2" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${a.cls}${a.own !== 'owned' ? ' · ' + a.own : ''}</span><span class="muted">${a.site}</span></div>`).join('')}</div></div>
      <div class="mcanvas"><svg id="msvg" viewBox="0 0 1000 640" preserveAspectRatio="xMidYMid meet"></svg><div class="attr">Map data © OpenStreetMap contributors · tiles OpenFreeMap · sites, routes and clearances are demo data</div>
        <div class="mapctl"><span class="pill dark">${S.zoom < 1.4 ? 'Clustered by jobsite' : 'Street detail'}</span><span class="pill">Geofences 4</span><span class="pill amber">TR-17 off planned route +9 min</span></div>
        <div class="mapctl2"><button data-zoom="1.6">+</button><button data-zoom="0.625">−</button><button data-zoom="0">⌂</button></div>
        <div class="legend">${Object.keys(STAT).map(s => `<span><i class="sw st-${s}"></i>${STAT[s]}</span>`).join('')}<span><i style="width:14px;border-top:2px dashed #8DB000"></i>geofence</span></div>
        <div class="playback"><div class="row"><b>Route playback · TR-17</b><span class="muted">pipe delivery DL-5526</span><div class="grow"></div><span id="pbt" class="mono"></span></div>
        <input type="range" min="0" max="1000" value="${S.play * 1000}" id="pb"><div id="pbn" class="ink2" style="font-size:12px"></div></div></div>
      <div class="mside" id="mside">${assetCard(S.sel)}</div></div>`;
  }
  function liveTel(a) {
    const k = S.tick, j = (n) => ((Math.sin(k * 1.7 + n) + 1) / 2);
    if (a.id === 'EX-214') return { rpm: 1100 + Math.round(j(1) * 40) * 2, cool: 107 + Math.round(j(2) * 2), fuel: 41.2, rate: 9.8 + Math.round(j(3) * 4) / 10, hours: 6184.2, batt: 27.6, def: 23.2, oil: 296, load: 38 };
    if (['dozer', 'excavator', 'loader', 'crane', 'generator'].includes(a.cls) && a.status !== 'off') return { rpm: a.status === 'idle' ? 820 + Math.round(j(1) * 10) * 2 : 1450 + Math.round(j(1) * 80), cool: 86 + Math.round(j(2) * 3), fuel: 64, rate: a.status === 'idle' ? 3.1 : 14.6, hours: a.meter / 10, batt: 27.9, def: 71.6, oil: 420, load: a.status === 'idle' ? 8 : 61 };
    return null;
  }
  function assetCard(id) {
    const a = asset(id), t = liveTel(a), s = site(a.site);
    const day = a.id === 'EX-214' ? [31, 10, 6] : a.status === 'working' ? [38, 6, 3] : a.status === 'idle' ? [12, 21, 14] : [0, 0, 47];
    const idleCost = Math.round(a.idleRate * day[1] / 10);
    const tile = (k, v, u, pgn, bad) => `<div class="c ${bad ? 'bad' : ''}"><div class="k">${k}</div><div class="v">${v}<span class="muted" style="font-size:12px"> ${u}</span></div><div class="k mono" style="font-size:10px;white-space:nowrap">${pgn.replace(' · ', ' ')}</div></div>`;
    return `<div class="tile"><div class="row"><span class="sev ${a.status === 'alert' ? 'critical' : 'info'}">${STAT[a.status]}</span><span class="muted">${a.own}</span><div class="grow"></div><span class="muted">${a.device}</span></div>
      <div style="font-size:20px;font-weight:600;margin-top:6px">${a.id}</div><div class="ink2">${a.name}</div><div class="muted">${s.name} · ${s.project} · operator ${a.id === 'EX-214' ? 'M. Okafor (BLE badge B-2231)' : 'assigned by schedule'}</div>
      <div class="sp8"></div><div class="row muted" style="font-size:11.5px"><span>Today since 06:00</span><div class="grow"></div><span>idle cost <b style="color:var(--ink)">${f(idleCost)}</b></span></div>
      <div class="bar" style="height:10px;margin:4px 0"><i style="width:${day[0] / 47 * 100}%;background:var(--accent-d)"></i><i style="width:${day[1] / 47 * 100}%;background:var(--amber)"></i><i style="width:${day[2] / 47 * 100}%;background:#D3D7DC"></i></div>
      <div class="row muted" style="font-size:11.5px"><span>productive ${h1(day[0])} h</span><span>idle ${h1(day[1])} h</span><span>off ${h1(day[2])} h</span></div></div><div class="sp14"></div>
      ${t ? `<div class="tel">${tile('Engine speed', t.rpm, 'rpm', 'PGN 61444 · SPN 190')}${tile('Coolant', t.cool, '°C', 'PGN 65262 · SPN 110', t.cool >= 105)}${tile('Engine hours', t.hours.toFixed(1), 'h', 'PGN 65253 · SPN 247')}${tile('Fuel rate', t.rate.toFixed(1), 'L/h', 'PGN 65266 · SPN 183')}${tile('Fuel level', t.fuel.toFixed(1), '%', 'PGN 65276 · SPN 96')}${tile('DEF level', t.def.toFixed(1), '%', 'PGN 65110 · SPN 1761', t.def < 15)}${tile('Battery', t.batt.toFixed(1), 'V', 'PGN 65271 · SPN 168')}${tile('Engine load', t.load, '%', 'PGN 61443 · SPN 92')}</div>`
        : `<div class="tile muted">${a.device}: position, ignition/motion and battery only. ${a.cls === 'tool' || a.cls === 'attachment' ? 'Seen by the nearest gateway or phone over BLE.' : ''}</div>`}
      <div class="sp14"></div><div class="row"><button class="btn dark" data-nav="asset">Open asset</button>${a.status === 'alert' ? '<button class="btn red" data-nav="plans">Alternative plans</button>' : ''}</div>`;
  }
  const pathD = (pts) => 'M' + pts.map(p => p.join(',')).join(' L');
  function along(pts, t) { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; } let x = t * L; for (let i = 0; i < seg.length; i++) { if (x <= seg[i]) { const r = x / seg[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r]; } x -= seg[i]; } return pts[pts.length - 1]; }
  function drawMap() {
    const z = S.zoom, w = 1000 / z, hgt = 640 / z, c = S.center, svg = $('#msvg'); if (!svg) return;
    svg.setAttribute('viewBox', `${c[0] - w / 2} ${c[1] - hgt / 2} ${w} ${hgt}`);
    const k = 1 / Math.sqrt(z);
    let g = `<rect x="-500" y="-500" width="2000" height="1640" fill="#F2F3F0"/><image href="basemap.jpg" x="-500" y="-320" width="2000" height="1280" preserveAspectRatio="none"/>`;
    for (const r of D.roads) g += `<path d="${pathD(r.pts)}" fill="none" stroke="${r.truck ? '#F2D94E' : '#B9C0C8'}" stroke-opacity="${r.truck ? .85 : .7}" stroke-width="${r.w * k}" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (z >= 1.4) g += D.roads.map(r => `<text font-size="${9 * k}" fill="#6B727B"><textPath href="#rp_${r.id}" startOffset="30%">${r.name}</textPath></text>`).join('') + D.roads.map(r => `<path id="rp_${r.id}" d="${pathD(r.pts)}" fill="none"/>`).join('');
    for (const s of D.sites) g += `<polygon points="${s.poly.map(p => p.join(',')).join(' ')}" fill="rgba(214,242,58,.16)" stroke="#8DB000" stroke-width="${1.6 * k}" stroke-dasharray="${6 * k} ${4 * k}"/><text x="${s.poly[0][0] + 2}" y="${s.poly[0][1] - 6 * k}" font-size="${11 * k}" font-weight="600" fill="#3D4A00" stroke="#fff" stroke-width="${3 * k}" paint-order="stroke">${s.name}</text>`;
    const lb = D.lowBridge; g += `<g transform="translate(${lb.xy[0]},${lb.xy[1]}) scale(${k})"><rect x="-13" y="-10" width="26" height="20" rx="4" fill="#fff" stroke="#E2412B" stroke-width="2"/><text y="4" text-anchor="middle" font-size="9" font-weight="700" fill="#E2412B">${lb.clearance.replace(' ', '')}</text></g>`;
    g += `<g transform="translate(${D.batchPlant.xy[0]},${D.batchPlant.xy[1]}) scale(${k})"><rect x="-8" y="-8" width="16" height="16" fill="#0E1013"/><text x="12" y="4" font-size="10" fill="#4A5058">Batch plant</text></g>`;
    // TR-17 route playback
    g += `<path d="${pathD(D.routePlanned)}" fill="none" stroke="#0E1013" stroke-width="${2 * k}" stroke-dasharray="${2 * k} ${5 * k}" opacity=".5"/>`;
    g += `<path d="${pathD(D.routeActual)}" fill="none" stroke="#E2412B" stroke-width="${3.2 * k}" stroke-linecap="round"/>`;
    const p = along(D.routeActual, S.play);
    // assets
    const vis = visible();
    if (z < 1.4) {
      for (const s of D.sites) {
        const in_ = vis.filter(a => a.site === s.id && !['TR-17', 'MX-05', 'PU-11'].includes(a.id)); if (!in_.length) continue;
        const R = 22 * k, C = 2 * Math.PI * R; let off = 0;
        const segs = ['working', 'idle', 'alert', 'transit', 'off'].map(st => { const n = in_.filter(a => a.status === st).length; const len = n / in_.length * C; const o = `<circle r="${R}" fill="none" stroke="${SCOL[st]}" stroke-width="${6 * k}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90)"/>`; off += len; return n ? o : ''; }).join('');
        g += `<g class="cl" data-cl="${s.id}" transform="translate(${s.c[0]},${s.c[1]})" style="cursor:pointer"><circle r="${R + 6 * k}" fill="#fff" opacity=".95"/>${segs}<text y="${6 * k}" text-anchor="middle" font-size="${17 * k}" font-weight="600" fill="#0E1013">${in_.length}</text></g>`;
      }
    }
    for (const a of vis) {
      const moving = ['TR-17', 'MX-05', 'PU-11'].includes(a.id);
      if (z < 1.4 && !moving) continue;
      const xy = a.id === 'TR-17' ? p : a.id === 'MX-05' ? along(D.pathMX, (S.tick % 12) / 12) : a.id === 'PU-11' ? along(D.pathPU, (S.tick % 10) / 10) : a.xy;
      const r = (a.id === S.sel ? 9 : 7) * k;
      g += `<g data-sel="${a.id}" transform="translate(${xy[0]},${xy[1]})" style="cursor:pointer">${a.status === 'alert' ? `<circle r="${r * 2.2}" fill="#E2412B" opacity=".18"><animate attributeName="r" values="${r * 1.2};${r * 2.6};${r * 1.2}" dur="2s" repeatCount="indefinite"/></circle>` : ''}<circle r="${r}" fill="${SCOL[a.status]}" stroke="${a.id === S.sel ? '#0E1013' : '#fff'}" stroke-width="${2.2 * k}"/>${z >= 1.6 || moving ? `<text x="${r + 3 * k}" y="${4 * k}" font-size="${10 * k}" font-weight="600" fill="#0E1013" paint-order="stroke" stroke="#fff" stroke-width="${3 * k}">${a.id}</text>` : ''}</g>`;
    }
    svg.innerHTML = g;
    // playback text
    const tmin = 9 * 60 + 35 + Math.round(S.play * 43), hh = String(Math.floor(tmin / 60)).padStart(2, '0'), mm = String(tmin % 60).padStart(2, '0');
    if ($('#pbt')) $('#pbt').textContent = hh + ':' + mm;
    if ($('#pbn')) $('#pbn').innerHTML = S.play < 0.18 ? 'Departed batch plant 09:35 with 6 × 1200 mm pipe · planned via Route 9 (truck route)' : S.play < 0.7 ? '<b style="color:var(--red)">Route deviation 09:46</b>: took Kestrel Rd shortcut · rail bridge 4.1 m ahead, load height 3.8 m passes the clearance check · ETA 11:18 (+9 min), customer notified' : 'Entering Northgate geofence · arrival recorded on entry, POD on the driver app';
  }

  // ---------- asset ----------
  function vAsset() {
    const a = asset('EX-214');
    const readings = [
      ['10:41:55', 'PGN 65262 SPN 110', '94', '108 °C', 'ok'], ['10:41:55', 'PGN 61444 SPN 190', '22C0', '1,112 rpm', 'ok'], ['10:41:50', 'PGN 61443 SPN 92', '26', '38 %', 'ok'],
      ['10:41:50', 'PGN 65276 SPN 96', '67', '41.2 %', 'ok'], ['10:41:45', 'PGN 65266 SPN 183', 'C4', '9.8 L/h', 'ok'], ['10:41:40', 'PGN 65263 SPN 100', 'FF', '—', 'n/a (0xFF): not sent by this ECU'],
      ['10:41:40', 'PGN 65271 SPN 168', '228', '27.6 V', 'ok'], ['10:40:12', 'PGN 65253 SPN 247', '1E324', '6,184.2 h', 'ok'], ['10:39:58', 'PGN 65262 SPN 110', 'FE', '—', 'error (0xFE): excluded'],
      ['10:38:02', 'GPS fix', 'hdop 9.4', '—', 'poor fix: position not used for geofence']
    ];
    // classifier demo samples (5 s readings condensed)
    const samples = [[1, 1120, 0, 41, 0], [1, 1100, 0, 12, 0], [1, 790, 0, 6, 0], [1, 1380, 2, 18, 0], [1, 1450, 0, 55, 1], [1, 800, 0, 9, 0], [0, 0, 0, 0, 0], [1, 1300, 4, 22, 0]];
    const cls = samples.map(s => T.classify({ ign: s[0], rpm: s[1], speed: s[2], load: s[3], pto: s[4] }, S.idle));
    const prod = cls.filter(c => c === 'productive').length, idl = cls.filter(c => c === 'idle').length;
    const tl = [['06:00', 'off', 2], ['06:12', 'productive', 9], ['07:05', 'idle', 3], ['07:25', 'productive', 12], ['08:40', 'idle', 4], ['09:05', 'productive', 10], ['10:05', 'idle', 3], ['10:25', 'alert', 3]];
    const tot = tl.reduce((s, x) => s + x[2], 0);
    return `<div class="row" style="align-items:flex-end"><div><p class="h2">EX-214 · CAT 336 excavator</p><p class="lede">Owned · Northgate Stormwater (P-2207) · operator M. Okafor · J1939 tracker on the diagnostic connector (listen-only), 5 s while moving</p></div><div class="grow"></div><span class="pill red">Critical: coolant 108 °C</span></div>
    <div class="grid g4">${[['6,184.2 h', 'engine hours (PGN 65253)', [5, 6, 7, 6, 8, 7, 9]], ['4 h 13 m', 'site time today', [6, 7, 7, 8, 7, 8, 8]], ['3.1 h / 1.0 h', 'productive / idle today', [5, 6, 5, 7, 6, 7, 6]], ['$42.00', 'idle cost today at $42.00/h', [3, 5, 4, 6, 5, 4, 4]]].map((k, i) => `<div class="tile kpi ${i === 3 ? 'acc' : ''}"><div class="row"><div><div class="n">${k[0]}</div><div class="l">${k[1]}</div></div><div class="grow"></div>${ticks(k[2])}</div></div>`).join('')}</div><div class="sp14"></div>
    <div class="tile"><h3>Today, state by state <span class="sub">from 5 s telemetry, rule set v14</span></h3><div class="bar" style="height:26px;border-radius:8px">${tl.map(x => `<i title="${x[0]} ${x[1]}" style="width:${x[2] / tot * 100}%;background:${x[1] === 'productive' ? 'var(--accent-d)' : x[1] === 'idle' ? 'var(--amber)' : x[1] === 'alert' ? 'var(--red)' : '#D3D7DC'};border-right:2px solid #fff"></i>`).join('')}</div><div class="row muted" style="justify-content:space-between;font-size:11px;margin-top:4px">${tl.map(x => `<span>${x[0]}</span>`).join('')}<span>now</span></div></div><div class="sp14"></div>
    <div class="grid g2"><div class="tile"><h3>Productive vs idle rule <span class="sub">configurable per class, versioned, replayable on history</span></h3>
      <div class="rb"><label>Off</label><div>ignition off or engine speed 0</div>
      <label>Productive</label><div>engine on and (load ≥ <input type="number" data-idle="loadMin" value="${S.idle.loadMin}" style="width:58px"> % or ground speed ≥ <input type="number" data-idle="speedMin" value="${S.idle.speedMin}" style="width:52px"> km/h or hydraulic PTO active)</div>
      <label>Idle</label><div>engine on otherwise; spells under <input type="number" data-idle="minIdle" value="${S.idle.minIdle}" style="width:52px"> min count as productive</div>
      <label>Excluded</label><div>readings flagged n/a, error, out of range or stale never enter hours or billing</div></div><hr class="l">
      <div class="row" style="gap:6px;flex-wrap:wrap">${cls.map((c, i) => `<span class="pill ${c === 'productive' ? 'acc' : c === 'idle' ? 'amber' : ''}" title="load ${samples[i][3]}% speed ${samples[i][2]} km/h pto ${samples[i][4]}">${c}</span>`).join('')}</div>
      <p class="muted" style="margin:8px 0 0">Sample of 8 readings → ${prod} productive, ${idl} idle. Saving creates rule v15; the last 30 days are recomputed into new asset states, and changed hours reach the ledger as ADJUST rows, never edits.</p></div>
    <div class="tile"><h3>Raw readings <span class="sub">kept as received, with quality flags</span></h3><table class="t"><tr><th>Time</th><th>Source</th><th>Raw</th><th>Value</th><th>Quality</th></tr>${readings.map(r => `<tr><td class="mono">${r[0]}</td><td>${r[1]}</td><td class="mono">${r[2]}</td><td>${r[3]}</td><td class="${r[4] === 'ok' ? 'ok' : ''}" style="${r[4] === 'ok' ? '' : 'color:var(--red)'}">${r[4]}</td></tr>`).join('')}</table></div></div><div class="sp14"></div>
    <div class="grid g3"><div class="tile"><h3>Maintenance</h3><table class="t"><tr><td>500 h service</td><td class="r">due at 6,200 h · <b>15.8 h left</b></td></tr><tr><td>Pre-start inspection</td><td class="r ok">passed 06:08</td></tr><tr><td>Open work order</td><td class="r">WO-6120 coolant (from AL-9902)</td></tr><tr><td>Thorough examination (lifting)</td><td class="r">valid to 02 Mar 2027</td></tr></table></div>
    <div class="tile"><h3>Commercial</h3><table class="t"><tr><td>Ownership</td><td class="r">owned · internal rate $95.00/h</td></tr><tr><td>Idle rate</td><td class="r">$42.00/h (fuel, wear, operator)</td></tr><tr><td>Charged to</td><td class="r">P-2207 · 31-2300 Excavation</td></tr><tr><td>Operating cost MTD</td><td class="r">$7,412.60</td></tr></table></div>
    <div class="tile"><h3>Operator and devices</h3><table class="t"><tr><td>Operator</td><td class="r">M. Okafor · badge B-2231</td></tr><tr><td>Excavator ticket</td><td class="r">expires 14 Jan 2027</td></tr><tr><td>Tracker</td><td class="r">J1939 + GNSS, fw 4.12, 7 % data used</td></tr><tr><td>Attachment</td><td class="r">AT-41 breaker, BLE seen 10:41</td></tr></table></div></div>`;
  }

  // ---------- alerts ----------
  function vAlerts() {
    return `<div class="row" style="margin-bottom:14px"><div class="seg">${[['inbox', 'Inbox'], ['rules', 'Rule builder'], ['catalogue', 'Catalogue'], ['delivery', 'Delivery health']].map(([k, l]) => `<button class="${S.atab === k ? 'on' : ''}" data-atab="${k}">${l}</button>`).join('')}</div><div class="grow"></div><span class="muted">Critical: acknowledge + escalation · High: reminders · Info: daily summary</span></div>` +
      ({ inbox: alertInbox, rules: alertRules, catalogue: alertCatalogue, delivery: alertDelivery })[S.atab]();
  }
  function alertInbox() {
    const a = D.alerts.find(x => x.id === S.alert), acked = S.acked[a.id] || a.state === 'acknowledged';
    const audit = [['10:31:02', 'created from 4 events (dedupe key EX-214:SPN110:FMI0)'], ['10:31:04', 'push delivered to operator, receipt 3.1 s'], ['10:36:05', 'escalated to site supervisor (no ack in 5 min)']].concat(S.audit[a.id] || []);
    return `<div class="alwrap"><div class="col">${D.alerts.map(x => `<div class="acard ${x.sev === 'critical' ? 'crit' : ''} ${x.id === S.alert ? 'on' : ''}" data-alert="${x.id}"><div class="row"><span class="sev ${x.sev}">${x.sev}</span><span class="muted">${x.group} · ${x.asset} · ${x.t}</span><div class="grow"></div>${S.acked[x.id] || x.state === 'acknowledged' ? '<span class="pill green">acked</span>' : x.state === 'resolved' ? '<span class="pill">resolved</span>' : ''}</div><div class="ttl">${x.title}</div><div class="row"><span class="cost">${x.cost ? f(x.cost) : '—'}</span><span class="muted">${x.cost ? 'estimated cost' : ''}</span></div></div>`).join('')}</div>
    <div class="col"><div class="tile"><div class="row"><span class="sev ${a.sev}">${a.sev}</span><span class="muted">${a.id} · ${a.group} · ${a.asset} · ${a.t}${a.grouped ? ' · ' + a.grouped + ' events grouped' : ''}</span></div><p class="h2" style="margin:8px 0 12px">${a.title}</p>
      <div class="three"><div><div class="lab">What happened</div>${a.what}</div><div class="cost"><div class="lab">Estimated cost</div><div style="font-size:24px;font-weight:600">${a.cost ? f(a.cost) : '—'}</div><div style="font-size:12px">${a.costBasis}</div></div><div><div class="lab">Recommended action</div>${a.action}</div></div>
      <div class="sp14"></div><div class="row" style="flex-wrap:wrap"><button class="btn ${acked ? '' : 'dark'}" data-ack="${a.id}">${acked ? 'Acknowledged' : 'Acknowledge'}</button><button class="btn" data-toast="Assigned to J. Ortiz (fleet manager); comment thread opened">Assign</button><button class="btn" data-toast="Snoozed 30 min; Critical alerts re-fire if the value worsens">Snooze 30 min</button><button class="btn" data-toast="Comment added to audit history">Comment</button><button class="btn" data-toast="Resolution needs a reason; the alert stays in reports">Resolve</button>${a.plans ? '<button class="btn acc" data-nav="plans">Open alternative plans</button>' : ''}</div></div>
      ${a.ladder ? `<div class="grid g2"><div class="tile ladder"><h3>Escalation ladder <span class="sub">policy engine_critical v3</span></h3>${a.ladder.map((s, i) => { const st = acked ? (i < 2 ? 'done' : 'cancel') : i < 2 ? 'done' : i === 2 ? 'now' : ''; return `<div class="st ${st}"><span class="b"></span><div><b>${s[0]}</b><div class="muted">${st === 'cancel' ? 'cancelled by acknowledgment' : s[2]}</div></div><span class="mono muted">${s[1]}</span></div>`; }).join('')}<p class="muted" style="margin:6px 0 0">Quiet hours do not apply to Critical safety alerts. Recipient language and time zone come from each person's profile.</p></div>
      <div class="tile"><h3>Audit history <span class="sub">append-only</span></h3>${audit.map(r => `<div class="row" style="padding:4px 0;border-bottom:1px solid var(--line)"><span class="mono muted">${r[0]}</span><span>${r[1]}</span></div>`).join('')}</div></div>` : ''}</div></div>`;
  }
  function alertRules() {
    const r = S.rule;
    const bt = T.backtest(eps, { minMin: r.minMin, cooldownMin: r.cooldownMin, dedupe: r.dedupe, schedule: r.sched ? [360, 1140] : null, suppress: r.maint ? new Set([3]) : null, idleRateCents: 4300 });
    const mx = Math.max(...bt.raw, 1), days = ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'];
    const dd = ['03', '04', '05', '06', '07', '08', '09'];
    return `<div class="grid g2"><div class="tile"><h3>Rule: excessive idling <span class="sub">no-code, versioned, tenant-scoped</span></h3><div class="rb">
      <label>When</label><div>Engine on and classified <b>idle</b> continuously for more than <input type="number" data-rule="minMin" value="${r.minMin}" style="width:60px"> min</div>
      <label>Scope</label><div><span class="pill">Excavators</span> <span class="pill">Dozers</span> <span class="pill">Loaders</span> · all sites (12 assets)</div>
      <label>Schedule</label><div><label><input type="checkbox" data-rulec="sched" ${r.sched ? 'checked' : ''}> only in work hours 06:00–19:00 (site time zone)</label></div>
      <label>Severity</label><div><span class="sev high">High</span> · reminder every 30 min until resolved</div>
      <label>Recipients</label><div>Site supervisor (push) → fleet manager after 60 min · quiet hours respected</div>
      <label>Noise</label><div><label><input type="checkbox" data-rulec="dedupe" ${r.dedupe ? 'checked' : ''}> dedupe per asset with cooldown</label> <input type="number" data-rule="cooldownMin" value="${r.cooldownMin}" style="width:60px"> min</div>
      <label>Suppress</label><div><label><input type="checkbox" data-rulec="maint" ${r.maint ? 'checked' : ''}> assets with an open maintenance work order</label></div>
      <label>Message</label><div class="muted">"{asset} idling {duration} at {site}. Cost {duration × idle rate}. Shut down or reassign."</div></div></div>
      <div class="tile"><h3>Back-test on the last 7 days <span class="sub">before the rule goes live</span></h3>
      <div class="row" style="gap:22px"><div class="kpi"><div class="n">${bt.total}</div><div class="l">alerts it would have sent</div></div><div class="kpi"><div class="n">${(bt.total / 7).toFixed(1)}</div><div class="l">per day</div></div><div class="kpi"><div class="n">${f(bt.costCents)}</div><div class="l">idle cost it covers</div></div></div>
      <div class="bt">${bt.raw.map((v, i) => `<div class="b"><i style="height:${v / mx * 90}px"><u style="height:${bt.perDay[i] / mx * 90}px"></u></i>${days[i]} ${dd[i]}</div>`).join('')}</div>
      <div class="row muted" style="font-size:12px;margin-top:6px"><span><i class="sw" style="display:inline-block;background:var(--ink)"></i> matching events ${bt.rawTotal}</span><span><i class="sw" style="display:inline-block;background:var(--accent)"></i> alerts after dedupe, cooldown and suppression ${bt.total}</span></div>
      <p class="muted">Change the threshold or cooldown and the history replays at once, so managers see alert volume before people get paged. A rule saves as a new version; the evaluator picks it up within one evaluation window.</p></div></div>
      <div class="sp14"></div><div class="tile"><h3>Same rule as stored <span class="sub">JSON in alert_rules, validated against a schema</span></h3><div class="code">{ <span class="k">"event"</span>: "asset_state", <span class="k">"when"</span>: { "state": "idle", "for_s": ${r.minMin * 60} },
  <span class="k">"scope"</span>: { "classes": ["excavator","dozer","loader"], "sites": "*" },
  <span class="k">"schedule"</span>: ${r.sched ? '{ "days": "mon-sun", "from": "06:00", "to": "19:00", "tz": "site" }' : 'null'},
  <span class="k">"severity"</span>: "high", <span class="k">"remind_every_s"</span>: 1800,
  <span class="k">"dedupe"</span>: ${r.dedupe ? `{ "key": "{asset}:idle", "cooldown_s": ${r.cooldownMin * 60} }` : 'null'}, <span class="k">"suppress"</span>: ${r.maint ? '["open_work_order"]' : '[]'},
  <span class="k">"escalation"</span>: [{ "role": "site_supervisor", "after_s": 0, "channels": ["push"] }, { "role": "fleet_manager", "after_s": 3600, "channels": ["push","email"] }],
  <span class="k">"cost"</span>: "duration_h * asset.idle_rate", <span class="k">"action"</span>: "Shut down or reassign" }</div></div>`;
  }
  function alertCatalogue() {
    const n = CAT.reduce((s, g) => s + g.items.length, 0);
    return `<p class="lede">${n} alert types from section 8 of the brief, each with a default severity, its signal source, how cost is estimated and the default action. Every value is editable per tenant in the rule builder.</p><div class="grid g3">${CAT.map(g => `<div class="tile"><h3>${g.group} <span class="sub">${g.items.length}</span></h3><div class="muted" style="font-size:11.5px;margin:-4px 0 8px">cost: ${g.cost}</div>${g.items.map(i => `<div class="row" style="padding:4px 0;border-bottom:1px solid var(--line);align-items:flex-start"><span class="sev ${i[1] === 'C' ? 'critical' : i[1] === 'H' ? 'high' : 'info'}" style="min-width:22px;text-align:center">${i[1]}</span><div><b>${i[0]}</b><div class="muted" style="font-size:11.5px">${i[2]} → ${i[3]}</div></div></div>`).join('')}</div>`).join('')}</div>`;
  }
  function alertDelivery() {
    const hist = [2, 5, 9, 14, 19, 16, 11, 8, 6, 4, 3, 2, 2, 1, 1, 1, 0, 1];
    return `<div class="grid g4">${[['21 s', 'p95 device event → receipt, Critical + High, 24 h'], ['99.96 %', 'notifications with a delivery receipt'], ['3', 'in retry (backoff 5 s, 15 s, 45 s)'], ['0', 'in the failed-event queue · on-call paged above 0 for 2 min']].map((k, i) => `<div class="tile kpi ${i === 0 ? 'acc' : ''}"><div class="n">${k[0]}</div><div class="l">${k[1]}</div></div>`).join('')}</div><div class="sp14"></div>
    <div class="grid g2"><div class="tile"><h3>Latency histogram <span class="sub">target p95 ≤ 60 s</span></h3><svg viewBox="0 0 520 170" width="100%">${hist.map((v, i) => `<rect x="${i * 28 + 10}" y="${140 - v * 6.5}" width="20" height="${v * 6.5}" rx="4" fill="${i * 5 + 5 > 60 ? '#E2412B' : i === 4 ? '#D6F23A' : '#0E1013'}"/>`).join('')}<line x1="${12 * 28 + 6}" y1="0" x2="${12 * 28 + 6}" y2="145" stroke="#E2412B" stroke-dasharray="4 3"/><text x="${12 * 28 + 10}" y="12" font-size="11" fill="#E2412B">60 s</text>${[0, 4, 8, 12, 16].map(i => `<text x="${i * 28 + 10}" y="160" font-size="10" fill="#8A9099">${i * 5} s</text>`).join('')}</svg></div>
    <div class="tile"><h3>Path and budget</h3><table class="t">${[['Tracker → gateway', 'report on event or every 5 s', '≤ 5 s'], ['Decode + normalise', 'Go gateway, idempotent event id', '≤ 1 s'], ['Rule evaluation', 'JetStream consumer, Redis windows', '≤ 2 s after the condition holds'], ['Alert upsert + dedupe', 'Postgres, unique open dedupe key', '≤ 0.5 s'], ['Notify', 'push / SMS / voice / email, idempotency key', '≤ 5 s to provider'], ['Receipt or fallback', 'no receipt in 20 s → next channel', 'typical 10–25 s total']].map(r => `<tr><td><b>${r[0]}</b><div class="muted">${r[1]}</div></td><td class="r mono">${r[2]}</td></tr>`).join('')}</table></div></div>`;
  }

  // ---------- plans ----------
  function vPlans() {
    const res = T.scorePlans(D.planOptions, S.w), I = D.incident;
    return `<div class="tile" style="background:var(--red-bg)"><div class="row"><span class="sev critical">incident</span><span class="muted">${I.alert} · ${I.asset} coolant 108 °C, derating · 10:31</span><div class="grow"></div><span class="muted">7 candidates checked · 3 removed by hard filters</span></div>
      <p class="h2" style="margin:6px 0 2px">Task at risk: ${I.task}</p><div class="ink2">Due ${I.due} · late penalty ${f(I.penaltyPerDay)}/day · pipe gang of 6 waiting at ${f(I.crewRate)}/h</div></div><div class="sp14"></div>
      <div class="tile"><div class="grid g3">${[['time', 'Time until the task resumes'], ['cost', 'Total cost exposure'], ['risk', 'Delivery risk']].map(([k, l]) => `<div><div class="row"><span class="ink2">${l}</span><div class="grow"></div><b>${S.w[k]}</b></div><input class="w" type="range" min="0" max="100" value="${S.w[k]}" data-w="${k}"></div>`).join('')}</div>
      <div class="muted" style="margin-top:6px">score = 100 × (1 − (w<sub>t</sub>·T/T<sub>max</sub> + w<sub>c</sub>·C/C<sub>max</sub> + w<sub>r</sub>·R) / (w<sub>t</sub> + w<sub>c</sub> + w<sub>r</sub>)) · T<sub>max</sub> ${h1(res.tMax)} h · C<sub>max</sub> ${f(res.cMax)} · weights are per tenant</div></div><div class="sp14"></div>
      <div class="grid g4">${res.ranked.map((o, i) => `<div class="plan ${i === 0 ? 'best' : ''}"><div class="row"><span class="rank" style="${i === 0 ? 'background:var(--accent);padding:2px 6px;border-radius:6px' : ''}">#${i + 1} · ${o.kind}</span><div class="grow"></div><span class="score">${o.score}</span></div>
        <div style="font-weight:600;margin:4px 0">${o.title}</div><div class="muted" style="font-size:12px;min-height:48px">${o.detail}</div>
        <table class="t" style="margin-top:6px"><tr><td>Task resumes in</td><td class="r">${h1(o.tTenths)} h</td></tr><tr><td>Rental cost</td><td class="r">${f(o.rental)}</td></tr><tr><td>Haul / delivery</td><td class="r">${f(o.haul)}</td></tr><tr><td>Idle crew (${h1(o.idleTenths)} h)</td><td class="r">${f(o.idleCrew)}</td></tr><tr><td>Penalty exposure</td><td class="r">${f(o.penalty)}</td></tr><tr class="tot"><td>Total exposure</td><td class="r">${f(o.total)}</td></tr></table>
        <div class="sp8"></div><button class="btn ${S.chosen === o.id ? 'acc' : i === 0 ? 'dark' : ''}" style="width:100%" data-choose="${o.id}">${S.chosen === o.id ? 'Selected' : 'Select this plan'}</button></div>`).join('')}</div><div class="sp14"></div>
      <div class="grid g2"><div class="tile"><h3>Removed by hard filters <span class="sub">shown, so planners see why</span></h3>${res.excluded.map(o => `<div class="row" style="padding:5px 0;border-bottom:1px solid var(--line)"><b>${o.title}</b><div class="grow"></div><span class="pill red">${o.excluded}</span></div>`).join('')}</div>
      <div class="tile"><h3>Decision record <span class="sub">stored with candidates, weights and who chose</span></h3>${S.chosen ? decision(res.ranked.find(o => o.id === S.chosen)) : '<p class="muted">Select a plan: the choice, the weights and the operational updates are written to plan_runs and the audit log, and the changes go to dispatch, the operator app and the schedule.</p>'}</div></div>`;
  }
  function decision(o) {
    const lines = o.id === 'A' ? ['Dispatch LB-02 lowboy: Harbor Yard → Northgate gate 2 via Route 9 + Northgate link (avoids Kestrel Rd bridge, 4.1 m < 4.4 m load)', 'Delivery DL-5530 created; ETA 12:30 shared with site', 'Operator M. Okafor reassigned to EX-207 on arrival', 'Work order WO-6120 for EX-214; mechanic ETA 11:30', 'Schedule: T3 still due Fri 17:00; customer update not needed']
      : o.id === 'D' ? ['Pipe gang moved to backfill T2 from 11:15', 'T3 moved to Fri 07:00; delay notice drafted for the client (penalty exposure $3,000.00)', 'Work order WO-6120 for EX-214'] : ['Rental request sent to vendor with PO draft', 'Delivery booked to Northgate gate 2', 'Rented-in contract created; hours ledger starts at delivery'];
    return `<div class="code"><span class="c">10:44:02</span> plan ${o.id} selected by J. Ortiz · score ${o.score} · weights ${S.w.time}/${S.w.cost}/${S.w.risk}\n${lines.map((l, i) => `<span class="c">10:44:0${3 + i}</span> ${l}`).join('\n')}</div>`;
  }

  // ---------- billing ----------
  function vBilling() {
    return `<div class="row" style="margin-bottom:14px"><div class="seg">${[['invoice', 'Rental invoice (rented-out)'], ['ledger', 'Hours ledger'], ['recon', 'Supplier reconciliation (rented-in)'], ['charge', 'Chargebacks'], ['platform', 'Platform billing']].map(([k, l]) => `<button class="${S.btab === k ? 'on' : ''}" data-btab="${k}">${l}</button>`).join('')}</div><div class="grow"></div><button class="btn sm" data-toast="Exported to QuickBooks Online (journal + invoice), with ledger seq references">Export: QuickBooks · Xero · Sage · CSV</button></div>` + ({ invoice: bInvoice, ledger: bLedger, recon: bRecon, charge: bCharge, platform: bPlatform })[S.btab]();
  }
  function bInvoice() {
    const c = S.contract, w = T.rateWeek(c, D.rentalWeek, D.rentalExtras);
    const fld = (k, l, money) => `<div class="field"><label>${l}</label><input type="number" step="${money ? '0.01' : '0.1'}" data-c="${k}" data-money="${money ? 1 : 0}" value="${money ? (c[k] / 100).toFixed(2) : (k.endsWith('Tenths') ? c[k] / 10 : c[k])}"></div>`;
    return `<div class="grid" style="grid-template-columns:300px 1fr"><div class="tile"><h3>Contract ${c.id} <span class="sub">${c.customer} · ${c.asset} 30 t excavator</span></h3><div class="col">${fld('dayRate', 'Day rate ($)', 1)}${fld('minTenths', 'Minimum billable hours per day', 0)}${fld('otRate', 'Overtime rate above the minimum ($/h)', 1)}${fld('standbyPct', 'Standby (client stop order), % of day rate', 0)}${fld('weeklyCap', 'Weekly rate: cap on Mon–Fri day charges ($)', 1)}${fld('idleAllowTenths', 'Idle rule: billable idle hours per day', 0)}</div>
      <p class="muted" style="font-size:12px">Saturday and Sunday: all hours at the overtime rate. Edit any term and the week re-rates from the same ledger rows. Extensions create a new contract version.</p></div>
      <div class="tile"><h3>Invoice draft INV-O-1188 <span class="sub">week 49 · 30 Nov – 05 Dec 2026 · rule set v14</span></h3><table class="t"><tr><th>Day</th><th class="r">Productive</th><th class="r">Idle (billed)</th><th class="r">Billable h</th><th>Basis</th><th class="r">Day charge</th><th class="r">OT h</th><th>Evidence</th></tr>
      ${w.lines.map(l => `<tr><td>${l.date}</td><td class="r">${h1(l.prod)}${l.adjT ? ` <span class="muted">(${h1(l.prod - l.adjT)} − ${h1(-l.adjT)})</span>` : ''}</td><td class="r">${h1(l.idle)} (${h1(l.idleBilled)})</td><td class="r">${h1(l.billable)}</td><td class="muted">${l.basis}</td><td class="r">${f(l.dayCharge)}</td><td class="r">${h1(l.ot)}</td><td>${l.seqs.map(s => `<a href="#" data-seq="${s}">#${s}</a>`).join(' ')}</td></tr>`).join('')}
      <tr><td colspan="5">Day charges ${f(w.daySum)}${w.capApplied ? ', capped at the weekly rate' : ''}</td><td class="r">${f(w.dayTotal)}</td><td></td><td></td></tr>
      <tr><td colspan="5">Overtime ${h1(w.otTenths)} h × ${f(c.otRate)}</td><td class="r">${f(w.otAmount)}</td><td></td><td>#3101 #3103 #3105 #3106</td></tr>
      ${w.extras.map(e => `<tr><td colspan="5">${e.label}</td><td class="r">${f(e.amount)}</td><td></td><td>${e.evidence}</td></tr>`).join('')}
      <tr class="tot"><td colspan="5">Invoice total before tax</td><td class="r">${f(w.total)}</td><td></td><td></td></tr></table>
      <div class="row" style="margin-top:10px"><span class="muted">Idle above ${h1(c.idleAllowTenths)} h/day is reported to the customer but not billed: ${h1(w.lines.reduce((s, l) => s + l.idleExcluded, 0))} h this week.</span><div class="grow"></div><button class="btn" data-toast="Customer sees the same lines and evidence in the portal">Preview in customer portal</button><button class="btn dark" data-toast="Approved by J. Ortiz; invoice locked, export queued">Approve and send</button></div></div></div>`;
  }
  function bLedger() {
    const v = S.verify;
    return `<div class="tile"><div class="row"><h3 style="margin:0">Hours ledger · EX-230 on RC-2041 <span class="sub">append-only · SHA-256 chain per tenant</span></h3><div class="grow"></div>
      <button class="btn" data-verify>Verify chain</button><button class="btn red" data-tamper>Simulate an edit to #3103</button><button class="btn" data-restore>Restore</button><button class="btn acc" data-adjust>Add adjustment</button></div>
      ${v ? `<div class="pill ${v.ok ? 'green' : 'red'}" style="margin:10px 0">${v.ok ? '✓ ' : '✕ '}${v.why}</div>` : '<div class="sp8"></div>'}
      <table class="t"><tr><th>Seq</th><th>Day</th><th>Type</th><th class="r">Hours</th><th>Evidence</th><th>prev_hash → hash</th></tr>${S.ledger.map((r, i) => `<tr class="${S.ledgerHi === r.seq ? 'sel' : ''} ${v && !v.ok && v.at === i ? 'broken' : ''}"><td class="mono">${r.seq}</td><td>${r.day}</td><td><span class="tag ${r.type}">${r.type}</span></td><td class="r">${r.tenths > 0 ? '+' : ''}${h1(r.tenths)}</td><td>${r.evidence}${r.reverses ? ` <span class="muted">· reverses #${r.reverses}</span>` : ''}</td><td class="hash">${r.prev.slice(0, 8)} → ${r.hash.slice(0, 8)}</td></tr>`).join('')}</table>
      <p class="muted">The application role has no UPDATE or DELETE on this table; a trigger computes each hash from the previous row. Corrections are ADJUST rows with a reason and an approver. A nightly job re-walks every chain and raises an alert on any break. "Simulate an edit" changes a row the way a direct database write would, so verification shows exactly where the chain breaks.</p></div>`;
  }
  function bRecon() {
    const r = T.reconcile(D.supplierInvoice, D.supplierLedger), si = D.supplierInvoice;
    return `<div class="grid" style="grid-template-columns:1fr 340px"><div class="tile"><h3>${si.id} · ${si.vendor} <span class="sub">${si.asset} dozer · ${si.contract} · ${si.period}</span></h3><table class="t"><tr><th>Item</th><th class="r">Rate</th><th class="r">Billed</th><th class="r">Ledger</th><th class="r">Billed $</th><th class="r">Recorded $</th><th class="r">Difference</th></tr>
      ${r.rows.map(x => `<tr class="${x.diff ? 'bad' : ''}"><td>${x.label}</td><td class="r">${f(x.rate)}/${x.unit}</td><td class="r">${x.billedQty}</td><td class="r">${x.recQty}</td><td class="r">${f(x.billed)}</td><td class="r">${f(x.recorded)}</td><td class="r">${f(x.diff)}</td></tr>`).join('')}
      <tr class="tot"><td colspan="4">Total</td><td class="r">${f(r.billed)}</td><td class="r">${f(r.recorded)}</td><td class="r" style="color:var(--red)">${f(r.diff)}</td></tr></table>
      <div class="sp8"></div>${r.rows.map(x => `<div class="muted" style="font-size:12px">• <b style="color:var(--ink)">${x.label}:</b> ${x.evidence}</div>`).join('')}</div>
      <div class="col"><div class="tile kpi" style="background:var(--red-bg)"><div class="n" style="color:var(--red)">${f(r.diff)}</div><div class="l">overbilled on ${si.id}</div></div>
      <div class="tile"><h3>Commitments on rented-in machines</h3><table class="t"><tr><td>DZ-31 · Brennan</td><td class="r">off-rent 09 Dec</td></tr><tr><td>CR-03 · crane</td><td class="r" style="color:var(--red)">172 / 180 h</td></tr><tr><td>EX-121 · 9 t</td><td class="r">idle 2 days · $310/day</td></tr><tr><td>MX-05 · mixer</td><td class="r">per load</td></tr></table></div>
      <button class="btn dark" data-toast="Dispute DS-204 opened with the evidence pack (PDF + CSV of ledger rows)">Open dispute with evidence</button></div></div>`;
  }
  function bCharge() {
    const c = T.chargebacks(D.chargebackEntries);
    return `<div class="grid" style="grid-template-columns:1fr 340px"><div class="tile"><h3>Chargebacks to P-2207 Northgate Stormwater <span class="sub">week 49 · owned at internal rates, rented-in at reconciled actual cost</span></h3><table class="t"><tr><th>Cost code</th><th>Asset</th><th>Basis</th><th class="r">Hours</th><th class="r">Rate</th><th class="r">Amount</th></tr>${c.rows.map(x => `<tr><td>${x.code}</td><td>${x.asset}</td><td>${x.kind}</td><td class="r">${x.tenths ? h1(x.tenths) : '—'}</td><td class="r">${x.rate ? f(x.rate) : '—'}</td><td class="r">${f(x.amount)}</td></tr>`).join('')}<tr class="tot"><td colspan="5">Total equipment cost charged</td><td class="r">${f(c.total)}</td></tr></table></div>
      <div class="col">${Object.entries(c.byCode).map(([k, v]) => `<div class="tile"><div class="row"><span>${k}</span><div class="grow"></div><b>${f(v)}</b></div><div class="bar" style="margin-top:8px"><i style="width:${v / c.total * 100}%;background:var(--ink)"></i></div></div>`).join('')}<div class="tile"><h3>Project profitability (to date)</h3><table class="t"><tr><td>Earned value</td><td class="r">$268,400.00</td></tr><tr><td>Equipment cost</td><td class="r">$84,912.30</td></tr><tr><td>Idle cost inside it</td><td class="r" style="color:var(--red)">$3,180.00</td></tr><tr class="tot"><td>Equipment as % of earned value</td><td class="r">31.6 %</td></tr></table></div></div></div>`;
  }
  function bPlatform() {
    return `<div class="grid g3">${[['Starter', 'per tracked asset / month', 'live map, engine hours, alerts, 1 project admin'], ['Fleet', 'per asset / month + usage (SMS, voice, AEMP pulls)', 'rentals, ledger billing, logistics, alternative plans', 1], ['Enterprise', 'annual, volume tiers', 'SSO, OEM and AEMP integrations, data export API, SLA']].map(p => `<div class="tile ${p[3] ? 'kpi acc' : ''}"><h3>${p[0]} ${p[3] ? '<span class="pill dark">current plan</span>' : ''}</h3><div class="ink2">${p[1]}</div><p>${p[2]}</p></div>`).join('')}</div><div class="sp14"></div>
      <div class="grid g2"><div class="tile"><h3>Plan limits <span class="sub">enforced in the API; 80 % and 100 % raise "subscription limit"</span></h3>${[['Tracked assets', 214, 300], ['Users', 46, 60], ['SMS + voice this month', 1830, 2500], ['AEMP 2.0 feeds', 2, 5]].map(x => `<div style="margin:8px 0"><div class="row"><span>${x[0]}</span><div class="grow"></div><b>${x[1]} / ${x[2]}</b></div><div class="bar" style="margin-top:4px"><i style="width:${x[1] / x[2] * 100}%;background:${x[1] / x[2] > 0.7 ? 'var(--amber)' : 'var(--ink)'}"></i></div></div>`).join('')}</div>
      <div class="tile"><h3>Invoices and payment status</h3><table class="t"><tr><th>Invoice</th><th>Period</th><th class="r">Amount</th><th>Status</th></tr><tr><td>SUB-2612</td><td>Dec 2026</td><td class="r">$4,066.00</td><td><span class="pill amber">retry 2 of 4 · card declined</span></td></tr><tr><td>SUB-2611</td><td>Nov 2026</td><td class="r">$3,980.50</td><td><span class="pill green">paid</span></td></tr><tr><td>SUB-2610</td><td>Oct 2026</td><td class="r">$3,912.00</td><td><span class="pill green">paid</span></td></tr></table><p class="muted" style="font-size:12px">Amounts are demo figures; pricing is the client's decision. Payment webhooks are processed once (idempotency key = provider event id).</p></div></div>`;
  }

  // ---------- logistics ----------
  function vLogistics() {
    const cols = [['planned', 'Planned / suggested', ['suggested']], ['enroute', 'En route', ['en route', 'off route']], ['delivered', 'Delivered (POD)', ['delivered']], ['exception', 'Exceptions', ['rejected part']]];
    const d = D.deliveries.find(x => x.id === S.dl);
    return `<div class="grid" style="grid-template-columns:1fr 380px"><div class="kan" style="grid-template-columns:repeat(4,1fr)">${cols.map(c => { const items = D.deliveries.filter(x => c[2].includes(x.status)); return `<div><div class="colh"><span>${c[1]}</span><span>${items.length}</span></div>${items.map(x => `<div class="dcard ${S.dl === x.id ? 'on' : ''}" data-dl="${x.id}"><div class="row"><b>${x.id}</b><div class="grow"></div><span class="pill ${x.status === 'off route' || x.status === 'rejected part' ? 'red' : x.status === 'delivered' ? 'green' : ''}">${x.status}</span></div><div style="margin:4px 0">${x.what}</div><div class="muted">${x.truck} → ${x.to}</div><div class="muted">ETA ${x.eta} · ${x.qty}</div></div>`).join('')}</div>`; }).join('')}</div>
      <div class="tile"><h3>${d.id} · ${d.what}</h3><div class="muted">${d.customer} · ${d.truck} → ${d.to}</div><div class="sp8"></div>
      <div class="bar" style="height:10px"><i style="width:${d.status === 'delivered' || d.status === 'rejected part' ? 100 : d.status === 'suggested' ? 5 : 68}%;background:${d.status === 'off route' ? 'var(--red)' : 'var(--ink)'}"></i></div><div class="row muted" style="justify-content:space-between;font-size:11px;margin-top:3px"><span>dispatched</span><span>loaded</span><span>en route</span><span>arrived</span><span>POD</span></div>
      <table class="t" style="margin-top:10px"><tr><td>ETA</td><td class="r">${d.eta}</td></tr><tr><td>Quantity</td><td class="r">${d.qty}</td></tr><tr><td>Proof of delivery</td><td class="r">${d.pod}</td></tr></table>
      ${d.id === 'DL-5527' || d.id === 'DL-5519' ? `<div class="row" style="margin-top:10px;gap:8px">${[0, 1, 2].map(i => `<svg width="96" height="72" viewBox="0 0 96 72" style="border-radius:8px"><rect width="96" height="72" fill="${['#C9CFC4', '#B8C1C9', '#D2CBBF'][i]}"/><rect x="${10 + i * 6}" y="38" width="70" height="16" fill="#8E969E"/><rect x="${14 + i * 6}" y="30" width="60" height="9" fill="#A7AEB5"/>${d.id === 'DL-5527' && i === 1 ? '<path d="M40 38 l8 8 l-5 6" stroke="#E2412B" stroke-width="2" fill="none"/><circle cx="44" cy="44" r="12" stroke="#E2412B" stroke-width="2" fill="none"/>' : ''}<text x="4" y="12" font-size="8" fill="#fff">${d.id} · 0${i + 1}</text></svg>`).join('')}</div><svg viewBox="0 0 300 60" width="100%" style="margin-top:6px;background:#F6F7F8;border-radius:8px"><path d="M14 40 C30 10,44 52,60 30 S90 18,100 38 S130 50,150 24 S190 30,200 40 S240 20,270 30" fill="none" stroke="#0E1013" stroke-width="2"/><text x="14" y="54" font-size="9" fill="#8A9099">signed D. Varga · 08:21 · GPS 4 m from gate</text></svg>` : `<p class="muted">${d.status === 'off route' ? 'Driver left the planned truck corridor at 09:46. Customer received the revised ETA automatically (revised arrival estimate).' : 'Customer sees status, ETA and POD for their own deliveries only.'}</p>`}
      <div class="row" style="margin-top:10px"><button class="btn" data-toast="Call placed to driver via app">Call driver</button><button class="btn" data-toast="Delivery transferred to TR-22">Transfer delivery</button></div></div></div>`;
  }

  // ---------- dashboards ----------
  function vDash() {
    const R = {
      fleet: [['52.9 %', 'productive utilization, week 49', [48, 50, 47, 51, 49, 53, 53]], ['$6,715.00', 'idle cost this week', [89, 84, 88, 80, 76, 72, 67], 1], ['14', 'assets idle > 2 days', [9, 11, 12, 10, 13, 15, 14]], ['3 min 40 s', 'median time to acknowledge Critical', [6, 5, 5, 4, 4, 4, 4]]],
      project: [['54 % / 62 %', 'P-2207 actual vs planned utilization', [58, 57, 55, 54, 55, 54, 54]], ['$84,912.30', 'equipment cost to date', [60, 64, 68, 72, 76, 80, 85]], ['1', 'unnecessary rental: EX-121 idle 2 days', [0, 0, 1, 1, 0, 1, 1], 1], ['2', 'tasks at risk this week', [1, 0, 2, 1, 1, 3, 2]]],
      dispatch: [['5', 'deliveries today', [4, 6, 5, 7, 5, 6, 5]], ['1', 'off route now (TR-17)', [0, 1, 0, 0, 2, 1, 1], 1], ['92 %', 'on-time arrivals, 7 days', [88, 90, 91, 89, 93, 92, 92]], ['1', 'partial rejection (DL-5527)', [0, 1, 0, 0, 1, 0, 1]]],
      operator: [['EX-214', 'today: trench run T3, Northgate', [1, 1, 1, 1, 1, 1, 1]], ['passed', 'pre-start inspection 06:08', [1, 1, 1, 1, 1, 1, 1]], ['1', 'open alert on my machine', [0, 0, 0, 0, 0, 0, 1], 1], ['14 Jan', 'excavator ticket expires', [1, 1, 1, 1, 1, 1, 1]]],
      finance: [['$5,227.00', 'INV-O-1188 ready to approve', [42, 46, 51, 49, 50, 53, 52]], ['$1,915.00', 'supplier overbilling found (INV-7731)', [3, 8, 2, 11, 6, 9, 19], 1], ['$24,180.00', 'rental revenue, week 49', [19, 21, 22, 20, 23, 24, 24]], ['1', 'payment failure (SUB-2612)', [0, 0, 0, 0, 0, 1, 1]]],
      admin: [['214 / 300', 'assets on plan', [180, 188, 195, 201, 207, 211, 214]], ['7', 'devices to install', [12, 10, 9, 9, 8, 8, 7]], ['146 / 146', 'admins with MFA', [1, 1, 1, 1, 1, 1, 1]], ['0', 'ledger chain breaks (nightly check)', [0, 0, 0, 0, 0, 0, 0]]],
      customer: [['3', 'deliveries this week', [2, 3, 1, 4, 3, 2, 3]], [h1(T.rateWeek(D.rentalContract, D.rentalWeek, D.rentalExtras).lines.reduce((s, l) => s + l.billable, 0)) + ' h', 'EX-230 billable hours, week 49', [40, 44, 39, 46, 43, 41, 41]], ['$5,227.00', 'invoice awaiting approval', [1, 1, 1, 1, 1, 1, 1]], ['0', 'open disputes', [0, 0, 0, 0, 0, 0, 0]]]
    };
    const trend = [8.9, 8.4, 8.8, 8.0, 7.6, 7.2, 7.0, 6.7];
    const byClass = [['Excavators', 6, 2318, 62, 21], ['Dozers', 3, 902, 48, 16], ['Loaders', 4, 1488, 51, 24], ['Cranes', 2, 576, 44, 9], ['Trucks', 5, 990, 66, 14], ['Generators', 2, 279, 70, 12], ['Light towers', 2, 162, 58, 6]];
    return `<div class="row" style="margin-bottom:14px"><div class="seg">${Object.entries(ROLES).filter(([k]) => k !== 'customer').map(([k, v]) => `<button class="${S.dtab === k ? 'on' : ''}" data-dtab="${k}">${v}</button>`).join('')}</div><div class="grow"></div><button class="btn sm" data-toast="CSV and PDF exports keep the filters you set">Export</button></div>
      <div class="grid g4">${R[S.dtab].map((k, i) => `<div class="tile kpi ${k[3] ? 'acc' : ''}"><div class="row" style="align-items:flex-end"><div><div class="n">${k[0]}</div><div class="l">${k[1]}</div></div><div class="grow"></div>${ticks(k[2])}</div></div>`).join('')}</div><div class="sp14"></div>
      <div class="grid g2"><div class="tile"><h3>Productive · idle · off by class <span class="sub">week 49, engine hours</span></h3>${byClass.map(c => `<div class="row" style="margin:7px 0"><span style="width:110px">${c[0]} <span class="muted">${c[1]}</span></span><div class="bar" style="flex:1;height:12px"><i style="width:${c[3]}%;background:var(--accent-d)"></i><i style="width:${c[4]}%;background:var(--amber)"></i><i style="width:${100 - c[3] - c[4]}%;background:#D3D7DC"></i></div><span style="width:70px;text-align:right">$${c[2].toLocaleString('en-US')}</span></div>`).join('')}<p class="muted" style="font-size:12px">idle cost = idle hours × class idle rate (fuel, wear, operator time)</p></div>
      <div class="tile"><h3>Idle cost trend, last 8 weeks <span class="sub">$k · idle alerts went live in week 44</span></h3><div class="bt" style="height:170px">${trend.map((v, i) => `<div class="b"><i style="height:${v / 9 * 140}px;${i === 7 ? 'background:var(--accent)' : 'background:#D3D7DC'}"></i>${v}k<br>W${42 + i}</div>`).join('')}</div></div></div>`;
  }

  // ---------- mobile ----------
  function vMobile() {
    const sb = '<div class="sb"><span>10:42</span><span>●●● 4G</span></div>';
    return `<p class="lede">Android and iOS (React Native, SQLite offline store). Three screens from the operator and driver flows; each works offline and syncs when a signal returns.</p><div class="phones">
    <div class="phone"><div class="scr">${sb}<div class="pb"><div class="ink2">Good morning, M. Okafor</div><div style="font-size:20px;font-weight:600">EX-214 · Pre-start check</div><div class="muted">Northgate · trench run T3 · scan QR on cab to start</div>
      ${[['Tracks and rollers', 'y'], ['Hydraulic hoses, no leaks', 'y'], ['Coolant level', 'n'], ['Lights and beacon', 'y'], ['Seatbelt and ROPS', 'y'], ['Quick hitch locked', 'y']].map(c => `<div class="chk"><span>${c[0]}</span><span class="yn"><b class="${c[1] === 'y' ? 'y' : ''}">OK</b><b class="${c[1] === 'n' ? 'n' : ''}">Fail</b></span></div>`).join('')}
      <div class="tile" style="padding:10px;background:var(--red-bg)"><b>Defect reported</b><div class="muted" style="font-size:12px">coolant below MIN · 2 photos · supervisor notified, machine tagged out until checked</div></div><div class="grow"></div><button class="btn dark" style="width:100%">Submit (saved offline)</button></div></div></div>
    <div class="phone"><div class="scr">${sb}<div class="pb"><div class="ink2">Driver · TR-22</div><div style="font-size:20px;font-weight:600">DL-5527 · Kerb units</div><div class="muted">Elm Row plot 4 · arrived 08:14 (geofence)</div>
      <div class="tile" style="padding:10px"><div class="row"><span>Ordered</span><div class="grow"></div><b>120 m</b></div><div class="row"><span>Accepted</span><div class="grow"></div><b>96 m</b></div><div class="row" style="color:var(--red)"><span>Rejected</span><div class="grow"></div><b>24 m · chipped</b></div></div>
      <div class="row" style="gap:6px">${[0, 1, 2].map(i => `<div style="flex:1;height:64px;border-radius:10px;background:${['#C9CFC4', '#B8C1C9', '#D2CBBF'][i]}"></div>`).join('')}</div>
      <div class="tile" style="padding:8px"><svg viewBox="0 0 260 60" width="100%"><path d="M10 40 C30 10,44 52,60 30 S90 18,100 38 S130 50,150 24 S190 30,200 40 S230 20,250 30" fill="none" stroke="#0E1013" stroke-width="2"/></svg><div class="muted" style="font-size:11px">Customer signature · D. Varga</div></div>
      <div class="pill amber" style="white-space:normal">No signal · POD stored on phone, syncs automatically</div><div class="grow"></div><button class="btn dark" style="width:100%">Complete delivery</button></div></div></div>
    <div class="phone"><div class="scr">${sb}<div class="pb"><div style="font-size:20px;font-weight:600">Sync</div><div class="muted">Back online after 42 min · 7 changes sent</div>
      <div class="tile" style="padding:10px"><b>Conflict on DL-5523 ETA</b><div class="muted" style="font-size:12px;margin:4px 0">You set 11:05 offline; dispatch set 10:59 at 10:20.</div><div class="row" style="gap:6px"><button class="btn sm dark">Keep dispatch</button><button class="btn sm">Keep mine</button></div><div class="muted" style="font-size:11px;margin-top:6px">Rule: inspections and POD are append-only (never conflict); fields with two edits ask the user; newest server value is the default.</div></div>
      <div class="tile" style="padding:10px"><b>BLE scan · tools near TR-22</b>${[['TO-112 plate compactor', '−61 dBm'], ['TO-130 laser level kit', '−74 dBm'], ['AT-44 tiltrotator', 'not seen 2 days']].map(t => `<div class="row" style="font-size:12px;margin-top:4px"><span>${t[0]}</span><div class="grow"></div><span class="muted">${t[1]}</span></div>`).join('')}</div>
      <div class="tile" style="padding:10px"><b>Background location</b><div class="muted" style="font-size:12px">On during shifts only, batched every 60 s when parked, 5 s when driving</div></div></div></div></div></div>`;
  }

  // ---------- decoder ----------
  const PRE = { j1939: [['Coolant (ET1)', '18FEEE00', '94 FF FF FF FF FF FF FF'], ['Engine speed (EEC1)', '0CF00400', 'F0 7D 82 C0 22 00 FF FF'], ['Engine hours', '18FEE500', '24 E3 01 00 FF FF FF FF'], ['Fuel rate', '18FEF200', 'C4 00 FF FF FF FF FF FF'], ['Fuel level', '18FEFC00', 'FF 67 FF FF FF FF FF FF'], ['Wheel speed', '18FEF100', 'FF 00 0F FF FF FF FF FF'], ['Distance (VDHR)', '18FEC100', '40 42 0F 00 FF FF FF FF'], ['DM1 active fault', '18FECA00', '14 FF 6E 00 00 01 FF FF'], ['Not available', '18FEEE00', 'FF FF FF FF FF FF FF FF'], ['Error value', '18FEEE00', 'FE FF FF FF FF FF FF FF'], ['TP.CM BAM', '1CECFF00', '20 0E 00 02 FF CA FE 00'], ['Proprietary B', '18FF2100', '12 34 56 78 9A BC DE F0']],
    obd: [['Supported PIDs', '7E8', '06 41 00 BE 3F B8 13 55'], ['RPM', '7E8', '04 41 0C 1A F8 55 55 55'], ['Coolant', '7E8', '03 41 05 7B 55 55 55 55'], ['Fuel rate', '7E8', '04 41 5E 01 2C 55 55 55'], ['Module voltage', '7E8', '04 41 42 36 B0 55 55 55'], ['Stored DTCs (Mode 03)', '7E8', '06 43 02 01 33 00 00 55']] };
  function vDecoder() {
    const d = S.dec, isJ = d.mode === 'j1939';
    let out = '';
    try {
      if (isJ) {
        const r = T.decodeJ1939(d.id, d.data), used = new Set(); (T.J1939[r.id.pgn] || { sig: [] }).sig.forEach(s => { for (let k = 0; k < s.n; k++) used.add(s.byte - 1 + k); });
        if (r.id.pgn === 65226) [0, 1, 2, 3, 4, 5].forEach(i => used.add(i));
        out = `<div class="grid g4">${[['Priority', r.id.prio], ['PGN', r.id.pgn + ' (0x' + r.id.pgn.toString(16).toUpperCase() + ')'], ['Format', r.id.pdu1 ? 'PDU1 (destination ' + r.id.da + ')' : 'PDU2 (broadcast)'], ['Source address', r.id.sa + ' (0x' + r.id.sa.toString(16).toUpperCase().padStart(2, '0') + ')']].map(k => `<div class="tile kpi"><div class="l">${k[0]}</div><div style="font-size:18px;font-weight:600">${k[1]}</div></div>`).join('')}</div><div class="sp14"></div>
        <div class="tile"><h3>${r.pgnName}</h3><div class="bytes">${r.bytes.map((b, i) => `<span class="${used.has(i) ? (b === 0xff ? 'na' : 'use') : 'na'}">B${i + 1} ${b.toString(16).toUpperCase().padStart(2, '0')}</span>`).join('')}</div><div class="sp14"></div>
        ${r.signals.length ? `<table class="t"><tr><th>SPN</th><th>Signal</th><th>Raw</th><th>Rule</th><th>Status</th><th class="r">Value</th></tr>${r.signals.map(s => `<tr><td>${s.spn}</td><td>${s.name}</td><td class="mono">0x${s.rawHex}</td><td class="mono">${s.rule}</td><td class="${s.status === 'ok' ? 'ok' : ''}" style="${s.status === 'ok' ? '' : 'color:var(--red)'}">${s.status}${s.status !== 'ok' ? ': stored with flag, excluded from hours and alerts' : ''}</td><td class="r"><b>${s.value === null ? '—' : s.value.toLocaleString('en-US') + ' ' + s.unit}</b></td></tr>`).join('')}</table>` : ''}
        ${r.dm1 ? `<div class="row" style="gap:6px;margin-bottom:8px">${Object.entries(r.dm1.lamps).map(([k, v]) => `<span class="pill ${v === 'on' ? (k === 'RSL' ? 'red' : 'amber') : ''}">${{ MIL: 'Malfunction', RSL: 'Red stop', AWL: 'Amber warning', PL: 'Protect' }[k]}: ${v}</span>`).join('')}</div><table class="t"><tr><th>SPN</th><th>Name</th><th>FMI</th><th>Meaning</th><th class="r">Occurrences</th></tr>${r.dm1.dtcs.map(x => `<tr><td>${x.spn}</td><td>${x.spnName}</td><td>${x.fmi}</td><td>${x.fmiText}</td><td class="r">${x.oc}</td></tr>`).join('')}</table><p class="muted">DTC = SPN (19 bits: byte 3, byte 4, top 3 bits of byte 5) + FMI (low 5 bits of byte 5) + conversion method and occurrence count (byte 6). More than one DTC arrives as a multi-packet message over the transport protocol (TP.CM BAM + TP.DT) and is reassembled per source address.</p>` : ''}
        ${r.note ? `<p class="ink2">${r.note}</p>` : ''}</div>`;
      } else {
        const r = T.decodeOBD(d.id, d.data);
        out = `<div class="grid g4">${[['Response ID', r.id + ' (ECU #1)'], ['ISO-TP', 'single frame, ' + r.pciLen + ' bytes'], ['Service', '0x' + r.mode.toString(16).toUpperCase() + (r.mode === 0x41 ? ' (Mode 01 reply)' : r.mode === 0x43 ? ' (Mode 03 reply)' : '')], ['PID', '0x' + r.pid.toString(16).toUpperCase().padStart(2, '0')]].map(k => `<div class="tile kpi"><div class="l">${k[0]}</div><div style="font-size:18px;font-weight:600">${k[1]}</div></div>`).join('')}</div><div class="sp14"></div><div class="tile"><h3>${r.name}</h3><div style="font-size:28px;font-weight:300">${r.value}${r.unit ? ' ' + r.unit : ''}</div>${r.note ? `<p class="muted">${r.note}</p>` : ''}</div>`;
      }
    } catch (e) { out = `<div class="tile">Could not decode: ${e.message}</div>`; }
    return `<div class="grid" style="grid-template-columns:330px 1fr"><div class="col"><div class="seg"><button class="${isJ ? 'on' : ''}" data-dm="j1939">J1939 (29-bit)</button><button class="${!isJ ? 'on' : ''}" data-dm="obd">OBD-II (ISO 15765-4)</button></div>
      <div class="tile dec"><div class="field"><label>CAN identifier (hex)</label><input id="did" value="${d.id}"></div><div class="sp8"></div><div class="field"><label>Data bytes (hex)</label><input id="ddata" value="${d.data}"></div><div class="sp8"></div><button class="btn dark" data-decode>Decode</button></div>
      <div class="tile"><h3>Examples</h3><div class="row" style="flex-wrap:wrap;gap:6px">${PRE[d.mode].map((p, i) => `<button class="chip" data-pre="${i}">${p[0]}</button>`).join('')}</div></div>
      <div class="tile" style="font-size:12px"><h3>Installation rules</h3><div class="ink2">Listen-only on J1939 at 250 or 500 kbit/s (auto-detected); OBD polling at most every 10 s, only discovered PIDs. Contactless readers where the OEM warranty requires. Fused supply, reverse-polarity protection, sleep below 5 mA. Never add a terminating resistor to a live bus.</div></div></div><div>${out}</div></div>`;
  }

  // ---------- trace ----------
  function vTrace() {
    const rows = [['§1', 'Overview: multi-tenant, owned / rented-in / rented-out', 'Every screen (tenant scoped); ownership on assets', 'Doc 1, 3'], ['§2', 'Asset management: 12 classes, 6 device types', 'Live map list (all 12 classes), Asset', 'Doc 4, 5'], ['§3', 'Live tracking: clusters, street detail, playback, geofences, ETA, 5 s, filters, offline', 'Live map', 'Doc 3, 6'], ['§4', 'Telemetry, productive vs idle rules, raw + quality flags', 'Asset (rule editor, raw readings), Decoder', 'Doc 5'], ['§5', 'Projects, sites, tasks, cost codes, planned vs actual, idle cost, unnecessary rentals', 'Dashboards (Project manager), Billing → Chargebacks', 'Doc 4, 6'], ['§6', 'Dispatch, ETA, deviations, quantities, accept/reject, POD, customer scoping', 'Logistics, Mobile, Customer portal', 'Doc 6'], ['§7', 'Platform billing, rental rating, rented-in reconciliation, chargebacks, immutable ledger, exports', 'Billing (5 tabs)', 'Doc 8'], ['§8', 'Alerts explain event, cost, action; 6 groups', 'Alerts → Inbox, Catalogue (60 types)', 'Doc 7'], ['§9', 'Rules, escalation, dedupe, suppression, 60 s p95, receipts, fallback, DLQ, quiet hours', 'Alerts → Rule builder (back-test), Delivery health', 'Doc 7'], ['§10', 'Alternative-plan engine with weighted scoring', 'Plans', 'Doc 9'], ['§11', 'Role dashboards, reports, filters, exports, trends', 'Dashboards (7 roles)', 'Doc 6'], ['§12', 'Web portals + iOS/Android, offline, sync, background location, BLE', 'Mobile, Customer portal, responsive layout', 'Doc 6'], ['§13', 'Architecture and stack', '—', 'Doc 2, 3'], ['§14', 'Trackers, OBD-II, J1939 PGNs, AEMP 2.0, safe installation', 'Decoder', 'Doc 5'], ['§15', 'Security and reliability', 'Ledger verify, role switcher', 'Doc 10'], ['§16', 'Roadmap, effort, risks', '—', 'Doc 12, 13']];
    return `<p class="lede">Each section of the brief, and where this entry answers it. The design document carries a line-by-line version.</p><div class="tile"><table class="t trace"><tr><th>Brief</th><th>Asks for</th><th>Prototype screen</th><th>Document</th><th></th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td class="ok">✓</td></tr>`).join('')}</table></div>`;
  }

  // ---------- customer portal ----------
  function vPortal() {
    const w = T.rateWeek(D.rentalContract, D.rentalWeek, D.rentalExtras);
    return `<p class="lede">Signed in as Harlow Paving. The API adds a customer filter under row-level security, so only Harlow's rentals, deliveries and invoices exist for this login.</p>
      <div class="grid g3"><div class="tile kpi"><div class="n">EX-230</div><div class="l">on rent since 23 Nov · Kestrel Bridge Deck</div></div><div class="tile kpi"><div class="n">${h1(w.lines.reduce((s, l) => s + l.billable, 0))} h</div><div class="l">billable hours, week 49</div></div><div class="tile kpi acc"><div class="n">${f(w.total)}</div><div class="l">INV-O-1188 awaiting your approval</div></div></div><div class="sp14"></div>
      <div class="grid g2"><div class="tile"><h3>Invoice INV-O-1188 <span class="sub">every line opens its usage evidence</span></h3><table class="t">${w.lines.map(l => `<tr><td>${l.date}</td><td class="r">${h1(l.billable)} h</td><td class="muted">${l.basis}</td><td class="r">${l.ot ? h1(l.ot) + ' h OT' : ''}</td></tr>`).join('')}<tr class="tot"><td colspan="3">Total before tax</td><td class="r">${f(w.total)}</td></tr></table><div class="row" style="margin-top:10px"><button class="btn dark" data-toast="Approved. Thank you.">Approve</button><button class="btn" data-toast="Query sent to Calder & Moss finance with the selected lines">Query a line</button></div></div>
      <div class="tile"><h3>Your deliveries and usage</h3><table class="t"><tr><td>EX-230 delivered (mobilization)</td><td class="r">23 Nov · POD-7781</td></tr><tr><td>Hours this week</td><td class="r">${h1(D.ledgerRows.reduce((s, r) => s + r.tenths, 0))} h net of adjustments (ledger #3101–#3108), of which billable ${h1(w.lines.reduce((s, l) => s + l.billable, 0))} h</td></tr><tr><td>Idle not billed to you (idle rule)</td><td class="r">${h1(w.lines.reduce((s, l) => s + l.idleExcluded, 0))} h</td></tr><tr><td>Contract hours remaining</td><td class="r">132 of 176</td></tr><tr><td>Scheduled return</td><td class="r">Fri 18 Dec</td></tr></table></div></div>`;
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-nav],[data-sel],[data-cl],[data-zoom],[data-fs],[data-atab],[data-alert],[data-ack],[data-toast],[data-choose],[data-btab],[data-seq],[data-verify],[data-tamper],[data-restore],[data-adjust],[data-dl],[data-dtab],[data-dm],[data-pre],[data-decode]');
    if (!t) return; const ds = t.dataset;
    if (ds.nav) { S.view = ds.nav; shell(); return; }
    if (ds.sel) { S.sel = ds.sel; if (S.view === 'map') { $('#mside').innerHTML = assetCard(S.sel); document.querySelectorAll('.alist .it').forEach(x => x.classList.toggle('on', x.dataset.sel === S.sel)); drawMap(); } return; }
    if (ds.cl) { S.zoom = 2.2; S.center = site(ds.cl).c.slice(); render(); return; }
    if (ds.zoom) { const z = +ds.zoom; S.zoom = z === 0 ? 1 : Math.min(4, Math.max(1, S.zoom * z)); if (z === 0) S.center = [500, 320]; render(); return; }
    if (ds.fs) { S.f.status = S.f.status === ds.fs ? 'all' : ds.fs; render(); return; }
    if (ds.atab) { S.atab = ds.atab; render(); return; }
    if (ds.alert) { S.alert = ds.alert; render(); return; }
    if (ds.ack) { if (!S.acked[ds.ack]) { S.acked[ds.ack] = 1; (S.audit[ds.ack] = S.audit[ds.ack] || []).push(['10:42:31', 'acknowledged by J. Ortiz; pending escalation steps cancelled']); toast('Acknowledged · escalation stopped · receipt stored'); } shell(); return; }
    if (ds.toast) { toast(ds.toast); return; }
    if (ds.choose) { S.chosen = ds.choose; render(); toast('Plan ' + ds.choose + ' selected · dispatch, operator app and schedule updated'); return; }
    if (ds.btab) { S.btab = ds.btab; render(); return; }
    if (ds.seq) { e.preventDefault(); S.btab = 'ledger'; S.ledgerHi = +ds.seq; render(); return; }
    if ('verify' in ds) { S.verify = T.verifyLedger(S.ledger); render(); return; }
    if ('tamper' in ds) { S.ledger = S.ledger.map(r => r.seq === 3103 ? Object.assign({}, r, { tenths: 136, evidence: r.evidence.replace('10.0', '11.0') }) : r); S.verify = T.verifyLedger(S.ledger); S.ledgerHi = 3103; render(); return; }
    if ('restore' in ds) { S.ledger = T.chainLedger(D.ledgerRows.concat(S.extraRows || [])); S.verify = T.verifyLedger(S.ledger); render(); return; }
    if ('adjust' in ds) { const last = S.ledger[S.ledger.length - 1]; const row = { seq: last.seq + 1, tenant: 't_cm01', asset: 'EX-230', contract: 'RC-2041', day: '2026-12-04', type: 'ADJUST', tenths: -2, reverses: 3105, evidence: 'customer query Q-15: 0.2 h warm-up outside site hours; approved J. Ortiz' }; S.extraRows = (S.extraRows || []).concat([row]); S.ledger = T.chainLedger(D.ledgerRows.concat(S.extraRows)); S.verify = T.verifyLedger(S.ledger); S.ledgerHi = row.seq; render(); toast('ADJUST #' + row.seq + ' appended; #3105 unchanged'); return; }
    if (ds.dl) { S.dl = ds.dl; render(); return; }
    if (ds.dtab) { S.dtab = ds.dtab; render(); return; }
    if (ds.dm) { S.dec.mode = ds.dm; const p = PRE[ds.dm][1]; S.dec.id = p[1]; S.dec.data = p[2]; render(); return; }
    if (ds.pre) { const p = PRE[S.dec.mode][+ds.pre]; S.dec.id = p[1]; S.dec.data = p[2]; render(); return; }
    if ('decode' in ds) { S.dec.id = $('#did').value.trim(); S.dec.data = $('#ddata').value.trim(); render(); return; }
  });
  document.addEventListener('input', (e) => {
    const t = e.target, ds = t.dataset;
    if (t.id === 'pb') { S.play = +t.value / 1000; drawMap(); return; }
    if (ds.w) { S.w[ds.w] = +t.value; if (S.w.time + S.w.cost + S.w.risk === 0) S.w[ds.w] = 1; const y = window.scrollY, v = $('#view').scrollTop; render(); $('#view').scrollTop = v; return; }
  });
  document.addEventListener('change', (e) => {
    const t = e.target, ds = t.dataset;
    if (t.id === 'role') { S.role = t.value; if (S.role === 'operator') S.view = 'mobile'; if (S.role === 'finance') S.view = 'billing'; if (S.role === 'dispatch') S.view = 'logistics'; if (['fleet', 'project', 'dispatch', 'operator', 'finance', 'admin'].includes(S.role)) S.dtab = S.role; shell(); return; }
    if ('fp' in ds) { S.f.project = t.value; render(); return; }
    if ('fc' in ds) { S.f.cls = t.value; render(); return; }
    if (ds.c) { const v = parseFloat(t.value); if (isNaN(v) || v < 0) return; S.contract[ds.c] = ds.money === '1' ? Math.round(v * 100) : (ds.c.endsWith('Tenths') ? Math.round(v * 10) : Math.round(v)); render(); return; }
    if (ds.rule) { S.rule[ds.rule] = Math.max(1, +t.value); render(); return; }
    if (ds.rulec) { S.rule[ds.rulec] = t.checked; render(); return; }
    if (ds.idle) { S.idle[ds.idle] = +t.value; render(); return; }
  });
  // live 5 s tick (moving assets + telemetry)
  setInterval(() => { S.tick++; if (S.view === 'map') { drawMap(); const m = $('#mside'); if (m) m.innerHTML = assetCard(S.sel); } }, 5000);
  // deep links: #view or #view/tab for screenshots
  const hp = location.hash.slice(1).split('/');
  if (hp[0]) { S.view = hp[0]; if (hp[1]) { if (hp[0] === 'alerts') S.atab = hp[1]; if (hp[0] === 'billing') S.btab = hp[1]; if (hp[0] === 'dash') S.dtab = hp[1]; if (hp[0] === 'plans') S.chosen = hp[1]; if (hp[0] === 'portal') S.role = 'customer'; if (hp[0] === 'map') S.zoom = +hp[1] || 1; if (hp[0] === 'decoder') S.dec.mode = hp[1]; if (hp[0] === 'logistics') S.dl = hp[1]; } if (hp[0] === 'portal') S.role = 'customer'; if (hp[2] === 'tamper') { S.ledger = S.ledger.map(r => r.seq === 3103 ? Object.assign({}, r, { tenths: 136 }) : r); S.verify = T.verifyLedger(S.ledger); } if (hp[2] === 'verify') S.verify = T.verifyLedger(S.ledger); }
  shell();
})();
