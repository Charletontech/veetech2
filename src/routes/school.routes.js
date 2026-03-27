const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const { User, School, Student, Subscription, ExamResult } = require("../models");
const sequelize = require("../config/database");
const { generateTempPassword } = require("../utils/generateCode");
const emailService = require("../services/emailService");
const { signToken } = require("../controllers/authController");

// @desc    Register school
// @route   POST /api/schools/register
// @access  Public
router.post("/register", async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const {
      schoolName,
      schoolAddress,
      schoolEmail,
      schoolPhone,
      adminName,
      adminEmail,
      adminPhone,
      password,
    } = req.body;

    // Basic validation
    if (!schoolName || !schoolAddress || !schoolEmail || !adminName || !adminEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields (School Name, Address, Email, Admin Name, Admin Email, and Password)",
      });
    }

    // Check if email exists
    const existingUser = await User.findOne({ where: { email: adminEmail } });
    if (existingUser) {
      await t.rollback();
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    // Create user
    const user = await User.create({
      email: adminEmail,
      password,
      role: "school",
      isEmailVerified: true, // Auto-verify for schools
    }, { transaction: t });

    // Create school
    const school = await School.create({
      userId: user.id,
      schoolName,
      schoolAddress,
      schoolEmail,
      schoolPhone,
      adminName,
      adminEmail,
      adminPhone,
      status: "pending",
    }, { transaction: t });

    await t.commit();

    const token = signToken(user.id);

    res.status(201).json({
      success: true,
      token,
      message: "Registration submitted. Awaiting admin approval.",
      school: {
        id: school.id,
        schoolName: school.schoolName,
        status: school.status,
      },
      user: {
        id: user.id,
        email: user.email,
        role: "school",
      },
    });
  } catch (error) {
    await t.rollback();
    console.error("School registration error:", error);
    next(error);
  }
});

router.use(protect);
router.use(authorize("school"));

// @desc    Register student under school
// @route   POST /api/schools/register-student
// @access  Private (School)
router.post("/register-student", async (req, res, next) => {
  try {
    const { fullName, email, studentId, grade } = req.body;

    const school = await School.findOne({ where: { userId: req.user.id } });

    // Check if school is approved
    if (school.status !== "approved") {
      return res.status(403).json({
        success: false,
        message: "School must be approved to register students",
      });
    }

    // Check student limit
    if (school.registeredStudents >= school.totalStudentsAllowed) {
      return res.status(400).json({
        success: false,
        message:
          "Student registration limit reached. Please upgrade your subscription.",
      });
    }

    // Check if email exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    // Generate temporary password
    const tempPassword = generateTempPassword();
    // console.log(tempPassword);

    // Create user
    const user = await User.create({
      email,
      password: tempPassword,
      role: "student",
      isEmailVerified: true,
    });

    // Create student
    const student = await Student.create({
      userId: user.id,
      fullName,
      studentId,
      grade,
      schoolId: school.id,
      accessSource: "school",
    });

    // Update school student count
    school.registeredStudents += 1;
    await school.save();

    // Send welcome email
    try {
      await emailService.sendStudentWelcomeEmail(
        email,
        fullName,
        tempPassword,
        school.schoolName
      );
    } catch (emailError) {
      console.error("Failed to send welcome email:", emailError);
    }

    res.status(201).json({
      success: true,
      message: "Student registered successfully",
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

// @desc    Get all students
// @route   GET /api/schools/students
// @access  Private (School)
router.get("/students", async (req, res, next) => {
  try {
    const school = await School.findOne({ where: { userId: req.user.id } });

    const students = await Student.findAll({
      where: { schoolId: school.id },
      attributes: {
        include: [
          [
            sequelize.literal(`(
              SELECT COUNT(*)
              FROM ExamResults AS er
              WHERE er.studentId = Student.id
            )`),
            "examCount",
          ],
        ],
      },
      include: [{ model: User, attributes: ["email", "isEmailVerified"] }],
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      success: true,
      data: students,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete student
// @route   DELETE /api/schools/students/:id
// @access  Private (School)
router.delete("/students/:id", async (req, res, next) => {
  try {
    const school = await School.findOne({ where: { userId: req.user.id } });

    const student = await Student.findOne({
      where: {
        id: req.params.id,
        schoolId: school.id,
      },
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // Delete user (will cascade to student)
    await User.destroy({ where: { id: student.userId } });

    // Update school student count
    school.registeredStudents -= 1;
    await school.save();

    res.status(200).json({
      success: true,
      message: "Student deleted successfully",
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get subscription details
// @route   GET /api/schools/subscription
// @access  Private (School)
router.get("/subscription", async (req, res, next) => {
  try {
    const school = await School.findOne({
      where: { userId: req.user.id },
      include: [Subscription],
    });

    const activeSubscription = school.Subscriptions.find(
      (sub) => sub.status === "active" && new Date(sub.expiryDate) > new Date()
    );

    res.status(200).json({
      success: true,
      data: {
        status: activeSubscription ? "active" : "inactive",
        plan: activeSubscription ? activeSubscription.plan : null,
        expiryDate: activeSubscription ? activeSubscription.expiryDate : null,
        totalStudents: school.totalStudentsAllowed,
        registeredStudents: school.registeredStudents,
        wallet: school.wallet,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Change school password
// @route   PUT /api/schools/change-password
// @access  Private (School)
router.put("/change-password", async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Please provide both current and new password",
      });
    }

    // Get the user
    const user = await User.findByPk(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Verify current password
    const isPasswordCorrect = await user.comparePassword(currentPassword);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Validate new password strength (optional but recommended)
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long",
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    next(error);
  }
});

const {
  subscribe,
  updateSubscription,
  getSubscriptionHistory,
  getSchoolProfile,
  changePassword,
} = require("../controllers/schoolController");

// @desc    Subscribe school to a plan
// @route   POST /api/schools/subscribe
// @access  Private (School)
router.post("/subscribe", subscribe);

// @desc    Update subscription (cancel/modify)
// @route   PUT /api/schools/subscription/:id
// @access  Private (School)
router.put("/subscription/:id", updateSubscription);

// @desc    Get subscription history
// @route   GET /api/schools/subscription/history
// @access  Private (School)
router.get("/subscription/history", getSubscriptionHistory);

// @desc    Get school profile
// @route   GET /api/schools/profile
// @access  Private (School)
router.get("/profile", getSchoolProfile);

// @desc    Change password
// @route   PUT /api/schools/change-password
// @access  Private (School)
router.put("/change-password", changePassword);

module.exports = router;
