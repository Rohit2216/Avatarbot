require("dotenv").config();
const express = require("express");
const cors = require("cors");
const axios = require("axios");
const deviceRoutes = require("./routes/deviceRoutes");

const app = express();

app.use(express.json());
app.use(cors());

app.get("/ping", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Server is alive",
    timestamp: new Date().toISOString()
  });
});

app.use("/api", deviceRoutes);

const PORT = process.env.PORT || 8005;
app.listen(PORT, () => {
  const pingUrl = process.env.PING_URL || `http://127.0.0.1:${PORT}/ping`;
  setInterval(async () => {
    try {
      await axios.get(pingUrl);
    } catch {}
  }, 10000);
});
