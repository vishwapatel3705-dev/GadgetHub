const express = require("express");
const { login, logout, me, register } = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/login", (req, res) => {
  res.redirect("/");
});

router.get("/register", (req, res) => {
  res.redirect("/");
});

router.post("/register", register);

router.post("/login", login);

router.post("/logout", logout);

router.get("/me", authMiddleware, me);

module.exports = router;
