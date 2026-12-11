import assert from "node:assert/strict";
import test from "node:test";
import {
  aliasFrequency, binFrequencies, dftMagnitude, isAliased, nyquist, parseval,
  peakBin, reconstruct, rms, SignalError, sineSamples, toDb,
} from "../src/sampling.js";

test("nyquist is half the sampling rate", () => {
  assert.equal(nyquist(1000), 500);
  assert.throws(() => nyquist(0), SignalError);
});

test("alias folding formula", () => {
  // 800 Hz sampled at 1000 Hz appears at 200 Hz
  assert.equal(aliasFrequency(800, 1000), 200);
  assert.equal(aliasFrequency(1200, 1000), 200);
  assert.equal(aliasFrequency(200, 1000), 200);
  assert.equal(aliasFrequency(500, 1000), 500);
  assert.equal(aliasFrequency(600, 1000), 400);
  assert.equal(aliasFrequency(-800, 1000), 200);
});

test("aliasing test", () => {
  assert.equal(isAliased(400, 1000), false);
  assert.equal(isAliased(500, 1000), false);
  assert.equal(isAliased(501, 1000), true);
});

test("samples of a sine", () => {
  const s = sineSamples({ amplitude: 2, frequency: 50, fs: 1000, count: 8 });
  assert.equal(s.length, 8);
  assert.ok(Math.abs(s[0]) < 1e-12);
  assert.ok(Math.abs(s[2] - 2 * Math.sin(2 * Math.PI * 50 * 2 / 1000)) < 1e-12);
});

test("DFT finds the bin of a sampled sine", () => {
  const fs = 1024;
  const n = 1024;
  const f = 64; // exactly bin 64
  const x = sineSamples({ amplitude: 1, frequency: f, fs, count: n });
  const mags = dftMagnitude(x);
  assert.equal(peakBin(mags), f);
  assert.ok(Math.abs(mags[f] - n / 2) < 1e-6);
  const freqs = binFrequencies(n, fs);
  assert.equal(freqs[f], f);
});

test("a non bin frequency leaks but peaks near the right place", () => {
  const fs = 1024;
  const n = 1024;
  const x = sineSamples({ amplitude: 1, frequency: 60.5, fs, count: n });
  const mags = dftMagnitude(x);
  const k = peakBin(mags);
  assert.ok(Math.abs(k - 60.5) <= 1.5);
});

test("Parseval holds", () => {
  const x = sineSamples({ amplitude: 3, frequency: 40, fs: 512, count: 512 });
  const { time, freq } = parseval(x);
  assert.ok(Math.abs(time - freq) / time < 1e-9);
});

test("rms of a sine is amplitude over root two", () => {
  const x = sineSamples({ amplitude: 5, frequency: 10, fs: 2000, count: 2000 });
  assert.ok(Math.abs(rms(x) - 5 / Math.SQRT2) < 1e-3);
});

test("decibels", () => {
  assert.equal(toDb(1), 0);
  assert.ok(Math.abs(toDb(10) - 20) < 1e-12);
  assert.ok(Math.abs(toDb(0.5) + 6.020599913279624) < 1e-9);
  assert.equal(toDb(0), -Infinity);
  assert.throws(() => toDb(-1), SignalError);
});

test("sinc reconstruction recovers the original sine", () => {
  const fs = 1000;
  const f = 50;
  // 2000 samples: one second of record. The series is truncated, so the
  // error is smallest in the middle of the record and largest at its edges.
  const samples = sineSamples({ amplitude: 1, frequency: f, fs, count: 2000 });
  for (const t of [0.50012, 0.5037, 0.5091]) {
    const want = Math.sin(2 * Math.PI * f * t);
    assert.ok(Math.abs(reconstruct(samples, fs, t) - want) < 5e-3);
  }
  // at the sample instants the reconstruction is exact by construction
  for (const n of [0, 7, 123]) {
    assert.ok(Math.abs(reconstruct(samples, fs, n / fs) - samples[n]) < 1e-9);
  }
});

test("an aliased sample set shows the alias, not the original", () => {
  const fs = 1000;
  const samples = sineSamples({ amplitude: 1, frequency: 800, fs, count: 1000 });
  const mags = dftMagnitude(samples);
  const k = peakBin(mags);
  assert.equal(k, 200); // 800 Hz folded to 200 Hz
});

test("validation", () => {
  assert.throws(() => sineSamples({ frequency: 1, fs: 0, count: 8 }), SignalError);
  assert.throws(() => sineSamples({ frequency: 1, fs: 100, count: 3 }), SignalError);
  assert.throws(() => sineSamples({ amplitude: 0, frequency: 1, fs: 100, count: 8 }), SignalError);
  assert.throws(() => dftMagnitude([1, 2]), SignalError);
  assert.throws(() => dftMagnitude([1, 2, 3, NaN]), SignalError);
  assert.throws(() => binFrequencies(3, 100), SignalError);
  assert.throws(() => rms([]), SignalError);
  assert.throws(() => peakBin([1, 2]), SignalError);
  assert.throws(() => aliasFrequency(Infinity, 100), SignalError);
});
