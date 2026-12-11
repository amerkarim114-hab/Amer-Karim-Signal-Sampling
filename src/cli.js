#!/usr/bin/env node
/**
 * Amer Karim Signal Sampling command line.
 * usage: node src/cli.js --freq 800 --rate 1000 --count 1024 [--json]
 */
import { aliasFrequency, binFrequencies, dftMagnitude, isAliased, nyquist, peakBin, rms, sineSamples, toDb } from "./sampling.js";

function usage() {
  console.log(
    [
      "Amer Karim - signal sampling",
      "",
      "usage: signal --freq HZ --rate HZ [--count N] [--amplitude A] [--json]",
      "",
      "  --freq       signal frequency, Hz",
      "  --rate       sampling rate, Hz",
      "  --count      number of samples (default 1024)",
      "  --amplitude  amplitude (default 1)",
      "  --json       machine readable output",
    ].join("\n"),
  );
}

function main(argv) {
  let frequency = 0;
  let rate = 0;
  let count = 1024;
  let amplitude = 1;
  let json = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === "--freq") { frequency = Number(next); i += 1; }
    else if (arg === "--rate") { rate = Number(next); i += 1; }
    else if (arg === "--count") { count = Number(next); i += 1; }
    else if (arg === "--amplitude") { amplitude = Number(next); i += 1; }
    else if (arg === "--json") json = true;
    else if (arg === "--help" || arg === "-h") { usage(); return 0; }
    else { console.error(`unknown option ${arg}`); usage(); return 2; }
  }
  if (!(frequency > 0) || !(rate > 0)) { usage(); return 2; }

  try {
    const samples = sineSamples({ amplitude, frequency, fs: rate, count });
    const mags = dftMagnitude(samples);
    const k = peakBin(mags);
    const freqs = binFrequencies(count, rate);
    const result = {
      status: "ok",
      frequency,
      rate,
      count,
      nyquist: nyquist(rate),
      aliased: isAliased(frequency, rate),
      alias: aliasFrequency(frequency, rate),
      peakBin: k,
      peakFrequency: freqs[k],
      peakMagnitude: mags[k],
      peakDb: toDb(mags[k] / (count / 2)),
      rms: rms(samples),
      expectedRms: amplitude / Math.SQRT2,
    };
    if (json) { console.log(JSON.stringify(result)); return 0; }
    console.log("Amer Karim Signal Sampling");
    console.log(`signal ${frequency} Hz sampled at ${rate} Hz, Nyquist ${result.nyquist} Hz`);
    console.log(`aliased: ${result.aliased}   apparent frequency ${result.alias} Hz`);
    console.log(`peak bin ${k} = ${result.peakFrequency} Hz, magnitude ${mags[k].toFixed(3)} (${result.peakDb.toFixed(2)} dB)`);
    console.log(`rms ${result.rms.toFixed(4)}, expected ${result.expectedRms.toFixed(4)}`);
    return 0;
  } catch (error) {
    console.error(`error: ${error.message}`);
    if (json) console.log(JSON.stringify({ status: "error", message: error.message }));
    return 2;
  }
}

process.exit(main(process.argv.slice(2)));
