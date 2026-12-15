/**
 * Current voting / downvote power from an account's manabars, with the
 * regeneration since `last_update_time` (full recharge in 5 days).
 *
 * `account.voting_power` is NOT the current value: it is stored when the
 * account last voted and ignores the recharge since then.
 *
 * Max mana = effective vesting shares (own + received − delegated − the
 * pending power-down of this week), as on chain; downvote max = 1/4 of it.
 */
export const MANA_REGENERATION_SECONDS = 5 * 24 * 60 * 60;

const NEVER = '1969-12-31T23:59:59';

function amount(v: unknown): number {
  if (typeof v === 'number') return v;
  if (v && typeof v === 'object' && 'amount' in (v as Record<string, unknown>)) {
    return parseFloat(String((v as { amount: unknown }).amount)) || 0;
  }
  return parseFloat(String(v ?? '').split(' ')[0]) || 0;
}

export interface ManabarAccount {
  vesting_shares?: unknown;
  received_vesting_shares?: unknown;
  delegated_vesting_shares?: unknown;
  vesting_withdraw_rate?: unknown;
  to_withdraw?: unknown;
  withdrawn?: unknown;
  next_vesting_withdrawal?: string;
  voting_manabar?: { current_mana: unknown; last_update_time: number };
  downvote_manabar?: { current_mana: unknown; last_update_time: number };
}

/** Effective vesting shares in VESTS (not the 1e6 mana units). */
export function effectiveVests(account: ManabarAccount): number {
  let vests =
    amount(account.vesting_shares) + amount(account.received_vesting_shares) - amount(account.delegated_vesting_shares);
  const next = account.next_vesting_withdrawal;
  if (next && !next.startsWith(NEVER)) {
    // to_withdraw / withdrawn are raw integers (VESTS × 1e6).
    const left = (amount(account.to_withdraw) - amount(account.withdrawn)) / 1e6;
    vests -= Math.max(0, Math.min(amount(account.vesting_withdraw_rate), left));
  }
  return Math.max(0, vests);
}

function percent(
  bar: { current_mana: unknown; last_update_time: number } | undefined,
  maxMana: number,
  nowSec: number,
): number | undefined {
  if (!bar || !(maxMana > 0)) return undefined;
  const elapsed = Math.max(0, nowSec - Number(bar.last_update_time || 0));
  const current = Math.min(maxMana, amount(bar.current_mana) + (elapsed * maxMana) / MANA_REGENERATION_SECONDS);
  return Math.max(0, Math.min(100, (current / maxMana) * 100));
}

/** `{ upvote, downvote }` in percent (0–100), undefined when unreadable. */
export function currentVotingPower(
  account: ManabarAccount | null | undefined,
  nowSec: number = Math.floor(Date.now() / 1000),
): { upvote?: number; downvote?: number } {
  if (!account) return {};
  const maxMana = effectiveVests(account) * 1e6;
  return {
    upvote: percent(account.voting_manabar, maxMana, nowSec),
    downvote: percent(account.downvote_manabar, maxMana / 4, nowSec),
  };
}
