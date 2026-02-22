const { AccessCode, Student } = require("../models");
const { generateUniqueCodes } = require("../utils/generateCode");

exports.purchaseAccessCode = async (req, res, next) => {
  try {
    const { examType, quantity } = req.body;
    const student = await Student.findOne({ where: { userId: req.user.id } });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    const ACCESS_CODE_PRICES = {
      waec: 100,
      jamb: 200,
    };

    const pricePerCode = ACCESS_CODE_PRICES[examType];
    const totalCost = pricePerCode * quantity;

    if (student.wallet < totalCost) {
      return res.status(400).json({
        success: false,
        message: `Insufficient wallet balance. You need ₦${totalCost.toFixed(
          2
        )} to purchase ${quantity} code${
          quantity > 1 ? "s" : ""
        }. Please top up your wallet.`,
      });
    }

    const codes = await generateUniqueCodes(quantity, examType);
    const accessCodes = codes.map((code) => ({
      ...code,
      usedBy: student.id,
    }));

    await AccessCode.bulkCreate(accessCodes);

    student.wallet -= totalCost;
    await student.save();

    res.status(201).json({
      success: true,
      message: `You have purchased ${quantity} ${examType.toUpperCase()} access code${
        quantity > 1 ? "s" : ""
      }.`,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyAccessCodes = async (req, res, next) => {
  try {
    const student = await Student.findOne({ where: { userId: req.user.id } });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    const myCodes = await AccessCode.findAll({ where: { usedBy: student.id } });

    res.status(200).json({
      success: true,
      data: myCodes,
    });
  } catch (error) {
    next(error);
  }
};
