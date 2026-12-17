<!-- ak-author -->
<p align="center">
  <a href="https://eng-amer-karim.vercel.app"><img src="author.png" width="88" height="88" alt="Eng. Amer Karim"></a><br>
  <a href="https://eng-amer-karim.vercel.app"><b>Eng. Amer Karim</b> — Senior 2027 · One Day or Day One</a>
</p>

---

# Amer Karim Signal Sampling

What a sampled signal really contains: the Nyquist limit, the alias a tone folds to, the discrete
spectrum, RMS, decibels, and sinc reconstruction. Plain JavaScript, ES modules, no dependencies.

Built by **Amer Karim** for the waves and electronics side of the Thanawiya work.

- Live page: https://amerkarim114-hab.github.io/Amer-Karim-Signal-Sampling/
- Source: https://github.com/amerkarim114-hab/Amer-Karim-Signal-Sampling

## Use

```bash
npm test                                  # node --test, 12 groups
node src/cli.js --freq 800 --rate 1000    # the aliasing case
node src/cli.js --freq 50 --rate 1000 --json
```

```
Amer Karim Signal Sampling
signal 800 Hz sampled at 1000 Hz, Nyquist 500 Hz
aliased: true   apparent frequency 200 Hz
peak bin 200 = 200 Hz, magnitude 500.000 (0.00 dB)
rms 0.7071, expected 0.7071
```

| Flag | Meaning |
|---|---|
| `--freq` | signal frequency, Hz |
| `--rate` | sampling rate, Hz |
| `--count` | number of samples (default 1024) |
| `--amplitude` | amplitude (default 1) |
| `--json` | machine readable output |

## Functions

| Function | What it does |
|---|---|
| `nyquist(fs)` | half the sampling rate |
| `aliasFrequency(f, fs)` | the frequency actually seen, folded into `[0, fs/2]` |
| `isAliased(f, fs)` | whether the tone is above Nyquist |
| `sineSamples({...})` | sampled sine |
| `dftMagnitude(x)` | naive DFT magnitudes |
| `binFrequencies(n, fs)` | frequency of each bin |
| `peakBin(mags)` | strongest bin, searched over the physical half spectrum |
| `parseval(x)` | time-domain and frequency-domain energy, which must match |
| `rms(x)` | root mean square |
| `toDb(v)` | 20 log10 of a magnitude ratio |
| `reconstruct(samples, fs, t)` | sinc interpolation |

## Tests

`npm test` runs 12 groups: the Nyquist definition, the alias folding formula on six cases including
a negative frequency, the aliasing threshold, sine sampling, the DFT peak landing exactly on the bin
of a bin-centred tone with magnitude `N/2`, leakage for an off-bin tone, Parseval's identity,
`A/root two` RMS, decibels, sinc reconstruction (exact at the sample instants, `5e-3` between them
in the middle of the record), an 800 Hz tone at 1 kHz showing a 200 Hz peak, and every validation
error.

CI runs the suite on Node 18, 20 and 22, checks the CLI against the alias formula, checks the clean
tone lands on its own bin, rejects bad input, and regenerates the demo data.

## The live page

`index.html` reads `demo_data.json`, written by `tools/gen-demo.js`: four tones at 50, 480, 800 and
1200 Hz all sampled at 1000 Hz, each with its magnitude spectrum drawn from the DFT. The two above
Nyquist are marked as aliased and their peak sits where the alias lands, not where the tone is.

## Limits

- Naive O(N²) DFT, so the page uses 1000 samples; this is a teaching implementation, not an FFT.
- Real signals only: no quadrature data, no windowing, no spectral leakage correction, no filtering.
- The sinc reconstruction is a truncated series, so its error is smallest mid-record.

## License

MIT, Copyright (c) 2026 Amer Karim. See [LICENSE](LICENSE).
