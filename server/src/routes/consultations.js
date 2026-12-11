import { Router } from "express";
import { one, query } from "../db.js";
import { isAdmin, requireAuth } from "../auth.js";
import { asyncHandler, clean, httpError, todayIso } from "../utils.js";
import { credit } from "../wallet.js";

const router = Router();

export const DOCTORS = [
  {
    id: "meera",
    name: "Dr. Meera Joshi",
    specialty: "General Physician",
    experience: "12 years",
    languages: "English, Hindi, Marathi",
    next: "Today · 4:30 PM",
    tone: "mint",
  },
  {
    id: "ayesha",
    name: "Dr. Ayesha Khan",
    specialty: "Paediatrician",
    experience: "9 years",
    languages: "English, Hindi, Urdu",
    next: "Today · 6:00 PM",
    tone: "amber",
  },
  {
    id: "rao",
    name: "Dr. Sandeep Rao",
    specialty: "Cardiologist",
    experience: "16 years",
    languages: "English, Kannada, Hindi",
    next: "Tomorrow · 10:00 AM",
    tone: "blue",
  },
  {
    id: "farah",
    name: "Dr. Farah Sheikh",
    specialty: "Counsellor",
    experience: "8 years",
    languages: "English, Hindi",
    next: "Tomorrow · 12:30 PM",
    tone: "rose",
  },
];

const SLOTS = ["09:00", "10:30", "12:00", "14:00", "15:30", "17:00", "18:30"];
const MODES = ["Video call", "Phone call", "In person"];

function toAppointment(row) {
  return {
    id: row.id,
    code: row.code,
    doctor: row.doctor,
    specialty: row.specialty || "",
    patient: row.patient_name,
    phone: row.phone || "",
    date: row.date,
    slot: row.slot,
    mode: row.mode,
    concern: row.concern || "",
    status: row.status,
    created: row.created,
  };
}

router.get("/doctors", (_req, res) => {
  res.json({ doctors: DOCTORS, slots: SLOTS, modes: MODES, today: todayIso() });
});

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const params = [];
    let scope = "";
    if (!isAdmin(req.user)) {
      scope = "WHERE user_id = ?";
      params.push(req.user.id);
    }
    const rows = await query(
      `SELECT * FROM consultations ${scope} ORDER BY \`date\` ASC, slot ASC`,
      params
    );
    res.json({ appointments: rows.map(toAppointment), slots: SLOTS, modes: MODES, doctors: DOCTORS });
  })
);

router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const b = req.body || {};
    const doctor = DOCTORS.find((d) => d.name === b.doctor);
    if (!doctor) throw httpError(400, "Choose a doctor from the panel.");
    const date = clean(b.date, 10);
    if (!date || Number.isNaN(Date.parse(`${date}T00:00:00`))) {
      throw httpError(400, "Choose a valid consultation date.");
    }
    if (date < todayIso()) throw httpError(400, "Please choose today or a future date.");
    const slot = SLOTS.includes(b.slot) ? b.slot : SLOTS[0];
    const mode = MODES.includes(b.mode) ? b.mode : MODES[0];
    const patient = clean(b.patient, 120);
    const phone = clean(b.phone, 24);
    if (!patient) throw httpError(400, "Patient name is required.");

    const clash = await one(
      "SELECT id FROM consultations WHERE doctor = ? AND `date` = ? AND slot = ? AND status = 'Confirmed'",
      [doctor.name, date, slot]
    );
    if (clash) throw httpError(409, "That slot was just booked. Please choose another time.");

    const code = `CON-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const result = await query(
      `INSERT INTO consultations
        (code, user_id, doctor, specialty, patient_name, phone, \`date\`, slot, mode, concern, status, created)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', CURDATE())`,
      [code, req.user.id, doctor.name, doctor.specialty, patient, phone || null, date, slot, mode, clean(b.concern, 1000) || "General consultation"]
    );
    await credit(req.user.id, 25, "Consultation booked", `${doctor.name} · ${mode}`);

    const row = await one("SELECT * FROM consultations WHERE id = ?", [result.insertId]);
    const appointment = toAppointment(row);
    res.status(201).json({
      appointment,
      doctor,
      points: 25,
      message: `Booked with ${doctor.name} on ${date} at ${slot}. ${doctor.name.split(" ").slice(0, 2).join(" ")} will call you. 25 points added.`,
    });
  })
);

router.patch(
  "/:id/cancel",
  requireAuth,
  asyncHandler(async (req, res) => {
    const row = await one("SELECT * FROM consultations WHERE id = ?", [req.params.id]);
    if (!row) throw httpError(404, "Appointment not found.");
    if (!isAdmin(req.user) && row.user_id !== req.user.id) {
      throw httpError(403, "You can only cancel your own appointments.");
    }
    await query("UPDATE consultations SET status = 'Cancelled' WHERE id = ?", [row.id]);
    res.json({ message: "The slot has been released for another patient." });
  })
);

export default router;
