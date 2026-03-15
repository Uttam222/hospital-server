import express from "express";
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import adminOnly from "../middleware/authMiddleware.js";

const router = express.Router();

/* 🔧 Utility: find next available date */
function getNextAvailableDate(appointments, startDate, daysToCheck = 14) {
  const bookedDates = appointments.map(a => a.date);
  let date = new Date(startDate);

  for (let i = 1; i <= daysToCheck; i++) {
    date.setDate(date.getDate() + 1);
    const iso = date.toISOString().split("T")[0];

    if (!bookedDates.includes(iso)) {
      return iso;
    }
  }
  return null;
}

/* ===============================
   CREATE APPOINTMENT (PUBLIC)
================================ */
router.post("/", async (req, res) => {
  try {
    const { doctorId, date, name, phone, email } = req.body;

    // 1️⃣ Validate input
    if (!doctorId || !date || !name || !phone) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // 2️⃣ Check doctor exists
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    // 3️⃣ Get all APPROVED appointments
    const approvedAppointments = await Appointment.find({
      doctor: doctorId,
      status: "approved",
    });

    // 4️⃣ If selected date is booked → suggest next
    if (approvedAppointments.some(a => a.date === date)) {
      const suggestedDate = getNextAvailableDate(
        approvedAppointments,
        date
      );

      return res.status(409).json({
        message: "Doctor already booked on this date",
        suggestedDate,
      });
    }

    // 5️⃣ Create appointment (pending)
    const appointment = new Appointment({
      name,
      phone,
      email,
      date,
      doctor: doctorId,
      status: "pending",
    });

    await appointment.save();

    res.status(201).json({
      message: "Appointment booked successfully",
      appointment,
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ===============================
   ADMIN ROUTES
================================ */

router.get("/", adminOnly, async (req, res) => {
  const appointments = await Appointment.find()
    .populate("doctor", "name specialization")
    .sort({ createdAt: -1 });

  res.json(appointments);
});

router.patch("/:id/approve", adminOnly, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found",
      });
    }

    // 🚫 Already processed
    if (appointment.status !== "pending") {
      return res.status(400).json({
        message: "Appointment already processed",
      });
    }

    // 🔒 CHECK FOR CONFLICT
    const conflictingAppointment = await Appointment.findOne({
      doctor: appointment.doctor,
      date: appointment.date,
      status: "approved",
      _id: { $ne: appointment._id }, // important
    });

    if (conflictingAppointment) {
      return res.status(409).json({
        message:
          "Cannot approve. Another appointment is already approved for this doctor on this date.",
      });
    }

    // ✅ Safe to approve
    appointment.status = "approved";
    await appointment.save();

    res.json({
      message: "Appointment approved",
      appointment,
    });
  } catch (err) {
    res.status(500).json({
      error: err.message,
    });
  }
});

router.patch("/:id/reject", adminOnly, async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ message: "Appointment not found" });
  }

  appointment.status = "rejected";
  await appointment.save();

  res.json({ message: "Appointment rejected" });
});

export default router;