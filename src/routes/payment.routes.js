const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const {
  initializeWalletFunding,
  verifyWalletFunding,
  initializeSchoolWalletFunding,
  verifySchoolWalletFunding,
  handleWebhook,
} = require("../controllers/walletController");

// Public routes (Webhook doesn't need JWT auth)
router.post("/webhook", handleWebhook);

// Student wallet funding routes
router.post("/initialize-wallet-funding", protect, initializeWalletFunding);
router.get("/verify-wallet-funding/:reference", protect, verifyWalletFunding);

// School wallet funding routes
router.post(
  "/initialize-school-wallet-funding",
  protect,
  authorize("school"),
  initializeSchoolWalletFunding
);
router.get(
  "/verify-school-wallet-funding/:reference",
  protect,
  verifySchoolWalletFunding
);

module.exports = router;
