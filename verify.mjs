// Public dataset verification. Run from this directory:
//   node verify.mjs
// Requires MaxPackLoad API at http://localhost:3000 (LP_API env overrides).
// No clock, no random input — five identical calls must give one fingerprint.
import fs from 'node:fs'
import crypto from 'node:crypto'

const API = process.env.LP_API || 'http://localhost:3000'
const raw = JSON.parse(fs.readFileSync(new URL('./cargo-default-public.json', import.meta.url), 'utf8'))
const cargo = raw.map((c, i) => ({
  code: 'C' + i,
  kind: c.kind || 'carton',
  name: c.sku,
  L: c.L, W: c.W, H: c.H,
  qty: c.qtyCNTR1,
  weight: c.weight
})).filter(c => c.qty > 0)

const qty = cargo.reduce((a, c) => a + c.qty, 0)
const volume = cargo.reduce((a, c) => a + c.L * c.W * c.H * c.qty, 0)
const CONTAINER_VOLUME = 67.116 // 12.00 x 2.35 x 2.38 m, 40GP

const fingerprint = r => {
  const items = (r.items || [])
    .map(i => [i.x, i.y, i.z, i.L, i.W, i.H].map(v => typeof v === 'number' ? v.toFixed(5) : v).join('|'))
    .sort()
  return crypto.createHash('sha256').update(items.join('\n')).digest('hex').slice(0, 16)
}

async function plan() {
  const res = await fetch(API + '/api/plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      containerKey: '40g',
      options: {
        strategy: 'channel',
        stacking: '2',
        channel: { prefixNames: ['SKU-01', 'SKU-10'] }
      },
      cargo
    })
  })
  if (!res.ok) throw new Error('API returned ' + res.status)
  return res.json()
}

console.log('SKUs:', cargo.length, '| cartons:', qty)
console.log('Volume of all cartons:', volume.toFixed(3), 'm3')
console.log('Arithmetic upper bound (volume division):', (volume / CONTAINER_VOLUME * 100).toFixed(1) + '%')
console.log('  -> This is a theoretical bound, not an achievable packing result.\n')

const seen = new Set()
let first
for (let i = 1; i <= 5; i++) {
  const r = await plan()
  const fp = fingerprint(r)
  seen.add(fp)
  if (!first) first = r
  console.log(`run ${i}: ${r.totalBoxes}/${qty} cartons · ${r.utilization}% · ${r.totalWeight} kg · ${fp}`)
}

console.log('\nDistinct fingerprints:', seen.size, seen.size === 1 ? 'OK deterministic' : 'FAIL not deterministic')
console.log('Anonymised dataset result:',
  `${first.totalBoxes}/${qty} · ${first.utilization}% · ${first.totalWeight} kg`)
console.log('Geometric fingerprint:', [...seen][0], '(coordinates and dimensions only)')
console.log('Published layout fingerprint 8bf5788fa95ad3f4 includes SKU names,')
console.log('so it is not reproducible from an anonymised list by design.')

if (seen.size !== 1) process.exitCode = 1
