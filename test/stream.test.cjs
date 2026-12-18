const test = require('node:test');
const assert = require('node:assert/strict');
const grpc = require('@grpc/grpc-js');
const loader = require('@grpc/proto-loader');
const path = require('node:path');
const { connect } = require('../src/telemetry.cjs');
test('reads a simulated game stream', async () => {
  const proto = path.join(__dirname, '../schema/telemetry.proto');
  const service = grpc.loadPackageDefinition(loader.loadSync(proto)).sc.game.telemetry.v1.GameTelemetryService;
  const server = new grpc.Server();
  server.addService(service.service, { TelemetryStream(call) {
    call.write({ vehicle: { state: { className:'URSA', type:'VEHICLE_TYPE_GROUND',
      health:.9, flight:{ instruments:{ speed:12 } } } } });
  } });
  const port = await new Promise((resolve,reject) => server.bindAsync('127.0.0.1:0',
    grpc.ServerCredentials.createInsecure(), (err,p) => err ? reject(err) : resolve(p)));
  let stop, timeout;
  try {
    const frame = await new Promise((resolve,reject) => {
      timeout = setTimeout(()=>reject(new Error('Stream timed out')),5000);
      stop = connect(resolve,()=>{},'',proto,'127.0.0.1:'+port);
    });
    assert.equal(frame.name,'URSA'); assert.equal(frame.speed,12);
    assert.ok(Math.abs(frame.hull-.9)<.001);
  } finally { clearTimeout(timeout); stop?.(); server.forceShutdown(); }
});
