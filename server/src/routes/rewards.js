import { Router } from "express";
import { one, query, transaction } from "../db.js";
import { requireAuth } from "../auth.js";
import { asyncHandler, num } from "../utils.js";
import { getAccount, serializeAccount, spend } from "../wallet.js";

const router = Router();
router.use(requireAuth);

function toItem(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description || "",
    cost: Number(row.cost || 0),
    category: row.category || "Health",
    emoji: row.emoji || "🎁",
    artClass: row.art_class || "",
    stock: Number(row.stock || 0),
  };
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const account = await getAccount(req.user.id);
    const catalogRows = await query("SELECT * FROM reward_items WHERE active = 1 ORDER BY cost ASC, name ASC");
    const ledgerRows = await query(
      "SELECT * FROM ledger_entries WHERE account_id = ? ORDER BY `date` DESC, id DESC LIMIT 20",
      [account.id]
    );
    const badgeRows = await query("SELECT * FROM badges ORDER BY id ASC");
    const earnedRows = await query("SELECT badge_id FROM account_badges WHERE account_id = ?", [account.id]);
    const earned = new Set(earnedRows.map((r) => r.badge_id));
    const points = Number(account.points || 0);

    res.json({
      wallet: serializeAccount(account),
      catalog: catalogRows.map((row) => {
        const item = toItem(row);
        return {
          ...item,
          affordable: points >= item.cost,
          shortfall: Math.max(0, item.cost - points),
        };
      }),
      ledger: ledgerRows.map((row) => ({
        id: row.id,
        label: row.label,
        note: row.note || "",
        points: Number(row.points || 0),
        date: row.date,
        type: row.type,
      })),
      badges: badgeRows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description || "",
        emoji: row.emoji || "🏅",
        earned: earned.has(row.id),
      })),
    });
  })
);

router.post(
  "/redeem",
  asyncHandler(async (req, res) => {
    const itemId = Math.round(num(req.body.itemId, 0));
    const item = await one("SELECT * FROM reward_items WHERE id = ? AND active = 1", [itemId]);
    if (!item) {
      const err = new Error("Reward not found.");
      err.status = 404;
      throw err;
    }

    const account = await getAccount(req.user.id);
    if (Number(account.points) < Number(item.cost)) {
      const err = new Error(
        `You need ${Number(item.cost) - Number(account.points)} more points for ${item.name}.`
      );
      err.status = 400;
      throw err;
    }

    await transaction(async (conn) => {
      if (Number(item.stock) > 0) {
        const [[fresh]] = await conn.query("SELECT stock FROM reward_items WHERE id = ? FOR UPDATE", [itemId]);
        if (Number(fresh.stock) <= 0) {
          const err = new Error(`${item.name} just went out of stock.`);
          err.status = 409;
          throw err;
        }
        await conn.query("UPDATE reward_items SET stock = stock - 1 WHERE id = ?", [itemId]);
      }
    });

    const result = await spend(req.user.id, Number(item.cost), "Reward redeemed", item.name);
    const freshAccount = await getAccount(req.user.id);
    res.json({
      wallet: serializeAccount(freshAccount),
      ok: result.ok,
      message: `${item.emoji} ${item.name} redeemed. A confirmation code has been sent to your mobile.`,
    });
  })
);

export default router;
