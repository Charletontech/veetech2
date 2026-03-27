require("dotenv").config();
const express = require("express");
const path = require("path");
const app = require("./src/app");
const db = require("./src/config/database");

const PORT = process.env.PORT || 5000;

// Test database connection and sync models
db.authenticate()
  .then(() => {
    console.log("✅ Database connected successfully");

    // Sync all models (creates tables if they don't exist)
    // return db.sync({ alter: true }); // Use { force: true } to drop and recreate tables
    // return db.sync();
  })
  .then(() => {
    console.log("✅ Database models synchronized");

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);

      // Start subscription expiry background task
      const {
        checkAndExpireSubscriptions,
      } = require("./src/services/subscriptionService");

      // Run once on startup
      checkAndExpireSubscriptions();

      // Run every 6 hours (6 * 60 * 60 * 1000 ms)
      setInterval(checkAndExpireSubscriptions, 21600000);
    });
  })
  .catch((err) => {
    console.error("❌ Database connection error:", err);
    process.exit(1);
  });
