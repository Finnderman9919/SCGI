const test = require('node:test');
const assert = require('node:assert/strict');
const { normalize, warning, finite, ratio, selectVehicle } = require('../src/telemetry.cjs');
const loader = require('@grpc/proto-loader');
const path = require('node:path');
test('published schema loads with the telemetry stream', () => {
  const defs = loader.loadSync(path.join(__dirname, '../schema/telemetry.proto'));
  assert.ok(defs['sc.game.telemetry.v1.GameTelemetryService'].TelemetryStream);
});
test('normalizes supported readings and preserves missing values', () => {
  const f = normalize({className:'URSA',type:'VEHICLE_TYPE_GROUND',health:.96,
    flight:{instruments:{speed:12,hydrogenFuel:.7}},
    masterMode:{mode:'VEHICLE_MASTER_MODE_SCM'},lightsEnabled:true,
    power:{powerplants:true,engines:false},
    annunciators:{cool:'ANNUNCIATOR_STATE_MINOR_ON'}}, {environment:{externalTemperature:-24}});
  assert.equal(f.speed,12); assert.equal(f.hull,.96); assert.equal(f.mode,'SCM');
  assert.equal(f.quantum,null); assert.equal(f.engine,false); assert.equal(f.warnings.cooling,'warning');
});
test('invalid values and unspecified warnings stay unavailable', () => {
  assert.equal(finite(3.4028235e38),null);
  assert.equal(ratio(100),null);
  assert.equal(warning('ANNUNCIATOR_STATE_UNSPECIFIED'),null);
  assert.equal(warning('ANNUNCIATOR_STATE_MAJOR_FLASHING'),'critical');
});
test('keeps sparse vehicle readings while seated and clears them on foot', () => {
  const vehicle = { className:'URSA' };
  assert.equal(selectVehicle(vehicle, 1000, {state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED'}}, 6100), vehicle);
  assert.equal(selectVehicle(vehicle, 6000, {state:{locomotion:'ACTOR_LOCOMOTION_STATE_ON_FOOT'}}, 6100), null);
});
