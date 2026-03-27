const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { User, Student, School, AccessCode } = require("../models");
const emailService = require("../services/emailService");
const { generateToken } = require("../utils/generateCode");

// Generate JWT token
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

exports.signToken = signToken;

// @desc    Student/School login
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }

    // Check if user exists
    const user = await User.findOne({ where: { email } });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).json({
        success: false,
        message: "Oops! you provided an invalid email or password",
      });
    }

    // Check if email is verified
    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before logging in",
      });
    }

    // Check if school is approved (for school users)
    if (user.role === "school") {
      const school = await School.findOne({ where: { userId: user.id } });
      if (school && school.status !== "approved") {
        return res.status(403).json({
          success: false,
          message: "Your school registration is still pending approval",
        });
      }
    }

    // Get additional user data
    let userData = { ...user.toJSON() };
    delete userData.password;

    if (user.role === "student") {
      const student = await Student.findOne({ where: { userId: user.id } });
      userData.studentInfo = student;
    } else if (user.role === "school") {
      const school = await School.findOne({ where: { userId: user.id } });
      userData.schoolInfo = school;
    }

    // Generate token
    const token = signToken(user.id);

    res.status(200).json({
      success: true,
      token,
      user: userData,
    });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

// @desc    Admin login
// @route   POST /api/auth/admin/login
// @access  Public
exports.adminLogin = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    console.log("Admin login attempt:", {
      username,
      envUsername: process.env.ADMIN_USERNAME,
      hasEmail: !!process.env.ADMIN_EMAIL,
    });

    // Check admin credentials from environment
    if (
      !process.env.ADMIN_EMAIL ||
      username !== process.env.ADMIN_EMAIL ||
      password !== process.env.ADMIN_PASSWORD
    ) {
      console.warn(
        "Admin login failed: Invalid credentials or missing env variables",
      );
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // Find or create admin user
    let adminUser = await User.findOne({
      where: { email: process.env.ADMIN_EMAIL },
    });

    if (!adminUser) {
      adminUser = await User.create({
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
        role: "admin",
        isEmailVerified: true,
      });
    } else if (adminUser.role !== "admin") {
      // Ensure existing admin user has the admin role
      adminUser.role = "admin";
      await adminUser.save();
    }

    const token = signToken(adminUser.id);

    res.status(200).json({
      success: true,
      token,
      user: {
        id: adminUser.id,
        email: adminUser.email,
        role: "admin",
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Student registration
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { fullName, email, password, accessCode } = req.body;

    // Validate input
    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    // If access code provided, validate it
    let validCode = null;
    if (accessCode) {
      validCode = await AccessCode.findOne({
        where: {
          code: accessCode,
          status: "unused",
        },
      });

      if (!validCode) {
        return res.status(400).json({
          success: false,
          message: "Invalid or already used access code",
        });
      }

      // Check if code is expired
      if (new Date() > new Date(validCode.expiresAt)) {
        return res.status(400).json({
          success: false,
          message: "Access code has expired",
        });
      }
    }

    // Create user
    const verificationToken = generateToken();

    const user = await User.create({
      email,
      password,
      role: "student",
      emailVerificationToken: verificationToken,
    });

    // Create student profile
    const student = await Student.create({
      userId: user.id,
      fullName,
      accessSource: accessCode ? "code" : "school",
    });

    // If access code was used, mark it as used
    if (validCode) {
      await validCode.update({
        status: "used",
        usedBy: student.id,
        usedAt: new Date(),
      });
    }

    // Send verification email
    try {
      await emailService.sendVerificationEmail(
        email,
        fullName,
        verificationToken,
      );
    } catch (emailError) {
      console.error("Failed to send verification email:", emailError);
    }

    res.status(201).json({
      success: true,
      message:
        "Registration successful. Please check your email to verify your account.",
      user: {
        id: user.id,
        email: user.email,
        name: fullName,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify email
// @route   GET /api/auth/verify-email/:token
// @access  Public
exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({
      where: { emailVerificationToken: token },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification token",
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    await user.save();

    res.redirect(`${process.env.FRONTEND_URL}/views/login.html?verified=true`);
  } catch (error) {
    next(error);
  }
};

// @desc    Resend verification email
// @route   POST /api/auth/resend-verification
// @access  Public
exports.resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: "Email already verified",
      });
    }

    const verificationToken = generateToken();
    user.emailVerificationToken = verificationToken;
    await user.save();

    // Get user name
    let name = email;
    if (user.role === "student") {
      const student = await Student.findOne({ where: { userId: user.id } });
      name = student ? student.fullName : email;
    } else if (user.role === "school") {
      const school = await School.findOne({ where: { userId: user.id } });
      name = school ? school.adminName : email;
    }

    await emailService.sendVerificationEmail(email, name, verificationToken);

    res.status(200).json({
      success: true,
      message: "Verification email sent",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No user found with that email",
      });
    }

    const resetToken = generateToken();
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    // Get user name
    let name = email;
    if (user.role === "student") {
      const student = await Student.findOne({ where: { userId: user.id } });
      name = student ? student.fullName : email;
    } else if (user.role === "school") {
      const school = await School.findOne({ where: { userId: user.id } });
      name = school ? school.adminName : email;
    }

    await emailService.sendPasswordResetEmail(email, name, resetToken);

    res.status(200).json({
      success: true,
      message: "Password reset email sent",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password
// @route   POST /api/auth/reset-password/:token
// @access  Public
exports.resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const user = await User.findOne({
      where: {
        passwordResetToken: token,
      },
    });

    if (!user || user.passwordResetExpires < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    user.password = password;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password reset successful",
    });
  } catch (error) {
    next(error);
  }
};
