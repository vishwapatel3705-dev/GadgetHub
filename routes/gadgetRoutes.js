const express = require("express");
const {
  createGadget,
  deleteGadget,
  getAllGadgets,
  getMyGadgets,
} = require("../controllers/gadgetController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", getAllGadgets);
router.get("/mine", authMiddleware, getMyGadgets);
router.post("/", authMiddleware, createGadget);
router.delete("/:id", authMiddleware, deleteGadget);

module.exports = router;
