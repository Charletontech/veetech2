const { Student, School, StudentSubscriptions, User } = require("../models");
const { signToken } = require("./authController");

exports.subscribe = async (req, res, next) => {
  try {
    const { plan } = req.body;
    // Get student
    const student = await Student.findOne({ where: { userId: req.user.id } });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    // check if student already has an active subscription
    const activeSubscription = await StudentSubscriptions.findOne({
      where: {
        studentId: student.id,
        status: "active",
      },
    });
    if (activeSubscription) {
      return res.status(400).json({
        success: false,
        message: "You already have an active subscription",
      });
    }

    // check if student has enough wallet balance
    const planCosts = {
      monthly: 1000.0,
      per_term: 2500.0,
      annual: 10000.0,
    };
    if (student.wallet < planCosts[plan]) {
      return res.status(400).json({
        success: false,
        message: "Insufficient wallet balance. Please top up your wallet.",
      });
    }

    // subscribe student
    const today = new Date();
    const expiryDate = new Date();
    const newSubscription = await StudentSubscriptions.create({
      studentId: student.id,
      plan,
      startDate: today,
      expiryDate:
        plan === "monthly"
          ? new Date(expiryDate.setMonth(expiryDate.getMonth() + 1))
          : plan === "per_term"
          ? new Date(expiryDate.setMonth(expiryDate.getMonth() + 3))
          : new Date(expiryDate.setFullYear(expiryDate.getFullYear() + 1)),
      amountPaid:
        plan === "monthly" ? 1000.0 : plan === "per_term" ? 2500.0 : 10000.0,
      paymentReference: `SUB-${Math.random()
        .toString(36)
        .substr(2, 9)
        .toUpperCase()}`,
      autoRenew: true,
    });

    // deduct amount from student wallet
    student.wallet -= planCosts[plan];
    await student.save();
    res.status(201).json({
      success: true,
      message: `Subscription to ${plan.toUpperCase()} plan successful.`,
      subscription: newSubscription,
    });
  } catch (error) {
    next(error);
  }
};

exports.profile = async (req, res, next) => {
  try {
    const student = await Student.findOne({
      where: { userId: req.user.id },
      include: [
        { model: School, attributes: ["schoolName"] },
        {
          model: StudentSubscriptions,
          where: { status: "active" },
          required: false,
        },
      ],
    });
    res.status(201).json({
      success: true,
      message: `Student data retrieved successfully.`,
      student,
    });
  } catch (error) {
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findByPk(req.user.id);

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Incorrect current password" });
    }

    user.password = newPassword; // The pre-save hook in the User model will hash the password
    await user.save();

    const token = signToken(user.id);

    res.json({
      success: true,
      message: "Password changed successfully",
      token,
    });
  } catch (error) {
    next(error);
  }
};
