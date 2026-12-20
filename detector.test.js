const CrashDetector = require('../detector.js');
const assert = require('assert');
const G = 9.81;

function run(det, { speed, peakG, stillAfter = true, shakeAfter = false }) {
  let t = 0, ev = null;
  det.setSpeed(speed, 0); det.setSpeed(speed, 6000);
  const step = (ax, ay, az) => { const e = det.feed({ t, ax, ay, az }); if (e) ev = e; t += 20; };
  for (; t < 8000;) step(0, 0, G + (Math.random() - .5) * 1.2);          // normal driving noise
  for (let i = 0; i < 3; i++) step(0, 0, peakG * G);                       // impact spike
  det.setSpeed(0, t);
  for (let i = 0; i < 250; i++) {                                          // ~5 s after impact
    if (shakeAfter) step((Math.random() - .5) * 30, (Math.random() - .5) * 30, G + (Math.random() - .5) * 30);
    else step(0, 0, G + (Math.random() - .5) * 0.2);
  }
  return ev;
}

// 1. High-speed crash then stillness -> HIGH severity alert
let ev = run(new CrashDetector(), { speed: 62, peakG: 9 });
assert(ev && ev.type === 'CRASH' && ev.severity === 'HIGH', 'high-speed crash should trigger HIGH');

// 2. Medium crash
ev = run(new CrashDetector(), { speed: 35, peakG: 5 });
assert(ev && ev.severity === 'MEDIUM', 'medium crash');

// 3. Phone dropped while standing still (speed 0, 6 g) -> ignored
ev = run(new CrashDetector(), { speed: 0, peakG: 6 });
assert(ev === null, 'dropped phone must not trigger');

// 4. Spike followed by continued movement (rider is fine / phone picked up) -> ignored
ev = run(new CrashDetector(), { speed: 50, peakG: 7, shakeAfter: true });
assert(ev === null, 'continued movement must not trigger');

// 5. Pothole bump (2.5 g) below threshold -> ignored
ev = run(new CrashDetector(), { speed: 50, peakG: 2.5 });
assert(ev === null, 'pothole must not trigger');

// 6. No GPS available, big impact + still -> still triggers
ev = run(new CrashDetector(), { speed: null, peakG: 8 });
assert(ev && ev.type === 'CRASH', 'no-GPS fallback should still trigger');

console.log('All 6 detector tests passed');
