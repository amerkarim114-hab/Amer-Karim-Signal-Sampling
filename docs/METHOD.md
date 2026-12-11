# Method

## Nyquist and aliasing

A signal sampled at `fs` can only represent frequencies below `fs/2`. Anything above folds back:

```
f_alias = |f - fs round(f / fs)|
```

computed here by folding into `[0, fs)` and then mirroring anything above `fs/2`:

```
r = f mod fs            (in [0, fs))
alias = r > fs/2 ? fs - r : r
```

So 800 Hz at 1000 Hz appears at 200 Hz, and 1200 Hz appears at 200 Hz as well: the samples of the
two tones are indistinguishable, which is the whole point of the sampling theorem.

## Discrete spectrum

```
X[k] = sum_{n=0}^{N-1} x[n] exp(-2 pi i k n / N)
```

computed directly, so the code is short enough to check by hand. Bin `k` sits at `k fs / N`. For a
real signal the spectrum is symmetric, and the upper half is the mirror image of the lower half, so
`peakBin` searches only `0..N/2`; searching the full range returns whichever of the two images wins
by floating point noise, which is exactly the bug the test suite caught here.

## Parseval

```
sum |x[n]|^2 = (1/N) sum |X[k]|^2
```

The tests require the two sides to agree to `1e-9` relative. It is a complete check on the
transform: any indexing or sign error in the kernel breaks it.

## RMS and decibels

```
rms = sqrt(mean(x^2))          for a sine of amplitude A this is A / sqrt(2)
dB  = 20 log10(|X| / reference)
```

## Sinc reconstruction

```
x(t) = sum_n x[n] sinc(pi (t fs - n))
```

The series is truncated to the record, so the reconstruction is exact at the sample instants and
carries a small error between them that is largest at the edges of the record. The test asserts
`1e-9` at the samples and `5e-3` between them in the middle, which is what the maths actually
supports; claiming exactness would be a lie the code cannot keep.

## Worked example

An 800 Hz tone sampled at 1000 Hz, 1000 samples:

```
Nyquist = 500 Hz, so 800 Hz is aliased
alias = 1000 - 800 = 200 Hz
samples: sin(2 pi 800 n/1000) = sin(2 pi 0.8 n) = -sin(2 pi 0.2 n)
DFT peak at bin 200, magnitude 500 = N/2
```

Every one of those numbers is asserted by the CLI check in CI.
