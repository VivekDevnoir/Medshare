import { Router } from "express";
import { one } from "../db.js";
import { asyncHandler } from "../utils.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const medicines = await one(
      `SELECT COUNT(*) AS listings, COALESCE(SUM(quantity), 0) AS units,
              SUM(CASE WHEN expiry <= DATE_ADD(CURDATE(), INTERVAL 90 DAY) THEN 1 ELSE 0 END) AS soon
       FROM medicines WHERE status = 'available'`
    );
    const requests = await one("SELECT COUNT(*) AS total FROM medicine_requests");
    const patients = await one("SELECT COUNT(*) AS total FROM patients");
    const volunteers = await one("SELECT COUNT(*) AS total FROM volunteers");
    const consults = await one("SELECT COUNT(*) AS total FROM consultations");
    const donors = await one("SELECT COUNT(DISTINCT created_by) AS total FROM medicines WHERE created_by IS NOT NULL");
    const points = await one("SELECT COALESCE(SUM(lifetime), 0) AS total FROM reward_accounts");

    res.json({
      stats: {
        listings: Number(medicines?.listings || 0),
        units: Number(medicines?.units || 0),
        soon: Number(medicines?.soon || 0),
        requests: Number(requests?.total || 0),
        patients: Number(patients?.total || 0),
        volunteers: Number(volunteers?.total || 0),
        consultations: Number(consults?.total || 0),
        donors: Number(donors?.total || 0),
        points: Number(points?.total || 0),
      },
    });
  })
);

export default router;
