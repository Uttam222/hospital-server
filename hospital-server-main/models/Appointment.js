import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    name: String,
    phone: String,
    email: String,
    date: String,
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
    },
    status: {
      type: String,
      default: "pending",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Appointment", appointmentSchema);