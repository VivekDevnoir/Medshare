import { Router } from "express";
import bcrypt from "bcryptjs";
import { one, query } from "../db.js";
import { publicUser, requireAuth, signToken } from "../auth.js";
import { asyncHandler, clean, httpError, isEmail } from "../utils.js";
import { walletSummary } from "../wallet.js";

const router = Router();

const ROLE_CHOICES = ["donor", "patient", "volunteer", "ngo"];

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const name = clean(req.body.name, 120);
    const email = clean(req.body.email, 180).toLowerCase();
    const password = String(req.body.password || "");
    const role = ROLE_CHOICES.includes(req.body.role) ? req.body.role : "donor";
    const phone = clean(req.body.phone, 24);
    const city = clean(req.body.city, 80);

    if (name.length < 2) throw httpError(400, "Please enter your full name.");
    if (!isEmail(email)) throw httpError(400, "Please enter a valid email address.");
    if (password.length < 6) throw httpError(400, "Password must be at least 6 characters.");

    const existing = await one("SELECT id FROM users WHERE email = ?", [email]);
    if (existing) throw httpError(409, "An account with this email already exists.");

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      "INSERT INTO users (name, email, password_hash, role, phone, city) VALUES (?, ?, ?, ?, ?, ?)",
      [name, email, passwordHash, role, phone || null, city || null]
    );
    const user = await one(
      "SELECT id, name, email, role, phone, city, created_at FROM users WHERE id = ?",
      [result.insertId]
    );
    const token = signToken(user);
    const wallet = await walletSummary(user.id);
    res.status(201).json({ token, user: publicUser(user), wallet });
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const email = clean(req.body.email, 180).toLowerCase();
    const password = String(req.body.password || "");
    if (!email || !password) throw httpError(400, "Email and password are required.");

    const user = await one("SELECT * FROM users WHERE email = ?", [email]);
    if (!user) throw httpError(401, "No account found with that email.");

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) throw httpError(401, "Incorrect password. Please try again.");

    const token = signToken(user);
    const wallet = await walletSummary(user.id);
    res.json({ token, user: publicUser(user), wallet });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const wallet = await walletSummary(req.user.id);
    res.json({ user: publicUser(req.user), wallet });
  })
);

export default router;
