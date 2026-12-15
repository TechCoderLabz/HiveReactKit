// Run: npx tsx src/utils/profileVp.test.ts
import assert from 'node:assert/strict'
import { currentVotingPower, effectiveVests, MANA_REGENERATION_SECONDS } from './manabar'
import { pickProfileMetadata } from './profileMetadata'

// @chireerocks-like: stored voting_power 65.08 %, last vote > 5 days of
// recharge ago relative to `now` → 100 %.
const base = {
  vesting_shares: '1000.000000 VESTS',
  received_vesting_shares: '0.000000 VESTS',
  delegated_vesting_shares: '0.000000 VESTS',
  vesting_withdraw_rate: '0.000000 VESTS',
  next_vesting_withdrawal: '1969-12-31T23:59:59',
  to_withdraw: 0,
  withdrawn: 0,
}
const t0 = 1_800_000_000
const maxMana = 1000 * 1e6
const acc = {
  ...base,
  voting_manabar: { current_mana: 0.6508 * maxMana, last_update_time: t0 },
  downvote_manabar: { current_mana: maxMana / 4, last_update_time: t0 },
}
assert.equal(Math.round(currentVotingPower(acc, t0).upvote! * 100) / 100, 65.08, 'no time passed')
// 20 % of a full recharge in 1 day
const oneDay = currentVotingPower(acc, t0 + 86400).upvote!
assert.ok(Math.abs(oneDay - 85.08) < 1e-9, `one day later: ${oneDay}`)
assert.equal(currentVotingPower(acc, t0 + 2 * 86400).upvote, 100, 'capped at 100')
assert.equal(currentVotingPower(acc, t0).downvote, 100)
assert.equal(MANA_REGENERATION_SECONDS, 432000)

// Delegations and an active power-down change max mana.
assert.equal(effectiveVests({ ...base, received_vesting_shares: '500.000000 VESTS', delegated_vesting_shares: '200.000000 VESTS' }), 1300)
assert.equal(
  effectiveVests({ ...base, vesting_withdraw_rate: '76.923076 VESTS', next_vesting_withdrawal: '2026-12-20T00:00:00', to_withdraw: 1000e6, withdrawn: 0 }),
  1000 - 76.923076,
)
assert.deepEqual(currentVotingPower(null), {})
assert.deepEqual(currentVotingPower({ ...base, vesting_shares: '0.000000 VESTS', voting_manabar: { current_mana: 0, last_update_time: t0 } }, t0), { upvote: undefined, downvote: undefined })

// Profile: posting_json_metadata wins as a whole; json_metadata only without it.
const steemit = JSON.stringify({ profile: { name: 'Old', website: 'https://steemit.com/@x', location: 'Pune' } })
assert.deepEqual(
  pickProfileMetadata({ posting_json_metadata: JSON.stringify({ profile: { about: 'poet', profile_image: 'https://a/b.jpg' } }), json_metadata: steemit }),
  { about: 'poet', profile_image: 'https://a/b.jpg' },
)
assert.equal(pickProfileMetadata({ posting_json_metadata: '', json_metadata: steemit })?.website, 'https://steemit.com/@x')
assert.equal(pickProfileMetadata({ posting_json_metadata: '{"other":1}', json_metadata: steemit })?.name, 'Old', 'no profile key → json_metadata')
assert.equal(pickProfileMetadata({ posting_json_metadata: '{bad', json_metadata: steemit })?.name, 'Old', 'invalid JSON → json_metadata')
assert.equal(pickProfileMetadata({ posting_json_metadata: { profile: { name: 'Obj' } } })?.name, 'Obj', 'pre-parsed object')
assert.equal(pickProfileMetadata({}), null)

console.log('profileVp tests passed')
