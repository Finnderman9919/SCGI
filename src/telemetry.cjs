const grpc = require('@grpc/grpc-js');
const loader = require('@grpc/proto-loader');
const path = require('node:path');

const PREFIX = 'ANNUNCIATOR_STATE_';
function warning(value) {
  const name = String(value || '').replace(PREFIX, '');
  if (name.startsWith('MAJOR')) return 'critical';
  if (name.startsWith('MINOR')) return 'warning';
  if (name === 'NOMINAL' || name === 'OFF') return 'off';
  return null;
}
function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) < 1e20 ? value : null;
}
function ratio(value) {
  const n = finite(value);
  return n !== null && n >= 0 && n <= 1 ? n : null;
}
function locomotion(actor) { return String(actor?.state?.locomotion || ''); }
function selectVehicle(vehicle, vehicleAt, actor, now) {
  if (!vehicle) return null;
  const movement = locomotion(actor);
  if (movement.endsWith('_ON_FOOT') || movement.endsWith('_EVA')) return null;
  // Vehicle sections can be sparse while the character remains seated.
  if (movement.endsWith('_SEATED') || now - vehicleAt < 3000) return vehicle;
  return null;
}
function normalize(vehicle, actor) {
  const i = vehicle?.flight?.instruments;
  const a = vehicle?.annunciators;
  const p = vehicle?.power;
  return {
    name: vehicle ? (vehicle.className || vehicle.name || 'Unknown vehicle') : null,
    type: vehicle?.type || null,
    speed: finite(i?.speed),
    hull: ratio(vehicle?.health),
    hydrogen: ratio(i?.hydrogenFuel),
    quantum: ratio(i?.quantumFuel),
    heading: finite(i?.heading),
    mode: vehicle?.masterMode?.mode?.replace('VEHICLE_MASTER_MODE_', '') || null,
    lights: vehicle ? !!vehicle.lightsEnabled : null,
    power: p ? !!p.powerplants : null,
    engine: p ? !!p.engines : null,
    boost: i?.boost ? { engaged: !!i.boost.engaged, reserves: ratio(i.boost.reserves) } : null,
    warnings: a ? { power: warning(a.pwr), cooling: warning(a.cool), proximity: warning(a.prox), sensors: warning(a.radr), thrusters: warning(a.thr) } : {},
    temperature: finite(actor?.environment?.externalTemperature)
  };
}
function connect(onFrame, onStatus, passphrase = '', protoPath = path.join(__dirname, '../schema/telemetry.proto'), address = '127.0.0.1:2942') {
  const definition = loader.loadSync(protoPath, { longs: String, enums: String, defaults: true, oneofs: true, keepCase: false });
  const service = grpc.loadPackageDefinition(definition).sc.game.telemetry.v1.GameTelemetryService;
  const client = new service(address, grpc.credentials.createInsecure(), {
    'grpc.initial_reconnect_backoff_ms': 1000, 'grpc.max_reconnect_backoff_ms': 5000
  });
  let stopped = false, call, retry, vehicle, actor, vehicleAt = 0, actorAt = 0;
  let lastStatus;
  function report(status) {
    if (status !== lastStatus) { lastStatus = status; onStatus(status); }
  }
  function start() {
    if (stopped) return;
    report('Connecting to Star Citizen');
    const metadata = new grpc.Metadata();
    if (passphrase) metadata.set('authorization', 'Bearer ' + passphrase);
    call = client.telemetryStream({}, metadata);
    let ended = false;
    const finish = error => {
      if (ended || stopped) return;
      ended = true;
      vehicle = actor = undefined;
      vehicleAt = actorAt = 0;
      report(error && [grpc.status.UNAUTHENTICATED, grpc.status.PERMISSION_DENIED].includes(error.code)
        ? 'Game passphrase required or rejected' : 'Waiting for Star Citizen');
      retry = setTimeout(start, 3000);
    };
    call.on('data', frame => {
      const now = Date.now();
      if (frame.vehicle) { vehicle = frame.vehicle.state; vehicleAt = now; }
      if (frame.actor) { actor = frame.actor; actorAt = now; }
      const currentActor = now - actorAt < 3000 ? actor : null;
      const currentVehicle = selectVehicle(vehicle, vehicleAt, actor, now);
      if (frame.actor && !frame.vehicle && (locomotion(actor).endsWith('_ON_FOOT') || locomotion(actor).endsWith('_EVA'))) {
        vehicle = undefined;
        vehicleAt = 0;
      }
      report(currentVehicle ? 'Live' : 'Live · no vehicle data');
      onFrame(normalize(currentVehicle, currentActor));
    });
    call.on('error', finish);
    call.on('end', finish);
  }
  start();
  return () => { stopped = true; clearTimeout(retry); call?.cancel(); client.close(); };
}
module.exports = { normalize, warning, finite, ratio, selectVehicle, connect };
