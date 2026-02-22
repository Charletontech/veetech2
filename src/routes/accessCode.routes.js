const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const { purchaseAccessCode, getMyAccessCodes } = require("../controllers/accessCodeController");

router.use(protect);
router.use(authorize("student"));

router.post("/purchase", purchaseAccessCode);
router.get("/my-codes", getMyAccessCodes);

module.exports = router;
