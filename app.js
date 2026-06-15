require("dotenv").config();

const cookieParser = require("cookie-parser");
const express = require("express");
const path = require("path");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const gadgetRoutes = require("./routes/gadgetRoutes");
const { seedGadgets } = require("./controllers/gadgetController");

const app = express();
const PORT = process.env.PORT || 5511;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

app.use("/api/auth", authRoutes);
app.use("/api/gadgets", gadgetRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "GadgetHub" });
});

app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const start = async () => {
  const connection = await connectDB();

  if (connection) {
    await seedGadgets();
  }

  app.listen(PORT, () => {
    console.log(`GadgetHub running at http://localhost:${PORT}`);
  });
};

start();
