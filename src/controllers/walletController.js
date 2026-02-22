// walletController.js (FIXED)

const paystack = require("paystack-api")(process.env.PAYSTACK_SECRET_KEY_TEST);
const { Student, School, Payment } = require("../models");
const crypto = require("crypto");

/**
 * Helper function to update wallet balance for student or school
 * @param {string} type - 'student' or 'school'
 * @param {number} id - The ID of the student or school
 * @param {number} amount - The amount to add to the wallet
 * @returns {Promise<object>} - The updated entity and previous balance
 */
const updateWalletBalance = async (type, id, amount) => {
  let entity;
  if (type === "student") {
    entity = await Student.findByPk(id);
  } else if (type === "school") {
    entity = await School.findByPk(id);
  }

  if (!entity) {
    throw new Error(`${type === "student" ? "Student" : "School"} not found`);
  }

  const currentBalance = parseFloat(entity.wallet || 0);
  const fundingAmount = parseFloat(amount);
  const newBalance = parseFloat((currentBalance + fundingAmount).toFixed(2));
  entity.wallet = newBalance;
  await entity.save();

  console.log(
    `${type === "student" ? "Student" : "School"} wallet updated: ${currentBalance} + ${fundingAmount} = ${newBalance}`,
  );

  return {
    entity,
    previousBalance: currentBalance,
    amountAdded: fundingAmount,
    newBalance,
  };
};

// @desc    Initialize wallet funding
// @route   POST /api/payments/initialize-wallet-funding
// @access  Private
exports.initializeWalletFunding = async (req, res, next) => {
  try {
    const { amount, email, studentId } = req.body;

    console.log("Received funding request:", { amount, email, studentId });

    // Validate required fields
    if (!amount || !email || !studentId) {
      return res.status(400).json({
        success: false,
        message: "Please provide amount, email, and studentId",
      });
    }

    // Validate amount
    const fundingAmount = parseFloat(amount);
    if (isNaN(fundingAmount) || fundingAmount < 100) {
      return res.status(400).json({
        success: false,
        message: "Amount must be at least ₦100",
      });
    }

    // Verify student exists
    const student = await Student.findByPk(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // Initialize Paystack transaction
    const paystackResponse = await paystack.transaction.initialize({
      amount: Math.round(fundingAmount * 100), // Convert to kobo and ensure integer
      email,
      callback_url: `${process.env.FRONTEND_URL}/student/verify-wallet-funding.html`,
      metadata: {
        paymentType: "student_wallet_funding",
        studentId: studentId.toString(),
        amount: fundingAmount.toString(),
        custom_fields: [
          {
            display_name: "Student Name",
            variable_name: "student_name",
            value: student.fullName,
          },
        ],
      },
    });

    console.log("Paystack response:", paystackResponse);

    res.status(200).json({
      success: true,
      data: paystackResponse.data,
    });
  } catch (error) {
    console.error("Initialize wallet funding error:", error);
    next(error);
  }
};

// @desc    Verify wallet funding
// @route   GET /api/payments/verify-wallet-funding/:reference
// @access  Private
exports.verifyWalletFunding = async (req, res, next) => {
  try {
    const { reference } = req.params;

    console.log("Verifying payment reference:", reference);

    // Verify transaction with Paystack
    const paystackResponse = await paystack.transaction.verify({ reference });

    console.log("Paystack verification response:", paystackResponse);

    if (paystackResponse.data.status === "success") {
      const { metadata, reference } = paystackResponse.data;
      const { studentId } = metadata;

      const fundingAmount =
        metadata && metadata.amount
          ? parseFloat(metadata.amount)
          : parseFloat(paystackResponse.data.amount) / 100;

      // Ensure idempotency: only process once per reference
      const [payment, created] = await Payment.findOrCreate({
        where: { reference },
        defaults: {
          reference,
          amount: fundingAmount,
          paymentType: "student_wallet_funding",
          studentId: studentId ? parseInt(studentId) : null,
          status: "pending",
        },
      });

      if (!created && payment.status === "processed") {
        return res.status(200).json({
          success: true,
          message: "Payment already processed",
          data: payment,
        });
      }

      // Update balance using helper
      const result = await updateWalletBalance(
        "student",
        parseInt(studentId),
        fundingAmount,
      );

      // mark payment as processed
      payment.status = "processed";
      await payment.save();

      return res.status(200).json({
        success: true,
        message: "Wallet funded successfully",
        data: result,
      });
    }

    res.status(400).json({
      success: false,
      message: "Payment verification failed",
    });
  } catch (error) {
    console.error("Verify wallet funding error:", error);
    next(error);
  }
};

// @desc    Initialize school wallet funding
// @route   POST /api/payments/initialize-school-wallet-funding
// @access  Private (School)
exports.initializeSchoolWalletFunding = async (req, res, next) => {
  try {
    const { amount, email } = req.body;
    const { id: userId } = req.user;

    console.log("Received school funding request:", {
      amount,
      email,
      userId,
    });

    // Validate required fields
    if (!amount || !email) {
      return res.status(400).json({
        success: false,
        message: "Please provide amount and email",
      });
    }

    // Validate amount
    const fundingAmount = parseFloat(amount);
    if (isNaN(fundingAmount) || fundingAmount < 100) {
      return res.status(400).json({
        success: false,
        message: "Amount must be at least ₦100",
      });
    }

    // Verify school exists
    const school = await School.findOne({ where: { userId } });
    if (!school) {
      return res.status(404).json({
        success: false,
        message: "School not found",
      });
    }

    // Initialize Paystack transaction
    const paystackResponse = await paystack.transaction.initialize({
      amount: Math.round(fundingAmount * 100), // Convert to kobo
      email,
      callback_url: `${process.env.FRONTEND_URL}/school/verify-wallet-funding.html`,
      metadata: {
        paymentType: "school_wallet_funding",
        schoolId: school.id.toString(),
        amount: fundingAmount.toString(),
        custom_fields: [
          {
            display_name: "School Name",
            variable_name: "school_name",
            value: school.schoolName,
          },
        ],
      },
    });

    console.log("Paystack response:", paystackResponse);

    res.status(200).json({
      success: true,
      data: paystackResponse.data,
    });
  } catch (error) {
    console.error("Initialize school wallet funding error:", error);
    next(error);
  }
};

// @desc    Verify school wallet funding
// @route   GET /api/payments/verify-school-wallet-funding/:reference
// @access  Private (School)
exports.verifySchoolWalletFunding = async (req, res, next) => {
  try {
    const { reference } = req.params;

    console.log("Verifying school payment reference:", reference);

    // Verify transaction with Paystack
    const paystackResponse = await paystack.transaction.verify({ reference });

    console.log("Paystack verification response:", paystackResponse);

    if (paystackResponse.data.status === "success") {
      const { metadata } = paystackResponse.data;
      const { schoolId, amount } = metadata;

      // Update balance using helper
      const result = await updateWalletBalance(
        "school",
        parseInt(schoolId),
        amount,
      );

      return res.status(200).json({
        success: true,
        message: "School wallet funded successfully",
        data: result,
      });
    }

    res.status(400).json({
      success: false,
      message: "Payment verification failed",
    });
  } catch (error) {
    console.error("Verify school wallet funding error:", error);
    next(error);
  }
};

// @desc    Handle Paystack Webhook
// @route   POST /api/payments/webhook
// @access  Public (Protected by signature)
exports.handleWebhook = async (req, res) => {
  try {
    // 1. Verify Signature to ensure the request is from Paystack
    const secret = process.env.PAYSTACK_SECRET_KEY_TEST;
    const hash = crypto
      .createHmac("sha512", secret)
      .update(JSON.stringify(req.body))
      .digest("hex");

    if (hash !== req.headers["x-paystack-signature"]) {
      console.error("Invalid Paystack webhook signature");
      return res.status(400).send("Invalid signature");
    }

    // 2. Respond to Paystack immediately with 200 OK
    // Paystack expects a 200 OK within 10 seconds
    res.status(200).send("Webhook received");

    // 3. Process the event in the background
    const event = req.body;
    console.log(`Processing Paystack event: ${event.event}`);

    if (event.event === "charge.success") {
      const { metadata, reference } = event.data;
      const { paymentType, studentId, schoolId } = metadata;

      const fundingAmount =
        metadata && metadata.amount
          ? parseFloat(metadata.amount)
          : parseFloat(event.data.amount) / 100;

      console.log(`Successful charge received. Reference: ${reference}`);

      try {
        const [payment, created] = await Payment.findOrCreate({
          where: { reference },
          defaults: {
            reference,
            amount: fundingAmount,
            paymentType,
            studentId: studentId ? parseInt(studentId) : null,
            schoolId: schoolId ? parseInt(schoolId) : null,
            status: "pending",
          },
        });

        if (!created && payment.status === "processed") {
          console.log(
            `Payment ${reference} already processed; ignoring webhook.`,
          );
          return;
        }

        if (paymentType === "student_wallet_funding" && studentId) {
          console.log(
            `Processing student wallet funding for student ID: ${studentId}`,
          );
          await updateWalletBalance(
            "student",
            parseInt(studentId),
            fundingAmount,
          );
        } else if (paymentType === "school_wallet_funding" && schoolId) {
          console.log(
            `Processing school wallet funding for school ID: ${schoolId}`,
          );
          await updateWalletBalance(
            "school",
            parseInt(schoolId),
            fundingAmount,
          );
        }

        payment.status = "processed";
        await payment.save();
      } catch (err) {
        console.error(`Webhook Payment Processing Error: ${err.message}`);
      }
    }
  } catch (error) {
    console.error("Paystack webhook error:", error);
    // Note: We already sent a response, so we just log the error here
  }
};
