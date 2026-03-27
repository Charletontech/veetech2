const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const {
  School,
  Student,
  AccessCode,
  Subscription,
  ExamResult,
  User,
  StudentSubscriptions,
} = require("../models");
const { generateUniqueCodes } = require("../utils/generateCode");
const emailService = require("../services/emailService");
const { Op } = require("sequelize");

router.use(protect);
router.use(authorize("admin"));

// @desc    Get dashboard statistics
// @route   GET /api/admin/statistics
// @access  Private (Admin)
router.get("/statistics", async (req, res, next) => {
  try {
    const totalSchools = await School.count();
    const approvedSchools = await School.count({
      where: { status: "approved" },
    });
    const pendingSchools = await School.count({ where: { status: "pending" } });
    const totalStudents = await Student.count();
    const totalCodes = await AccessCode.count();
    const unusedCodes = await AccessCode.count({ where: { status: "unused" } });

    res.status(200).json({
      success: true,
      stats: {
        totalSchools,
        approvedSchools,
        pendingSchools,
        totalStudents,
        totalCodes,
        unusedCodes,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get pending schools
// @route   GET /api/admin/schools/pending
// @access  Private (Admin)
router.get("/schools/pending", async (req, res, next) => {
  try {
    const schools = await School.findAll({
      where: { status: "pending" },
      order: [["createdAt", "ASC"]],
    });

    res.status(200).json({
      success: true,
      schools,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get all schools
// @route   GET /api/admin/schools
// @access  Private (Admin)
router.get("/schools", async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;

    const where = {};
    if (status && status !== "all") {
      where.status = status;
    }
    if (search) {
      where[Op.or] = [
        { schoolName: { [Op.like]: `%${search}%` } },
        { schoolEmail: { [Op.like]: `%${search}%` } },
        { adminName: { [Op.like]: `%${search}%` } },
      ];
    }

    const offset = (page - 1) * limit;

    const { count, rows } = await School.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      success: true,
      schools: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get specific school
// @route   GET /api/admin/schools/:id
// @access  Private (Admin)
router.get("/schools/:id", async (req, res, next) => {
  try {
    const school = await School.findByPk(req.params.id, {
      include: [Student, Subscription],
    });

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found",
      });
    }

    res.status(200).json({
      success: true,
      school,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Approve school
// @route   POST /api/admin/schools/:id/approve
// @access  Private (Admin)
router.post("/schools/:id/approve", async (req, res, next) => {
  try {
    const school = await School.findByPk(req.params.id);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found",
      });
    }

    school.status = "approved";
    await school.save();

    // Send approval email
    try {
      await emailService.sendSchoolApprovalEmail(
        school.adminEmail,
        school.schoolName,
        school.adminName
      );
    } catch (emailError) {
      console.error("Failed to send approval email:", emailError);
    }

    res.status(200).json({
      success: true,
      message: "School approved successfully",
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Reject school
// @route   POST /api/admin/schools/:id/reject
// @access  Private (Admin)
router.post("/schools/:id/reject", async (req, res, next) => {
  try {
    const { reason } = req.body;
    const school = await School.findByPk(req.params.id);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found",
      });
    }

    school.status = "rejected";
    school.rejectionReason = reason;
    await school.save();

    res.status(200).json({
      success: true,
      message: "School rejected",
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Suspend school
// @route   POST /api/admin/schools/:id/suspend
// @access  Private (Admin)
router.post("/schools/:id/suspend", async (req, res, next) => {
  try {
    const school = await School.findByPk(req.params.id);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found",
      });
    }

    school.status = "suspended";
    await school.save();

    res.status(200).json({
      success: true,
      message: "School suspended",
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Activate school
// @route   POST /api/admin/schools/:id/activate
// @access  Private (Admin)
router.post("/schools/:id/activate", async (req, res, next) => {
  try {
    const school = await School.findByPk(req.params.id);

    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found",
      });
    }

    school.status = "approved";
    await school.save();

    res.status(200).json({
      success: true,
      message: "School activated successfully",
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Generate access codes
// @route   POST /api/admin/codes/generate
// @access  Private (Admin)
router.post("/codes/generate", async (req, res, next) => {
  try {
    const { quantity, examType, expiryDays } = req.body;

    // const codeExpiry = new Date();
    // codeExpiry.setDate(codeExpiry.getDate() + parseInt(expiryDays || 365));
    // console.log(codeExpiry);

    if (!quantity || quantity < 1 || quantity > 1000) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be between 1 and 1000",
      });
    }

    if (!["waec", "jamb", "both"].includes(examType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam type",
      });
    }

    const codes = await generateUniqueCodes(quantity, examType, expiryDays);
    await AccessCode.bulkCreate(codes);

    res.status(201).json({
      success: true,
      message: `${quantity} code(s) generated successfully`,
      codes,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get all codes
// @route   GET /api/admin/codes
// @access  Private (Admin)
router.get("/codes", async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    const where = {};
    if (status && status !== "all") {
      where.status = status;
    }

    const offset = (page - 1) * limit;

    const { count, rows } = await AccessCode.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
      include: [{ model: Student, attributes: ["fullName"] }],
    });

    res.status(200).json({
      success: true,
      codes: rows,
      pagination: {
        total: count,
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get recent codes
// @route   GET /api/admin/codes/recent
// @access  Private (Admin)
router.get("/codes/recent", async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    const codes = await AccessCode.findAll({
      limit: parseInt(limit),
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      success: true,
      codes,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete access code
// @route   DELETE /api/admin/codes/:id
// @access  Private (Admin)
router.delete("/codes/:id", async (req, res, next) => {
  try {
    const code = await AccessCode.findByPk(req.params.id);

    if (!code) {
      return res.status(404).json({
        success: false,
        message: "Code not found",
      });
    }

    if (code.status !== "unused") {
      return res.status(400).json({
        success: false,
        message: "Cannot delete used or expired codes",
      });
    }

    await code.destroy();

    res.status(200).json({
      success: true,
      message: "Code deleted successfully",
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get code statistics
// @route   GET /api/admin/codes/statistics
// @access  Private (Admin)
router.get("/codes/statistics", async (req, res, next) => {
  try {
    const total = await AccessCode.count();
    const unused = await AccessCode.count({ where: { status: "unused" } });
    const used = await AccessCode.count({ where: { status: "used" } });
    const expired = await AccessCode.count({ where: { status: "expired" } });

    res.status(200).json({
      success: true,
      statistics: {
        total,
        unused,
        used,
        expired,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get school statistics
// @route   GET /api/admin/schools/statistics
// @access  Private (Admin)
router.get("/schools/statistics", async (req, res, next) => {
  try {
    const total = await School.count();
    const approved = await School.count({ where: { status: "approved" } });
    const pending = await School.count({ where: { status: "pending" } });
    const rejected = await School.count({ where: { status: "rejected" } });
    const totalStudents = await Student.count();

    res.status(200).json({
      success: true,
      statistics: {
        total,
        approved,
        pending,
        rejected,
        totalStudents,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Change admin password
// @route   PUT /api/admin/change-password
// @access  Private (Admin)
router.put("/change-password", async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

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
    next(error);
  }
});

// @desc    Get school analytics (exam counts)
// @route   GET /api/admin/schools/:id/analytics
// @access  Private (Admin)
router.get("/schools/:id/analytics", async (req, res, next) => {
  try {
    const { period = "1day" } = req.query;
    const schoolId = parseInt(req.params.id);

    if (isNaN(schoolId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid school ID",
      });
    }

    let startDate = new Date();
    startDate.setHours(0, 0, 0, 0);

    if (period === "1week") {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === "1month") {
      startDate.setMonth(startDate.getMonth() - 1);
    } else if (period === "6months") {
      startDate.setMonth(startDate.getMonth() - 6);
    }

    console.log(`[Analytics] School: ${schoolId}, Period: ${period}, StartDate: ${startDate.toISOString()}`);

    // Count exams for all students of this school
    const examCount = await ExamResult.count({
      include: [
        {
          model: Student,
          where: { schoolId: schoolId },
          required: true,
        },
      ],
      where: {
        completedAt: {
          [Op.gte]: startDate,
        },
      },
    });

    console.log(`[Analytics] Result for school ${schoolId}: ${examCount} exams`);

    const school = await School.findByPk(schoolId, {
      attributes: ["schoolName"],
    });

    res.status(200).json({
      success: true,
      data: {
        schoolName: school ? school.schoolName : "N/A",
        examCount,
        period,
        startDate,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get all subscriptions
// @route   GET /api/admin/subscriptions
// @access  Private (Admin)
router.get("/subscriptions", async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;

    const where = {};
    if (status && status !== "all") {
      where.status = status;
    }

    // Fetch school subscriptions
    const schoolSubscriptions = await Subscription.findAll({
      where,
      include: [
        {
          model: School,
          attributes: ["schoolName"],
          include: [
            {
              model: User,
              attributes: ["email"],
            },
          ],
        },
      ],
    });

    // Fetch student subscriptions
    const studentSubscriptions = await StudentSubscriptions.findAll({
      where,
      include: [
        {
          model: Student,
          attributes: ["fullName"],
          include: [
            {
              model: User,
              attributes: ["email"],
            },
          ],
        },
      ],
    });

    // Map and combine subscriptions
    const allSubscriptions = [
      ...schoolSubscriptions.map((sub) => ({
        id: sub.id,
        plan: sub.plan,
        status: sub.status,
        startDate: sub.startDate,
        expiryDate: sub.expiryDate,
        amount: sub.amountPaid,
        subscriberName: sub.School?.schoolName || "N/A",
        subscriberEmail: sub.School?.User?.email || "N/A",
        type: "School",
      })),
      ...studentSubscriptions.map((sub) => ({
        id: sub.id,
        plan: sub.plan,
        status: sub.status,
        startDate: sub.startDate,
        expiryDate: sub.expiryDate,
        amount: sub.amountPaid,
        subscriberName: sub.Student?.fullName || "N/A",
        subscriberEmail: sub.Student?.User?.email || "N/A",
        type: "Student",
      })),
    ];

    // Sort by creation date
    allSubscriptions.sort(
      (a, b) => new Date(b.startDate) - new Date(a.startDate)
    );

    // Manual pagination
    const offset = (page - 1) * limit;
    const paginatedSubscriptions = allSubscriptions.slice(
      offset,
      offset + parseInt(limit)
    );

    res.status(200).json({
      success: true,
      subscriptions: paginatedSubscriptions,
      pagination: {
        total: allSubscriptions.length,
        currentPage: parseInt(page),
        totalPages: Math.ceil(allSubscriptions.length / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
