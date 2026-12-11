import { Router } from "express";
import { one, query } from "../db.js";
import { requireAuth } from "../auth.js";
import { asyncHandler, clean, httpError } from "../utils.js";
import { credit } from "../wallet.js";

const router = Router();

const ROLES = [
  "Delivery volunteer",
  "Pharmacy assistant",
  "Care companion",
  "Driver",
  "Community outreach",
  "Data & records",
];

function toVolunteer(row) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    role: row.role,
    city: row.city || "",
    availability: row.availability || "",
    hours: Number(row.hours || 0),
    joined: row.joined,
  };
}

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const rows = await query(
      "SELECT id, code, name, role, city, availability, hours, joined FROM volunteers ORDER BY hours DESC, name ASC"
    );
    const volunteers = rows.map(toVolunteer);
    res.json({
      volunteers,
      leaderboard: volunteers.slice(0, 5),
      roles: ROLES,
      summary: {
        total: volunteers.length,
        hours: volunteers.reduce((s, v) => s + v.hours, 0),
        cities: new Set(volunteers.map((v) => v.city).filter(Boolean)).size,
      },
    });
  })
);

router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await one("SELECT id FROM volunteers WHERE user_id = ?", [req.user.id]);
    if (existing) throw httpError(409, "You are already registered as a volunteer.");

    const b = req.body || {};
    const name = clean(b.name, 120) || req.user.name;
    const role = ROLES.includes(b.role) ? b.role : ROLES[0];
    const city = clean(b.city, 80) || req.user.city || "";
    const availability = clean(b.availability, 60) || "Weekends";
    const phone = clean(b.phone, 24) || req.user.phone || "";
    const skills = clean(b.skills, 500);

    const code = `VOL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const result = await query(
      `INSERT INTO volunteers (code, user_id, name, role, city, availability, hours, phone, email, skills, joined)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, CURDATE())`,
      [code, req.user.id, name, role, city || null, availability, phone || null, req.user.email, skills || null]
    );

    await credit(req.user.id, 40, "Volunteer joined", `${name} · ${role}`);
    const row = await one(
      "SELECT id, code, name, role, city, availability, hours, joined FROM volunteers WHERE id = ?",
      [result.insertId]
    );
    res.status(201).json({
      volunteer: toVolunteer(row),
      points: 40,
      message: `Welcome aboard, ${name.split(" ")[0]}! 40 reward points added.`,
    });
  })
);

export default router;
