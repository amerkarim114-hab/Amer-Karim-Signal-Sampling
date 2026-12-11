/**
 * Writes demo_data.json for the live page by running the real analysis.
 */
import { writeFileSync } from "node:fs";
import { aliasFrequency, binFrequencies, dftMagnitude, isAliased, nyquist, peakBin, rms, sineSamples } from "../src/sampling.js";

const cases = [
  { name: "Well sampled", arabic: "تردد أقل من نايكويست", note: "A 50 Hz tone sampled at 1000 Hz. The peak sits exactly on bin 50 and the RMS matches A/root two.", frequency: 50, rate: 1000, count: 1000 },
  { name: "Near Nyquist", arabic: "قريب من نايكويست", note: "A 480 Hz tone at 1000 Hz: still under Nyquist, so the peak is still where the tone is.", frequency: 480, rate: 1000, count: 1000 },
  { name: "Aliased", arabic: "تردد مستعار", note: "An 800 Hz tone at 1000 Hz. The samples cannot tell it apart from 200 Hz, and the spectrum shows the 200 Hz alias.", frequency: 800, rate: 1000, count: 1000 },
  { name: "Badly undersampled", arabic: "أخذ عينات غير كافٍ", note: "A 1200 Hz tone at 1000 Hz folds to 200 Hz. Nothing in the samples reveals the original frequency.", frequency: 1200, rate: 1000, count: 1000 },
];

const out = cases.map((c) => {
  const samples = sineSamples({ amplitude: 1, frequency: c.frequency, fs: c.rate, count: c.count });
  const mags = dftMagnitude(samples);
  const freqs = binFrequencies(c.count, c.rate);
  const half = c.count / 2;
  const spectrum = [];
  for (let k = 0; k <= half; k += 1) {
    spectrum.push({ f: freqs[k], magnitude: Number(mags[k].toFixed(4)) });
  }
  const peak = peakBin(mags);
  return {
    ...c,
    nyquist: nyquist(c.rate),
    aliased: isAliased(c.frequency, c.rate),
    alias: aliasFrequency(c.frequency, c.rate),
    peakBin: peak,
    peakFrequency: freqs[peak],
    rms: Number(rms(samples).toFixed(4)),
    spectrum,
  };
});

const payload = {
  project: "Amer Karim Signal Sampling",
  generated_by: "tools/gen-demo.js",
  generated_at: new Date().toISOString(),
  source: "src/sampling.js (JavaScript)",
  cases: out,
};

writeFileSync("demo_data.json", JSON.stringify(payload, null, 2) + "\n");
console.log(`wrote demo_data.json: ${out.length} cases`);
