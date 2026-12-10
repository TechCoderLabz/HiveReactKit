// Run: npx tsx src/store/walletPrice.test.ts
import assert from 'node:assert/strict'
import { hivePriceFromMedian } from './walletStore'

// Current node shape: large totals on both sides.
const p = hivePriceFromMedian({ base: '591962734.580 HBD', quote: '18218803347.660 HIVE' })
assert.ok(Math.abs(p - 0.032492) < 0.000001, String(p))
// Old shape: quote 1.000 HIVE.
assert.equal(hivePriceFromMedian({ base: '0.240 HBD', quote: '1.000 HIVE' }), 0.24)
// Unreadable → 0, never Infinity/NaN.
assert.equal(hivePriceFromMedian({ base: '1.000 HBD', quote: '0.000 HIVE' }), 0)
assert.equal(hivePriceFromMedian(null), 0)
assert.equal(hivePriceFromMedian({ base: 'x', quote: '1.000 HIVE' }), 0)
console.log('walletPrice tests passed')
