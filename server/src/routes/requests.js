import { Router } from "express";
import { one, query, transaction } from "../db.js";
import { isAdmin, requireAuth } from "../auth.js";
import { asyncHandler, clean, httpError, num } from "../utils.js";

const router = Router();

const MODES = ["Pickup point", "Home delivery", "NGO collection"];

function toRequest(row) {
  return {
    id: row.id,
    code: row.code,
    medicineId: row.medicine_id,
    medicineName: row.medicine_name,
    medicineCode: row.medicine_code || null,
    quantity: Number(row.quantity || 0),
    patient: row.patient_name,
    phone: row.phone || "",
    city: row.city || "",
    urgency: row.urgency,
    status: row.status,
    mode: row.mode,
    note: row.note || "",
    created: row.created,
  };
}

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const params = [];
    let scope = "";
    if (!isAdmin(req.user)) {
      scope = "WHERE r.user_id = ?";
      params.push(req.user.id);
    }
    const rows = await query(
      `SELECT r.*, m.code AS medicine_code
       FROM medicine_requests r
       LEFT JOIN medicines m ON m.id = r.medicine_id
       ${scope}
       ORDER BY r.created DESC, r.id DESC`,
      params
    );
    res.json({ requests: rows.map(toRequest) });
  })
);

router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const medicineId = Math.round(num(b.medicineId, 0));
    const quantity = Math.round(num(b.quantity, 0));
    const patientName = clean(b.patient, 120);
    const phone = clean(b.phone, 24);
    const city = clean(b.city, 80);
    const urgency = b.urgency === "Urgent" ? "Urgent" : "Standard";
    const mode = MODES.includes(b.mode) ? b.mode : MODES[0];
    const note = clean(b.note, 1000);

    if (!medicineId) throw httpError(400, "Choose a medicine from the live inventory.");
    if (quantity < 1) throw httpError(400, "Quantity must be at least 1.");
    if (!patientName) throw httpError(400, "Patient name is required.");

    const result = await transaction(async (conn) => {
      const [[medicine]] = await conn.query(
        "SELECT id, code, name, strength, quantity, status FROM medicines WHERE id = ? FOR UPDATE",
        [medicineId]
      );
      if (!medicine) throw httpError(404, "This medicine is no longer listed.");
      if (medicine.status !== "available") throw httpError(409, "This medicine has just been reserved.");
      if (quantity > Number(medicine.quantity)) {
        throw httpError(400, `Only ${medicine.quantity} units are available.`);
      }

      const remaining = Number(medicine.quantity) - quantity;
      await conn.query(
        "UPDATE medicines SET quantity = ?, status = ? WHERE id = ?",
        [remaining, remaining === 0 ? "reserved" : "available", medicineId]
      );

      let code = `REQ-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const [[clash]] = await conn.query("SELECT id FROM medicine_requests WHERE code = ?", [code]);
      if (clash) code = `REQ-${Date.now().toString().slice(-6)}`;

      const [insert] = await conn.query(
        `INSERT INTO medicine_requests
          (code, user_id, medicine_id, medicine_name, quantity, patient_name, phone, city,
           urgency, status, mode, note, created)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE())`,
        [
          code,
          req.user.id,
          medicineId,
          `${medicine.name} ${medicine.strength || ""}`.trim(),
          quantity,
          patientName,
          phone || null,
          city || null,
          urgency,
          urgency === "Urgent" ? "Priority review" : "Under review",
          mode,
          note || "No additional notes.",
        ]
      );
      const [[row]] = await conn.query(
        `SELECT r.*, m.code AS medicine_code FROM medicine_requests r
         LEFT JOIN medicines m ON m.id = r.medicine_id WHERE r.id = ?`,
        [insert.insertId]
      );
      return row;
    });

    res.status(201).json({
      request: toRequest(result),
      message:
        urgency === "Urgent"
          ? `Priority request ${result.code} created. Our team calls urgent cases within 24 hours.`
          : `Request ${result.code} created. Track its status from this page.`,
    });
  })
);

export default router;
