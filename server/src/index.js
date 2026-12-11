import "dotenv/config";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import morgan from "morgan";

import { pool } from "./db.js";
import { loadUser } from "./auth.js";
import authRoutes from "./routes/auth.js";
import medicineRoutes from "./routes/medicines.js";
import requestRoutes from "./routes/requests.js";
import patientRoutes from "./routes/patients.js";
import volunteerRoutes from "./routes/volunteers.js";
import rewardRoutes from "./routes/rewards.js";
import consultationRoutes from "./routes/consultations.js";
import statsRoutes from "./routes/stats.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4000);

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== "production") {
        return callback(null, true);
      }
      return callback(new Error("This origin is not allowed by CORS."));
    },
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== "test") app.use(morgan("tiny"));
app.use(loadUser);

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, database: "connected", time: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ ok: false, database: "unavailable", error: err.message });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/volunteers", volunteerRoutes);
app.use("/api/rewards", rewardRoutes);
app.use("/api/consultations", consultationRoutes);
app.use("/api/stats", statsRoutes);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

// Serve the built React app in production (single-server deployment).
const clientDist = path.resolve(__dirname, "../../client/dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { index: false }));
  app.get("*", (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: err.status ? err.message : "Something went wrong on our side. Please try again.",
  });
});

app.listen(PORT, () => {
  console.log(`\n  MedShare API  →  http://localhost:${PORT}/api/health`);
  pool
    .query("SELECT 1")
    .then(() => console.log("  MySQL         →  connected\n"))
    .catch((err) => {
      console.warn("  MySQL         →  not reachable yet");
      console.warn(`                   ${err.message}`);
      console.warn("                   Run: npm run db:setup (after configuring .env)\n");
    });
});
