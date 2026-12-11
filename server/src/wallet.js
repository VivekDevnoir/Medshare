import { one, query } from "./db.js";

export const TIERS = [
  { key: "seed", name: "Seed", threshold: 0 },
  { key: "sprout", name: "Sprout", threshold: 250 },
  { key: "guardian", name: "Guardian", threshold: 750 },
  { key: "champion", name: "Champion", threshold: 1500 },
  { key: "legend", name: "Legend", threshold: 3000 },
];

export function tierInfo(lifetime = 0) {
  let current = TIERS[0];
  let next = null;
  for (let i = 0; i < TIERS.length; i += 1) {
    if (lifetime >= TIERS[i].threshold) current = TIERS[i];
    else {
      next = TIERS[i];
      break;
    }
  }
  const span = next ? next.threshold - current.threshold : 0;
  const progress = next
    ? Math.max(0, Math.min(100, Math.round(((lifetime - current.threshold) / span) * 100)))
    : 100;
  return {
    key: current.key,
    name: current.name,
    threshold: current.threshold,
    next: next ? { name: next.name, threshold: next.threshold } : null,
    progress,
    toNext: next ? Math.max(0, next.threshold - lifetime) : 0,
  };
}

export async function getAccount(userId) {
  let account = await one("SELECT * FROM reward_accounts WHERE user_id = ?", [userId]);
  if (!account) {
    await query(
      "INSERT INTO reward_accounts (user_id, points, lifetime, redeemed) VALUES (?, 0, 0, 0)",
      [userId]
    );
    account = await one("SELECT * FROM reward_accounts WHERE user_id = ?", [userId]);
  }
  return account;
}

export function serializeAccount(account) {
  const lifetime = Number(account.lifetime || 0);
  return {
    id: account.id,
    points: Number(account.points || 0),
    lifetime,
    redeemed: Number(account.redeemed || 0),
    tier: tierInfo(lifetime),
  };
}

async function award(accountId, name) {
  const badge = await one("SELECT id FROM badges WHERE name = ?", [name]);
  if (!badge) return;
  await query(
    "INSERT IGNORE INTO account_badges (account_id, badge_id, earned_on) VALUES (?, ?, CURDATE())",
    [accountId, badge.id]
  );
}

/** Add points, write a ledger entry and auto-award milestone badges. */
export async function credit(userId, points, label, note = "") {
  if (!points) return getAccount(userId);
  const account = await getAccount(userId);
  await query(
    "UPDATE reward_accounts SET points = points + ?, lifetime = lifetime + ? WHERE id = ?",
    [points, points > 0 ? points : 0, account.id]
  );
  await query(
    "INSERT INTO ledger_entries (account_id, label, note, points, `date`, type) VALUES (?, ?, ?, ?, CURDATE(), ?)",
    [account.id, label, note, points, points >= 0 ? "earn" : "spend"]
  );

  const lifetime = Number(account.lifetime || 0) + (points > 0 ? points : 0);
  if (label.toLowerCase().includes("donation")) await award(account.id, "First donor");
  if (lifetime >= 500) await award(account.id, "Wellness warrior");
  if (lifetime >= 1500) await award(account.id, "Community champion");

  return getAccount(userId);
}

export async function spend(userId, cost, label, note = "") {
  const account = await getAccount(userId);
  if (Number(account.points) < cost) return { ok: false, account };
  await query(
    "UPDATE reward_accounts SET points = points - ?, redeemed = redeemed + ? WHERE id = ?",
    [cost, cost, account.id]
  );
  await query(
    "INSERT INTO ledger_entries (account_id, label, note, points, `date`, type) VALUES (?, ?, ?, ?, CURDATE(), 'spend')",
    [account.id, label, note, -cost]
  );
  return { ok: true, account: await getAccount(userId) };
}

export async function walletSummary(userId) {
  const account = await getAccount(userId);
  return serializeAccount(account);
}
