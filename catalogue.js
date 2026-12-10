/* §8 alert catalogue: every alert type named in the brief, with default severity, source, cost basis and action.
   Severity: C = Critical (ack + escalation), H = High (reminders), I = Info (summaries). */
(function (root) {
  const CAT = [
    { group: 'Health and safety', cost: 'repair risk by class + downtime × day rate + idle crew $/h', items: [
      ['Active engine fault', 'C', 'J1939 DM1 (PGN 65226) red stop lamp / OBD Mode 03', 'Stop, inspect, open work order'],
      ['Warning lamp on', 'H', 'DM1 lamp status bits (MIL, RSL, AWL, PL)', 'Check DTC list, book inspection'],
      ['Overheating', 'C', 'SPN 110 above limit for N s', 'Stop engine, cool down, mechanic'],
      ['Low oil pressure', 'C', 'SPN 100 below limit at rpm > idle', 'Stop engine immediately'],
      ['Abnormal coolant temperature', 'H', 'SPN 110 trend vs class baseline', 'Check radiator, fan, level'],
      ['Low battery', 'H', 'SPN 168 / tracker supply voltage', 'Charge or replace before next shift'],
      ['Low fuel', 'H', 'SPN 96 / PID 0x2F below %', 'Schedule bowser run'],
      ['Low DEF', 'H', 'SPN 1761 below % (derate risk)', 'Top up DEF before derate'],
      ['Service due soon', 'I', 'engine hours vs service plan', 'Book service slot'],
      ['Service overdue', 'H', 'engine hours past interval', 'Block assignment until serviced'],
      ['Failed inspection', 'C', 'mobile pre-start checklist', 'Tag out, assign mechanic'],
      ['Reported defect', 'H', 'operator app + photos', 'Triage, work order'],
      ['Harsh braking', 'I', 'tracker accelerometer', 'Coach driver (weekly summary)'],
      ['Impact', 'C', 'accelerometer g-threshold', 'Call operator, check for injury and damage'],
      ['Rollover', 'C', 'tilt angle + impact', 'Emergency call tree, location to responders'],
      ['Speeding', 'H', 'GPS / SPN 84 vs road or site limit', 'Notify supervisor'],
      ['Seatbelt unfastened (where supported)', 'H', 'OEM or tracker digital input', 'Notify operator and supervisor'],
      ['Operator certification expiring', 'H', 'operator records, 30/7/1 days', 'Renew or reassign'],
      ['Equipment certification expiring', 'H', 'thorough-examination records (cranes, lifting gear)', 'Book examination; block lifts after expiry']
    ]},
    { group: 'Security', cost: 'asset replacement value, fuel at $/L, incident cost', items: [
      ['Unauthorized movement', 'C', 'GPS movement with ignition off or out of schedule', 'Call security, live location'],
      ['Operation outside approved hours', 'C', 'ignition vs asset/site schedule', 'Confirm with supervisor'],
      ['Geofence violation', 'H', 'PostGIS enter/exit', 'Confirm transfer or recover'],
      ['Stationary fuel loss', 'C', 'fuel level drop with engine off and speed 0', 'Inspect tank, review camera'],
      ['Tracker power disconnected', 'C', 'external power lost, on backup battery', 'Inspect wiring, possible theft'],
      ['Positioning interference', 'C', 'GNSS jamming flag / sudden loss with motion', 'Treat as theft attempt'],
      ['SIM removed', 'C', 'device tamper event / last gasp', 'Security check'],
      ['Enclosure tampering', 'H', 'case-open input', 'Installer + security check'],
      ['Operation without assigned operator', 'H', 'ignition with no BLE badge / PIN', 'Identify operator, stop if unknown']
    ]},
    { group: 'Operations', cost: 'idle $/h by class, delay h × crew $/h, penalty $/day', items: [
      ['Late arrival', 'H', 'ETA vs schedule window', 'Inform site, re-sequence'],
      ['Missing arrival', 'C', 'no geofence entry by window end', 'Locate asset, alternative plan'],
      ['Predicted delay', 'H', 'ETA model (traffic + dwell history)', 'Re-plan before it happens'],
      ['Excessive idling (with hourly cost)', 'H', 'idle rule over N min', 'Shut down or reassign'],
      ['Concrete discharge deadline', 'C', 'batch time + limit vs ETA', 'Hold pump crew, clear gate'],
      ['Weather lifting restriction', 'C', 'wind forecast/anemometer vs crane chart', 'Suspend lifts, re-plan'],
      ['Missing attachment', 'H', 'BLE tag not near host machine', 'Find or send attachment'],
      ['Missing companion equipment', 'H', 'required set (e.g. excavator + breaker) incomplete', 'Dispatch companion'],
      ['Route deviation', 'H', 'map-matched path vs planned corridor', 'Call driver, update ETA'],
      ['Restricted road', 'C', 'truck restriction layer on route', 'Reroute now'],
      ['Low bridge', 'C', 'vehicle + load height vs clearance', 'Stop and reroute']
    ]},
    { group: 'Delivery', cost: 'material value, redelivery cost, waiting crew', items: [
      ['Dispatched', 'I', 'dispatch event', 'Customer notified'],
      ['Material quantity discrepancy', 'H', 'loaded vs delivered vs ordered', 'Credit note or top-up'],
      ['Revised arrival estimate', 'I', 'ETA change over N min', 'Customer notified'],
      ['Arrived', 'I', 'site geofence entry', 'Gate ready'],
      ['Proof of delivery', 'I', 'signature + photos captured', 'Invoice line unlocked'],
      ['Rejected delivery', 'H', 'rejection in POD with reason', 'Return, replace, credit']
    ]},
    { group: 'Commercial', cost: 'over-cap $/h, overbilled amount, revenue at risk', items: [
      ['Approaching rental cap', 'H', 'ledger pace vs contract hours/value cap', 'Extend or return early'],
      ['Overdue return', 'H', 'return date passed, still on rent', 'Off-rent call, charge per contract'],
      ['Idle rented machine', 'H', 'rented-in asset idle N days', 'Off-rent it, save daily rate'],
      ['Invoice discrepancy', 'H', 'supplier invoice vs ledger', 'Dispute with evidence pack'],
      ['Unauthorized rental usage', 'H', 'use outside contract hours/site', 'Bill per contract or stop'],
      ['Subscription limit', 'I', 'assets/users/SMS vs plan', 'Upgrade or tidy'],
      ['Payment failure', 'H', 'billing provider webhook', 'Retry, update card'],
      ['Dispute opened', 'H', 'customer or supplier dispute', 'Assign to finance']
    ]},
    { group: 'Device health', cost: 'unbilled hours risk, blind-spot risk', items: [
      ['Tracker offline', 'H', 'no report past expected interval', 'Installer visit'],
      ['Low backup battery', 'H', 'backup battery %', 'Check main power'],
      ['Missing positioning signal', 'H', 'no valid GNSS fix N min', 'Check antenna'],
      ['Missing CAN data', 'H', 'no J1939 frames while ignition on', 'Check CAN tap'],
      ['Data allowance limit', 'I', 'SIM usage vs plan', 'Lower rate or upgrade SIM'],
      ['Failed firmware update', 'H', 'OTA job result', 'Retry, roll back'],
      ['Stale telemetry', 'H', 'last reading age by signal', 'Mark data stale in UI and billing']
    ]}
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = CAT; else root.CAT = CAT;
})(typeof window !== 'undefined' ? window : globalThis);
