// ===================================
// controllers/schoolController.js
// ===================================

const { School, Subscription, User } = require("../models");

exports.subscribe = async (req, res, next) => {
  try {
    const { plan, totalStudents } = req.body;

    // Validate required fields
    if (!plan || !totalStudents) {
      return res.status(400).json({
        success: false,
        message: "Plan and total students are required",
      });
    }

    // Validate totalStudents is a positive number
    if (totalStudents < 1 || !Number.isInteger(totalStudents)) {
      return res.status(400).json({
        success: false,
        message: "Total students must be a positive integer",
      });
    }

    // Get school
    const school = await School.findOne({
      where: { userId: req.user.id },
      include: [Subscription],
    });

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School profile not found",
      });
    }

    // Check if school is approved
    if (school.status !== "approved") {
      return res.status(403).json({
        success: false,
        message: "School must be approved before subscribing",
      });
    }

    // Check if school already has an active subscription
    const activeSubscription = school.Subscriptions?.find(
      (sub) => sub.status === "active" && new Date(sub.expiryDate) > new Date()
    );

    if (activeSubscription) {
      return res.status(400).json({
        success: false,
        message:
          "You already have an active subscription. Please wait until it expires or cancel it first.",
      });
    }

    const planPricing = {
      monthly: 10000, // ₦10,000 per month
      per_term: 30000, // ₦30,000 per term
      per_term_pro: 50000, // ₦50,000 per term for >500 students
    };

    if (plan === "per_term_pro" && totalStudents <= 500) {
      return res.status(400).json({
        success: false,
        message: "Per Term Pro plan is for schools with over 500 students.",
      });
    }

    if ((plan === "monthly" || plan === "per_term") && totalStudents > 500) {
      return res.status(400).json({
        success: false,
        message: `For more than 500 students, please choose the Per Term Pro plan.`,
      });
    }

    const totalAmount = planPricing[plan];
    if (!totalAmount) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid subscription plan. Choose from: monthly, per_term, or per_term_pro",
      });
    }

    // Check if school has sufficient wallet balance
    const currentBalance = parseFloat(school.wallet || 0);
    if (currentBalance < totalAmount) {
      return res.status(400).json({
        success: false,
        message: `Insufficient wallet balance. You need ₦${totalAmount.toFixed(
          2
        )} but have ₦${currentBalance.toFixed(2)}. Please top up your wallet.`,
      });
    }

    // Calculate expiry date based on plan
    const startDate = new Date();
    let expiryDate = new Date(startDate);

    switch (plan) {
      case "monthly":
        expiryDate.setMonth(expiryDate.getMonth() + 1);
        break;
      case "per_term":
      case "per_term_pro":
        expiryDate.setMonth(expiryDate.getMonth() + 3);
        break;
    }

    // Create subscription
    const subscription = await Subscription.create({
      schoolId: school.id,
      plan,
      status: "active",
      startDate,
      expiryDate,
      totalStudents,
      amountPaid: totalAmount,
      paymentReference: `SUB-${Date.now()}-${school.id}`,
      autoRenew: false,
    });

    // Deduct amount from school wallet
    school.wallet = (currentBalance - totalAmount).toFixed(2);
    // Update school's total students allowed
    school.totalStudentsAllowed = totalStudents;
    await school.save();

    res.status(201).json({
      success: true,
      message: `Successfully subscribed to ${plan.toUpperCase()} plan for ${totalStudents} students`,
      data: {
        subscription: {
          id: subscription.id,
          plan: subscription.plan,
          status: subscription.status,
          startDate: subscription.startDate,
          expiryDate: subscription.expiryDate,
          totalStudents: subscription.totalStudents,
          amountPaid: subscription.amountPaid,
          paymentReference: subscription.paymentReference,
        },
        school: {
          totalStudentsAllowed: school.totalStudentsAllowed,
          registeredStudents: school.registeredStudents,
          walletBalance: parseFloat(school.wallet),
        },
      },
    });
  } catch (error) {
    console.error("Subscription error:", error);
    next(error);
  }
};

exports.updateSubscription = async (req, res, next) => {
  try {
    const { status, autoRenew } = req.body;

    const school = await School.findOne({ where: { userId: req.user.id } });

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School profile not found",
      });
    }

    const subscription = await Subscription.findOne({
      where: {
        id: req.params.id,
        schoolId: school.id,
      },
    });

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: "Subscription not found",
      });
    }

    // Update subscription
    if (status && ["active", "expired", "cancelled"].includes(status)) {
      subscription.status = status;
    }

    if (typeof autoRenew !== "undefined") {
      subscription.autoRenew = autoRenew;
    }

    await subscription.save();

    res.status(200).json({
      success: true,
      message: "Subscription updated successfully",
      data: subscription,
    });
  } catch (error) {
    console.error("Update subscription error:", error);
    next(error);
  }
};

exports.getSubscriptionHistory = async (req, res, next) => {
  try {
    const school = await School.findOne({ where: { userId: req.user.id } });

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School profile not found",
      });
    }

    const subscriptions = await Subscription.findAll({
      where: { schoolId: school.id },
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      success: true,
      count: subscriptions.length,
      data: subscriptions,
    });
  } catch (error) {
    console.error("Get subscription history error:", error);
    next(error);
  }
};

exports.getSchoolProfile = async (req, res, next) => {
  try {
    const school = await School.findOne({
      where: { userId: req.user.id },
      include: [{ model: User, attributes: ["email"] }],
    });

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School profile not found",
      });
    }

    res.status(200).json({
      success: true,
      school: {
        id: school.id,
        schoolName: school.schoolName,
        walletBalance: school.wallet,
        email: school.User.email,
      },
    });
  } catch (error) {
    console.error("Get school profile error:", error);
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Please provide current and new passwords",
      });
    }

    // req.user is available due to protect middleware
    if (!(await req.user.comparePassword(currentPassword))) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    req.user.password = newPassword;
    await req.user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    next(error);
  }
};

// ===================================
// Add to school.routes.js
// ===================================

// At the top of the file, add this import:
// const { subscribe, updateSubscription, getSubscriptionHistory } = require("../controllers/schoolController");

// Then add these routes after the existing protected routes:

// @desc    Subscribe school to a plan
// @route   POST /api/schools/subscribe
// @access  Private (School)
// router.post("/subscribe", subscribe);

// @desc    Update subscription (cancel/modify)
// @route   PUT /api/schools/subscription/:id
// @access  Private (School)
// router.put("/subscription/:id", updateSubscription);

// @desc    Get subscription history
// @route   GET /api/schools/subscription/history
// @access  Private (School)
// router.get("/subscription/history", getSubscriptionHistory);

// ===================================
// EXAMPLE USAGE
// ===================================

/*
// Subscribe to a plan
POST /api/schools/subscribe
Headers: { Authorization: "Bearer <token>" }
Body: {
  "plan": "monthly",      // or "quarterly", "annual"
  "totalStudents": 100
}

Response (Success):
{
  "success": true,
  "message": "Successfully subscribed to MONTHLY plan for 100 students",
  "data": {
    "subscription": {
      "id": 1,
      "plan": "monthly",
      "status": "active",
      "startDate": "2025-01-15T10:00:00.000Z",
      "expiryDate": "2025-02-15T10:00:00.000Z",
      "totalStudents": 100,
      "amountPaid": "10000.00",
      "paymentReference": "SUB-1737802800000-5"
    },
    "school": {
      "totalStudentsAllowed": 100,
      "registeredStudents": 45,
      "walletBalance": 40000
    }
  }
}

Response (Insufficient Balance):
{
  "success": false,
  "message": "Insufficient wallet balance. You need ₦10000.00 but have ₦5000.00. Please top up your wallet."
}

Response (Already Subscribed):
{
  "success": false,
  "message": "You already have an active subscription. Please wait until it expires or cancel it first."
}

// Update subscription
PUT /api/schools/subscription/1
Headers: { Authorization: "Bearer <token>" }
Body: {
  "status": "cancelled",  // or "active", "expired"
  "autoRenew": false
}

// Get subscription history
GET /api/schools/subscription/history
Headers: { Authorization: "Bearer <token>" }
*/
