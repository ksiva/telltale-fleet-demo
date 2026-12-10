/* Demo data: fictional tenant, people, vendors and customers. Money in cents, hours in tenths. */
(function (root) {
  'use strict';
  const NOW = 'Thu 10 Dec 2026 · 10:42';
  const tenant = { id: 't_cm01', name: 'Calder & Moss Civil', plan: 'Fleet', assetLimit: 300, assetsOnPlan: 214, tz: 'Europe/London (demo)', currency: 'USD' };

  const sites = [
    { id: 'NG', name: 'Northgate Stormwater', project: 'P-2207', poly: [[655,135],[765,128],[772,232],[662,240]], c: [712, 185] },
    { id: 'KB', name: 'Kestrel Bridge Deck', project: 'P-2211', poly: [[610,430],[740,425],[748,530],[618,536]], c: [680, 480] },
    { id: 'EH', name: 'Elm Row Housing', project: 'P-2215', poly: [[160,192],[300,186],[305,272],[165,278]], c: [230, 232] },
    { id: 'HY', name: 'Harbor Yard (depot)', project: 'YARD', poly: [[150,418],[262,414],[266,500],[154,505]], c: [205, 458] }
  ];
  const projects = [
    { id: 'P-2207', name: 'Northgate Stormwater', site: 'NG', budget: 41200000, plannedUtil: 62, actualUtil: 54, idleCost: 318000, customer: 'Northgate Water Board' },
    { id: 'P-2211', name: 'Kestrel Bridge Deck', site: 'KB', budget: 68900000, plannedUtil: 55, actualUtil: 58, idleCost: 196000, customer: 'County Highways' },
    { id: 'P-2215', name: 'Elm Row Housing', site: 'EH', budget: 23600000, plannedUtil: 48, actualUtil: 37, idleCost: 241000, customer: 'Elm Row Homes' }
  ];

  // deterministic jitter
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const at = (site) => { const c = sites.find(x => x.id === site).c; return [Math.round(c[0] + (rnd() - 0.5) * 110), Math.round(c[1] + (rnd() - 0.5) * 90)]; };

  // class, id, name, own, status, site, device, idleRate (cents/h, fuel + wear + operator), hourMeter (tenths)
  const raw = [
    ['excavator','EX-214','CAT 336 (36 t)','owned','alert','NG','J1939 tracker',4200, 61842],
    ['excavator','EX-207','Komatsu PC290 (32 t)','owned','idle','HY','J1939 tracker',3900, 48211],
    ['excavator','EX-219','Volvo EC300 (30 t)','owned','off','HY','AEMP 2.0 feed',3800, 70533],
    ['excavator','EX-230','Hitachi ZX300 (30 t)','rented-out','working','KB','J1939 tracker',3800, 31124],
    ['excavator','EX-118','Kubota KX080 (8 t)','owned','working','EH','J1939 tracker',1900, 22040],
    ['dozer','DZ-31','CAT D6 (rented in)','rented-in','working','NG','J1939 tracker',4600, 18877],
    ['dozer','DZ-08','Komatsu D61','owned','idle','EH','J1939 tracker',4300, 55102],
    ['crane','CR-03','Liebherr LTM 1090 (90 t)','rented-in','working','KB','AEMP 2.0 feed',6900, 12408],
    ['crane','CR-11','Terex RT 555','owned','off','HY','J1939 tracker',5200, 40011],
    ['loader','LD-12','Volvo L120 wheel loader','owned','working','NG','J1939 tracker',3300, 37720],
    ['loader','LD-04','JCB 3CX backhoe','owned','idle','EH','J1939 tracker',2100, 51209],
    ['truck','TR-17','Volvo FMX 8x4 tipper','owned','transit','NG','J1939 tracker',2800, 0],
    ['truck','TR-22','Scania G410 tipper','owned','working','KB','J1939 tracker',2800, 0],
    ['truck','LB-02','Lowboy tractor + 3-axle trailer','owned','idle','HY','J1939 tracker',3000, 0],
    ['truck','MX-05','Concrete mixer 9 m³','rented-in','transit','KB','OBD-II + GPS',2600, 0],
    ['pickup','PU-11','Ford Ranger','owned','transit','EH','OBD-II dongle',900, 0],
    ['pickup','PU-14','Toyota Hilux','owned','working','KB','OBD-II dongle',900, 0],
    ['car','CA-02','Skoda Octavia (site manager)','owned','off','HY','OBD-II dongle',600, 0],
    ['generator','GN-05','100 kVA generator','owned','working','KB','J1939 tracker',1500, 20412],
    ['generator','GN-09','45 kVA generator','rented-out','idle','EH','Battery tracker',900, 9933],
    ['light tower','LT-03','LED light tower','owned','off','NG','Battery tracker',300, 6120],
    ['light tower','LT-07','LED light tower','owned','working','KB','Battery tracker',300, 4402],
    ['trailer','TL-09','Plant trailer 3.5 t','owned','off','HY','Battery tracker',0, 0],
    ['attachment','AT-41','Hydraulic breaker HB-2000','owned','working','NG','BLE tag',0, 0],
    ['attachment','AT-44','Tiltrotator TRS-15','owned','idle','HY','BLE tag',0, 0],
    ['tool','TO-112','Plate compactor','owned','working','EH','BLE tag',0, 0],
    ['tool','TO-130','Laser level kit','owned','working','KB','BLE tag',0, 0],
    ['tool','TO-131','Cut-off saw','owned','off','HY','BLE tag',0, 0],
    ['loader','SK-06','Bobcat S650 skid steer','owned','working','EH','J1939 tracker',1600, 14400],
    ['excavator','EX-121','Takeuchi TB290 (9 t)','rented-in','idle','EH','Battery tracker',1900, 0]
  ];
  const assets = raw.map(r => ({ cls: r[0], id: r[1], name: r[2], own: r[3], status: r[4], site: r[5], device: r[6], idleRate: r[7], meter: r[8], xy: at(r[5]) }));
  // moving assets get fixed paths
  const A = (id) => assets.find(a => a.id === id);
  { const c = A('CR-03'); c.xy = [c.xy[0] - 10, c.xy[1] - 16]; }
  A('TR-17').xy = [962,37]; A('MX-05').xy = [564,393]; A('PU-11').xy = [432,230];

  // Roads (SVG polylines in a 1000 x 640 frame)
  // Story roads traced on the real street network of the basemap (OpenStreetMap via OpenFreeMap); names are demo labels
  const roads = [
    { id: 'R9', name: 'Route 9 (truck route)', pts: [[-2,165],[3,167],[15,168],[58,169],[257,168],[288,163],[366,138],[378,137],[402,141],[425,153],[436,162],[508,243],[517,251],[535,263],[900,387],[946,400],[957,400],[977,393],[989,394],[995,399]], w: 5, truck: true },
    { id: 'KR', name: 'Kestrel Rd', pts: [[962,37],[913,184],[882,173],[877,190],[845,179],[838,177],[834,178],[829,176],[824,191],[809,186],[798,218],[702,186]], w: 3 },
    { id: 'MR', name: 'Mill Rd', pts: [[201,457],[203,436],[220,399],[222,386],[220,368],[213,354],[195,336],[97,253],[101,250],[101,247],[105,241],[125,248],[223,249]], w: 3 },
    { id: 'BP', name: 'Batch plant access', pts: [[962,37],[925,151],[991,174],[925,151],[913,184],[991,210],[1006,218],[956,363],[984,372],[990,365],[993,358],[993,368],[980,383],[970,390],[957,397],[946,398]], w: 3, truck: true },
    { id: 'NL', name: 'Northgate link', pts: [[697,330],[694,310],[678,305],[717,190],[702,186]], w: 3, truck: true }
  ];
  const lowBridge = { xy: [882,173], road: 'KR', clearance: '4.1 m', name: 'Kestrel Rd rail bridge' };
  const batchPlant = { xy: [962,37], name: 'Batch plant (supplier)' };
  // TR-17 planned vs actual route (deviation)
  const routePlanned = [[962,37],[925,151],[991,174],[925,151],[913,184],[991,210],[1006,218],[956,363],[984,372],[990,365],[993,358],[993,368],[980,383],[970,390],[957,397],[946,398],[957,397],[970,390],[980,383],[993,368],[993,358],[988,368],[965,388],[945,395],[855,366],[759,332],[753,349],[697,330],[694,310],[678,305],[717,190],[702,186]];
  const routeActual  = [[962,37],[913,184],[882,173],[877,190],[845,179],[838,177],[834,178],[829,176],[824,191],[809,186],[798,218],[702,186]];
  const pathMX = [[564,393],[569,379],[572,363],[590,311],[691,346],[692,348],[687,364],[680,379],[708,389],[712,384],[717,381],[725,383],[701,454],[694,460],[687,471],[681,477]], pathPU = [[432,230],[437,223],[435,222],[402,225],[338,234],[325,226],[306,251],[289,240],[288,232],[250,232]];

  // Alerts inbox (cost in cents; times local demo)
  const alerts = [
    { id: 'AL-9902', sev: 'critical', group: 'Health & safety', asset: 'EX-214', t: '10:31', title: 'Coolant 108 °C and rising, engine derating', what: 'J1939 PGN 65262 SPN 110 crossed 105 °C for 3 min; DM1 reports SPN 110 FMI 0 (above normal, most severe); amber + red stop lamp on.', cost: 746960, costBasis: 'repair risk $6,800 (class average for overheating damage, estimate) + pipe gang of 6 idle at $372/h for 1.8 h until plan A arrives ($669.60)', action: 'Stop engine and let it cool; send mechanic. Alternative plans are ready for trench run T3.', state: 'escalating', grouped: 4, ladder: [['Operator app push + in-cab buzzer', '+0:00', 'delivered 10:31:04, receipt 3.1 s'], ['Site supervisor (SMS + push)', '+5 min', 'sent 10:36:05, receipt 4.0 s'], ['Fleet manager voice call', '+15 min', 'scheduled 10:46'], ['Ops director', '+30 min', 'pending']], plans: true },
    { id: 'AL-9897', sev: 'critical', group: 'Security', asset: 'PU-11', t: '02:14', title: 'Moved outside approved hours, left Elm Row geofence', what: 'Ignition on at 02:11, exited Elm Row geofence 02:14 at 46 km/h; approved window 06:00–19:00; no operator badge (BLE) assigned.', cost: 3150000, costBasis: 'asset replacement value $31,500', action: 'Call site security; share live location with police if confirmed.', state: 'acknowledged', ack: 'acknowledged 02:16 by R. Osei (security on call)', grouped: 2 },
    { id: 'AL-9893', sev: 'high', group: 'Commercial', asset: 'DZ-31', t: '09:20', title: 'Supplier invoice INV-7731 above recorded usage', what: 'Brennan Plant Hire billed 12 on-rent days and 11.0 h overtime; ledger shows 11 days (off-rent OR-5512 on Wed 9 Dec 16:10) and 6.5 h overtime.', cost: 191500, costBasis: 'billed $16,100.00 − recorded $14,185.00', action: 'Open a dispute with the evidence pack (ledger rows, off-rent ticket, geofence exit).', state: 'open' },
    { id: 'AL-9890', sev: 'high', group: 'Commercial', asset: 'CR-03', t: '08:05', title: 'Rented crane at 172 of 180 contract hours', what: 'At the current pace of 5.6 h/day the cap is reached Fri 11 Dec mid-morning; return scheduled Mon 14 Dec.', cost: 145200, costBasis: '8.8 h over cap by the Mon 14 Dec return (5.6 h/day) × $165/h after-cap rate', action: 'Request a contract extension or bring the return forward to Friday.', state: 'open' },
    { id: 'AL-9888', sev: 'high', group: 'Operations', asset: 'MX-05', t: '10:12', title: 'Concrete discharge deadline at risk', what: 'Batched 09:35; 90 min discharge limit ends 11:05. Revised ETA 10:59 after a diversion, 6 min margin.', cost: 124000, costBasis: 'rejected 8 m³ load $1,040 + pump crew wait $200', action: 'Hold pump crew at pour B-2 and pre-clear gate 2.', state: 'open' },
    { id: 'AL-9881', sev: 'high', group: 'Operations', asset: 'DZ-08', t: '09:58', title: 'Excessive idling: 47 min with engine on', what: 'Engine on, ground speed 0, load under 15 % for 47 min (rule: over 20 min in work hours).', cost: 3368, costBasis: '47 min × $43.00/h idle rate (fuel 9 L/h, wear, operator)', action: 'Shut down or reassign; Elm Row has no task for DZ-08 until 13:00.', state: 'open' },
    { id: 'AL-9876', sev: 'high', group: 'Device health', asset: 'LT-03', t: '07:40', title: 'Tracker offline 3 h 02 min', what: 'Expected heartbeat every 15 min when parked; last report 07:40 with backup battery at 11 %.', cost: 0, costBasis: 'no billing impact; theft blind spot', action: 'Installer to check power lead; task created for the morning round.', state: 'open' },
    { id: 'AL-9870', sev: 'info', group: 'Delivery', asset: 'TR-22', t: '09:41', title: 'Delivered with POD: 18.0 t Type 1 sub-base', what: 'Signed by D. Varga at Kestrel gate 1, 3 photos, weighbridge ticket WB-55190.', cost: 0, costBasis: '—', action: 'None; in the daily summary.', state: 'resolved' }
  ];

  // Rented-out contract (rate card) and week of usage
  const rentalContract = { id: 'RC-2041', customer: 'Harlow Paving', asset: 'EX-230', dayRate: 78000, minTenths: 80, otRate: 13500, standbyPct: 50, weeklyCap: 340000, idleAllowTenths: 15, hourRate: 11000 };
  const rentalWeek = [
    { date: 'Mon 30 Nov', dow: 'Mon', prodT: 86, idleT: 11, seqs: [3101] },
    { date: 'Tue 01 Dec', dow: 'Tue', prodT: 52, idleT: 9, seqs: [3102] },
    { date: 'Wed 02 Dec', dow: 'Wed', prodT: 100, idleT: 26, adjT: -6, seqs: [3103, 3108] },
    { date: 'Thu 03 Dec', dow: 'Thu', prodT: 0, idleT: 4, standby: true, seqs: [3104] },
    { date: 'Fri 04 Dec', dow: 'Fri', prodT: 81, idleT: 7, seqs: [3105] },
    { date: 'Sat 05 Dec', dow: 'Sat', prodT: 45, idleT: 3, seqs: [3106] }
  ];
  const rentalExtras = [{ label: 'Mobilization and return haul (lowboy LB-02)', amount: 45000, evidence: 'POD-7781, POD-7790' }];

  // Ledger rows for EX-230 on RC-2041 (tenths). Hour-meter evidence from J1939 PGN 65253 (0.05 h/bit).
  const ledgerRows = [
    { seq: 3101, tenant: 't_cm01', asset: 'EX-230', contract: 'RC-2041', day: '2026-11-30', type: 'USAGE', tenths: 97, evidence: 'PGN65253 3041.2>3050.9; prod 8.6 idle 1.1' },
    { seq: 3102, tenant: 't_cm01', asset: 'EX-230', contract: 'RC-2041', day: '2026-12-01', type: 'USAGE', tenths: 61, evidence: 'PGN65253 3050.9>3057.0; prod 5.2 idle 0.9' },
    { seq: 3103, tenant: 't_cm01', asset: 'EX-230', contract: 'RC-2041', day: '2026-12-02', type: 'USAGE', tenths: 126, evidence: 'PGN65253 3057.0>3069.6; prod 10.0 idle 2.6; quality: meter jump 0.6 h at 13:02' },
    { seq: 3104, tenant: 't_cm01', asset: 'EX-230', contract: 'RC-2041', day: '2026-12-03', type: 'STANDBY', tenths: 4, evidence: 'client stop order SO-77 (rain); ignition log 0.4 h' },
    { seq: 3105, tenant: 't_cm01', asset: 'EX-230', contract: 'RC-2041', day: '2026-12-04', type: 'USAGE', tenths: 88, evidence: 'PGN65253 3070.0>3078.8; prod 8.1 idle 0.7' },
    { seq: 3106, tenant: 't_cm01', asset: 'EX-230', contract: 'RC-2041', day: '2026-12-05', type: 'USAGE', tenths: 48, evidence: 'PGN65253 3078.8>3083.6; prod 4.5 idle 0.3' },
    { seq: 3107, tenant: 't_cm01', asset: 'EX-230', contract: 'RC-2041', day: '2026-12-05', type: 'RATED', tenths: 0, evidence: 'week 49 rated by rule set v14; invoice draft INV-O-1188' },
    { seq: 3108, tenant: 't_cm01', asset: 'EX-230', contract: 'RC-2041', day: '2026-12-02', type: 'ADJUST', tenths: -6, reverses: 3103, evidence: 'meter jump 0.6 h reversed; approved J. Ortiz 07 Dec; reason Q-14' }
  ];

  // Rented-in supplier invoice
  const supplierInvoice = { id: 'INV-7731', vendor: 'Brennan Plant Hire', asset: 'DZ-31', contract: 'RI-0388', period: '27 Nov – 10 Dec 2026',
    items: [
      { key: 'days', label: 'On-rent days', unit: 'day', qty: 12, rate: 115000 },
      { key: 'ot', label: 'Overtime hours (above 8 h/day)', unit: 'h', qty: 11, rate: 16000 },
      { key: 'waiver', label: 'Damage waiver', unit: 'day', qty: 12, rate: 4500 }
    ] };
  const supplierLedger = {
    days: { qty: 11, evidence: 'off-rent request OR-5512 Wed 9 Dec 16:10 (contract: billing stops at notice); geofence exit at collection 10 Dec 08:12' },
    ot: { qty: 6.5, evidence: 'ledger seqs 2881–2891: PGN 65253 deltas, 6.5 h above the 8 h daily minimum' },
    waiver: { qty: 11, evidence: 'follows on-rent days' }
  };

  // Chargebacks to P-2207 cost codes, week 49 (owned machines at internal rates)
  const chargebackEntries = [
    { code: '31-2300 Excavation', asset: 'EX-214', kind: 'productive', tenths: 385, rate: 9500 },
    { code: '31-2300 Excavation', asset: 'EX-214', kind: 'idle', tenths: 60, rate: 4200 },
    { code: '31-2300 Excavation', asset: 'DZ-31', kind: 'rented-in (actual, from reconciled ledger)', amount: 1418500 },
    { code: '33-4100 Storm drainage', asset: 'LD-12', kind: 'productive', tenths: 291, rate: 7200 },
    { code: '33-4100 Storm drainage', asset: 'LD-12', kind: 'idle', tenths: 42, rate: 3300 },
    { code: '01-5400 Temporary works', asset: 'LT-03', kind: 'productive', tenths: 340, rate: 600 }
  ];

  // Alternative-plan incident (from AL-9902)
  const incident = { alert: 'AL-9902', asset: 'EX-214', task: 'Trench run T3: 140 m of 1200 mm storm pipe', due: 'Fri 11 Dec 17:00', penaltyPerDay: 300000, crew: '6 (pipe gang)', crewRate: 37200 };
  const planOptions = [
    { id: 'A', kind: 'Substitute', title: 'Transfer EX-207 (32 t, owned) from Harbor Yard', detail: '9.4 km by lowboy LB-02 on Route 9 + Northgate link; avoids Kestrel Rd bridge (4.1 m clearance, load 4.4 m). EX-207 idle 61 % today; next service in 140 h.', tTenths: 18, idleTenths: 18, rental: 0, haul: 38000, penalty: 0, risk: 10, crewRate: 37200 },
    { id: 'B', kind: 'Rent', title: 'Rent 30 t excavator from Corran Hire', detail: '2 in stock; $1,240/day, delivery $300, quoted 3.5 h.', tTenths: 35, idleTenths: 35, rental: 124000, haul: 30000, penalty: 0, risk: 20, crewRate: 37200 },
    { id: 'C', kind: 'Rent', title: 'Rent 30 t excavator from Westlake Equipment', detail: '1 in stock; $1,090/day, delivery $250, quoted 6.0 h.', tTenths: 60, idleTenths: 60, rental: 109000, haul: 25000, penalty: 0, risk: 35, crewRate: 37200 },
    { id: 'D', kind: 'Reschedule', title: 'Move pipe gang to backfill T2; T3 slips one day', detail: 'Crew productive after 30 min; T3 resumes tomorrow 07:00 (20.3 h); one day past the due date.', tTenths: 203, idleTenths: 5, rental: 0, haul: 0, penalty: 300000, risk: 60, crewRate: 37200 },
    { id: 'X1', kind: 'Substitute', title: 'EX-219 (30 t, owned, Harbor Yard)', excluded: 'service overdue by 22 h (maintenance hold)' },
    { id: 'X2', kind: 'Rent', title: 'Delmar Plant, 30 t', excluded: 'no stock until 14 Dec' },
    { id: 'X3', kind: 'Substitute', title: 'LD-12 wheel loader', excluded: 'wrong class for 1200 mm pipe trench (needs 30 t+ excavator)' }
  ];

  const deliveries = [
    { id: 'DL-5519', what: 'Type 1 sub-base 18.0 t', truck: 'TR-22', to: 'Kestrel gate 1', customer: 'County Highways', status: 'delivered', eta: '09:41', qty: '18.0 / 18.0 t', pod: 'signed D. Varga · 3 photos · WB-55190' },
    { id: 'DL-5523', what: 'Concrete C32/40 8 m³', truck: 'MX-05', to: 'Kestrel pour B-2', customer: 'County Highways', status: 'en route', eta: '10:59 (revised +14)', qty: '8 m³', pod: '—' },
    { id: 'DL-5526', what: '1200 mm pipe × 6', truck: 'TR-17', to: 'Northgate gate 2', customer: 'Northgate Water Board', status: 'off route', eta: '11:18 (+9)', qty: '6 units', pod: '—' },
    { id: 'DL-5527', what: 'Kerb units 120 m', truck: 'TR-22', to: 'Elm Row plot 4', customer: 'Elm Row Homes', status: 'rejected part', eta: '08:20', qty: '96 / 120 m accepted', pod: '24 m rejected: chipped (4 photos)' },
    { id: 'DL-5530', what: 'EX-207 transfer (plan A)', truck: 'LB-02', to: 'Northgate gate 2', customer: 'internal', status: 'suggested', eta: '+1 h 48 m', qty: '1 machine', pod: '—' }
  ];

  root.DEMO = { NOW, tenant, sites, projects, assets, roads, lowBridge, batchPlant, routePlanned, routeActual, pathMX, pathPU, alerts, rentalContract, rentalWeek, rentalExtras, ledgerRows, supplierInvoice, supplierLedger, chargebackEntries, incident, planOptions, deliveries };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DEMO;
})(typeof window !== 'undefined' ? window : globalThis);
