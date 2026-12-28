const express = require("express");
const authRoutes = require("./routes/auth");
const attendanceRoutes = require("./routes/attendance");
const statsRoutes = require("./routes/stats");
const leaveRoutes = require("./routes/leave");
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
app.listen(4000, () => console.log("Server running on http://localhost:4000"));