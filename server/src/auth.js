import jwt from "jsonwebtoken";
import { one } from "./db.js";

const SECRET = process.env.JWT_SECRET || "medshare-dev-secret-change-me";
const EXPIRES = process.env.JWT_EXPIRES || "7d";

export function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    SECRET,
    { expiresIn: EXPIRES }
  );
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || "",
    city: user.city || "",
    createdAt: user.created_at || user.createdAt || null,
  };
}

/** Attach req.user when a valid bearer token is present. Never throws. */
export async function loadUser(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, SECRET);
    const user = await one(
      "SELECT id, name, email, role, phone, city, created_at FROM users WHERE id = ?",
      [payload.id]
    );
    if (user) req.user = user;
  } catch {
    /* invalid or expired token — treat as anonymous */
  }
  return next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: "Please sign in to continue." });
  }
  return next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Please sign in to continue." });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You do not have access to this action." });
    }
    return next();
  };
}

export function isAdmin(user) {
  return user && user.role === "admin";
}
