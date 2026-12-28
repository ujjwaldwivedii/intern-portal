const express = require("express");
const authRoutes = require("./routes/auth");
const attendanceRoutes = require("./routes/attendance");
const statsRoutes = require("./routes/stats");
const leaveRoutes = require("./routes/leave");
const adminRoutes = require("./routes/admin");
const profileRoutes = require("./routes/profile");
if (!process.env.JWT_SECRET) {
  console.log("JWT_SECRET is missing. Check your .env file.");
  process.exit(1);
}

const app = express();
app.use(express.json());
app.use("/api", authRoutes);
app.use("/api", attendanceRoutes);
app.use("/api", statsRoutes);
app.use("/api", leaveRoutes);
app.use("/api", adminRoutes);
app.use("/api", profileRoutes);
app.listen(4000, () => console.log("Server running on http://localhost:4000"));