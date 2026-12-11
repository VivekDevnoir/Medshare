import { Router } from "express";
import { one, query } from "../db.js";
import { isAdmin, requireAuth } from "../auth.js";
import { asyncHandler, clean, daysUntil, httpError, isoDay, num, todayIso } from "../utils.js";
import { credit } from "../wallet.js";

const router = Router();

const SORTS = {
  expiry: "m.expiry ASC",
  newest: "m.added_on DESC, m.id DESC",
  name: "m.name ASC",
  quantity: "m.quantity DESC",
};

const DESTINATION_CHOICES = ["NGO", "Government", "Patient"];
const MIN_SHELF_DAYS = 90;

const SELECT_MEDICINE = `
  SELECT m.id, m.code, m.name, m.generic, m.strength, m.form, m.category,
         m.quantity, m.batch, m.manufactured_on AS manufacturedOn, m.expiry,
         m.donor, m.donor_type AS donorType, m.location, m.status,
         m.condition_note AS conditionNote, m.description,
         m.added_on AS addedOn, m.created_by AS createdBy,
         DATEDIFF(m.expiry, CURDATE()) AS daysLeft,
         GROUP_CONCAT(d.name ORDER BY d.name SEPARATOR ',') AS destinationCsv
  FROM medicines m
  LEFT JOIN medicine_destinations md ON md.medicine_id = m.id
  LEFT JOIN destinations d ON d.id = md.destination_id
`;

function toMedicine(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    generic: row.generic || "",
    strength: row.strength || "",
    form: row.form || "",
    category: row.category || "General",
    quantity: Number(row.quantity || 0),
    batch: row.batch || "",
    manufacturedOn: row.manufacturedOn || null,
    expiry: row.expiry,
    donor: row.donor || "",
    donorType: row.donorType || "",
    location: row.location || "",
    status: row.status,
    condition: row.conditionNote || "",
    description: row.description || "",
    addedOn: row.addedOn,
    daysLeft: Number(row.daysLeft || 0),
    destinations: row.destinationCsv ? row.destinationCsv.split(",") : [],
    expiringSoon: Number(row.daysLeft || 0) >= 0 && Number(row.daysLeft || 0) <= 90,
  };
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = clean(req.query.q, 120);
    const category = clean(req.query.category || "All", 60);
    const sort = SORTS[req.query.sort] ? req.query.sort : "expiry";

    const where = ["m.status = 'available'"];
    const params = [];
    if (q) {
      where.push("(m.name LIKE ? OR m.generic LIKE ? OR m.category LIKE ? OR m.batch LIKE ? OR m.donor LIKE ?)");
      const like = `%${q}%`;
      params.push(like, like, like, like, like);
    }
    if (category && category !== "All") {
      where.push("m.category = ?");
      params.push(category);
    }

    const rows = await query(
      `${SELECT_MEDICINE} WHERE ${where.join(" AND ")} GROUP BY m.id ORDER BY ${SORTS[sort]}`,
      params
    );

    const categories = await query(
      "SELECT DISTINCT category FROM medicines WHERE status = 'available' AND category <> '' ORDER BY category"
    );
    const summary = await one(
      `SELECT COUNT(*) AS listings, COALESCE(SUM(quantity), 0) AS units,
              SUM(CASE WHEN expiry <= DATE_ADD(CURDATE(), INTERVAL 90 DAY) THEN 1 ELSE 0 END) AS soon
       FROM medicines WHERE status = 'available'`
    );

    res.json({
      medicines: rows.map(toMedicine),
      categories: categories.map((c) => c.category),
      summary: {
        listings: Number(summary?.listings || 0),
        units: Number(summary?.units || 0),
        soon: Number(summary?.soon || 0),
      },
    });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const row = await one(`${SELECT_MEDICINE} WHERE m.id = ? GROUP BY m.id`, [req.params.id]);
    if (!row) throw httpError(404, "Medicine not found.");
    res.json({ medicine: toMedicine(row) });
  })
);

router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const name = clean(b.name, 120);
    const strength = clean(b.strength, 60);
    const expiry = clean(b.expiry, 10);
    const quantity = Math.round(num(b.quantity, 0));
    const destinations = Array.isArray(b.destinations)
      ? b.destinations.filter((d) => DESTINATION_CHOICES.includes(d))
      : [];

    if (!name) throw httpError(400, "Medicine name is required.");
    if (!expiry || Number.isNaN(Date.parse(`${expiry}T00:00:00`))) {
      throw httpError(400, "Please provide a valid expiry date.");
    }
    if (quantity < 1) throw httpError(400, "Quantity must be at least 1.");
    if (!destinations.length) throw httpError(400, "Choose at least one destination.");

    const days = daysUntil(expiry);
    if (days < MIN_SHELF_DAYS) {
      throw httpError(
        400,
        `This batch has ${Math.max(0, days)} days of shelf life. MedShare only redistributes medicines with at least ${MIN_SHELF_DAYS} days remaining.`
      );
    }

    let code = clean(b.code, 16).toUpperCase();
    if (!code) {
      do {
        code = `MED-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      } while (await one("SELECT id FROM medicines WHERE code = ?", [code]));
    }

    const result = await query(
      `INSERT INTO medicines
        (code, name, generic, strength, form, category, quantity, batch, manufactured_on,
         expiry, donor, donor_type, location, status, condition_note, description, added_on, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?, ?, CURDATE(), ?)`,
      [
        code,
        name,
        clean(b.generic, 160) || name,
        strength,
        clean(b.form, 60) || "Tablets",
        clean(b.category, 60) || "General",
        quantity,
        clean(b.batch, 40),
        clean(b.manufacturedOn, 10) || null,
        expiry,
        clean(b.donor, 120) || req.user.name,
        clean(b.donorType, 40) || "Individual",
        clean(b.location, 80) || req.user.city || "Pune, MH",
        clean(b.condition, 200) || "Sealed, room temperature",
        clean(b.description, 1000) || "Donated through the MedShare verified network.",
        req.user.id,
      ]
    );

    for (const dName of destinations) {
      await query("INSERT IGNORE INTO destinations (name) VALUES (?)", [dName]);
      const dest = await one("SELECT id FROM destinations WHERE name = ?", [dName]);
      await query(
        "INSERT IGNORE INTO medicine_destinations (medicine_id, destination_id) VALUES (?, ?)",
        [result.insertId, dest.id]
      );
    }

    const points = Math.min(200, Math.max(25, Math.round(quantity * 0.5)));
    await credit(req.user.id, points, "Donation verified", `${name} ${strength}`.trim());

    const row = await one(`${SELECT_MEDICINE} WHERE m.id = ? GROUP BY m.id`, [result.insertId]);
    res.status(201).json({
      medicine: toMedicine(row),
      points,
      message: `${name} listed with ${days} days of shelf life. ${points} reward points added.`,
    });
  })
);

router.get(
  "/meta/destinations",
  asyncHandler(async (_req, res) => {
    res.json({ destinations: DESTINATION_CHOICES, minShelfDays: MIN_SHELF_DAYS, today: todayIso(), earliest: isoDay(MIN_SHELF_DAYS) });
  })
);

export default router;
