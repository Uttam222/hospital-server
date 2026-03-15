import express from "express";
import Doctor from "../models/Doctor.js";
import adminOnly from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * CREATE doctor (admin only)
 */
router.post("/", adminOnly, async (req, res) => {
  try {
    const { name, specialization } = req.body;

    if (!name || !specialization) {
      return res.status(400).json({ message: "Missing fields" });
    }

    const doctor = new Doctor({ name, specialization });
    await doctor.save();

    res.status(201).json(doctor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET all doctors (public)
 */
router.get("/", async (req, res) => {
  const doctors = await Doctor.find();
  res.json(doctors);
});

export default router;