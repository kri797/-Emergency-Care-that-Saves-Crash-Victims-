/* GoldenHour crash detector: impact spike -> stillness check -> speed-drop context.
   Works in browser (window.CrashDetector) and Node (module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CrashDetector = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const G = 9.81;

  class CrashDetector {
    constructor(opts = {}) {
      this.impactG = opts.impactG ?? 4.0;          // spike threshold in g
      this.stillDelayMs = opts.stillDelayMs ?? 500; // ignore the bounce right after impact
      this.stillWindowMs = opts.stillWindowMs ?? 3000; // phone must stay still this long
      this.stillStd = opts.stillStd ?? 0.6;        // max std-dev of magnitude (m/s^2) = "still"
      this.minSpeedKmh = opts.minSpeedKmh ?? 15;   // below this (if GPS known) it's a drop, not a crash
      this.dropOverrideG = opts.dropOverrideG ?? 8; // very hard impacts count even at low speed
      this.reset();
    }

    reset() {
      this.state = 'MONITORING';
      this.impact = null;
      this.buf = [];
      this.speedHist = [];
    }

    setSpeed(kmh, t) {
      if (kmh == null || isNaN(kmh)) return;
      this.speedHist.push({ t, kmh });
      if (this.speedHist.length > 200) this.speedHist.shift();
    }

    _speedBefore(t) {
      const w = this.speedHist.filter(s => s.t >= t - 10000 && s.t <= t);
      return w.length ? Math.max(...w.map(s => s.kmh)) : null;
    }

    _speedNow() {
      const l = this.speedHist[this.speedHist.length - 1];
      return l ? l.kmh : null;
    }

    // s = { t (ms), ax, ay, az } in m/s^2 INCLUDING gravity. Returns a crash event or null.
    feed(s) {
      const mag = Math.hypot(s.ax, s.ay, s.az);
      if (this.state === 'MONITORING') {
        if (mag / G >= this.impactG) {
          this.impact = { t: s.t, peakG: mag / G, speedBefore: this._speedBefore(s.t) };
          this.buf = [];
          this.state = 'CONFIRMING';
        }
        return null;
      }
      // CONFIRMING
      const dt = s.t - this.impact.t;
      if (dt < this.stillDelayMs) {
        this.impact.peakG = Math.max(this.impact.peakG, mag / G);
        return null;
      }
      this.buf.push(mag);
      if (dt < this.stillDelayMs + this.stillWindowMs) return null;

      const mean = this.buf.reduce((a, b) => a + b, 0) / this.buf.length;
      const std = Math.sqrt(this.buf.reduce((a, b) => a + (b - mean) ** 2, 0) / this.buf.length);
      const still = std < this.stillStd && Math.abs(mean - G) < 2;
      const imp = this.impact;
      this.reset();
      if (!still) return null; // user moved the phone -> false alarm

      const known = imp.speedBefore != null;
      if (known && imp.speedBefore < this.minSpeedKmh && imp.peakG < this.dropOverrideG) return null; // dropped phone

      const speedAfter = this._speedNow();
      return {
        type: 'CRASH', t: s.t, peakG: +imp.peakG.toFixed(1),
        speedBefore: known ? Math.round(imp.speedBefore) : null,
        speedAfter: speedAfter == null ? null : Math.round(speedAfter),
        severity: CrashDetector.severity(imp.peakG, imp.speedBefore)
      };
    }

    static severity(peakG, speed) {
      const sp = speed || 0;
      if (peakG >= 8 || sp >= 50) return 'HIGH';
      if (peakG >= 5 || sp >= 30) return 'MEDIUM';
      return 'LOW';
    }
  }
  return CrashDetector;
});
