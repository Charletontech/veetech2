const { Subscription, StudentSubscriptions } = require("../models");
const { Op } = require("sequelize");

/**
 * Scans the database for expired school and student subscriptions
 * and updates their status to 'expired'.
 */
const checkAndExpireSubscriptions = async () => {
  console.log("--- Starting Subscription Expiry Check ---");
  const now = new Date();

  try {
    // 1. Update School Subscriptions
    const expiredSchools = await Subscription.update(
      { status: "expired" },
      {
        where: {
          status: "active",
          expiryDate: {
            [Op.lt]: now,
          },
        },
      }
    );
    console.log(`Updated ${expiredSchools[0]} school subscriptions to EXPIRED.`);

    // 2. Update Student Subscriptions
    const expiredStudents = await StudentSubscriptions.update(
      { status: "expired" },
      {
        where: {
          status: "active",
          expiryDate: {
            [Op.lt]: now,
          },
        },
      }
    );
    console.log(`Updated ${expiredStudents[0]} student subscriptions to EXPIRED.`);

    console.log("--- Subscription Expiry Check Completed ---");
  } catch (error) {
    console.error("Error during subscription expiry check:", error);
  }
};

// Export for manual trigger or use in a scheduled task
module.exports = {
  checkAndExpireSubscriptions,
};

// If this script is run directly (via node src/services/subscriptionService.js)
if (require.main === module) {
  require("dotenv").config();
  // We need to initialize the models/database connection
  const db = require("../models");
  db.sequelize.authenticate().then(() => {
    checkAndExpireSubscriptions().then(() => {
      process.exit(0);
    });
  }).catch(err => {
    console.error("Database connection failed:", err);
    process.exit(1);
  });
}
