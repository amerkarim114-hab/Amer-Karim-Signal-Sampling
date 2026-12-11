/**
 * Amer Karim Signal Sampling - sampling, aliasing and spectra.
 * MIT License, Copyright (c) 2026 Amer Karim.
 */

export class SignalError extends Error {}

export function nyquist(fs) {
  if (!(fs > 0)) throw new SignalError("the sampling rate must be positive");
  return fs / 2;
}

/** Frequency you actually see when `f` is sampled at `fs`. */
export function aliasFrequency(f, fs) {
  if (!(fs > 0)) throw new SignalError("the sampling rate must be positive");
  if (!Number.isFinite(f)) throw new SignalError("the frequency must be finite");
  const r = ((f % fs) + fs) % fs;          // fold into [0, fs)
  return r > fs / 2 ? fs - r : r;
}

export function isAliased(f, fs) {
  return Math.abs(f) > nyquist(fs);
}

/** Samples of A sin(2 pi f t + phase) at n points spaced 1/fs apart. */
export function sineSamples({ amplitude = 1, frequency, phase = 0, fs, count }) {
  if (!(amplitude > 0)) throw new SignalError("amplitude must be positive");
  if (!(fs > 0)) throw new SignalError("the sampling rate must be positive");
  if (!Number.isInteger(count) || count < 4) {
    throw new SignalError("the sample count must be an integer of at least 4");
  }
  if (!Number.isFinite(frequency)) throw new SignalError("the frequency must be finite");
  const out = new Array(count);
  for (let i = 0; i < count; i += 1) {
    const t = i / fs;
    out[i] = amplitude * Math.sin(2 * Math.PI * frequency * t + phase);
  }
  return out;
}

/** Naive DFT: X[k] = sum x[n] exp(-2 pi i k n / N). Returns magnitudes. */
export function dftMagnitude(x) {
  if (!Array.isArray(x) || x.length < 4) {
    throw new SignalError("the DFT needs at least four samples");
  }
  const n = x.length;
  const out = new Array(n);
  for (let k = 0; k < n; k += 1) {
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i += 1) {
      const angle = (-2 * Math.PI * k * i) / n;
      re += x[i] * Math.cos(angle);
      im += x[i] * Math.sin(angle);
      if (!Number.isFinite(x[i])) throw new SignalError("samples must be finite");
    }
    out[k] = Math.hypot(re, im);
  }
  return out;
}

/** Bin centre frequencies for a length-n transform at rate fs. */
export function binFrequencies(n, fs) {
  if (!Number.isInteger(n) || n < 4) throw new SignalError("n must be an integer of at least 4");
  if (!(fs > 0)) throw new SignalError("the sampling rate must be positive");
  return Array.from({ length: n }, (_, k) => (k * fs) / n);
}

export function toDb(value, reference = 1) {
  if (!(reference > 0)) throw new SignalError("the reference must be positive");
  if (!(value >= 0)) throw new SignalError("the magnitude must not be negative");
  if (value === 0) return -Infinity;
  return 20 * Math.log10(value / reference);
}

export function rms(x) {
  if (!Array.isArray(x) || x.length === 0) throw new SignalError("rms needs samples");
  let sum = 0;
  for (const v of x) {
    if (!Number.isFinite(v)) throw new SignalError("samples must be finite");
    sum += v * v;
  }
  return Math.sqrt(sum / x.length);
}

/** Peak bin of a magnitude spectrum, ignoring the DC term. */
export function peakBin(magnitudes) {
  if (!Array.isArray(magnitudes) || magnitudes.length < 4) {
    throw new SignalError("a spectrum needs at least four bins");
  }
  // A real signal has a symmetric spectrum, so only the first half is
  // physical: bins above N/2 are the mirror image of the ones below.
  let best = 1;
  const last = Math.floor(magnitudes.length / 2);
  for (let k = 2; k <= last; k += 1) {
    if (magnitudes[k] > magnitudes[best]) best = k;
  }
  return best;
}

/** Parseval check: sum |x|^2 equals (1/N) sum |X|^2. */
export function parseval(x) {
  const mags = dftMagnitude(x);
  const time = x.reduce((a, v) => a + v * v, 0);
  const freq = mags.reduce((a, v) => a + v * v, 0) / x.length;
  return { time, freq };
}

/** Sinc reconstruction of a band-limited signal at an arbitrary time. */
export function reconstruct(samples, fs, t) {
  if (!(fs > 0)) throw new SignalError("the sampling rate must be positive");
  let sum = 0;
  for (let n = 0; n < samples.length; n += 1) {
    const x = Math.PI * (t * fs - n);
    const sinc = Math.abs(x) < 1e-12 ? 1 : Math.sin(x) / x;
    sum += samples[n] * sinc;
  }
  return sum;
}
