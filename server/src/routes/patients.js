import { Router } from "express";
import { one, query } from "../db.js";
import { isAdmin, requireAuth } from "../auth.js";
import { asyncHandler, clean, daysUntil, httpError, num } from "../utils.js";
import { credit } from "../wallet.js";

const router = Router();
router.use(requireAuth);

function toPatient(row) {
  const daysToRefill = row.next_refill ? daysUntil(row.next_refill) : null;
  const adherence = Number(row.adherence || 0);
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    age: Number(row.age || 0),
    gender: row.gender,
    phone: row.phone || "",
    city: row.city || "",
    condition: row.condition || "",
    medicines: (row.medicines || "")
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean),
    adherence,
    lastVisit: row.last_visit,
    nextRefill: row.next_refill,
    daysToRefill,
    volunteerId: row.volunteer_id,
    volunteerName: row.volunteer_name || "",
    notes: row.notes || "",
    status: row.status,
    consent: Boolean(row.consent),
    created: row.created,
    needsAttention: adherence < 70 || (daysToRefill !== null && daysToRefill <= 3),
  };
}

const SELECT_PATIENT = `
  SELECT p.*, v.name AS volunteer_name
  FROM patients p
  LEFT JOIN volunteers v ON v.id = p.volunteer_id
`;

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const params = [];
    let scope = "";
    if (!isAdmin(req.user)) {
      scope = "WHERE p.user_id = ?";
      params.push(req.user.id);
    }
    const rows = await query(`${SELECT_PATIENT} ${scope} ORDER BY p.created DESC, p.id DESC`, params);
    const patients = rows.map(toPatient);
    const volunteers = await query(
      "SELECT id, name, role FROM volunteers ORDER BY name LIMIT 50"
    );
    res.json({
      patients,
      volunteers,
      summary: {
        total: patients.length,
        attention: patients.filter((p) => p.needsAttention).length,
        avgAdherence: patients.length
          ? Math.round(patients.reduce((s, p) => s + p.adherence, 0) / patients.length)
          : 0,
        refillsDue: patients.filter((p) => p.daysToRefill !== null && p.daysToRefill <= 7).length,
      },
    });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const name = clean(b.name, 120);
    const age = Math.round(num(b.age, 0));
    const gender = ["Female", "Male", "Other"].includes(b.gender) ? b.gender : "Female";
    if (name.length < 2) throw httpError(400, "Patient name is required.");
    if (age < 0 || age > 120) throw httpError(400, "Please enter a valid age (0–120).");

    const code = `PT-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const medicines = Array.isArray(b.medicines)
      ? b.medicines.join(", ")
      : clean(b.medicines, 300);

    const result = await query(
      `INSERT INTO patients
        (code, user_id, name, age, gender, phone, city, \`condition\`, medicines,
         adherence, last_visit, next_refill, volunteer_id, notes, status, consent, created)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE())`,
      [
        code,
        req.user.id,
        name,
        age,
        gender,
        clean(b.phone, 24) || null,
        clean(b.city, 80) || req.user.city || null,
        clean(b.condition, 120) || null,
        medicines || null,
        Math.max(0, Math.min(100, Math.round(num(b.adherence, 80)))),
        clean(b.lastVisit, 10) || null,
        clean(b.nextRefill, 10) || null,
        b.volunteerId ? Math.round(num(b.volunteerId, 0)) : null,
        clean(b.notes, 1000) || null,
        "stable",
        b.consent === false ? 0 : 1,
      ]
    );
    const row = await one(`${SELECT_PATIENT} WHERE p.id = ?`, [result.insertId]);
    res.status(201).json({ patient: toPatient(row), message: `${name} is now being tracked.` });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const patient = await one("SELECT * FROM patients WHERE id = ?", [req.params.id]);
    if (!patient) throw httpError(404, "Patient record not found.");
    if (!isAdmin(req.user) && patient.user_id !== req.user.id) {
      throw httpError(403, "You can only edit your own patient records.");
    }

    const b = req.body || {};
    const fields = [];
    const params = [];
    const set = (column, value) => {
      fields.push(`${column} = ?`);
      params.push(value);
    };

    if (b.name !== undefined) set("name", clean(b.name, 120));
    if (b.age !== undefined) set("age", Math.max(0, Math.min(120, Math.round(num(b.age, patient.age)))));
    if (b.gender !== undefined) set("gender", ["Female", "Male", "Other"].includes(b.gender) ? b.gender : patient.gender);
    if (b.phone !== undefined) set("phone", clean(b.phone, 24) || null);
    if (b.city !== undefined) set("city", clean(b.city, 80) || null);
    if (b.condition !== undefined) set("`condition`", clean(b.condition, 120) || null);
    if (b.medicines !== undefined) {
      set(
        "medicines",
        (Array.isArray(b.medicines) ? b.medicines.join(", ") : clean(b.medicines, 300)) || null
      );
    }
    if (b.adherence !== undefined) set("adherence", Math.max(0, Math.min(100, Math.round(num(b.adherence, patient.adherence)))));
    if (b.lastVisit !== undefined) set("last_visit", clean(b.lastVisit, 10) || null);
    if (b.nextRefill !== undefined) set("next_refill", clean(b.nextRefill, 10) || null);
    if (b.volunteerId !== undefined) set("volunteer_id", b.volunteerId ? Math.round(num(b.volunteerId, 0)) : null);
    if (b.notes !== undefined) set("notes", clean(b.notes, 1000) || null);
    if (b.status !== undefined) set("status", b.status === "attention" ? "attention" : "stable");
    if (b.consent !== undefined) set("consent", b.consent ? 1 : 0);

    if (!fields.length) throw httpError(400, "No changes supplied.");
    params.push(patient.id);
    await query(`UPDATE patients SET ${fields.join(", ")} WHERE id = ?`, params);
    const row = await one(`${SELECT_PATIENT} WHERE p.id = ?`, [patient.id]);
    res.json({ patient: toPatient(row), message: "Record updated." });
  })
);

router.post(
  "/:id/log-dose",
  asyncHandler(async (req, res) => {
    const patient = await one("SELECT * FROM patients WHERE id = ?", [req.params.id]);
    if (!patient) throw httpError(404, "Patient record not found.");
    if (!isAdmin(req.user) && patient.user_id !== req.user.id) {
      throw httpError(403, "You can only update your own patient records.");
    }
    const adherence = Math.min(100, Number(patient.adherence || 0) + 5);
    await query(
      "UPDATE patients SET adherence = ?, last_visit = CURDATE(), status = ? WHERE id = ?",
      [adherence, adherence < 70 ? "attention" : "stable", patient.id]
    );
    await credit(req.user.id, 2, "Care logged", `${patient.name} · dose recorded`);
    const row = await one(`${SELECT_PATIENT} WHERE p.id = ?`, [patient.id]);
    res.json({ patient: toPatient(row), message: `Dose logged. ${patient.name} is now at ${adherence}% adherence.` });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const patient = await one("SELECT * FROM patients WHERE id = ?", [req.params.id]);
    if (!patient) throw httpError(404, "Patient record not found.");
    if (!isAdmin(req.user) && patient.user_id !== req.user.id) {
      throw httpError(403, "You can only delete your own patient records.");
    }
    await query("DELETE FROM patients WHERE id = ?", [patient.id]);
    res.json({ message: `${patient.name}'s record was deleted.` });
  })
);

export default router;
