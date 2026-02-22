// 1opYgHEigq  Jone@mail.com

const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const {
  Student,
  School,
  Subscription,
  AccessCode,
  User,
} = require("../models");
const emailService = require("../services/emailService");
const { Op } = require("sequelize");

// controllers layer
const { subscribe, profile, changePassword } = require("../controllers/studentControllers");

// @desc    Student register
// @route   POST /api/students/register
// @access  Public (Student)
router.post("/register", async (req, res, next) => {
  try {
    const { fullName, email, grade, password } = req.body;

    // Check if email exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message:
          "Email already registered. Use a different email and try again.",
      });
    }

    // Generate temporary password
    // const tempPassword = generateTempPassword();

    // Create user
    const user = await User.create({
      email,
      password,
      role: "student",
      isEmailVerified: true,
    });

    // Create student
    const student = await Student.create({
      userId: user.id,
      fullName,
      grade,
      accessSource: "individual",
    });

    res.status(201).json({
      success: true,
      message: `Student account registered successfully. Welcome to VeeTech education platform ${fullName}...`,
      student: {
        id: student.id,
        fullName: student.fullName,
        email,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    next(error);
  }
});

// Private routes
router.use(protect);
router.use(authorize("student"));

// @desc    Get student account status
// @route   GET /api/students/status
// @access  Private
router.get("/status", async (req, res, next) => {
  try {
    const student = await Student.findOne({
      where: { userId: req.user.id },
      include: [
        {
          model: School,
          include: [Subscription],
        },
      ],
    });

    let hasAccess = false;
    let schoolSubscription = null;
    let purchasedCodes = 0;

    // Check school subscription
    if (student.schoolId && student.School) {
      const activeSubscription = student.School.Subscriptions.find((sub) => {
        return sub.status === "active" && new Date(sub.expiryDate) > new Date();
      });

      if (activeSubscription) {
        hasAccess = true;
        schoolSubscription = {
          isActive: true,
          expiryDate: activeSubscription.expiryDate,
          schoolName: student.School.schoolName,
        };
      }
    }

    // Check access codes
    const codes = await AccessCode.count({
      where: {
        usedBy: student.id,
        status: "used",
        expiresAt: { [Op.gt]: new Date() },
      },
    });

    if (codes > 0) {
      hasAccess = true;
      purchasedCodes = codes;
    }

    // Check exam history count
    const { ExamResult } = require("../models");
    const examHistoryCount = await ExamResult.count({
      where: { studentId: student.id },
    });

    res.status(200).json({
      success: true,
      data: {
        hasAccess,
        schoolSubscription,
        purchasedCodes,
        examHistoryCount,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get student exam history
// @route   GET /api/students/exams-history
// @access  Private
router.get("/exams-history", async (req, res, next) => {
  try {
    const student = await Student.findOne({ where: { userId: req.user.id } });
    
    if (!student) {
      console.log(`No student found for user ID: ${req.user.id}`);
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    console.log(`Fetching exam history for student ID: ${student.id}`);
    
    const { ExamResult } = require("../models");
    const history = await ExamResult.findAll({
      where: { studentId: student.id },
      attributes: [
        "id",
        "examType",
        "subject",
        "subjects",
        "percentage",
        "completedAt",
      ],
      order: [["completedAt", "DESC"]],
    });

    console.log(`Found ${history.length} exam results for student ID: ${student.id}`);

    res.status(200).json({
      success: true,
      data: history,
    });
  } catch (error) {
    console.error("Exam history error:", error);
    next(error);
  }
});

// @desc    Change password
// @route   PUT /api/students/change-password
// @access  Private
router.put("/change-password", changePassword);

router.post("/subscribe", subscribe);
router.get("/profile", profile);

module.exports = router;
