# MaxPackLoad · Public Reference Dataset

A reproducible benchmark for deterministic container loading. Same cargo list, same
settings, same answer — no clock, no random seed drift.

## What this dataset is

One mixed cargo list: **11 SKUs · 1,159 cartons** for the first container (plus 349
cartons assigned to a second container in the source worksheet). Carton dimensions
and weights are anonymised; SKU codes are `SKU-01` … `SKU-11`.

Container used for every published number below:

| Item | Value |
|---|---|
| Container | 40' Standard / 40GP |
| Internal dimensions | 12.00 × 2.35 × 2.38 m |
| Internal volume | 67.116 m³ |
| Gap | 0 cm |
| Scope | first container of a multi-container plan (identical to single-container result) |

## Published reference numbers

| Metric | Value |
|---|---|
| Cartons placed | 1,147 / 1,159 |
| Volume utilisation | 96.5% |
| Total loaded weight | 5,008 kg |
| Remaining cartons | 12 (second container) |
| Layout fingerprint (original names, includes SKU codes) | `8bf5788fa95ad3f4` |
| Geometric fingerprint (coordinates only) | `0f511bc383f95b54` |
| Determinism | 5 consecutive runs → 1 unique fingerprint |

Utilisation is a **volume** measure (sum of carton bounding boxes ÷ container internal
volume). It is not a weight measure, not an axle-load calculation, and not a lashing plan.

Gap sensitivity, measured as the average first-container fill across an 83-list
benchmark on a 40GP (1,328 runs in the full four-container-type sweep):

| Gap | 0 cm | 0.5 cm | 1 cm | 2 cm |
|---|---|---|---|---|
| Average fill | 82.1% | 78.9% | 78.7% | 78.2% |

The ladder is monotonic. A gap above the top rung is solved at the value you entered,
not silently capped; the response reports the gap actually applied.

## Important: what is anonymised and what it changes

The original list used customer-facing SKU codes. Two of those codes are also
registered in the solver configuration as preferred whole-block placements
(`prefixNames`). The solver matches those names by exact equality, so renaming
them breaks the match and falls back to automatic difficulty inference.

Measured on 2026-12-07 against the live `/api/plan`. Each row is five consecutive
runs producing one fingerprint:

| Data file / options | Cartons | Utilisation | Weight | Geometric fingerprint |
|---|---|---|---|---|
| Original names, default config | 1,147 | 96.5% | 5,008 kg | `0f511bc383f95b54` |
| This public file, default config | 1,126 | 95.5% | 4,931 kg | `7c59ee1a1941a377` |
| This file, `options.channel.prefixNames: ["SKU-01","SKU-10"]` | 1,147 | 96.5% | 5,008 kg | `0f511bc383f95b54` |

The last row reproduces the original result bit for bit: same carton count, same
per-SKU counts, same geometric fingerprint. The override must be sent under
`options.channel`; putting `prefixNames` at the top level of `options` is silently
ignored.

Two fingerprint conventions are in use and must not be compared directly. The
published layout fingerprint `8bf5788fa95ad3f4` hashes SKU names together with
coordinates, so it cannot be reproduced from an anonymised list by design. The
geometric fingerprint above hashes coordinates and dimensions only.

The difference between 1,126 and 1,147 is a **naming effect, not an algorithm
change**: geometry, weights and all solver settings are identical. Do not present
1,126 as the "official" figure — the official figure is 1,147 on the original list.
This file is published so the method can be inspected and re-run, not to replace
the production baseline.

## How to verify

```bash
# Requires a running MaxPackLoad API at http://localhost:3000 (local install)
node verify.mjs

# Or point the script at any compatible deployment:
LP_API=https://your-own-deployment.example node verify.mjs
```

The script calls `/api/plan`. The public demo site requires a free login for
that endpoint (HTTP 401 `AUTH_REQUIRED` for anonymous calls), so it cannot be
used as the verification target by default. Run against your own local/self-hosted
instance; `LP_API` overrides the base URL.

`verify.mjs` checks four things: arithmetic upper bound, gap monotonicity claim
(as published, from the benchmark table — it does not re-run the 83-list sweep),
the anonymised determinism check (5 calls, identical fingerprint), and that the
anonymised list with `options.channel.prefixNames` reproduces 1,147 / 96.5% /
5,008 kg. It reports the geometric fingerprint, not the name-inclusive one.

## Method (short)

Channel-block greedy with guillotine fallback. Deterministic restarts in the default
configuration; smaller fixed budgets on auxiliary passes such as container probing.
A candidate position whose footprint support is below the configured threshold is
skipped rather than deleting the carton. No cartons are removed to inflate the result,
no overhang is permitted, no clock reads, fixed seed.

## Boundaries — do not overclaim

- This is a **packing plan**, not a certified axle-load or lashing plan.
- Utilisation is volume-based; a high utilisation does not imply a stable or legal truck load.
- Door clearance matters: a 40GP has ~2.38 m internal height but only ~2.28 m door height.
- Results are deterministic for a given input; they are not a guarantee of physical feasibility.

## Reference

- Methodology: https://www.maxpackload.com/methodology
- Chinese methodology: https://www.maxpackload.com/zh/fangfalun
- Site: https://www.maxpackload.com

Published 2026-12-07. Maintainer: MaxPackLoad engineering team.
